-- CRM Naboo V2, 8 décembre 2026 (15 h 30) : scoring détaillé au maximum.
--
-- Ce qui change par rapport au fichier 08 :
--   FIT, cinq critères au lieu de quatre (le cours cite poste, taille, secteur, pays) :
--     poste 35 + taille 25 + ICP 15 + secteur 10 + dimension multinationale 15 (filiale 10, groupe vu dans plusieurs pays 5).
--   INTENT, quatre critères :
--     source 50 + fraîcheur 25 + comité d'achat 15 (plusieurs personnes de la même entreprise) + engagement 10 (déjà en échange).
--   Nouveaux champs : secteur, compte déjà connu, détail en JSON, fiabilité du score, ce qui manque pour passer P1,
--   comité d'achat, valeur potentielle du compte, phrase d'accroche, questions de qualification, séquence de nurture.
--   Classement par région et échéance dépassée dans la vue v_leads_chauds.
-- Le système complet : livrables/scoring-leads.md.

begin;

-- 0. Les renommages faits par le groupe dans le Table Editor (8 décembre, vers 15 h) : on les garde.
--    sales_angle devient description_leads, next_action_due devient next_action_, scored_at est supprimée.
do $$
begin
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'leads' and column_name = 'sales_angle') then
    alter table public.leads rename column sales_angle to description_leads;
  end if;
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'leads' and column_name = 'next_action_due') then
    alter table public.leads rename column next_action_due to next_action_;
  end if;
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'leads' and column_name = 'scored_at') then
    alter table public.leads drop column scored_at;
  end if;
end $$;

-- 1. Nouveaux champs
alter table leads
  add column industry                 text,
  add column company_id               bigint references companies(id) on delete set null,
  add column score_breakdown          jsonb,
  add column score_confidence         text check (score_confidence in ('haute', 'moyenne', 'faible')),
  add column data_completeness        integer check (data_completeness between 0 and 100),
  add column gap_to_p1                text,
  add column buying_committee         text,
  add column potential_tier           text check (potential_tier in ('contrat multinational', 'compte développé', 'récurrence', 'premier événement')),
  add column potential_volume         numeric(12, 0),
  add column potential_revenue        numeric(12, 0),
  add column call_opener              text,
  add column qualification_questions  text,
  add column nurture_track            text;

comment on column leads.industry                is 'Secteur. Déduit du nom de l''entreprise tant que Clay ne l''a pas fourni : à confirmer.';
comment on column leads.company_id              is 'Le compte correspondant dans companies, s''il existe déjà (même nom).';
comment on column leads.score_breakdown         is 'Le détail du score en JSON : un objet par critère (axe, critère, valeur, points, maximum).';
comment on column leads.score_confidence        is 'Fiabilité du score selon les données disponibles : haute (7 ou 8 sur 8), moyenne (5 ou 6), faible (moins).';
comment on column leads.data_completeness       is 'Part des 8 données clés connues : poste, effectif, indice, secteur, source, téléphone, email valide, identité vérifiée.';
comment on column leads.gap_to_p1               is 'Ce qui manque pour passer P1, et comment l''obtenir.';
comment on column leads.buying_committee        is 'Les autres personnes de la même entreprise, avec leur rôle et leur priorité.';
comment on column leads.potential_tier          is 'Hypothèse du projet : ce que le compte peut devenir (modèle « Apple » et pari ×10 du skill).';
comment on column leads.potential_volume        is 'Hypothèse : volume réservé par an si le compte atteint ce niveau, en euros.';
comment on column leads.potential_revenue       is 'Hypothèse : chiffre d''affaires de Naboo par an (15 % du volume), en euros.';
comment on column leads.call_opener             is 'Première phrase du premier appel ou du premier email.';
comment on column leads.qualification_questions is 'Les trois questions à poser au premier échange, selon le rôle.';
comment on column leads.nurture_track           is 'Pour un P2 : la séquence d''emails à lancer.';

