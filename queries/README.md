# Les requêtes enregistrées

Les requêtes du CRM sont des vues Supabase. Leur code est dans `schema.sql` (racine du repo) ; elles ont d'abord été écrites dans `supabase/scripts/03-leads-events-requetes.sql`.

| Question | Vue |
|---|---|
| Qui j'appelle cette semaine ? | `v_qui_jappelle_cette_semaine` |
| Combien on signe d'ici le 31 décembre ? (montant brut et pondéré par la probabilité de l'étape) | `v_combien_on_signe_31_decembre` |
| Quels leads appeler, dans quel ordre ? | `v_leads_tries`, `v_leads_chauds` |
| Quelle part des budgets signés devient des réservations ? (agent 1) | `v_kpi_activation_des_contrats`, `v_activation_par_groupe` |
| Combien de deals dorment ? (agent 4) | `v_kpi_compte_rendu`, `v_agent4_deals_ouverts` |
| Les réclamations sont-elles traitées à temps ? (agent 3) | `v_support_kpi`, `v_support_a_traiter` |
| Les agents, semaine par semaine | `v_kpi_agents_hebdo`, `v_agents_tableau` |

Lancer une requête : Supabase, SQL Editor, `select * from v_combien_on_signe_31_decembre;`.
