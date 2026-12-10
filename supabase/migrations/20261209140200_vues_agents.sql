-- Studio des agents : les vues. Toutes en security_invoker : elles suivent la RLS des tables (équipe seulement).
-- Le front ne calcule aucun KPI : il lit ces vues et met en forme.

-- Ce que n8n lit à chaque exécution : la version publiée de l'agent (vide si l'agent n'a jamais été publié).
create view v_config_publiee with (security_invoker = true) as
select a.slug as agent_slug, a.nom_journal, a.statut as statut_agent, v.version_id, v.numero, v.config
from agents a
left join agent_versions v on v.version_id = a.version_publiee_id;
comment on view v_config_publiee is 'Lue par n8n à chaque exécution : si statut_agent n''est pas « actif » ou si version_id est vide, le workflow s''arrête.';

-- Agent 1 : les requêtes testées de la fiche (livrables/agents/agent-1-activation-contrats.md, partie 2), réunies en une ligne.
-- LTV moyenne = moyenne des ltv_3_ans par groupe ; capture = chiffre d'affaires des 12 mois ÷ chiffre d'affaires annuel des contrats, tous groupes.
create view v_kpi_activation_des_contrats with (security_invoker = true) as
with groupes as (select c.id as company_id, coalesce(c.filiale, c.id) as groupe_id from companies c),
contrat as (
  select g.groupe_id, sum(d.amount) as ca_annuel_contrat
  from deals d join groupes g on g.company_id = d.company_id
  where d.stage = 'gagné' group by g.groupe_id),
realise as (
  select g.groupe_id, sum(e.revenue) as ca_12_mois
  from events e join groupes g on g.company_id = e.company_id
  where e.status in ('confirmé', 'livré') and e.event_date >= current_date - 365 group by g.groupe_id),
par_groupe as (
  select ct.groupe_id, coalesce(r.ca_12_mois, 0) as ca_12_mois, coalesce(r.ca_12_mois, 0) * 3 as ltv_3_ans, ct.ca_annuel_contrat
  from contrat ct join companies co on co.id = ct.groupe_id left join realise r on r.groupe_id = ct.groupe_id),
actions as (
  select round(100.0 * count(*) filter (where status in ('validée', 'modifiée puis validée', 'exécutée'))
               / nullif(count(*) filter (where status not in ('à valider', 'erreur')), 0), 1) as pct
  from agent_actions where agent = 'activation des contrats' and created_at >= now() - interval '30 days')
select round(avg(ltv_3_ans)) as ltv_moyenne_3_ans,
       round(100.0 * sum(ca_12_mois) / nullif(sum(ca_annuel_contrat), 0), 1) as taux_capture_pct,
       (select pct from actions) as actions_acceptees_pct_30j,
       count(*)::int as groupes_sous_contrat
from par_groupe;
comment on view v_kpi_activation_des_contrats is 'Agent 1, une ligne : LTV moyenne sur 3 ans (résultat), taux de capture (levier), actions acceptées par le KAM sur 30 jours (qualité).';

-- Agent 4 : les requêtes de la fiche (livrables/agents/agent-4-compte-rendu.md, partie 2), réunies en une ligne.
create view v_kpi_compte_rendu with (security_invoker = true) as
with ouverts as (
  select d.deal_id, coalesce(d.amount, 0) * coalesce(d.probability, 0) as valeur_ponderee,
         not exists (select 1 from activities a where a.deal_id = d.deal_id and a.occurred_at >= now() - interval '45 days') as dormant
  from deals d where d.stage not in ('gagné', 'perdu'))
select round(100.0 * count(*) filter (where dormant) / nullif(count(*), 0), 1) as deals_dormants_pct,
       count(*) filter (where dormant)::int as deals_dormants,
       round(coalesce(sum(valeur_ponderee) filter (where dormant), 0)) as valeur_ponderee_dormante,
       (select round(100.0 * count(*) filter (where next_action_at is not null) / nullif(count(*), 0), 1)
          from activities where type in ('réunion', 'démo', 'appel') and occurred_at >= now() - interval '30 days') as rdv_avec_prochaine_action_pct_30j,
       (select round(100.0 * count(*) filter (where status = 'validée') / nullif(count(*) filter (where status not in ('à valider', 'erreur')), 0), 1)
          from agent_actions where agent = 'compte rendu' and created_at >= now() - interval '30 days') as valides_sans_correction_pct_30j
from ouverts;
comment on view v_kpi_compte_rendu is 'Agent 4, une ligne : part des deals ouverts sans activité depuis 45 jours (résultat), rendez-vous avec prochaine action sur 30 jours (levier), comptes rendus validés sans correction sur 30 jours (qualité).';

