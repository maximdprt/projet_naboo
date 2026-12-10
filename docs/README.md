# Livrables du groupe Naboo

Ce que le repo doit contenir **vendredi 11 décembre à 9 h** (récap du lundi), et où le trouver.
Le contexte partagé (faits, hypothèses, CRM, agents, pitch) est dans le skill : `.claude/skills/naboo/`.

| Élément demandé | Fichier | État |
|---|---|---|
| Le contexte partagé | `.claude/skills/naboo/SKILL.md` | prêt |
| Le schéma du CRM | `schema.sql` (racine du repo) : le schéma réel de Supabase, extrait le 10 décembre ; le modèle de départ du skill reste dans `.claude/skills/naboo/assets/schema.sql` | prêt, rejoué sans erreur sur Postgres 16 |
| Le CRM construit par le groupe (Miro, puis Google Sheet, puis Supabase) | `supabase/scripts/README.md` | appliqué dans Supabase le 8 décembre |
| Le système de scoring des leads (fit × intent) | `docs/scoring-leads.md` | retenu le 8 décembre |
| Le workflow n8n de scoring : guide et code testé | `agents/scoring/README.md`, `agents/scoring/scoring-leads.js` | en service : 105 leads notés le 10 décembre |
| Une page par agent et par workflow : problème, métrique, données, preuve, owner, bénéficiaires | `agents/fiches-une-page.md` | owners à remplir |
| Les quatre agents : fiches complètes (KPIs, prompts, outils, workflows, tests) | `agents/README.md` | proposition à discuter |
| Agent 1 : code testé, cas de test, guide n8n, prompt de construction | `agents/activation/README.md` | construit dans n8n ; version 1 publiée le 10 décembre (10 sur 10) |
| Agent 4 : code testé, cas de test, guide n8n | `agents/compte-rendu/README.md` | construit dans n8n ; version 1 publiée le 10 décembre (9 sur 10) |
| Les workflows n8n exportés des agents 1 et 4 | `agents/workflows/` (générés par `agents/scripts/construire-workflows.mjs`) | importés, déclencheurs actifs |
| Le workflow n8n exporté de l'agent 2 | `agents/workflows/agent-2-conquete-Naboo.json` (construit dans n8n), schéma `agents/workflows/agent-2-conquete.svg` | dans le repo le 10 décembre ; trois corrections avant la mise en service, pas encore testé |
| Les workflows des agents 1 et 4 avec le nœud Supabase : vues SQL et correspondance nœud par nœud | `agents/workflows/noeuds-supabase.md`, `supabase/scripts/13-vues-n8n.sql` | appliquées dans Supabase |
| Les briefs signés | `docs/briefs-signes.md` | à signer |
| Les prompts | `agents/prompts/agent-activation-v1.md`, `agents/prompts/agent-compte-rendu-v1.md` (versions publiées), `agents/prompts/agent-conquete-v1.md`, `agents/prompts/agent-ops.md`, `agents/prompts/agent-revenue.md` | agents 1, 3 et 4 prêts ; agent 2 : prompts du workflow construit, pas encore testés |
| Les jeux de test | `agents/activation/cas-de-test.json`, `agents/compte-rendu/cas-de-test.json`, `tests/agents/agent-revenue.md`, `tests/agents/agent-ops.md` | écrits avant le build |
| La fiche d'évaluation | `docs/fiche-evaluation.md` | agents 1 et 4 mesurés le 10 décembre ; agents 2 et 3 à mesurer |
| Les réponses aux 3 questions de jeudi | `docs/reponses-jeudi.md` | remplies le 10 décembre |
| Le registre des agents (niveau 3 du Demo Day) | `docs/registre-agents.md` | responsables remplis |
| Les réponses aux questions du CEO, jour par jour | `docs/checkpoints.md` | lundi et mardi prêts |

## Les règles de la semaine

1. Pas de build sans brief signé.
2. Chaque agent a un responsable, une métrique et un jeu de test de 10 cas, écrit avant le build.
3. Une surprise par jour : le système l'encaisse en direct.

**Aucune clé API dans ce repo.** Les clés Gemini, Mistral, Supabase et Slack vivent dans les credentials de n8n.
Une clé collée par erreur : on la supprime, on en crée une nouvelle.

## Les deux agents livrés

| Agent | Brief | Moteur | Test automatique |
|---|---|---|---|
| Agent revenue : speed to lead et routage | 1 | n8n + Gemini ou Mistral | `python3 .claude/skills/naboo/scripts/lead_router.py test` |
| Agent ops : réclamations client 24 heures sur 24 | 8 | n8n + Gemini ou Mistral | `python3 .claude/skills/naboo/scripts/ops_guard.py test` |

Claude est notre assistant de travail dans le repo. Ce n'est pas le moteur des agents livrés.
