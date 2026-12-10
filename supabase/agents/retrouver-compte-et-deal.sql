-- Agent 4 (compte rendu) : ce que lisent les nœuds « Lire les comptes » et « Lire le contexte du compte ».
-- Les workflows utilisent le nœud Supabase (agents/workflows/noeuds-supabase.md) : ces requêtes sont l'équivalent SQL des deux lectures,
-- pour les tester dans le SQL Editor. La vue v_agent4_contexte_compte vient de supabase/scripts/13-vues-n8n.sql.

-- 1. « Lire les comptes » (Get Many Rows, Return All) : tous les comptes ; retrouverCompte() compare ensuite les noms en JavaScript
--    (sans accents, sans casse, sans « SA », « Inc », « GmbH »), et demande au commercial si plusieurs comptes correspondent.
select id, nom, pays from companies order by nom;

-- 2. « Lire le contexte du compte » (Get Many Rows, limite 1, filtre company_id) : le deal ouvert le plus récent,
--    les contacts (décideurs d'abord) et les trois dernières activités du compte retrouvé. Exemple : Danone (1).
select company_id, nom, pays, owner_id, deal_ouvert, contacts, dernieres_activites
from v_agent4_contexte_compte
where company_id = 1;