-- Les KPIs qu'on peut recalculer semaine par semaine à partir des dates, sur 8 semaines (pas d'historique inventé pour la LTV,
-- la capture et les deals dormants). kpi = nom de la colonne du KPI dans la vue de l'agent. valeur vide = rien à mesurer cette semaine.
create view v_kpi_agents_hebdo with (security_invoker = true) as
with semaines as (
  select generate_series(date_trunc('week', now()) - interval '7 weeks', date_trunc('week', now()), interval '1 week') as debut),
actions as (
  select s.debut, a.agent, a.status
  from semaines s join agent_actions a on a.created_at >= s.debut and a.created_at < s.debut + interval '1 week'),
rdv as (
  select s.debut, x.next_action_at
  from semaines s join activities x on x.occurred_at >= s.debut and x.occurred_at < s.debut + interval '1 week'
  where x.type in ('réunion', 'démo', 'appel'))
select 'activation-des-contrats'::text as agent_slug, 'actions_acceptees_pct_30j'::text as kpi, s.debut::date as semaine,
       (select round(100.0 * count(*) filter (where status in ('validée', 'modifiée puis validée', 'exécutée'))
                     / nullif(count(*) filter (where status not in ('à valider', 'erreur')), 0), 1)
          from actions a where a.debut = s.debut and a.agent = 'activation des contrats') as valeur
from semaines s
union all
select 'compte-rendu', 'valides_sans_correction_pct_30j', s.debut::date,
       (select round(100.0 * count(*) filter (where status = 'validée') / nullif(count(*) filter (where status not in ('à valider', 'erreur')), 0), 1)
          from actions a where a.debut = s.debut and a.agent = 'compte rendu')
from semaines s
union all
select 'compte-rendu', 'rdv_avec_prochaine_action_pct_30j', s.debut::date,
       (select round(100.0 * count(*) filter (where next_action_at is not null) / nullif(count(*), 0), 1) from rdv r where r.debut = s.debut)
from semaines s;
comment on view v_kpi_agents_hebdo is 'Tendance sur 8 semaines des KPIs recalculables à partir des dates. Une semaine commence le lundi.';

-- Une ligne par agent pour la page /agents : version publiée, propositions, dernière exécution, dernier score de tests, KPI résultat.
create view v_agents_tableau with (security_invoker = true) as
select a.slug, a.nom, a.nom_journal, a.famille, a.statut, a.owner_email, o.full_name as owner_nom,
       kr.k ->> 'nom' as kpi_resultat_nom,
       kr.k ->> 'cible' as kpi_resultat_cible,
       kr.k ->> 'unite' as kpi_resultat_unite,
       case a.slug
         when 'activation-des-contrats' then (select k.ltv_moyenne_3_ans from v_kpi_activation_des_contrats k)
         when 'compte-rendu' then (select k.deals_dormants_pct from v_kpi_compte_rendu k)
       end as kpi_resultat_valeur,
       vp.version_id as version_publiee_id, vp.numero as version_publiee_numero, vp.publiee_le, vp.publiee_par,
       p.full_name as publiee_par_nom,
       vb.version_id as brouillon_id, vb.numero as brouillon_numero,
       (select count(*) from agent_actions x where x.agent = a.nom_journal and x.status = 'à valider')::int as propositions_a_valider,
       (select count(*) from agent_actions x where x.agent = a.nom_journal and x.created_at >= now() - interval '7 days')::int as propositions_7j,
       (select max(x.created_at) from agent_actions x where x.agent = a.nom_journal) as derniere_execution,
       dt.numero as dernier_test_version, dt.resultat_tests as dernier_test
from agents a
left join team_members o on o.email = a.owner_email
left join lateral (select k from jsonb_array_elements(a.kpis) k where k ->> 'role' = 'résultat' limit 1) kr on true
left join agent_versions vp on vp.version_id = a.version_publiee_id
left join team_members p on p.email = vp.publiee_par
left join agent_versions vb on vb.agent_slug = a.slug and vb.statut = 'brouillon'
left join lateral (
  select v.numero, v.resultat_tests from agent_versions v
  where v.agent_slug = a.slug and v.resultat_tests is not null
  order by (v.resultat_tests ->> 'lance_le')::timestamptz desc limit 1) dt on true;
comment on view v_agents_tableau is 'Page /agents : une ligne par agent, avec sa version publiée, ses propositions à valider, sa dernière exécution, son dernier score de tests et son KPI résultat.';
