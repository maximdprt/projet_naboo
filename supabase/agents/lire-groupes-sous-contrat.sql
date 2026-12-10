-- Agent 1 (activation des contrats) : la requête du nœud « Lire les groupes sous contrat ».
-- Une ligne par groupe sous contrat (société mère et filiales), avec ses contrats, entités, événements, contacts et relances récentes.
-- Le résultat a exactement la forme attendue par calculerFiche() dans activation-contrats.js.
-- Quand la table pilote_agents existe (démonstration du pilote), décommente le filtre pour ne traiter que les groupes « traités ».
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
join companies m on m.id = ct.groupe_id
-- where exists (select 1 from pilote_agents p where p.agent = 'activation des contrats' and p.company_id = ct.groupe_id and p.groupe = 'traité')
order by ct.groupe_id;
