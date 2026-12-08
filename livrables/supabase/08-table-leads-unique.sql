-- CRM Naboo V2, 8 décembre 2026 (14 h 45) : une seule table de leads.
--
-- Demande du groupe : tous les leads dans leads, y compris les 16 écartés au tri, chacun avec son score,
-- la raison de ce score et les informations utiles au commercial. lead_scores et leads_rejetes disparaissent :
-- leurs données sont recopiées dans leads avant la suppression (aucune ligne perdue, contrôle bloquant).
-- scoring_rules reste : c'est le barème du scoring (points par poste et par source), modifiable sans code.
--
-- Le système de scoring complet est expliqué dans livrables/scoring-leads.md.

begin;

-- 1. Les nouveaux champs de leads
alter table leads
  add column fit_score         integer check (fit_score between 0 and 100),
  add column intent_score      integer check (intent_score between 0 and 100),
  add column lead_score        integer check (lead_score between 0 and 100),
  add column priority          text check (priority in ('P1', 'P2', 'P3', 'P4')),
  add column segment           text check (segment in ('À appeler cette semaine', 'À nurturer', 'Piège : ne pas courir après', 'Ne pas contacter')),
  add column score_reason      text,
  add column score_details     text,
  add column persona           text check (persona in ('décideur', 'organisateur', 'influenceur', 'hors persona', 'à qualifier')),
  add column email_valid       boolean,
  add column identity_verified boolean,
  add column duplicate_of      bigint references leads(lead_id) on delete set null,
  add column best_channel      text check (best_channel in ('téléphone', 'email', 'LinkedIn', 'aucun')),
  add column next_action       text,
  add column next_action_due   timestamptz,
  add column sales_angle       text,
  add column scored_at         timestamptz;

comment on column leads.fit_score         is 'FIT, la bonne personne dans la bonne boîte (0 à 100) : poste, taille du groupe, CAC 40 ou S&P 500, filiale, pays ; plafonné à 40 si identité non vérifiable (email personnel).';
comment on column leads.intent_score      is 'INTENT, le bon moment (0 à 100) : source, fraîcheur, plusieurs leads de la même entreprise.';
comment on column leads.lead_score        is 'Moyenne de fit et intent, pour trier à l''intérieur d''une priorité.';
comment on column leads.priority          is 'P1 fit et intent >= 60 ; P2 fit seul ; P3 intent seul (piège) ; P4 aucun, ou doublon.';
comment on column leads.segment           is 'La case du quadrant fit × intent, en clair.';
comment on column leads.score_reason      is 'Pourquoi ce score, en une phrase lisible par le commercial.';
comment on column leads.score_details     is 'Le détail des points, séparés par « ; ».';
comment on column leads.persona           is 'Rôle dans la décision : décideur (budget), organisateur, influenceur, hors persona, à qualifier.';
comment on column leads.email_valid       is 'Faux si l''email est mal formé (sans @, avec espace ou accent, sans domaine).';
comment on column leads.identity_verified is 'Faux si email personnel (gmail, yahoo, outlook…) pour un contact qui se dit salarié d''un grand groupe.';
comment on column leads.duplicate_of      is 'Lead d''origine si celui-ci est un doublon (même entreprise et même téléphone ou email).';
comment on column leads.best_channel      is 'Canal à utiliser en premier.';
comment on column leads.next_action       is 'Ce que le commercial doit faire maintenant.';
comment on column leads.next_action_due   is 'Échéance : une heure après l''arrivée pour un P1 (speed to lead), sept jours pour un P2.';
comment on column leads.sales_angle       is 'Angle d''approche : comment parler du contrat multinational à cette personne.';
comment on column leads.scored_at         is 'Date du dernier calcul.';

-- 2. Le barème : le rôle de chaque poste dans la décision
alter table scoring_rules add column persona text check (persona in ('décideur', 'organisateur', 'influenceur', 'hors persona'));
update scoring_rules set persona = case
  when value in ('directeur des ressources humaines', 'vp human resources', 'head of people', 'director of employee experience') then 'décideur'
  when value in ('responsable rh', 'hr business partner') then 'influenceur'
  when points = 0 then 'hors persona'
  else 'organisateur' end
