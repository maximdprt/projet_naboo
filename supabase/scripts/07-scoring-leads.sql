-- CRM Naboo V2, 8 décembre 2026 (14 h 30) : scoring des leads, fit × intent (cours de Léo, mardi après-midi).
--
-- FIT (la bonne personne dans la bonne boîte, 0 à 100) : poste (40) + taille du groupe (30) + ICP CAC 40 / S&P 500 (20)
--   + contact en filiale, porte d'entrée d'un contrat multinational (10).
-- INTENT (le bon moment, 0 à 100) : source (60) + fraîcheur du lead (30) + plusieurs personnes de la même boîte (10).
-- Les deux scores donnent une case :
--   fit >= 60 et intent >= 60 : « À appeler cette semaine » (P1)
--   fit >= 60, intent < 60    : « À nurturer » (P2) : séquences d'emails, newsletter
--   fit < 60, intent >= 60    : « Piège : ne pas courir après » (P3)
--   fit < 60, intent < 60     : « Ne pas contacter » (P4)
-- Le score se calcule tout seul à chaque lead créé ou modifié (trigger), et se met à jour en temps réel dans l'application.
-- Les points par poste et par source sont dans la table scoring_rules : l'équipe peut les ajuster sans toucher au code.

-- 0. Remettre la RLS au bon endroit : retirer les policies « tout utilisateur connecté » qui annulaient la restriction à l'équipe
do $$
declare p record;
begin
  for p in
    select tablename, policyname from pg_policies
    where schemaname = 'public'
      and tablename in ('companies', 'contacts', 'deals', 'activities', 'leads', 'events')
      and policyname like '%\_authenticated'
  loop
    execute format('drop policy %I on public.%I', p.policyname, p.tablename);
  end loop;
end $$;

-- 1. Les règles de points, modifiables par l'équipe
create table scoring_rules (
  rule_id   bigint generated always as identity primary key,
  category  text not null check (category in ('job_title', 'source')),
  value     text not null,            -- en minuscules, comparé au poste ou à la source du lead
  points    integer not null check (points between 0 and 60),
  label     text,
  unique (category, value)
);
comment on table scoring_rules is 'Points du scoring : par poste (fit, 40 maximum) et par source (intent, 60 maximum). Modifiable sans code.';

insert into scoring_rules (category, value, points, label) values
  -- Postes : qui organise ou décide des séminaires
  ('job_title', 'responsable événementiel',              40, 'organise les événements'),
  ('job_title', 'event manager',                         40, 'organise les événements'),
  ('job_title', 'directeur des ressources humaines',     40, 'décide du budget séminaires'),
  ('job_title', 'vp human resources',                    40, 'décide du budget séminaires'),
  ('job_title', 'head of people',                        40, 'décide du budget séminaires'),
  ('job_title', 'director of employee experience',       40, 'décide du budget séminaires'),
  ('job_title', 'office manager',                        30, 'organise au quotidien'),
  ('job_title', 'workplace experience manager',          30, 'organise au quotidien'),
  ('job_title', 'responsable expérience collaborateur',  30, 'organise au quotidien'),
  ('job_title', 'responsable services généraux',         30, 'organise au quotidien'),
  ('job_title', 'travel manager',                        30, 'gère les déplacements de groupe'),
  ('job_title', 'corporate travel manager',              30, 'gère les déplacements de groupe'),
  ('job_title', 'responsable rh',                        20, 'RH, influence le choix'),
  ('job_title', 'hr business partner',                   20, 'RH, influence le choix'),
  ('job_title', 'développeur',                            0, 'hors persona'),
  ('job_title', 'software engineer',                      0, 'hors persona'),
  ('job_title', 'data analyst',                           0, 'hors persona'),
  ('job_title', 'chef de projet it',                      0, 'hors persona'),
  ('job_title', 'comptable',                              0, 'hors persona'),
  ('job_title', 'accountant',                             0, 'hors persona'),
  ('job_title', 'responsable juridique',                  0, 'hors persona'),
  ('job_title', 'corporate counsel',                      0, 'hors persona'),
  -- Sources : a-t-il levé la main ?
  ('source', 'demande entrante rh',                      60, 'a demandé à être contacté'),
  ('source', 'formulaire',                               60, 'a demandé à être contacté'),
  ('source', 'événement rh',                             45, 'rencontré sur un événement'),
  ('source', 'recommandation',                           40, 'recommandé par un client'),
  ('source', 'clay',                                     20, 'signal détecté par Clay'),
  ('source', 'outbound linkedin',                        15, 'contacté par nous, sans demande');

