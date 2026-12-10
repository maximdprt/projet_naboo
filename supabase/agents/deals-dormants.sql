-- Agent 4 (compte rendu) : ce que lit le nœud « Lire les deals ouverts » du rappel de 9 h (jours ouvrés).
-- Équivalent SQL de la lecture Supabase (Get Many Rows, Return All, filtre jours_sans_activite >= seuil de la config, 45 par défaut).
-- La vue v_agent4_deals_ouverts vient de livrables/supabase/13-vues-n8n.sql. 9999 jours = aucune activité.
-- messageDealsDormants() regroupe ensuite par responsable (owner_id) et trie par valeur pondérée.
select deal_id, compte, owner_id, stage, valeur_ponderee, derniere_activite, jours_sans_activite
from v_agent4_deals_ouverts
where jours_sans_activite >= 45
order by owner_id, valeur_ponderee desc;
