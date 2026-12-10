-- Élargit les statuts du journal agent_actions : ceux de l'agent 3 (à valider, validée, refusée, envoyée)
-- plus ceux du fichier 12 dont les agents 1, 2 et 4 ont besoin (modifiée puis validée, exécutée, erreur).
-- Séparée de tables_agents : c'est la seule instruction qui remplace quelque chose (une contrainte, aucune donnée).
alter table agent_actions drop constraint agent_actions_status_check;
alter table agent_actions add constraint agent_actions_status_check
  check (status in ('à valider', 'validée', 'modifiée puis validée', 'refusée', 'exécutée', 'erreur', 'envoyée'));
