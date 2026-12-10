-- Studio des agents : le SQL exact des vues des KPIs, pour le bouton « Voir la requête » (l'encadrant veut voir la requête).
-- Lu dans le catalogue de Postgres : le texte affiché est toujours celui de la vue en service, jamais une copie.
create view v_requetes_kpis with (security_invoker = true) as
select c.relname::text as vue, pg_get_viewdef(c.oid, true) as requete
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind = 'v'
  and c.relname in ('v_kpi_activation_des_contrats', 'v_kpi_compte_rendu', 'v_kpi_agents_hebdo', 'v_config_publiee', 'v_agents_tableau');
comment on view v_requetes_kpis is 'Le SQL des vues du studio des agents, lu dans le catalogue (pg_get_viewdef).';
revoke all on v_requetes_kpis from anon;
