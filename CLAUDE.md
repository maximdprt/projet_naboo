# Instructions pour Claude dans ce dépôt

- Ce dépôt sert au projet Naboo (cours CRM for Revenue). Pour toute tâche, utilise le skill `naboo` (`.claude/skills/naboo/SKILL.md`).
- Reprends ses hypothèses et ses chiffres tels quels : commission de 15 % (10 % prestataire + 5 % client), croissance du chiffre d'affaires comme métrique.
- Avant de construire une table, une vue, un agent ou une slide, pars du one-page brief correspondant (`references/briefs/one-page-briefs.md`).
- Rangement : `crm/` (front-end), `supabase/` (tout le SQL ; `schema.sql` reste à la racine), `agents/` (fiches, code, prompts, workflows n8n), `tests/`, `docs/` (livrables écrits de vendredi 9 h). Le moteur des agents livrés est Gemini ou Mistral dans n8n ; Claude reste l'assistant du repo.
- Jamais de clé API dans le repo.
- Réponds en français, avec des phrases courtes et des montants en toutes lettres.
- Si tu changes un chiffre ou une hypothèse, change-le à sa place d'origine dans le skill et ajoute une ligne dans `CHANGELOG.md`.
