# Workflows n8n des agents

Agents 1 et 4 : parties 1 à 5. Agent 2 : partie 6.

Les workflows des agents 1 et 4 sont **générés** par `agents/scripts/construire-workflows.mjs` depuis le code des agents
(`agents/activation/activation-contrats.js`, `agents/compte-rendu/compte-rendu.js`).
On ne modifie jamais le code dans n8n à la main : on modifie le `.js`, on relance le script, on met à jour le workflow.

```bash
# depuis la racine du dépôt
node agents/scripts/construire-workflows.mjs        # régénère les JSON
node --test agents/scripts/*.test.mjs               # vérifie : JSON valides, nœuds reliés, aucun secret, entrée test sans écriture
```

Les workflows parlent à Supabase avec le **nœud Supabase** (décision du groupe, `agents/workflows/noeuds-supabase.md`) :
une table ou une vue à la fois, aucun SQL dans n8n. Les lectures complexes sont des vues
(`v_config_publiee`, `v_agent1_groupes_sous_contrat`, `v_agent4_contexte_compte`, `v_agent4_deals_ouverts`).

## 1. Importer

Dans n8n (auto-hébergé, version 2.47) : **Create workflow**, menu **⋯**, **Import from File**, puis le fichier JSON.
Le workflow de l'agent 1 est déjà créé dans notre n8n local : « Naboo : agent 1, activation des contrats ».

## 2. Les credentials à créer (par leur nom, aucune valeur dans le dépôt)

| Credential | Type n8n | Valeur |
|---|---|---|
| Supabase Naboo (API) | Supabase API | Host `https://xyvffpguoavvhbwwubem.supabase.co` et la clé `service_role` (Supabase, Project Settings, API Keys). Elle contourne la RLS : elle reste dans n8n . Dans notre n8n local : « Supabase account », créé le 9 décembre et branché sur les 20 nœuds Supabase des deux workflows |
| Gemini (Header Auth) | Header Auth | Nom `x-goog-api-key`, valeur : la clé de Google AI Studio |
| Slack Naboo | Slack API | Une app Slack avec les droits d'écriture et d'interaction ; canal `#agents-naboo` |
| Gmail Naboo | Gmail OAuth2 | Une adresse de test (dans notre n8n local : « Gmail account », déjà branché) |
| Secret du studio (Header Auth) | Header Auth | Nom `x-naboo-secret`, valeur : un secret long que tu choisis (le même que `N8N_SECRET_TEST`) |

Ouvre chaque nœud qui affiche une alerte de credential et choisis le credential par son nom.

## 3. Les deux URLs de test

1. Publie le workflow (bouton **Publish**) : l'entrée « test » ne répond qu'une fois le workflow actif.
2. Ouvre le nœud « Webhook de test (studio) » : copie la **Production URL**.
   Agent 1 : `http://localhost:5678/webhook/naboo-test-activation`. Agent 4 : `http://localhost:5678/webhook/naboo-test-compte-rendu`.
3. Dans `crm/.env.local` (jamais dans le dépôt, jamais de préfixe `NEXT_PUBLIC_`) :

```bash
N8N_URL_TEST_ACTIVATION=http://localhost:5678/webhook/naboo-test-activation
N8N_URL_TEST_COMPTE_RENDU=http://localhost:5678/webhook/naboo-test-compte-rendu
N8N_SECRET_TEST=le-meme-secret-que-dans-n8n
```

4. Redémarre `npm run dev`. Dans le studio, onglet Construire, « Essayer avec le brouillon » doit afficher la chronologie des étapes.

## 4. Les deux entrées de chaque workflow

**Production** (en haut du canevas) :
- un déclencheur toutes les 15 minutes (agent 1) ou 5 minutes (agent 4), plus le formulaire de l'agent 4 ;
- « Lire la version publiée » (`v_config_publiee`) : si l'agent n'est pas `actif` ou n'a pas de version publiée, le nœud « Horloge » ne renvoie rien et le workflow s'arrête ;
- « Horloge » décide, d'après les déclencheurs de la config, s'il faut tourner maintenant (heure de Paris). On change les horaires depuis le studio, sans toucher à n8n ;
- chaque proposition est écrite dans `agent_actions` avec `details.version_id`, la sortie complète et la vérification ;
- erreur de Gemini ou de vérification : statut `erreur` et message Slack à l'owner.

**Test** (en bas) : un webhook `POST` protégé par l'en-tête `x-naboo-secret`. Corps : `{ "config": {…}, "entree": {…}, "attendu": {…} | null }`.
Il lit (au besoin, en lecture seule), calcule, appelle Gemini avec la config reçue, vérifie, compare à l'attendu.
**Il n'envoie rien et n'écrit rien** : aucun nœud Slack, Gmail, Create ou Update n'est atteignable depuis cette entrée (le test du générateur le vérifie).
Réponse : `{ etapes, prompt_envoye, sortie, verification, comparaison, latence_ms, jetons, avertissements_config }`. La clé Gemini n'y figure jamais.

## 5. Vérifier que la production lit bien la version publiée

1. Dans le studio, publie une version (après 9 sur 10 aux tests).
2. Dans n8n, lance le workflow à la main (**Execute workflow**) : « Lire la version publiée » doit renvoyer ce `version_id`.
3. Dans Supabase : `select action_id, details->>'version_id' from agent_actions order by created_at desc limit 5;`.

## 6. L'agent 2 : construit dans n8n, exporté tel quel

`agent-2-conquete-Naboo.json` n'est **pas généré** : il est construit dans l'éditeur de n8n, puis exporté. Pour le modifier, on le change dans n8n et on le réexporte ici.
Le 10 décembre au soir, `agents/scripts/corriger_agent2.py` y a ajouté le filtre des leads entrants, les cas 9 et 10 et le journal `agent_actions` (le script est relançable sur un nouvel export).
Après chaque export ou correction : `node --test agents/scripts/agent2-conquete.test.mjs`.
Schéma nœud par nœud : `agent-2-conquete.svg`, redessiné après chaque export :

```bash
python3 agents/scripts/dessiner_workflow.py agents/workflows/agent-2-conquete-Naboo.json agents/workflows/agent-2-conquete.svg "Agent 2 : conquête internationale (veille et leads entrants)"
```

Ce qui change par rapport aux agents 1 et 4 :
- pas de studio : ni `v_config_publiee`, ni horloge, ni webhook de test ; les prompts sont dans les nœuds (copie : `agents/prompts/agent-conquete-v1.md`) ;
- le modèle passe par les nœuds IA de n8n (Basic LLM Chain, avec un analyseur de sortie structurée), avec Claude ; la règle du dépôt demande Gemini ou Mistral, c'est à trancher ;
- les actualités viennent du flux RSS public de Google News : aucune clé.

Credentials, par leur nom :

| Credential | Type n8n | Nœuds |
|---|---|---|
| Supabase account | Supabase API | Lire les cibles, lire les leads, créer le lead, enregistrer la première réponse, lire les P1 sans appel, les trois nœuds « Journaliser » |
| Anthropic account | Anthropic API | Claude (classement), Claude (rédaction) |
| Slack account | Slack API | Les deux messages, canal `#conquete` |
| Gmail account | Gmail OAuth2 | Accusé de réception, brouillon personnalisé |

Avant d'activer la branche « leads entrants », lis la partie 8 de `agents/agent-2-conquete-internationale.md` : un nœud cité mais absent, le filtre des leads et l'adresse de test de l'accusé de réception.
