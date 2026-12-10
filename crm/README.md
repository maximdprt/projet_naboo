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
| `N8N_URL_TEST_ACTIVATION` | studio des agents : URL du webhook de test du workflow de l'agent 1 (variable serveur) |
| `N8N_URL_TEST_COMPTE_RENDU` | studio des agents : URL du webhook de test du workflow de l'agent 4 (variable serveur) |
| `N8N_SECRET_TEST` | studio des agents : secret envoyé dans l'en-tête `x-naboo-secret` (variable serveur, le même que le credential « Secret du studio » de n8n) |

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

`<EnDirect tables={[...]} />` s'abonne aux changements Postgres et rafraîchit la page (regroupement de 600 ms). Branché sur l'accueil, `/leads`, `/pipeline` et `/comptes/[id]`. Le score des leads est calculé par le workflow n8n de scoring (fichier 11) : le CRM ne calcule jamais un score. Le studio des agents s'abonne à `agent_actions`.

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
| `/agents` Agents | Que font nos agents, et lequel attend une décision ? |
| `/agents/[slug]` Studio d'un agent | Que fait cet agent, comment le régler, le tester et le publier, et ses KPIs bougent-ils ? |
| `/reglages/scoring` Réglages du scoring | Combien de points vaut chaque poste, chaque source et chaque secteur ? |

## Le studio des agents (`/agents`)

Le moteur des agents est **n8n avec Gemini**. Le CRM ne contient aucune clé Gemini et n'appelle jamais Gemini : il lit et écrit la configuration des agents dans Supabase, versionnée, et parle à n8n par un webhook de test (Server Action, côté serveur seulement).

- **À quoi il sert.** L'owner d'un agent voit et modifie l'intérieur de son agent : modèle, température, prompt système, actions ou étapes actives, connaissances (chargées seulement quand la situation le demande), outils, garde-fous, déclencheurs. Il l'essaie, le teste sur ses 10 cas, le publie, compare deux versions, lit son journal en temps réel et tient sa fiche d'une page (format de l'encadrant, imprimable sur une page A4).
- **Les trois KPIs** de chaque agent (résultat, levier, qualité) sont lus dans des vues (`v_kpi_activation_des_contrats`, `v_kpi_compte_rendu`, `v_kpi_agents_hebdo`), avec le SQL exact de la vue (« Voir la requête », vue `v_requetes_kpis`). Une valeur absente faute de données s'affiche « À mesurer ».
- **Qui modifie.** Toute l'équipe voit le studio. Seuls l'owner de l'agent et les admins modifient (fonction `peut_modifier_agent`, RLS). Rien ne se supprime : on désactive un cas, on met un agent en pause, on remplace une version par une nouvelle.

### Publier une version

1. Onglet Construire : modifier les réglages, écrire en une phrase ce qui change, « Enregistrer le brouillon ».
2. « Lancer les 10 tests » : chaque cas passe par l'entrée test de n8n (vrai appel à Gemini, rien n'est envoyé ni écrit), deux cas à la fois.
3. « Publier la version » s'active à 9 sur 10, sans échec sur un cas critique. La base le vérifie elle-même (`publier_version`), et n8n exécute la nouvelle version à son prochain passage (`v_config_publiee`). Chaque ligne de `agent_actions` porte le `version_id` exécuté.

### Ce qui est verrouillé, et pourquoi

| Verrou | Pourquoi |
| --- | --- |
| Validation humaine dans Slack | Aucun email et aucune écriture dans le CRM sans le oui d'un humain |
| Vérification par le code | Chiffres présents dans la fiche, contact connu, pays couvert, ordre des étapes du pipeline |
| Liste de base des mots interdits | On peut en ajouter, jamais en retirer : protège contre les promesses de prix |
| Actions `alerter_kam` et `rien` (agent 1) | Ce sont les sorties de secours de l'agent |
| Valeurs des enums, étapes du pipeline, schéma de sortie | Le code de n8n en dépend : on désactive une valeur, on n'en invente pas |
| Gmail en brouillon seulement (agent 4) | L'agent compte rendu n'envoie jamais d'email |
| Bornes (température de 0 à 0,7, délais, longueur des emails) | Refusées par le studio (`src/lib/agents/config.ts`), ramenées dans les bornes par n8n |

### Les fichiers

Chemins depuis la racine du dépôt (ce dossier `crm/` ne contient que le front-end) :

- Code des agents : `agents/activation/`, `agents/compte-rendu/`.
- Workflows n8n générés depuis ce code : `agents/workflows/` et son README (credentials, URLs de test). Générateur : `agents/scripts/construire-workflows.mjs`.
- Migrations du studio : `supabase/migrations/20261209140000` à `20261209150000` ; seed généré par `agents/scripts/generer-seed.mjs`.

## Vérifier

```bash
npm run build && npm run lint && npx tsc --noEmit
cd ..   # puis, depuis la racine du dépôt :
node --test agents/scripts/*.test.mjs                                  # seed et workflows à jour avec le code des agents
node --test agents/activation/*.test.js agents/compte-rendu/*.test.js
```

Types de la base : `src/lib/database.types.ts`, générés depuis Supabase (ne pas modifier à la main).
