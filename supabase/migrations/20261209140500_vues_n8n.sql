-- Copie de livrables/supabase/13-vues-n8n.sql (sans begin/commit : une migration est déjà une transaction).
-- CRM Naboo V2 : les vues que lisent les workflows n8n des agents 1 et 4 avec le nœud « Supabase ».
-- PROPOSITION du 9 décembre 2026. À appliquer APRÈS 12-tables-agents.sql (la vue de l'agent 1 lit agent_actions).
-- Testé dans une copie locale de la base (fichiers 01 à 12).
--
-- Pourquoi des vues : le nœud Supabase de n8n lit et écrit une table à la fois, sans jointure ni agrégat.
-- Les requêtes complexes vivent donc ici, dans la base. n8n lit chaque vue avec « Get Many Rows » (Return All activé),
-- et filtre si besoin (groupe_id, company_id, jours_sans_activite). Les écritures (agent_actions, activities, deals)
-- passent par « Create a Row » et « Update a Row ».
--
-- Sécurité : vues en security_invoker. Le credential Supabase de n8n utilise la clé service_role, qui contourne la RLS :
-- cette clé reste dans les credentials de n8n, jamais dans le repo, le CRM ou le chat du groupe.


-- Agent 1 : une ligne par groupe sous contrat, exactement dans la forme attendue par calculerFiche()
-- (même requête que livrables/n8n/agent-activation/lire-groupes-sous-contrat.sql).
create or replace view v_agent1_groupes_sous_contrat with (security_invoker = true) as
with groupes as (
  select c.id as company_id, coalesce(c.filiale, c.id) as groupe_id from companies c
),
contrats as (
  select g.groupe_id,
         json_agg(json_build_object('deal_id', d.deal_id, 'type', d.type, 'amount', d.amount,
                                    'countries_covered', d.countries_covered, 'close_date', d.close_date) order by d.close_date) as contrats
  from deals d join groupes g on g.company_id = d.company_id
  where d.stage = 'gagné' and d.type in ('multinational', 'renouvellement')
  group by g.groupe_id
)
select ct.groupe_id,
       m.nom as groupe_nom,
       m.owner_id as kam,
       ct.contrats,
       (select json_agg(json_build_object('company_id', c.id, 'nom', c.nom, 'pays', c.pays, 'est_mere', c.id = ct.groupe_id))
          from companies c where coalesce(c.filiale, c.id) = ct.groupe_id) as entites,
       (select coalesce(json_agg(json_build_object('event_id', e.event_id, 'company_id', e.company_id, 'event_date', e.event_date,
                                                   'venue_country', e.venue_country, 'revenue', e.revenue, 'status', e.status)), '[]')
          from events e join companies c on c.id = e.company_id
         where coalesce(c.filiale, c.id) = ct.groupe_id and e.event_date >= current_date - 540) as evenements,
       (select coalesce(json_agg(json_build_object('contact_id', k.contact_id, 'prenom', k.first_name, 'nom', k.last_name, 'poste', k.job_title,
                                                   'company_id', k.company_id, 'pays', c.pays, 'decideur', k.is_decision_maker, 'email', k.email)), '[]')
          from contacts k join companies c on c.id = k.company_id
         where coalesce(c.filiale, c.id) = ct.groupe_id) as contacts,
       (select coalesce(json_agg(json_build_object('contact_id', (a.details->>'contact_id')::bigint, 'date', a.created_at)), '[]')
          from agent_actions a
         where a.agent = 'activation des contrats' and a.company_id = ct.groupe_id
           and a.status in ('validée', 'modifiée puis validée', 'exécutée')
           and a.details->>'contact_id' is not null
           and a.created_at >= now() - interval '30 days') as relances
from contrats ct
join companies m on m.id = ct.groupe_id;
comment on view v_agent1_groupes_sous_contrat is 'Agent 1 : un groupe sous contrat par ligne (contrats, entités, événements sur 18 mois, contacts, relances des 30 derniers jours). Lue par n8n.';

-- Agent 4 : le contexte d'un compte pour le compte rendu (deal ouvert le plus récent, contacts, trois dernières activités).
-- n8n retrouve d'abord le compte dans companies (Get Many Rows, puis normaliserNom en JavaScript), puis lit cette vue filtrée sur company_id.
create or replace view v_agent4_contexte_compte with (security_invoker = true) as
select c.id as company_id,
       c.nom,
       c.pays,
       c.owner_id,
       (select json_build_object('deal_id', d.deal_id, 'type', d.type, 'stage', d.stage, 'amount', d.amount,
                                 'probability', d.probability, 'countries_covered', d.countries_covered,
                                 'close_date', d.close_date, 'contact_id', d.contact_id)
          from deals d
         where d.company_id = c.id and d.stage not in ('gagné', 'perdu')
         order by d.deal_id desc limit 1) as deal_ouvert,
       (select coalesce(json_agg(json_build_object('contact_id', k.contact_id, 'prenom', k.first_name, 'nom', k.last_name,
                                                   'poste', k.job_title, 'email', k.email, 'decideur', k.is_decision_maker)
                                 order by k.is_decision_maker desc, k.contact_id), '[]')
          from contacts k where k.company_id = c.id) as contacts,
       (select coalesce(json_agg(x order by x.occurred_at desc), '[]')
          from (select a.type, a.occurred_at, a.note, a.done_by, a.next_action_at
                  from activities a where a.company_id = c.id
                 order by a.occurred_at desc limit 3) x) as dernieres_activites
from companies c;
comment on view v_agent4_contexte_compte is 'Agent 4 : deal ouvert le plus récent, contacts et trois dernières activités de chaque compte. Lue par n8n, filtrée sur company_id.';

-- Agent 4 : les deals ouverts et leur dernière activité. n8n filtre jours_sans_activite >= seuil de la config (45 par défaut)
-- pour le rappel de 9 h, et regroupe par responsable (owner_id).
create or replace view v_agent4_deals_ouverts with (security_invoker = true) as
select d.deal_id,
       d.company_id,
       c.nom as compte,
       c.owner_id,
       d.type,
       d.stage,
       d.amount,
       d.probability,
       round(coalesce(d.amount, 0) * coalesce(d.probability, 0)) as valeur_ponderee,
       max(a.occurred_at) as derniere_activite,
       coalesce((current_date - max(a.occurred_at)::date), 9999) as jours_sans_activite
from deals d
join companies c on c.id = d.company_id
left join activities a on a.deal_id = d.deal_id
where d.stage not in ('gagné', 'perdu')
group by d.deal_id, c.nom, c.owner_id;
comment on view v_agent4_deals_ouverts is 'Agent 4 : deals ouverts, valeur pondérée et jours sans activité (9999 = jamais d''activité). Lue par n8n pour le rappel des deals qui dorment.';

-- Aucun accès anonyme ; l'équipe lit à travers la RLS des tables (security_invoker) ; n8n lit avec service_role.
revoke all on v_agent1_groupes_sous_contrat, v_agent4_contexte_compte, v_agent4_deals_ouverts from anon;
grant select on v_agent1_groupes_sous_contrat, v_agent4_contexte_compte, v_agent4_deals_ouverts to authenticated;

