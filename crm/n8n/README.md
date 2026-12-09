# Workflows n8n des agents 1 et 4

Ces fichiers sont **générés** par `crm/scripts/agents/construire-workflows.mjs` depuis le code des agents
(`livrables/n8n/agent-activation/activation-contrats.js`, `livrables/n8n/agent-compte-rendu/compte-rendu.js`).
On ne modifie jamais le code dans n8n à la main : on modifie le `.js`, on relance le script, on met à jour le workflow.

```bash
cd crm
node scripts/agents/construire-workflows.mjs        # régénère les JSON
node --test scripts/agents/*.test.mjs               # vérifie : JSON valides, nœuds reliés, aucun secret, entrée test sans écriture
```

Les workflows parlent à Supabase avec le **nœud Supabase** (décision du groupe, `livrables/n8n/noeuds-supabase.md`) :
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