-- 2. Le barème, rééquilibré sur 100
alter table scoring_rules drop constraint if exists scoring_rules_category_check;
alter table scoring_rules add constraint scoring_rules_category_check check (category in ('job_title', 'source', 'industry'));

update scoring_rules set points = case points when 40 then 35 when 30 then 25 when 20 then 15 else points end where category = 'job_title';
update scoring_rules set points = case value
  when 'demande entrante rh' then 50 when 'formulaire' then 50 when 'événement rh' then 40
  when 'recommandation' then 35 when 'clay' then 15 when 'outbound linkedin' then 10 else points end
where category = 'source';

insert into scoring_rules (category, value, points, label) values
  ('industry', 'conseil et services', 10, 'cœur historique de Naboo (BCG, Oliver Wyman, Accenture)'),
  ('industry', 'banque',              10, 'client cité : Société Générale'),
  ('industry', 'assurance',           10, 'client cité : Allianz'),
  ('industry', 'tech',                10, 'clients cités : Google, Uber, Plaid'),
  ('industry', 'télécom',              8, 'beaucoup d''équipes de bureau'),
  ('industry', 'communication',        8, 'beaucoup d''équipes de bureau'),
  ('industry', 'pharma',               8, 'beaucoup d''équipes de bureau'),
  ('industry', 'santé',                8, 'beaucoup d''équipes de bureau'),
  ('industry', 'énergie',              6, 'client cité : PG&E'),
  ('industry', 'agroalimentaire',      6, 'client cité : Danone'),
  ('industry', 'distribution',         6, 'sièges et équipes commerciales'),
  ('industry', 'matériaux',            4, 'surtout des équipes de terrain'),
  ('industry', 'industrie',            4, 'surtout des équipes de terrain'),
  ('industry', 'automobile',           4, 'surtout des équipes de terrain'),
  ('industry', 'logistique',           4, 'surtout des équipes de terrain'),
  ('industry', 'mobilité',             4, 'surtout des équipes de terrain')
on conflict (category, value) do nothing;

comment on table scoring_rules is 'Barème du scoring : postes (fit, 35 maximum), secteurs (fit, 10 maximum), sources (intent, 50 maximum). Modifiable sans code, puis select rescore_leads();';

-- 3. Le calcul détaillé
create or replace function public.score_lead(l public.leads)
returns public.leads
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  fit       integer := 0;
  fit_brut  integer;
  intent    integer := 0;
  pts       integer;
  lbl       text;
  per       text;
  nb        integer;
  nb_pays   integer;
  pays_vus  text;
  comite    text;
  decideur  text;
  dup       record;
  co_statut text;
  pays_arr  text[];
  d         text[] := '{}';
  b         jsonb := '[]';
  connues   integer := 0;
  region    text := coalesce(l.subsidiary_country, l.country);
  age_h     numeric := extract(epoch from now() - l.created_at) / 3600;
  age_j     integer := floor(extract(epoch from now() - l.created_at) / 86400)::int;
  nom_co    text := lower(coalesce(l.company_name, ''));
  perso     constant text[] := array['gmail.com','yahoo.fr','yahoo.com','hotmail.com','hotmail.fr','outlook.com','outlook.fr',
                                     'icloud.com','orange.fr','free.fr','laposte.net','live.fr','live.com','wanadoo.fr','sfr.fr',
                                     'protonmail.com','aol.com','gmx.fr'];
  pays_ok   constant text[] := array['FR','GB','DE','ES','IT','PT','BE','NL','CH','IE','US','CA'];
  fit_txt   text;
  int_txt   text;
  quand     text;