where category = 'job_title';
comment on column scoring_rules.persona is 'Pour les postes : décideur, organisateur, influenceur ou hors persona.';

-- 3. Les 16 leads écartés reviennent dans leads, avec leur numéro d'origine
insert into leads (lead_id, email, company_name, country, source, status, owner_id, created_at, first_response_at,
                   converted_contact_id, first_name, last_name, phone, job_title, stock_index, subsidiary_country,
                   employees, data_issues)
select lead_id, email, company_name, country, source, status, owner_id, created_at, first_response_at,
       converted_contact_id, first_name, last_name, phone, job_title, stock_index, subsidiary_country,
       employees,
       coalesce(data_issues, case when rejected_reason like 'Doublon%' then 'doublon' end)
from leads_rejetes;

-- Éli Marchand (28) est le doublon d'Élise Marchand (54) : même entreprise, même poste, même téléphone. On garde Élise.
update leads set duplicate_of = 54 where lead_id = 28 and exists (select 1 from leads where lead_id = 54);

-- 4. On retire l'ancien calcul (vues et fonctions qui dépendent de lead_scores)
drop view if exists v_leads_chauds;
drop trigger if exists leads_score on leads;
drop function if exists public.score_lead_trigger();
drop function if exists public.compute_lead_score(bigint);
drop function if exists public.rescore_leads();

-- 5. Le nouveau calcul : une fonction qui remplit les champs du lead
create or replace function public.score_lead(l public.leads)
returns public.leads
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  fit      integer := 0;
  intent   integer := 0;
  pts      integer;
  lbl      text;
  per      text;
  nb       integer;
  dup      record;
  d        text[] := '{}';
  region   text := coalesce(l.subsidiary_country, l.country);
  age_j    integer := floor(extract(epoch from now() - l.created_at) / 86400)::int;
  perso    constant text[] := array['gmail.com','yahoo.fr','yahoo.com','hotmail.com','hotmail.fr','outlook.com','outlook.fr',
                                    'icloud.com','orange.fr','free.fr','laposte.net','live.fr','live.com','wanadoo.fr','sfr.fr',
                                    'protonmail.com','aol.com','gmx.fr'];
  pays_ok  constant text[] := array['FR','GB','DE','ES','IT','PT','BE','NL','CH','IE','US','CA'];
  fit_txt  text;
  int_txt  text;
