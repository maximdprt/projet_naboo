# Naboo CRM

La tour de contrôle de l'équipe commerciale de Naboo : quel groupe signer en contrat multinational, dans quels pays, et qui décide. C'est l'outil du pari : passer de 17 millions d'euros de chiffre d'affaires (2025) à 170 millions d'euros en 2027.
Next.js 16 (App Router), Supabase (`@supabase/ssr`), Tailwind CSS 4. Direction artistique aux couleurs de naboo.app : [DESIGN.md](DESIGN.md).

## Installation

```bash
cd crm
npm install
# créer .env.local avec les variables ci-dessous
npm run dev                  # http://localhost:3100
```

## Variables d'environnement

| Nom | Contenu |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | URL du projet Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | clé publique (anon ou publishable) |
| `CRM_DEV_EMAIL` | facultatif, mode dev : compte connecté automatiquement (variable serveur) |
| `CRM_DEV_PASSWORD` | facultatif, mot de passe de ce compte (variable serveur) |

La clé `service_role` n'est jamais utilisée. Toutes les lectures et écritures passent par le client serveur authentifié par la session de l'utilisateur. Le client navigateur (`src/lib/supabase/browser.ts`) sert uniquement au temps réel.

## Accès : réservé à l'équipe

Les droits viennent de la base (RLS, fonction `public.is_team_member()`) : seuls les emails actifs de la table `team_members` lisent et écrivent. Un compte connecté mais hors équipe voit l'écran « Accès en attente » et aucune donnée.

Pour ajouter un membre, dans Supabase (SQL Editor) :

```sql
insert into team_members (email, full_name, role) values ('prenom.nom@naboo.app', 'Prénom Nom', 'KAM');
-- role parmi : admin, KAM, commercial, opérations, direction
```

La migration `supabase/migrations/20261208120000_policies_authenticated.sql` est remplacée par les policies d'équipe : ne pas la rejouer.

## Connexion

Lien magique par email, sur invitation : un utilisateur doit exister dans Supabase Auth (Authentication, Users, Invite user) **et** dans `team_members`. Dans Authentication, URL Configuration, ajouter l'adresse du CRM aux Redirect URLs (ex. `http://localhost:3100/**`).

## Temps réel

`<EnDirect tables={[...]} />` s'abonne aux changements Postgres et rafraîchit la page (regroupement de 600 ms). Branché sur l'accueil, `/leads`, `/pipeline` et `/comptes/[id]`. Le score des leads est recalculé par la base (triggers) : le CRM ne calcule jamais un score.

## Pages

| Page | Question à laquelle elle répond |
| --- | --- |
| `/` Cette semaine | Qui j'appelle cette semaine, et combien on signe d'ici le 31 décembre ? |
| `/objectif` Objectif 2027 | Où en est-on du ×10, et d'où viendra la suite ? |
| `/relances` Relances | Qui relancer aujourd'hui, et combien d'argent est en jeu ? |
| `/pays` Pays | Combien chaque pays rapporte-t-il, et où ouvrir ensuite ? |
| `/comptes` Comptes | Quel groupe signer en contrat multinational, et dans quels pays ? (vue `?vue=carte` : la carte des pays à ouvrir) |
| `/comptes/[id]` Fiche compte | Où en est le plan multinational du groupe, qui décide, et ce compte réserve-t-il encore ? |
| `/contacts` Contacts | Qui décide, dans quel groupe et dans quel pays ? |
| `/pipeline` Pipeline | Où en est chaque deal, et lesquels n'avancent plus ? |
| `/leads` Leads | Qui appeler maintenant, et qui laisser de côté ? (quadrant fit × intent, détail du score) |
| `/evenements` Événements | Combien nos clients réservent-ils, et combien Naboo gagne-t-il ? |
| `/reglages/scoring` Réglages du scoring | Combien de points vaut chaque poste, chaque source et chaque secteur ? |

## Vérifier

```bash
npm run build && npm run lint && npx tsc --noEmit
```

Types de la base : `src/lib/database.types.ts`, générés depuis Supabase (ne pas modifier à la main).
