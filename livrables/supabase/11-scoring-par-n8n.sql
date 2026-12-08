-- CRM Naboo V2, 8 décembre 2026 (17 h) : le scoring est fait par n8n (Gemini), plus par la base.
--
-- Décision du groupe :
--   - n8n remplit trois colonnes de leads : lead_score (0 à 100), priority (P1 à P4), score_reason (pourquoi, en une phrase) ;
--   - les colonnes calculées par la base que n8n ne remplit pas sont supprimées (dont fit_score et intent_score) ;
--   - les notes actuelles sont vidées : le premier passage de n8n score tous les leads ;
--   - la base garde le tri : vues v_leads_tries (tous les leads) et v_leads_chauds (leads actifs),
--     par priorité (P1, P2, P3, P4) puis par note, de la plus haute à la plus basse.
-- Ce qui reste dans la base : le barème (scoring_rules, lu par n8n), le routage par région (trigger leads_route),
-- et une remise à zéro de la note quand une donnée qui compte dans le score change (n8n le rescore ensuite).
-- Le contexte complet pour construire le workflow : livrables/n8n/README.md.

begin;

-- 1. On arrête le calcul fait par la base
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    execute $q$select cron.unschedule(jobid) from cron.job where jobname = 'rescorer-les-leads-chaque-heure'$q$;
  end if;
end $$;

drop trigger if exists leads_score_before on leads;
drop trigger if exists leads_rescore_company on leads;
drop function if exists public.leads_score_before();
drop function if exists public.leads_rescore_company();
drop function if exists public.rescore_leads();
drop function if exists public.score_lead(public.leads);

-- 2. On supprime les colonnes que n8n ne remplit pas (la vue qui les lit d'abord)
drop view if exists v_leads_chauds;
alter table leads
  drop column if exists fit_score,
  drop column if exists intent_score,
  drop column if exists segment,
  drop column if exists score_details,
  drop column if exists score_breakdown,
  drop column if exists score_confidence,
  drop column if exists data_completeness,
  drop column if exists gap_to_p1,
  drop column if exists persona,
  drop column if exists email_valid,
  drop column if exists identity_verified,
  drop column if exists duplicate_of,
  drop column if exists best_channel,
  drop column if exists next_action,
  drop column if exists next_action_,
  drop column if exists next_action_due,
  drop column if exists description_leads,
  drop column if exists sales_angle,
  drop column if exists call_opener,
  drop column if exists qualification_questions,
  drop column if exists nurture_track,
  drop column if exists industry,
  drop column if exists company_id,
  drop column if exists buying_committee,
  drop column if exists potential_tier,
  drop column if exists potential_volume,
  drop column if exists potential_revenue,
  drop column if exists scored_at;

comment on column leads.lead_score   is 'Note sur 100, remplie par le workflow n8n : moyenne du fit et de l''intent (barème du README). Vide = pas encore scoré.';
comment on column leads.priority     is 'Remplie par n8n : P1 à appeler cette semaine (fit et intent >= 60), P2 à nurturer (fit seul), P3 piège (intent seul), P4 ne pas contacter (aucun, ou doublon).';
comment on column leads.score_reason is 'Remplie par n8n : pourquoi ce score, avec le fit et l''intent sur 100 et le détail des points.';
comment on column leads.data_issues  is 'Problèmes de qualité repérés à l''import. « doublon » marque un doublon (Éli Marchand, doublon d''Élise Marchand) : n8n le met en P4.';

-- Éli Marchand (28) reste le doublon d'Élise Marchand (54)
update leads set data_issues = 'doublon de 54' where lead_id = 28;

-- 3. On vide les notes : le premier passage de n8n score tous les leads
update leads set lead_score = null, priority = null, score_reason = null;

-- 4. Si une donnée qui compte dans le score change, la note est vidée : n8n la recalcule au passage suivant
create or replace function public.leads_a_rescorer()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.lead_score := null;
  new.priority := null;
  new.score_reason := null;
  return new;
end $$;

drop trigger if exists leads_a_rescorer on leads;
create trigger leads_a_rescorer
  before update of job_title, company_name, employees, stock_index, source, country, subsidiary_country, email, phone on leads
  for each row execute function public.leads_a_rescorer();

-- 5. Le tri : P1, P2, P3, P4, puis la note de la plus haute à la plus basse ; les leads pas encore scorés à la fin
create or replace view v_leads_tries with (security_invoker = true) as
select row_number() over (order by priority nulls last, lead_score desc nulls last, created_at) as rang,
       lead_id, priority, lead_score, score_reason,
       first_name, last_name, job_title, company_name, stock_index, employees,
       coalesce(subsidiary_country, country) as region, owner_id as responsable,
       email, phone, source, status, data_issues, created_at,
       lead_score is null as a_scorer
from leads
order by rang;

create view v_leads_chauds with (security_invoker = true) as
select row_number() over (order by priority nulls last, lead_score desc nulls last, created_at) as rang,
       row_number() over (partition by coalesce(subsidiary_country, country)
                          order by priority nulls last, lead_score desc nulls last, created_at) as rang_region,
       lead_id, coalesce(subsidiary_country, country) as region, owner_id as responsable,
       priority, lead_score, score_reason,
       first_name, last_name, job_title, company_name, stock_index,
       email, phone, source, status,
       round(extract(epoch from now() - created_at) / 60) as minutes_depuis_arrivee
from leads
where status in ('nouveau', 'contacté', 'qualifié')
order by rang;

create index if not exists leads_priority_idx on leads (priority, lead_score desc);
create index if not exists leads_a_scorer_idx on leads (lead_id) where lead_score is null;

commit;

-- Contrôle
select count(*) as leads, count(*) filter (where lead_score is null) as a_scorer from leads;