-- 2. Le résultat du scoring, une ligne par lead
create table lead_scores (
  lead_id       bigint primary key references leads(lead_id) on delete cascade,
  fit_score     integer not null check (fit_score between 0 and 100),
  intent_score  integer not null check (intent_score between 0 and 100),
  lead_score    integer not null check (lead_score between 0 and 100),
  segment       text not null check (segment in ('À appeler cette semaine', 'À nurturer', 'Piège : ne pas courir après', 'Ne pas contacter')),
  priority      text not null check (priority in ('P1', 'P2', 'P3', 'P4')),
  details       text not null,         -- le détail des points, pour savoir pourquoi
  scored_at     timestamptz not null default now()
);
comment on table lead_scores is 'Scoring fit × intent de chaque lead, recalculé automatiquement. details explique les points.';
create index on lead_scores (priority, lead_score desc);

-- 3. Le calcul
create or replace function public.compute_lead_score(p_lead_id bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  l       public.leads%rowtype;
  fit     integer := 0;
  intent  integer := 0;
  pts     integer;
  lbl     text;
  nb      integer;
  d       text[] := '{}';
  seg     text;
  prio    text;
begin
  select * into l from public.leads where lead_id = p_lead_id;
  if not found then return; end if;

  -- FIT : poste
  select r.points, r.label into pts, lbl from public.scoring_rules r
  where r.category = 'job_title' and r.value = lower(trim(coalesce(l.job_title, '')));
  if found then
    fit := fit + pts; d := d || format('poste %s (%s) : +%s', l.job_title, lbl, pts);
  else
    d := d || format('poste « %s » à qualifier : +0', coalesce(l.job_title, 'inconnu'));
  end if;

  -- FIT : taille du groupe
  pts := case when l.employees >= 150000 then 30 when l.employees >= 75000 then 25
              when l.employees >= 30000 then 15 when l.employees is not null then 5 else 0 end;
  fit := fit + pts; d := d || format('taille %s salariés : +%s', coalesce(l.employees::text, 'inconnue'), pts);

  -- FIT : ICP (CAC 40 ou S&P 500)
  if l.stock_index in ('CAC 40', 'S&P 500') then fit := fit + 20; d := d || format('ICP %s : +20', l.stock_index); end if;

  -- FIT : contact en filiale = porte d'entrée d'un contrat multinational
  if l.subsidiary_country is not null then
    fit := fit + 10; d := d || format('contact en filiale %s (multinational) : +10', l.subsidiary_country);
  end if;

  -- INTENT : source
  select r.points, r.label into pts, lbl from public.scoring_rules r
  where r.category = 'source' and r.value = lower(trim(coalesce(l.source, '')));
  if found then
    intent := intent + pts; d := d || format('source %s (%s) : +%s', l.source, lbl, pts);
  else
    d := d || 'source inconnue : +0'::text;
  end if;

  -- INTENT : fraîcheur (speed to lead : un lead refroidit vite)
  pts := case when now() - l.created_at < interval '24 hours' then 30
              when now() - l.created_at < interval '7 days' then 15 else 0 end;
  intent := intent + pts; d := d || format('lead de %s jour(s) : +%s', floor(extract(epoch from now() - l.created_at) / 86400)::int, pts);

  -- INTENT : plusieurs personnes de la même boîte se manifestent
  select count(*) into nb from public.leads o
  where lower(o.company_name) = lower(l.company_name) and o.lead_id <> l.lead_id and o.status <> 'perdu';
  if nb > 0 then intent := intent + 10; d := d || format('%s autre(s) lead(s) chez %s : +10', nb, l.company_name); end if;

  fit := least(fit, 100); intent := least(intent, 100);
  if fit >= 60 and intent >= 60 then seg := 'À appeler cette semaine'; prio := 'P1';
  elsif fit >= 60 then seg := 'À nurturer'; prio := 'P2';
  elsif intent >= 60 then seg := 'Piège : ne pas courir après'; prio := 'P3';
  else seg := 'Ne pas contacter'; prio := 'P4';
  end if;

  insert into public.lead_scores (lead_id, fit_score, intent_score, lead_score, segment, priority, details, scored_at)
  values (l.lead_id, fit, intent, round((fit + intent) / 2.0), seg, prio, array_to_string(d, ' ; '), now())
  on conflict (lead_id) do update set
    fit_score = excluded.fit_score, intent_score = excluded.intent_score, lead_score = excluded.lead_score,
    segment = excluded.segment, priority = excluded.priority, details = excluded.details, scored_at = excluded.scored_at;
end $$;

-- Recalculer tous les leads (la fraîcheur baisse avec le temps : à lancer chaque heure)
create or replace function public.rescore_leads()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare r record; n integer := 0;
begin
  for r in select lead_id from public.leads loop
    perform public.compute_lead_score(r.lead_id); n := n + 1;
  end loop;
  return n;
end $$;

-- 4. Routage par région quand le lead n'a pas de responsable (brief 1)
create or replace function public.route_lead()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.owner_id is null then
    new.owner_id := case coalesce(new.subsidiary_country, new.country)
                      when 'FR' then 'KAM France'
                      when 'US' then 'KAM États-Unis'
                      else 'KAM Europe' end;
  end if;
  return new;
end $$;

create trigger leads_route before insert or update of country, subsidiary_country, owner_id on leads
  for each row execute function public.route_lead();

-- 5. Scoring automatique à chaque lead créé ou modifié (et des autres leads de la même boîte)
create or replace function public.score_lead_trigger()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare r record;
begin
  perform public.compute_lead_score(new.lead_id);
  for r in select lead_id from public.leads
           where lower(company_name) = lower(new.company_name) and lead_id <> new.lead_id loop
    perform public.compute_lead_score(r.lead_id);
  end loop;
  return null;
end $$;

create trigger leads_score after insert or update on leads
  for each row execute function public.score_lead_trigger();

revoke execute on function public.compute_lead_score(bigint), public.rescore_leads(), public.score_lead_trigger() from public, anon;
grant execute on function public.rescore_leads() to authenticated;

-- 6. Sécurité et temps réel des nouvelles tables
alter table scoring_rules enable row level security;
alter table lead_scores   enable row level security;
revoke all on table scoring_rules, lead_scores from anon;
create policy "equipe lit"     on scoring_rules for select to authenticated using ((select public.is_team_member()));
create policy "equipe modifie" on scoring_rules for update to authenticated using ((select public.is_team_member())) with check ((select public.is_team_member()));
create policy "equipe cree"    on scoring_rules for insert to authenticated with check ((select public.is_team_member()));
create policy "equipe lit"     on lead_scores   for select to authenticated using ((select public.is_team_member()));
alter publication supabase_realtime add table lead_scores;
alter table lead_scores replica identity full;

-- 7. Router et scorer les leads existants
update leads set owner_id = null where owner_id is null;   -- déclenche le routage des leads sans responsable
select public.rescore_leads();

-- 8. La vue des leads chauds, par région
create view v_leads_chauds with (security_invoker = true) as
select l.lead_id,
       coalesce(l.subsidiary_country, l.country) as region,
       l.owner_id as responsable,
       s.priority, s.segment, s.lead_score, s.fit_score, s.intent_score,
       l.first_name, l.last_name, l.job_title, l.company_name, l.stock_index,
       l.email, l.phone, l.source, l.status,
       round(extract(epoch from now() - l.created_at) / 60) as minutes_depuis_arrivee,
       s.details
from leads l
join lead_scores s on s.lead_id = l.lead_id
where l.status in ('nouveau', 'contacté', 'qualifié');

-- 9. « Qui j'appelle cette semaine » ne montre plus que les leads P1 sans réponse (plus les 83 leads d'un coup)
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
join lead_scores s on s.lead_id = l.lead_id
where s.priority = 'P1' and l.first_response_at is null and l.status = 'nouveau';
