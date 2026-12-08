# Naboo CRM

La tour de contrôle de l'équipe commerciale de Naboo : quel groupe signer en contrat multinational, dans quels pays, et qui décide.
Next.js 16 (App Router), Supabase (`@supabase/ssr`), Tailwind CSS 4. Direction artistique : [DESIGN.md](DESIGN.md).

## Installation

```bash
cd crm
npm install
cp .env.example .env.local   # puis remplir les deux valeurs
npm run dev                  # http://localhost:3000 (ou -- -p 3100 si le port est pris)
```

## Variables d'environnement

| Nom | Contenu |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | URL du projet Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | clé publique (anon ou publishable) |

La clé `service_role` n'est jamais utilisée. Toutes les requêtes passent par le client serveur authentifié par la session de l'utilisateur ; les droits viennent des policies `authenticated` (`supabase/migrations/`).

## Connexion

Lien magique par email, sur invitation : un utilisateur doit exister dans Supabase Auth (Authentication, Users, Invite user). Dans Authentication, URL Configuration, ajouter l'adresse du CRM aux Redirect URLs (ex. `http://localhost:3000/**`).

## Pages

| Page | Question à laquelle elle répond |
| --- | --- |
| `/` Cette semaine | Qui j'appelle cette semaine, et combien on signe d'ici le 31 décembre ? |
| `/comptes` Comptes | Quel groupe signer en contrat multinational, et dans quels pays reste-t-il des filiales à ouvrir ? |
| `/comptes/[id]` Fiche compte | Qui décide, où en sont les contrats, et ce compte réserve-t-il encore ? |
| `/pipeline` Pipeline | Où en est chaque deal, et lesquels n'avancent plus ? |
| `/leads` Leads | Qui attend une réponse, et répond-on en moins d'une heure ? |
| `/evenements` Événements | Combien nos clients réservent-ils, et combien Naboo gagne-t-il ? |

## Vérifier

```bash
npm run build && npm run lint && npx tsc --noEmit
```

Types de la base : `src/lib/database.types.ts`, générés depuis Supabase (ne pas modifier à la main).