begin
  -- Qualité de la donnée
  l.email_valid := coalesce(l.email ~* '^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$', false);
  l.identity_verified := not (l.email_valid and lower(split_part(l.email, '@', 2)) = any (perso));

  -- Doublon : même entreprise et même téléphone ou email qu'un lead plus ancien qui n'est pas lui-même un doublon
  if l.duplicate_of is null then
    select o.lead_id into dup from public.leads o
    where o.lead_id < l.lead_id and o.duplicate_of is null
      and lower(o.company_name) = nom_co
      and ((l.phone is not null and o.phone = l.phone) or lower(o.email) = lower(l.email))
    order by o.lead_id limit 1;
    if found then l.duplicate_of := dup.lead_id; end if;
  end if;

  -- Compte déjà connu dans companies
  l.company_id := null;
  select c.id, c.statut into l.company_id, co_statut from public.companies c where lower(c.nom) = nom_co limit 1;

  -- Secteur : déduit du nom tant qu'il n'est pas renseigné
  if l.industry is null then
    l.industry := case
      when nom_co ~ '(partners|services|consulting|capgemini)' then 'conseil et services'
      when nom_co ~ '(banque|bank|chase)' then 'banque'
      when nom_co ~ '(insurance|assurance)' then 'assurance'
      when nom_co ~ '(meta|amazon|google|software)' then 'tech'
      when nom_co ~ '(télécom|telecom)' then 'télécom'
      when nom_co ~ 'communication' then 'communication'
      when nom_co ~ 'pharma' then 'pharma'
      when nom_co ~ '(health|santé)' then 'santé'
      when nom_co ~ '(énergie|energy|veolia)' then 'énergie'
      when nom_co ~ '(foods|food|agro)' then 'agroalimentaire'
      when nom_co ~ '(distribution|retail)' then 'distribution'
      when nom_co ~ '(matériaux|materials)' then 'matériaux'
      when nom_co ~ '(industries|industrie|thales)' then 'industrie'
      when nom_co ~ '(motors|auto)' then 'automobile'
      when nom_co ~ '(logistics|logistique)' then 'logistique'
      when nom_co ~ 'mobilité' then 'mobilité'
    end;
  end if;

  ------------------------------------------------------------------ FIT
  -- Poste (35)
  select r.points, r.label, r.persona into pts, lbl, per from public.scoring_rules r
  where r.category = 'job_title' and r.value = lower(trim(coalesce(l.job_title, '')));
  if found then
    l.persona := per; connues := connues + 1;
    d := d || format('poste %s (%s) : +%s/35', l.job_title, lbl, pts);
  else
    pts := 0; l.persona := 'à qualifier';
    if l.job_title is not null then connues := connues + 1; end if;
    d := d || format('poste « %s » à qualifier : +0/35', coalesce(l.job_title, 'inconnu'));
  end if;
  fit := fit + pts;
  b := b || jsonb_build_object('axe', 'fit', 'critere', 'poste', 'valeur', coalesce(l.job_title, 'inconnu'), 'points', pts, 'max', 35);

  -- Taille du groupe (25)
  pts := case when l.employees >= 150000 then 25 when l.employees >= 75000 then 20
              when l.employees >= 30000 then 12 when l.employees is not null then 4 else 0 end;
  if l.employees is not null then connues := connues + 1; end if;
  fit := fit + pts;
  d := d || format('taille %s salariés : +%s/25', coalesce(l.employees::text, 'inconnue'), pts);
  b := b || jsonb_build_object('axe', 'fit', 'critere', 'taille du groupe', 'valeur', l.employees, 'points', pts, 'max', 25);

  -- ICP : CAC 40 ou S&P 500 (15)
  pts := case when l.stock_index in ('CAC 40', 'S&P 500') then 15 else 0 end;
  if l.stock_index is not null then connues := connues + 1; end if;
  fit := fit + pts;
  d := d || format('indice %s : +%s/15', coalesce(l.stock_index, 'inconnu'), pts);
  b := b || jsonb_build_object('axe', 'fit', 'critere', 'ICP (CAC 40 ou S&P 500)', 'valeur', l.stock_index, 'points', pts, 'max', 15);

  -- Secteur (10)
  select r.points, r.label into pts, lbl from public.scoring_rules r
  where r.category = 'industry' and r.value = l.industry;
  if found then
    connues := connues + 1;
    d := d || format('secteur %s (%s) : +%s/10', l.industry, lbl, pts);
  else
    pts := 0;
    d := d || format('secteur %s : +0/10', coalesce(l.industry, 'à qualifier'));
  end if;
  fit := fit + pts;
  b := b || jsonb_build_object('axe', 'fit', 'critere', 'secteur', 'valeur', l.industry, 'points', pts, 'max', 10);

  -- Dimension multinationale (15) : contact en filiale (10) et groupe vu dans plusieurs pays (5)
  pts := case when l.subsidiary_country is not null then 10 else 0 end;
  select coalesce(array_agg(distinct coalesce(o.subsidiary_country, o.country)), '{}')
    into pays_arr
  from public.leads o
  where lower(o.company_name) = nom_co and o.duplicate_of is null and coalesce(o.subsidiary_country, o.country) is not null;
  -- le lead lui-même compte, même s'il n'est pas encore enregistré
  if region is not null and not (region = any (pays_arr)) then pays_arr := pays_arr || region; end if;
  nb_pays := cardinality(pays_arr);
  pays_vus := array_to_string(pays_arr, ', ');
  if nb_pays > 1 then pts := pts + 5; end if;
  fit := fit + pts;
  d := d || format('multinational : %s%s : +%s/15',
                   case when l.subsidiary_country is not null then 'contact en filiale ' || l.subsidiary_country else 'contact au siège' end,
                   case when nb_pays > 1 then ', groupe vu dans ' || nb_pays || ' pays (' || pays_vus || ')' else '' end, pts);
  b := b || jsonb_build_object('axe', 'fit', 'critere', 'dimension multinationale', 'valeur', pays_vus, 'points', pts, 'max', 15);

  -- Pays non couvert par Naboo (moins 20)
  if region is not null and not (upper(region) = any (pays_ok)) then
    fit := fit - 20;
    d := d || format('pays %s non couvert par Naboo : -20', region);
    b := b || jsonb_build_object('axe', 'fit', 'critere', 'pays non couvert', 'valeur', region, 'points', -20, 'max', 0);
  end if;

  ------------------------------------------------------------------ INTENT
  -- Source (50)
  select r.points, r.label into pts, lbl from public.scoring_rules r
  where r.category = 'source' and r.value = lower(trim(coalesce(l.source, '')));
  if found then
    connues := connues + 1;
    d := d || format('source %s (%s) : +%s/50', l.source, lbl, pts);
  else
    pts := 0;
    d := d || format('source %s : +0/50', coalesce('« ' || l.source || ' » inconnue', 'manquante'));
  end if;
  intent := intent + pts;
  b := b || jsonb_build_object('axe', 'intent', 'critere', 'source', 'valeur', l.source, 'points', pts, 'max', 50);

  -- Fraîcheur (25) : un lead refroidit vite
  pts := case when age_h < 24 then 25 when age_h < 72 then 15 when age_h < 168 then 8 else 0 end;
  quand := case when age_h < 1 then 'il y a ' || greatest(round(age_h * 60), 1) || ' min'
                when age_h < 24 then 'il y a ' || round(age_h) || ' h'
                when age_j = 1 then 'hier' else 'il y a ' || age_j || ' jours' end;
  intent := intent + pts;
  d := d || format('reçu %s : +%s/25', quand, pts);
  b := b || jsonb_build_object('axe', 'intent', 'critere', 'fraîcheur', 'valeur', quand, 'points', pts, 'max', 25);

  -- Comité d'achat (15) : d'autres personnes de la même entreprise se manifestent
  select count(*),
         string_agg(o.first_name || ' ' || o.last_name || ' (' || coalesce(o.job_title, 'poste inconnu') || ', '
                    || coalesce(o.persona, 'à qualifier') || coalesce(', ' || o.priority, '') || ')', ' ; ' order by o.lead_id),
         max(case when o.persona = 'décideur' then o.first_name || ' ' || o.last_name || ' (' || o.job_title || ')' end)
    into nb, comite, decideur
  from public.leads o
  where lower(o.company_name) = nom_co and o.lead_id <> l.lead_id
    and o.status <> 'perdu' and o.duplicate_of is null and o.lead_id is distinct from l.duplicate_of
    and not (l.phone is not null and o.phone = l.phone);
  pts := case when nb >= 2 then 15 when nb = 1 then 10 else 0 end;
  intent := intent + pts;
  l.buying_committee := comite;
  d := d || format('comité d''achat : %s autre(s) personne(s) chez %s : +%s/15', nb, coalesce(l.company_name, '?'), pts);
  b := b || jsonb_build_object('axe', 'intent', 'critere', 'comité d''achat', 'valeur', nb, 'points', pts, 'max', 15);

  -- Engagement (10) : déjà en échange avec nous
  pts := case l.status when 'qualifié' then 10 when 'contacté' then 5 else 0 end;
  intent := intent + pts;
  d := d || format('statut %s : +%s/10', l.status, pts);
  b := b || jsonb_build_object('axe', 'intent', 'critere', 'engagement', 'valeur', l.status, 'points', pts, 'max', 10);

  ------------------------------------------------------------------ Garde-fou identité, quadrant
  fit := greatest(least(fit, 100), 0); intent := greatest(least(intent, 100), 0);
  fit_brut := fit;
  if not l.identity_verified and fit > 40 then
    fit := 40;
    d := d || format('email personnel, identité non vérifiable : fit plafonné à 40 (au lieu de %s)', fit_brut);
    b := b || jsonb_build_object('axe', 'fit', 'critere', 'identité non vérifiable (plafond 40)', 'valeur', l.email, 'points', 40 - fit_brut, 'max', 0);
  end if;
  if l.phone is not null then connues := connues + 1; end if;
  if l.email_valid then connues := connues + 1; end if;
  if l.identity_verified then connues := connues + 1; end if;

  l.fit_score := fit; l.intent_score := intent; l.lead_score := round((fit + intent) / 2.0);
  if l.duplicate_of is not null then l.segment := 'Ne pas contacter'; l.priority := 'P4';
  elsif fit >= 60 and intent >= 60 then l.segment := 'À appeler cette semaine'; l.priority := 'P1';
  elsif fit >= 60 then l.segment := 'À nurturer'; l.priority := 'P2';
  elsif intent >= 60 then l.segment := 'Piège : ne pas courir après'; l.priority := 'P3';
  else l.segment := 'Ne pas contacter'; l.priority := 'P4';
  end if;
  l.score_details := array_to_string(d, ' ; ');
  l.score_breakdown := b;
  l.data_completeness := round(connues * 100.0 / 8);
  l.score_confidence := case when connues >= 7 then 'haute' when connues >= 5 then 'moyenne' else 'faible' end;

  ------------------------------------------------------------------ Explications
  fit_txt := format('fit %s/100 (%s%s chez %s%s%s%s)', fit, l.persona, coalesce(', ' || l.job_title, ''),
                    coalesce(l.company_name, 'entreprise inconnue'),
                    case when l.stock_index in ('CAC 40', 'S&P 500') then ', ' || l.stock_index else '' end,
                    coalesce(', ' || l.industry, ''),
                    case when not l.identity_verified then ', email personnel' else '' end);
  int_txt := format('intent %s/100 (%s, reçu %s%s)', intent, coalesce(l.source, 'source manquante'), quand,
                    case when nb > 0 then ', ' || nb || ' collègue(s) aussi en contact' else '' end);
  l.score_reason := case
    when l.duplicate_of is not null then format('Ne pas contacter : doublon du lead %s, même entreprise et même téléphone. Traiter la fiche d''origine.', l.duplicate_of)
    when l.priority = 'P3' and not l.identity_verified then format('Piège : forte intention mais identité non vérifiable (email personnel). %s ; %s.', fit_txt, int_txt)
    when l.priority = 'P3' then format('Piège : forte intention mais pas la bonne personne ou la bonne entreprise. %s ; %s.', fit_txt, int_txt)
    else format('%s : %s ; %s.', l.segment, fit_txt, int_txt)
  end;

  l.gap_to_p1 := case
    when l.duplicate_of is not null then 'Sans objet : doublon.'
    when l.priority = 'P1' then 'Déjà P1 : appeler.'
    when l.priority = 'P2' then format('Il manque %s point(s) d''intent. Une réponse à la séquence, une demande de rendez-vous ou un collègue qui se manifeste le fait passer en P1.', 60 - intent)
    when l.priority = 'P3' and not l.identity_verified and fit_brut >= 60 then format('Il manque %s point(s) de fit à cause de l''email personnel. Avec un email professionnel vérifié, son fit remonte à %s : il passe en P1.', 60 - fit, fit_brut)
    when l.priority = 'P3' and l.persona in ('hors persona', 'à qualifier') then format('Il manque %s point(s) de fit : ce n''est pas la bonne personne. Obtenir le nom du décideur ou de l''organisateur chez %s.', 60 - fit, l.company_name)
    when l.priority = 'P3' then format('Il manque %s point(s) de fit : entreprise trop petite ou hors cible.', 60 - fit)
    else format('Il manque %s point(s) de fit et %s point(s) d''intent.', greatest(60 - fit, 0), greatest(60 - intent, 0))
  end;

  ------------------------------------------------------------------ Valeur potentielle (hypothèses du skill)
  -- Contrat multinational : 2 520 000 € de volume par groupe et par an (pari ×10, cas des 405 cibles gagnées).
  -- Compte développé : 624 000 € (modèle « Apple » : 6 équipes et un séminaire annuel de 500 personnes).
  -- Récurrence : 48 000 € (une équipe, deux séminaires par an). Premier événement : 24 225 € (50 personnes × 1,7 jour × 285 €).
  if l.employees >= 75000 and (l.subsidiary_country is not null or nb_pays > 1) then
    l.potential_tier := 'contrat multinational'; l.potential_volume := 2520000;
  elsif l.employees >= 30000 or l.stock_index in ('CAC 40', 'S&P 500') then
    l.potential_tier := 'compte développé'; l.potential_volume := 624000;
  elsif l.employees is not null then
    l.potential_tier := 'récurrence'; l.potential_volume := 48000;
  else
    l.potential_tier := 'premier événement'; l.potential_volume := 24225;
  end if;
  l.potential_revenue := round(l.potential_volume * 0.15);

  ------------------------------------------------------------------ Pour le commercial
  l.next_action := case
    when l.status = 'converti' then 'Déjà converti : suivre le contact dans contacts'
    when l.status = 'perdu' then 'Perdu : ne pas relancer'
    when l.duplicate_of is not null then format('Ne pas appeler : compléter la fiche du lead %s', l.duplicate_of)
    when l.priority = 'P1' and l.first_response_at is null and not l.email_valid then 'Appeler aujourd''hui (email inutilisable : le corriger pendant l''appel)'
    when l.priority = 'P1' and l.first_response_at is null then 'Appeler aujourd''hui, dans l''heure'
    when l.priority = 'P1' then 'Qualifier le besoin, les pays et le décideur du groupe'
    when l.priority = 'P2' then 'Lancer la séquence de nurture'
    when l.priority = 'P3' and not l.identity_verified then 'Vérifier l''identité (email pro, LinkedIn) avant tout effort'
    when l.priority = 'P3' and l.persona in ('hors persona', 'à qualifier') then 'Répondre poliment et demander qui organise les séminaires'
    when l.priority = 'P3' then 'Réponse type, sans y passer de temps'
    else 'Ne pas contacter'
  end;
  l.next_action_ := case
    when l.status in ('converti', 'perdu') or l.duplicate_of is not null then null
    when l.priority = 'P1' and l.first_response_at is null then l.created_at + interval '1 hour'
    when l.priority = 'P1' then l.first_response_at + interval '2 days'
    when l.priority = 'P2' then l.created_at + interval '7 days'
    else null
  end;
  l.best_channel := case
    when l.status in ('converti', 'perdu') or l.duplicate_of is not null or l.priority = 'P4' then 'aucun'
    when l.priority = 'P1' and l.phone is not null then 'téléphone'
    when l.priority = 'P3' and l.email_valid then 'email'
    when l.email_valid and l.identity_verified then 'email'
    when l.phone is not null then 'téléphone'
    else 'LinkedIn'
  end;

  l.description_leads := concat_ws(' ',
    case when co_statut in ('client', 'sous contrat') then format('Compte déjà %s : parler d''extension à de nouvelles équipes et de nouveaux pays.', co_statut) end,
    case when l.subsidiary_country is not null and l.country is not null
         then format('Contact en filiale %s d''un groupe basé en %s : proposer un contrat multinational qui couvre %s et %s.',
                     l.subsidiary_country, l.country, l.country, l.subsidiary_country)
         when nb_pays > 1 then format('Le groupe nous contacte depuis %s : un seul contrat peut couvrir tous ces pays.', pays_vus) end,
    case l.persona
      when 'décideur'     then 'Décideur : viser le contrat-cadre groupe, toutes filiales comprises.'
      when 'organisateur' then 'Organise les événements : proposer un premier séminaire clé en main, puis demander qui signe au niveau du groupe.'
      when 'influenceur'  then 'Influence le choix : obtenir un rendez-vous avec le décideur RH ou achats.'
      when 'hors persona' then 'Hors persona : demander le nom de la personne qui organise les séminaires.'
      else 'Poste inconnu : qualifier son rôle au premier échange.' end,
    case when l.persona <> 'décideur' and decideur is not null then format('Le décideur est déjà en contact : %s. Les appeler tous les deux.', decideur) end,
    case when l.stock_index in ('CAC 40', 'S&P 500') then format('Groupe %s : cible prioritaire du pari ×10.', l.stock_index) end);

  l.call_opener := case
    when l.priority = 'P4' or l.duplicate_of is not null or l.status in ('converti', 'perdu') then null
    when l.priority = 'P3' and not l.identity_verified then
      format('Bonjour %s, merci pour votre message. Pour préparer votre projet, pouvez-vous nous écrire depuis votre adresse professionnelle chez %s ?',
             coalesce(l.first_name, ''), coalesce(l.company_name, 'votre entreprise'))
    when l.priority = 'P3' and l.persona in ('hors persona', 'à qualifier') then
      format('Bonjour %s, merci pour votre message. Qui organise les séminaires et les événements d''équipe chez %s ? Je serais ravi de lui présenter Naboo.',
             coalesce(l.first_name, ''), coalesce(l.company_name, 'vous'))
    else concat_ws(' ',
      format('Bonjour %s,', coalesce(l.first_name, '')),
      case lower(coalesce(l.source, ''))
        when 'demande entrante rh' then format('vous nous avez écrit %s au sujet d''un séminaire pour vos équipes chez %s, je vous rappelle tout de suite.', quand, l.company_name)
        when 'formulaire' then format('vous avez rempli notre formulaire %s, je vous rappelle tout de suite.', quand)
        when 'événement rh' then format('nous nous sommes croisés à l''événement RH, et vous parliez des séminaires de %s.', l.company_name)
        when 'recommandation' then format('un de nos clients nous a conseillé de vous appeler au sujet des événements de %s.', l.company_name)
        else format('je vous contacte car %s organise des événements d''équipe%s.', l.company_name,
                    case when nb_pays > 1 or l.subsidiary_country is not null then ' dans plusieurs pays' else '' end)
      end,
      case when l.subsidiary_country is not null or nb_pays > 1
           then 'Avec Naboo, toutes vos filiales réservent avec un seul contrat, un seul interlocuteur et une seule facture.'
           else 'Avec Naboo, vous avez un seul interlocuteur et une seule facture pour tout l''événement.' end)
  end;

  l.qualification_questions := case l.persona
    when 'décideur' then '1. Combien de séminaires vos équipes organisent-elles par an, et dans quels pays ? 2. Qui signe les contrats-cadres événementiels au niveau du groupe : RH, achats ou les deux ? 3. Un appel d''offres ou un changement de prestataire est-il prévu en 2027 ?'
    when 'organisateur' then '1. Quel est votre prochain événement : date, nombre de personnes, ville ? 2. Comment réservez-vous aujourd''hui : agence, en direct, plateforme ? 3. Qui valide le budget et qui signe chez vous ?'
    when 'influenceur' then '1. Qui décide du budget séminaires dans votre groupe ? 2. Quels événements sont prévus dans les six prochains mois ? 3. Pouvez-vous organiser un échange avec ce décideur ?'
    else '1. Qui organise les séminaires et les événements d''équipe chez vous ? 2. Pouvez-vous me mettre en relation avec cette personne ? 3. Y a-t-il un événement prévu prochainement ?'
  end;

  l.nurture_track := case
    when l.priority <> 'P2' then null
    when l.persona = 'décideur' then 'Séquence décideurs, 4 emails sur 4 semaines : le contrat multinational (une facture pour toutes les filiales), un cas client grand groupe, le pilotage des dépenses dans la Control Tower, une invitation à un échange de 20 minutes.'
    when l.persona = 'organisateur' then 'Séquence organisateurs, 4 emails sur 4 semaines : trois idées de séminaires, un devis en quelques minutes, le témoignage d''un office manager, une proposition d''appel pour le prochain événement.'
    else 'Séquence générale, 4 emails sur 4 semaines : présentation de Naboo, un cas client, la newsletter événementielle, une question sur le prochain événement.'
  end;

  return l;
