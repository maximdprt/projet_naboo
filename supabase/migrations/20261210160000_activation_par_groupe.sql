-- Agent 1 relié au CRM : la capture et la LTV de chaque groupe sous contrat, pour la fiche compte.
-- Même calcul que v_kpi_activation_des_contrats (livrables/agents/agent-1-activation-contrats.md, partie 2), groupe par groupe.
-- Le front ne calcule rien : il lit cette vue, filtrée sur groupe_id.
create or replace view v_activation_par_groupe with (security_invoker = true) as
with groupes as (select c.id as company_id, coalesce(c.filiale, c.id) as groupe_id from companies c),
contrat as (
  select g.groupe_id, sum(d.amount) as ca_annuel_contrat, max(d.close_date) as date_signature
  from deals d join groupes g on g.company_id = d.company_id
  where d.stage = 'gagné' group by g.groupe_id),
-- Les pays couverts à part : découper countries_covered dans « contrat » multiplierait les montants par le nombre de pays.
pays as (
  select g.groupe_id, string_agg(distinct p, ', ' order by p) as pays_couverts
  from deals d join groupes g on g.company_id = d.company_id
  cross join lateral regexp_split_to_table(upper(coalesce(d.countries_covered, '')), '[\s,;/]+') as p
  where d.stage = 'gagné' and p <> '' group by g.groupe_id),
realise as (
  select g.groupe_id, sum(e.revenue) as ca_12_mois
  from events e join groupes g on g.company_id = e.company_id
  where e.status in ('confirmé', 'livré') and e.event_date >= current_date - 365 group by g.groupe_id)
select ct.groupe_id,
       co.nom as groupe,
       co.owner_id as kam,
       pa.pays_couverts,
       ct.date_signature,
       round(ct.ca_annuel_contrat) as ca_annuel_contrat,
       round(coalesce(r.ca_12_mois, 0)) as ca_12_mois,
       round(coalesce(r.ca_12_mois, 0) * 3) as ltv_3_ans,
       round(100.0 * coalesce(r.ca_12_mois, 0) / nullif(ct.ca_annuel_contrat, 0), 1) as taux_capture_pct
from contrat ct join companies co on co.id = ct.groupe_id left join realise r on r.groupe_id = ct.groupe_id
left join pays pa on pa.groupe_id = ct.groupe_id;
comment on view v_activation_par_groupe is 'Agent 1 : capture des budgets et LTV sur 3 ans de chaque groupe sous contrat (fiche compte du CRM).';
revoke all on v_activation_par_groupe from anon;

-- Le bouton « Voir la requête » montre aussi cette vue et celle des deals ouverts de l'agent 4.
create or replace view v_requetes_kpis with (security_invoker = true) as
select c.relname::text as vue, pg_get_viewdef(c.oid, true) as requete
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind = 'v'
  and c.relname in ('v_kpi_activation_des_contrats', 'v_kpi_compte_rendu', 'v_kpi_agents_hebdo', 'v_config_publiee', 'v_agents_tableau',
                    'v_activation_par_groupe', 'v_agent4_deals_ouverts');
revoke all on v_requetes_kpis from anon;