begin
  -- Qualité de la donnée
  l.email_valid := coalesce(l.email ~* '^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$', false);
  l.identity_verified := not (l.email_valid and lower(split_part(l.email, '@', 2)) = any (perso));

  -- Doublon : même entreprise et même téléphone ou même email qu'un lead plus ancien qui n'est pas lui-même un doublon
  if l.duplicate_of is null then
    select o.lead_id, o.first_name, o.last_name into dup from public.leads o
    where o.lead_id < l.lead_id and o.duplicate_of is null
      and lower(o.company_name) = lower(l.company_name)
      and ((l.phone is not null and o.phone = l.phone) or lower(o.email) = lower(l.email))
    order by o.lead_id limit 1;
    if found then l.duplicate_of := dup.lead_id; end if;
  end if;

  -- FIT : poste (40)
  select r.points, r.label, r.persona into pts, lbl, per from public.scoring_rules r
  where r.category = 'job_title' and r.value = lower(trim(coalesce(l.job_title, '')));
  if found then
    fit := fit + pts; l.persona := per;
    d := d || format('poste %s (%s) : +%s', l.job_title, lbl, pts);
  else
    l.persona := 'à qualifier';
    d := d || format('poste « %s » à qualifier : +0', coalesce(l.job_title, 'inconnu'));
  end if;

  -- FIT : taille du groupe (30)
  pts := case when l.employees >= 150000 then 30 when l.employees >= 75000 then 25
              when l.employees >= 30000 then 15 when l.employees is not null then 5 else 0 end;
  fit := fit + pts; d := d || format('taille %s salariés : +%s', coalesce(l.employees::text, 'inconnue'), pts);

  -- FIT : ICP, CAC 40 ou S&P 500 (20)
  if l.stock_index in ('CAC 40', 'S&P 500') then fit := fit + 20; d := d || format('ICP %s : +20', l.stock_index); end if;

  -- FIT : contact en filiale, porte d'entrée d'un contrat multinational (10)
  if l.subsidiary_country is not null then
    fit := fit + 10; d := d || format('contact en filiale %s (multinational) : +10', l.subsidiary_country);
  end if;

  -- FIT : pays où Naboo n'opère pas (moins 20)
  if region is not null and not (upper(region) = any (pays_ok)) then
    fit := fit - 20; d := d || format('pays %s non couvert par Naboo : -20', region);
  end if;


  -- INTENT : source (60)
  select r.points, r.label into pts, lbl from public.scoring_rules r
  where r.category = 'source' and r.value = lower(trim(coalesce(l.source, '')));
  if found then
    intent := intent + pts; d := d || format('source %s (%s) : +%s', l.source, lbl, pts);
  else
    d := d || format('source %s : +0', coalesce('« ' || l.source || ' » inconnue', 'manquante'));
  end if;

  -- INTENT : fraîcheur (30) : un lead refroidit vite
  pts := case when now() - l.created_at < interval '24 hours' then 30
              when now() - l.created_at < interval '7 days' then 15 else 0 end;
  intent := intent + pts; d := d || format('lead de %s jour(s) : +%s', age_j, pts);

  -- INTENT : plusieurs personnes de la même entreprise (10), doublons et perdus exclus
  select count(*) into nb from public.leads o
  where lower(o.company_name) = lower(l.company_name) and o.lead_id <> l.lead_id
    and o.status <> 'perdu' and o.duplicate_of is null and o.lead_id is distinct from l.duplicate_of
    and not (l.phone is not null and o.phone = l.phone);
  if nb > 0 then intent := intent + 10; d := d || format('%s autre(s) lead(s) chez %s : +10', nb, l.company_name); end if;

  -- FIT : identité non vérifiable, plafond à 40 (rien ne prouve qu'il travaille dans ce groupe)
  if not l.identity_verified and fit > 40 then
    d := d || format('email personnel, identité non vérifiable : fit plafonné à 40 (au lieu de %s)', fit);
    fit := 40;
  end if;

  -- Quadrant
  fit := greatest(least(fit, 100), 0); intent := greatest(least(intent, 100), 0);
  l.fit_score := fit; l.intent_score := intent; l.lead_score := round((fit + intent) / 2.0);
  if l.duplicate_of is not null then l.segment := 'Ne pas contacter'; l.priority := 'P4';
  elsif fit >= 60 and intent >= 60 then l.segment := 'À appeler cette semaine'; l.priority := 'P1';
  elsif fit >= 60 then l.segment := 'À nurturer'; l.priority := 'P2';
  elsif intent >= 60 then l.segment := 'Piège : ne pas courir après'; l.priority := 'P3';
  else l.segment := 'Ne pas contacter'; l.priority := 'P4';
  end if;
  l.score_details := array_to_string(d, ' ; ');

  -- Pourquoi ce score, en une phrase
  fit_txt := format('fit %s/100 (%s%s chez %s%s%s)', fit, l.persona,
                    coalesce(', ' || l.job_title, ''), coalesce(l.company_name, 'entreprise inconnue'),
                    case when l.stock_index in ('CAC 40', 'S&P 500') then ', ' || l.stock_index else '' end,
                    case when not l.identity_verified then ', email personnel' else '' end);
  int_txt := format('intent %s/100 (%s, %s)', intent, coalesce(l.source, 'source manquante'),
                    case when age_j = 0 then 'reçu aujourd''hui' when age_j = 1 then 'reçu hier' else 'reçu il y a ' || age_j || ' jours' end);
  l.score_reason := case
    when l.duplicate_of is not null then format('Ne pas contacter : doublon du lead %s, même entreprise et même téléphone. Traiter la fiche d''origine.', l.duplicate_of)
    when l.priority = 'P3' and not l.identity_verified then format('Piège : forte intention mais identité non vérifiable (email personnel). %s ; %s.', fit_txt, int_txt)
    when l.priority = 'P3' then format('Piège : forte intention mais pas la bonne personne ou la bonne entreprise. %s ; %s.', fit_txt, int_txt)
    else format('%s : %s ; %s.', l.segment, fit_txt, int_txt)
  end;

  -- Ce que le commercial fait maintenant
  l.next_action := case
    when l.status = 'converti' then 'Déjà converti : suivre le contact dans contacts'
    when l.status = 'perdu' then 'Perdu : ne pas relancer'
    when l.duplicate_of is not null then format('Ne pas appeler : compléter la fiche du lead %s', l.duplicate_of)
    when l.priority = 'P1' and l.first_response_at is null and not l.email_valid then 'Appeler aujourd''hui (email inutilisable : le corriger pendant l''appel)'
    when l.priority = 'P1' and l.first_response_at is null then 'Appeler aujourd''hui, dans l''heure'
    when l.priority = 'P1' then 'Qualifier le besoin, les pays et le décideur du groupe'
    when l.priority = 'P2' then 'Mettre en nurture : newsletter et séquence de quatre emails'
    when l.priority = 'P3' and not l.identity_verified then 'Vérifier l''identité (email pro, LinkedIn) avant tout effort'
    when l.priority = 'P3' and l.persona = 'hors persona' then 'Répondre poliment et demander qui organise les séminaires'
    when l.priority = 'P3' then 'Réponse type, sans y passer de temps'
    else 'Ne pas contacter'
  end;
  l.next_action_due := case
    when l.status in ('converti', 'perdu') or l.duplicate_of is not null then null
    when l.priority = 'P1' and l.first_response_at is null then l.created_at + interval '1 hour'
    when l.priority = 'P1' then l.first_response_at + interval '2 days'
    when l.priority = 'P2' then l.created_at + interval '7 days'
    else null
  end;
  l.best_channel := case
    when l.status in ('converti', 'perdu') or l.duplicate_of is not null or l.priority = 'P4' then 'aucun'
    when l.priority = 'P1' and l.phone is not null then 'téléphone'
    when l.email_valid and l.identity_verified then 'email'
    when l.phone is not null then 'téléphone'
    else 'LinkedIn'
  end;

  -- Angle d'approche : le contrat multinational, adapté à la personne
  l.sales_angle := concat_ws(' ',
    case when l.subsidiary_country is not null and l.country is not null
         then format('Contact en filiale %s d''un groupe basé en %s : proposer un contrat multinational qui couvre %s et %s.',
                     l.subsidiary_country, l.country, l.country, l.subsidiary_country) end,
    case l.persona
      when 'décideur'     then 'Décideur : viser le contrat-cadre groupe, toutes filiales comprises.'
      when 'organisateur' then 'Organise les événements : proposer un premier séminaire clé en main, puis demander qui signe au niveau du groupe.'
      when 'influenceur'  then 'Influence le choix : obtenir un rendez-vous avec le décideur RH ou achats.'
      when 'hors persona' then 'Hors persona : demander le nom de la personne qui organise les séminaires.'
      else 'Poste inconnu : qualifier son rôle au premier échange.' end,
    case when l.stock_index in ('CAC 40', 'S&P 500') then format('Groupe %s : cible prioritaire du pari ×10.', l.stock_index) end);

  l.scored_at := now();
  return l;
end $$;

-- 6. Les triggers : le lead est scoré avant chaque écriture ; les autres leads de l'entreprise sont rescorés après
create or replace function public.leads_score_before()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new := public.score_lead(new);
  return new;
end $$;

create trigger leads_score_before before insert or update on leads
  for each row execute function public.leads_score_before();

create or replace function public.leads_rescore_company()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.leads set scored_at = now()
  where lead_id <> new.lead_id
    and (lower(company_name) = lower(new.company_name)
         or (tg_op = 'UPDATE' and lower(company_name) = lower(old.company_name)));
  return null;
end $$;

-- pg_trigger_depth() < 1 : seule l'écriture de départ rescore ses voisins (pas de boucle)
create trigger leads_rescore_company after insert or update of company_name, status, phone, email, duplicate_of on leads
  for each row when (pg_trigger_depth() < 1) execute function public.leads_rescore_company();

-- Tout recalculer (la fraîcheur baisse avec le temps : à lancer chaque heure, depuis n8n ou pg_cron)
create or replace function public.rescore_leads()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare n integer;
begin
  update public.leads set scored_at = now();
  get diagnostics n = row_count;
  return n;
end $$;

revoke execute on function public.score_lead(public.leads), public.leads_rescore_company(), public.rescore_leads() from public, anon;
grant execute on function public.rescore_leads() to authenticated;

-- 7. Scorer les 105 leads
select public.rescore_leads();

-- 8. Les vues, relues sur la table unique
create or replace view v_qui_jappelle_cette_semaine with (security_invoker = true) as
select 'deal à signer avant le 31 décembre' as raison,
       co.nom as compte, co.owner_id as responsable,
       ct.first_name || ' ' || ct.last_name as contact,
       round(d.amount * d.probability) as valeur_ponderee,
       d.close_date as echeance
from deals d
join companies co on co.id = d.company_id
left join contacts ct on ct.contact_id = d.contact_id
where d.stage not in ('gagné', 'perdu')
  and d.close_date between current_date and make_date(extract(year from current_date)::int, 12, 31)
union all
select 'action prévue cette semaine (ou en retard)',
       co.nom, a.done_by, ct.first_name || ' ' || ct.last_name, null, a.next_action_at
from activities a
left join companies co on co.id = a.company_id
left join contacts ct on ct.contact_id = a.contact_id
where a.next_action_at between current_date - 14 and current_date + 6
union all
select 'lead chaud (P1) sans réponse',
       l.company_name, l.owner_id,
       coalesce(l.first_name || ' ' || l.last_name, l.email),
       null, l.created_at::date
from leads l
where l.priority = 'P1' and l.first_response_at is null and l.status = 'nouveau';

create view v_leads_chauds with (security_invoker = true) as
select lead_id,
       coalesce(subsidiary_country, country) as region,
       owner_id as responsable,
       priority, segment, lead_score, fit_score, intent_score,
       first_name, last_name, job_title, persona, company_name, stock_index,
       email, phone, best_channel, source, status,
       next_action, next_action_due, sales_angle, score_reason,
       round(extract(epoch from now() - created_at) / 60) as minutes_depuis_arrivee
from leads
where status in ('nouveau', 'contacté', 'qualifié') and duplicate_of is null;

create index if not exists leads_priority_idx on leads (priority, lead_score desc);
create index if not exists leads_duplicate_of_idx on leads (duplicate_of);

-- 9. Contrôle bloquant, puis suppression des deux tables devenues inutiles
do $$
declare manquants integer;
begin
  select count(*) into manquants from leads_rejetes r where not exists (select 1 from leads l where l.lead_id = r.lead_id);
  if manquants > 0 then raise exception 'Arrêt : % lead(s) écarté(s) absent(s) de leads', manquants; end if;
  select count(*) into manquants from lead_scores s where not exists (select 1 from leads l where l.lead_id = s.lead_id and l.priority is not null);
  if manquants > 0 then raise exception 'Arrêt : % lead(s) sans nouveau score', manquants; end if;
end $$;

drop table lead_scores;
drop table leads_rejetes;

commit;

-- Résultat
select priority, segment, count(*) as leads from leads group by 1, 2 order by 1;
