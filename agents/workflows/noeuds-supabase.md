# Workflows des agents 1 et 4 : nœuds Supabase à la place des nœuds Postgres

Version du 9 décembre 2026. Décision du groupe : les workflows n8n parlent à Supabase avec le nœud « Supabase », pas avec le nœud « Postgres ».

## Le principe

- Le nœud Supabase lit ou écrit **une table à la fois**, sans jointure ni agrégat.
- Les lectures complexes (un groupe avec ses contrats, ses événements et ses contacts ; le contexte d'un compte ; les deals qui dorment) sont donc écrites **dans la base, sous forme de vues** : `livrables/supabase/13-vues-n8n.sql`.
- n8n lit une vue comme une table : opération « Get Many Rows ».
- Les écritures restent simples : « Create a Row » et « Update a Row » sur `agent_actions`, `activities` et `deals`.

**Ordre d'application dans Supabase :** `12-tables-agents.sql`, puis `13-vues-n8n.sql`. La vue `v_config_publiee` vient de la migration du studio (`livrables/prompts/cursor-agents-1-4-studio.md`, partie 5.3).

## Le credential « Supabase Naboo (API) »

- **Host :** `https://xyvffpguoavvhbwwubem.supabase.co`.
- **Service Role Secret :** la clé secrète du projet (Supabase, Project Settings, API Keys).
- Cette clé contourne la RLS : elle reste dans les credentials de n8n. Jamais dans le repo, le CRM, une capture ou le chat du groupe.

## Trois réglages à ne pas oublier

1. **« Return All » activé** sur chaque « Get Many Rows » qui lit une liste : sans ça, n8n s'arrête à 50 lignes.
2. **Écritures en « Auto-Map Input Data to Columns ».** Le nœud Code qui précède prépare exactement la ligne à écrire (`ligneJournal()`, `ligneActivite()`). La colonne `details` (jsonb) part ainsi comme un objet, pas comme du texte.
3. **Si une vue n'apparaît pas dans la liste des tables**, choisis « By Name » et tape son nom.

## Agent 1 : activation des contrats

| Nœud du workflow | Opération Supabase | Table ou vue | Filtre ou valeurs |
|---|---|---|---|
| Lire la version publiée | Get Many Rows (limite 1) | `v_config_publiee` | `agent_slug` = `activation-des-contrats` |
| Lire les groupes sous contrat | Get Many Rows (Return All) | `v_agent1_groupes_sous_contrat` | aucun (le nœud « Garder les groupes du déclencheur » filtre ensuite) |
| Journaliser « rien » | Create a Row (auto-map) | `agent_actions` | `action` = `rien`, `status` = `exécutée`, `requires_human_yes` = faux |
| Journaliser la proposition | Create a Row (auto-map) | `agent_actions` | `status` = `à valider` ; la ligne créée renvoie `action_id` |
| Écrire l'activité | Create a Row (auto-map) | `activities` | type `email`, `next_action_at` dans 14 jours |
| Mettre à jour le journal | Update a Row | `agent_actions` | filtre `action_id` = celui de « Journaliser la proposition » ; `status`, `decided_by`, `decided_at` |
| Lire le groupe (entrée test) | Get Many Rows | `v_agent1_groupes_sous_contrat` | `groupe_id` = celui envoyé par le studio |

Vérifié sur notre copie de la base : la vue renvoie le groupe Alphabet (Google) et `calculerFiche()` le lit sans changement (statut « à risque », capture 2,7 %, pays couverts sans événement DE, FR, GB, IE).

## Agent 4 : compte rendu et mise à jour du CRM

| Nœud du workflow | Opération Supabase | Table ou vue | Filtre ou valeurs |
|---|---|---|---|
| Lire la version publiée | Get Many Rows (limite 1) | `v_config_publiee` | `agent_slug` = `compte-rendu` |
| Lire les comptes | Get Many Rows (Return All) | `companies` | aucun ; puis `retrouverCompte()` dans un nœud Code (accents, casse, « SA », « Inc ») |
| Lire le contexte du compte | Get Many Rows (limite 1) | `v_agent4_contexte_compte` | `company_id` = le compte trouvé |
| Journaliser la proposition | Create a Row (auto-map) | `agent_actions` | `agent` = `compte rendu`, `status` = `à valider` |
| Écrire l'activité | Create a Row (auto-map) | `activities` | la ligne de `ligneActivite()` |
| Mettre à jour l'étape du deal | Update a Row | `deals` | filtre `deal_id` ; `stage`, seulement si le commercial a gardé le changement |
| Mettre à jour le journal | Update a Row | `agent_actions` | filtre `action_id` |
| Deals qui dorment (9 h) | Get Many Rows (Return All) | `v_agent4_deals_ouverts` | `jours_sans_activite` supérieur ou égal au seuil de la config (45 par défaut) |

Vérifié sur notre copie de la base : 5 deals ouverts, dont 1 sans aucune activité (L'Oréal, 105 000 € pondérés).

## Le message à envoyer à Cursor

```text
Changement de décision : les workflows n8n des agents 1 et 4 utilisent le nœud « Supabase » (n8n-nodes-base.supabase), plus le nœud « Postgres ».
1. Lis livrables/n8n/noeuds-supabase.md et livrables/supabase/13-vues-n8n.sql.
2. Ajoute une migration crm/supabase/migrations/<horodatage>_vues_n8n.sql identique à 13-vues-n8n.sql. Montre-la-moi avant de l'appliquer.
3. Dans crm/scripts/agents/construire-workflows.mjs, remplace chaque nœud Postgres par le nœud Supabase indiqué dans les deux tableaux du fichier (opération, table ou vue, filtre). Credential unique : « Supabase Naboo (API) ». Return All sur les listes ; écritures en auto-map, préparées par les nœuds Code.
4. Supprime les requêtes SQL des nœuds : plus aucun SQL dans les workflows, tout est dans les vues.
5. Mets à jour le test du générateur : aucun nœud n8n-nodes-base.postgres ; l'entrée « test » n'a toujours aucun nœud d'écriture (pas de Create ni d'Update), ni Slack, ni Gmail.
6. Mets à jour crm/n8n/README.md (credential Supabase, plus de credential Postgres), régénère les deux JSON, lance les tests. Stop : montre-moi le résultat.
```