end $$;

revoke execute on function public.score_lead(public.leads) from public, anon;

-- 4. Les fonctions qui relancent le calcul n'utilisent plus scored_at (colonne supprimée par le groupe)
create or replace function public.leads_rescore_company()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.leads set email_valid = email_valid
  where lead_id <> new.lead_id
    and (lower(company_name) = lower(new.company_name)
         or (tg_op = 'UPDATE' and lower(company_name) = lower(old.company_name)));
  return null;
end $$;

create or replace function public.rescore_leads()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare n integer;
begin
  update public.leads set email_valid = email_valid;
  get diagnostics n = row_count;
  return n;
end $$;

-- Tout recalculer (deux passes : la seconde lit les rôles et priorités des collègues calculés à la première)
select public.rescore_leads();
select public.rescore_leads();

-- 5. La vue des leads chauds, avec le classement et l'échéance
drop view if exists v_leads_chauds;
create view v_leads_chauds with (security_invoker = true) as
select row_number() over (partition by coalesce(subsidiary_country, country)
                          order by priority, potential_revenue desc, lead_score desc, created_at) as rang_region,
       row_number() over (order by priority, potential_revenue desc, lead_score desc, created_at) as rang,
       lead_id,
       coalesce(subsidiary_country, country) as region,
       owner_id as responsable,
       priority, segment, lead_score, fit_score, intent_score, score_confidence,
       first_name, last_name, job_title, persona, company_name, stock_index, industry,
       email, phone, best_channel, source, status,
       next_action, next_action_,
       case when next_action_ is null then null
            when next_action_ < now() then 'en retard'
            when next_action_ < now() + interval '1 hour' then 'dans l''heure'
            else 'à venir' end as echeance_statut,
       potential_tier, potential_revenue,
       score_reason, gap_to_p1, description_leads, call_opener, qualification_questions, buying_committee,
       round(extract(epoch from now() - created_at) / 60) as minutes_depuis_arrivee
from leads
where status in ('nouveau', 'contacté', 'qualifié') and duplicate_of is null;

create index if not exists leads_industry_idx on leads (industry);
create index if not exists leads_company_id_idx on leads (company_id);

commit;

-- Résultat
select priority, segment, count(*) as leads,
       count(*) filter (where score_confidence = 'haute') as fiabilite_haute
from leads group by 1, 2 order by 1;
