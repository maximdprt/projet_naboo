# Prompt Cursor : construire les agents 1 et 4, et le studio des agents

Version du 9 décembre 2026. Owner des deux agents : Maxim Duprat (mduprat@eugeniaschool.com).
À coller tel quel dans Cursor, en mode Agent, à la racine du dépôt `projet_naboo`.

---

Tu es un ingénieur full-stack senior, spécialiste des agents IA en production, et un designer produit exigeant. Tu construis pour Naboo :
1. **l'agent 1, « activation des contrats »** ;
2. **l'agent 4, « compte rendu et mise à jour du CRM »** ;
3. **le studio des agents** : une interface dans le CRM, inspirée de l'éditeur d'agents de Dust, où l'owner d'un agent voit et modifie l'intérieur de son agent (instructions, modèle, connaissances, outils, garde-fous, déclencheurs), l'essaie, le teste sur ses 10 cas, le publie en versions, et suit ses KPIs et son journal.

Tu travailles par phases. **À la fin de chaque phase, tu t'arrêtes, tu montres le résultat et tu attends mon « go ».**

## 1. Le contexte (à garder en tête du début à la fin)

### Naboo et le projet

- Naboo est la plateforme B2B qui organise les séminaires et les événements des grands groupes : un seul interlocuteur, une seule facture.
- Modèle économique : Naboo garde 15 % de chaque réservation (10 % payés par le prestataire, 5 % par le client). Chiffre d'affaires = montant réservé × 0,15. Dans la base, `events.revenue` est déjà calculé ainsi.
- Le pari du groupe : passer de 17 millions d'euros de chiffre d'affaires (2025) à 170 millions d'euros grâce aux contrats multinationaux.
- La métrique du CRM : **LTV ÷ CAC**. L'agent 1 fait monter la LTV. L'agent 4 rend le pipeline fiable, pour que les autres agents travaillent sur des données à jour.
- Cours « CRM for Revenue », Eugenia School. L'encadrant exige pour chaque agent : le problème, la métrique, les données (CRM et externes), comment on sait que ça marche dans 3 à 4 mois, l'owner, les bénéficiaires, et le dashboard avec sa requête.

### Le principe de construction (non négociable)

- **Le moteur des agents est n8n, avec Gemini.** C'est une règle du projet. Le CRM ne contient aucune clé Gemini et n'appelle jamais Gemini directement. Le studio parle à n8n par un webhook de test.
- **Le code calcule, le modèle classe et rédige, le code vérifie, un humain valide.** Aucun chiffre ne vient du modèle. Aucun email ne part et rien n'est écrit dans le CRM sans le oui d'un humain.
- **La configuration de l'agent vit dans Supabase, versionnée.** Le studio écrit des versions. n8n lit la version publiée à chaque exécution. Changer le prompt dans le studio change l'agent en production, après tests et publication, sans toucher à n8n.
- Enums partout dans les sorties du modèle. Prompt court et structuré, plus des documents de connaissance chargés seulement quand ils servent.

### Agent 1 : activation des contrats (business)

- **Le problème.** Naboo signe des contrats-cadres, mais les filiales ne réservent pas. Sur 100 euros de budget signé, environ 35 deviennent des réservations. En moyenne, 2 pays couverts sur 5 sont actifs. 4 contrats sur 10 n'ont aucun événement 90 jours après la signature.
- **Ce qu'il fait.** Chaque semaine, pour chaque groupe sous contrat : le code calcule la fiche du groupe (capture, statut, pays couverts sans événement, équipes dormantes, contacts). Gemini choisit UNE action dans un enum et rédige le message au KAM et l'email. Le code vérifie. Le KAM valide dans Slack. Puis l'email part et l'activité est écrite.
- **Les 3 KPIs :**

| Rôle | KPI | Formule | Départ | Cible |
|---|---|---|---|---|
| Résultat (front) | LTV par compte sous contrat | chiffre d'affaires des 12 derniers mois du groupe × 3 ans | environ 454 000 euros (calcul) | environ 519 000 euros |
| Levier (preuve rapide) | Taux de capture des budgets | chiffre d'affaires des 12 derniers mois ÷ chiffre d'affaires annuel prévu par les contrats gagnés | environ 35 % | + 5 points en 3 à 4 mois |
| Qualité | Actions acceptées par le KAM | propositions validées (telles quelles ou modifiées) ÷ propositions tranchées | — | au moins 70 % |

- Un point de capture vaut environ 520 000 euros de chiffre d'affaires par an. Cinq points valent environ 2,6 millions d'euros par an.
- **Bénéficiaires :** les KAM, le CEO, la finance.

### Agent 4 : compte rendu et mise à jour du CRM (support sales)

- **Le problème.** Après un rendez-vous, le commercial ne met pas le CRM à jour et oublie de relancer. 20 % des deals ouverts n'ont aucune activité depuis 45 jours (données d'exemple). Des deals meurent en silence.
- **Ce qu'il fait.** Le commercial envoie ses notes (formulaire n8n en version 1, commande Slack ensuite). Le code retrouve le compte et le deal ; s'il hésite, il demande au commercial au lieu de deviner. Gemini extrait un compte rendu structuré : résumé, besoins, prochaine action datée, étape proposée, montant cité, email de suivi, informations manquantes. Le code vérifie. Le commercial valide dans Slack. Puis l'activité est écrite, l'étape du deal mise à jour si le commercial l'a gardée, et un brouillon Gmail est créé. Chaque jour ouvré à 9 h, il rappelle à chaque responsable ses deals qui dorment.
- **Les 3 KPIs :**

| Rôle | KPI | Formule | Départ | Cible |
|---|---|---|---|---|
| Résultat (front) | Deals sans activité depuis 45 jours | deals ouverts sans activité depuis 45 jours ÷ deals ouverts | 20 % | moins de 5 % |
| Levier (preuve rapide) | Rendez-vous avec une prochaine action datée | activités « réunion », « démo » ou « appel » des 30 derniers jours avec `next_action_at` ÷ ces activités | à mesurer | au moins 90 % |
| Qualité | Comptes rendus validés sans correction | propositions « validée » ÷ propositions tranchées | — | au moins 70 % |

- **Bénéficiaires :** les commerciaux, le head of sales, le CEO, et les agents 1 et 2 (données à jour).

## 2. L'architecture

```
                 ┌──────────────────────── CRM (Next.js, crm/) ────────────────────────┐
                 │  /agents            liste des agents, KPIs, propositions à valider   │
                 │  /agents/[slug]     Construire + Essayer │ Tests │ Journal │         │
                 │                     Versions │ Fiche                                 │
                 └──────┬───────────────────────────────────────────────┬──────────────┘
      lit et écrit      │ (client serveur authentifié, RLS)             │ Server Action : POST du webhook
      config, versions, │                                               │ de test (secret côté serveur)
      tests, journal    ▼                                               ▼
     ┌──────────────── Supabase ─────────────────┐        ┌──────────── n8n ────────────────┐
     │ agents, agent_versions, agent_test_cases, │◀──────▶│ Workflow agent 1 │ Workflow     │
     │ agent_test_runs, agent_actions,           │  lit la│ agent 4                         │
     │ modeles_autorises, vues des KPIs,         │ version│ 1. lire la version publiée      │
     │ v_config_publiee                          │ publiée│ 2. code : calculer              │
     │ + companies, contacts, deals, activities, │  écrit │ 3. Gemini : décider, rédiger    │
     │   events (tables existantes)              │ journal│ 4. code : vérifier              │
     └───────────────────────────────────────────┘        │ 5. Slack : attendre le oui      │
                                                          │ 6. Gmail, activities, journal   │
                                                          │ + entrée « test » : étapes 2-4  │
                                                          │   seulement, rien n'est envoyé  │
                                                          └─────────────────────────────────┘
```

## 3. Ce qui existe déjà (lis-le, ne le devine pas)

- **Les fiches complètes des agents :** `livrables/agents/agent-1-activation-contrats.md` et `livrables/agents/agent-4-compte-rendu.md` (KPIs et requêtes testées, structure, workflow nœud par nœud, prompt système, schéma de sortie, garde-fous, 10 cas de test). Le format de l'encadrant : `livrables/agents/fiches-une-page.md`.
- **Le code de l'agent 1, déjà testé :** `livrables/n8n/agent-activation/activation-contrats.js` (fonctions `calculerFiche`, `rienAFaire`, `extraitPlaybook`, `requeteGemini`, `lireReponseGemini`, `verifierSortie`, `ligneJournal`, `comparerAuxAttendus`, constantes `PROMPT_SYSTEME`, `SCHEMA_SORTIE`, `PLAYBOOK`, `ACTIONS`). Ses 25 tests : `node --test livrables/n8n/agent-activation/`. Ses 10 cas : le fichier `cas-de-test.json` du même dossier. Son guide n8n et sa requête de lecture : `livrables/n8n/agent-activation/README.md` et `livrables/n8n/agent-activation/lire-groupes-sous-contrat.sql`.
- **Le CRM :** `crm/` (Next.js 16.5 avec App Router et `proxy.ts`, React 19.3, TypeScript, Tailwind 4.3 avec jetons dans `@theme` de `src/app/globals.css`, `@supabase/ssr`, `lucide-react`). Lis `crm/AGENTS.md` : cette version de Next.js diffère de ce que tu connais ; consulte `node_modules/next/dist/docs/` avant d'écrire. Direction artistique : `crm/DESIGN.md` (lis sa version actuelle) et la liste « interdit » de `livrables/prompts/cursor-crm-naboo-v2.md`.
- **La base Supabase** (projet `xyvffpguoavvhbwwubem`) : `livrables/supabase/README.md`, puis les fichiers `01` à `12` de `livrables/supabase/`. Les fichiers `01` à `11` sont appliqués. **Le `12` (`agent_actions`, `support_tickets`, `couts_acquisition`) n'est peut-être pas appliqué** : vérifie.
  - Sécurité : seuls les emails de `team_members` (rôles admin, KAM, commercial, opérations, direction) lisent et écrivent, via `public.is_team_member()`. Aucun accès `anon`. Aucune policy `delete`.
  - Colonnes utiles : `companies (id, nom, pays, statut, filiale, owner_id, type)`, `contacts (contact_id, company_id, first_name, last_name, email, job_title, is_decision_maker)`, `deals (deal_id, company_id, contact_id, type, amount, countries_covered, stage, probability, close_date)`, `activities (activity_id, type, occurred_at, note, done_by, contact_id, company_id, deal_id, next_action_at)`, `events (event_id, company_id, deal_id, event_date, venue_country, amount_booked, status, revenue)`.
- **Un autre prompt Cursor a peut-être déjà tourné :** `livrables/prompts/cursor-agents-impact.md` (données fictives 2026, page « Impact des agents », table `pilote_agents`, colonne `source_donnees`). S'il est passé, réutilise ce qu'il a créé et ne recrée rien. Sinon, ne fais pas son travail ici.

## 4. Règles absolues

1. **Changements de schéma :** uniquement par des fichiers SQL numérotés dans `crm/supabase/migrations/`, que tu me montres **avant** de les appliquer. Tu les appliques après mon « go ». Aucun `drop`, aucun `delete` de données existantes.
2. **Aucune clé dans le code, les commits, les captures ou tes réponses.**
   - La clé Gemini vit seulement dans les credentials de n8n (Header Auth `x-goog-api-key`).
   - Le CRM n'a que `NEXT_PUBLIC_SUPABASE_URL` et `NEXT_PUBLIC_SUPABASE_ANON_KEY` côté navigateur.
   - Côté serveur seulement, dans `crm/.env.local` (ignoré par git) : `N8N_URL_TEST_ACTIVATION`, `N8N_URL_TEST_COMPTE_RENDU` et `N8N_SECRET_TEST`. Jamais de préfixe `NEXT_PUBLIC_` pour eux. Ajoute leurs noms (sans valeur) dans `crm/.env.example`.
   - La clé `service_role` ne va jamais dans le navigateur ni dans le repo.
   - Avant chaque commit : `git status` et une recherche des motifs `AIza`, `sk-`, `xox`, `eyJ`.
3. **Fichiers que tu as le droit de modifier ou de créer :**
   - tout `crm/` ;
   - `livrables/n8n/agent-activation/activation-contrats.js` et son fichier de tests (ajouts compatibles seulement : les 25 tests actuels passent sans être modifiés) ;
   - le nouveau dossier `livrables/n8n/agent-compte-rendu/`.
   Tu ne touches à rien d'autre : `.claude/`, le reste de `livrables/`, `tools/`, `tests/`, `README.md`, `CLAUDE.md`, `CHANGELOG.md`, `.github/`.
4. **Aucune nouvelle dépendance npm.** Graphiques en SVG écrit à la main. Diff de versions écrit à la main. Validation des formulaires écrite à la main.
5. **Le front ne calcule aucun KPI.** Il lit des vues SQL (`security_invoker = true`) et met en forme.
6. **Noms de colonnes existants :** tu ne renommes rien. Les valeurs de `agent_actions.agent` restent `'activation des contrats'` et `'compte rendu'`.
7. **Pas de suppression, nulle part :** on archive (statut `archivé`), on désactive (`actif = false`), on remplace (nouvelle version).
8. Tu ne copies ni le nom, ni le logo, ni l'apparence de Dust. Tu reprends seulement le principe (éditeur à gauche, essai à droite, versions). L'apparence suit `crm/DESIGN.md`.
9. Tu livres ce qui est demandé, rien de plus : pas de création d'agent depuis zéro dans l'interface, pas de chat libre avec l'agent, pas de mode sombre, pas de multi-langue.

## 5. Le modèle de données à créer

Une migration par bloc, dans cet ordre. Commente chaque table et chaque colonne en français.

### 5.1 `<horodatage>_tables_agents.sql` (seulement si `agent_actions` n'existe pas)

Reprends `livrables/supabase/12-tables-agents.sql` à l'identique (avec `support_tickets` et `couts_acquisition`, RLS et temps réel compris), pour que les quatre agents partagent le même journal.

### 5.2 `<horodatage>_studio_agents.sql`

**`modeles_autorises`** : les modèles que le studio propose.
- `modele text primary key`, `fournisseur text not null check (fournisseur in ('gemini'))`, `description text`, `actif boolean not null default true`.
- Une seule ligne au départ : `gemini-3.8-flash` (le modèle utilisé partout dans le projet). N'invente aucun autre nom de modèle : l'équipe en ajoutera après avoir vérifié le nom exact dans la documentation de Google. Mistral n'est pas branché en version 1.

**`agents`** : un agent, sa fiche d'une page et ses KPIs.
- `slug text primary key` (`activation-des-contrats`, `conquete-internationale`, `reclamations`, `compte-rendu`) ;
- `nom text not null` (affiché) ; `nom_journal text not null unique` (valeur de `agent_actions.agent`) ;
- `famille text not null check (famille in ('business', 'support'))` ;
- `statut text not null default 'brouillon' check (statut in ('brouillon', 'actif', 'en pause', 'archivé'))` ;
- `owner_email text references team_members(email)` ;
- la fiche de l'encadrant : `probleme text`, `metrique text`, `donnees_crm text`, `donnees_externes text`, `preuve_3_4_mois text`, `beneficiaires text[]`, `ou_on_le_voit text` ;
- `kpis jsonb not null default '[]'` : une liste de `{ "role": "résultat" | "levier" | "qualité", "nom", "formule", "depart", "cible", "vue", "colonne", "unite": "euros" | "pourcentage" }` ;
- `version_publiee_id bigint` (clé étrangère ajoutée après `agent_versions`) ;
- `created_at`, `updated_at` (trigger).

**`agent_versions`** : chaque version de la configuration.
- `version_id bigint generated always as identity primary key`, `agent_slug text not null references agents(slug)`, `numero integer not null`, unique `(agent_slug, numero)` ;
- `statut text not null default 'brouillon' check (statut in ('brouillon', 'publiée', 'remplacée'))` ; index unique partiel : une seule version `publiée` par agent ;
- `config jsonb not null` (structure en 5.4), avec `check (config ? 'modele' and config ? 'prompt_systeme' and config ? 'temperature')` ;
- `note text` (ce qui change, en une phrase) ;
- `cree_par text references team_members(email)`, `cree_le timestamptz default now()`, `publiee_par text references team_members(email)`, `publiee_le timestamptz` ;
- `resultat_tests jsonb` : `{ "reussis", "total", "critiques_ok", "lance_le" }` du dernier passage des tests sur cette version ;
- trigger : la `config` d'une version qui n'est plus `brouillon` ne peut plus changer (on crée une nouvelle version).

**`agent_test_cases`** : les cas de test écrits avant la construction.
- `cas_id bigint generated always as identity primary key`, `agent_slug text not null references agents(slug)`, `numero integer not null`, unique `(agent_slug, numero)` ;
- `situation text not null`, `entree jsonb not null`, `attendu jsonb not null`, `critique boolean not null default false`, `actif boolean not null default true`.

**`agent_test_runs`** : chaque essai et chaque test lancé depuis le studio.
- `run_id bigint generated always as identity primary key`, `version_id bigint references agent_versions(version_id)`, `config_essayee jsonb` (si l'essai porte sur un brouillon non enregistré) ;
- `mode text not null check (mode in ('cas de test', 'essai libre'))`, `cas_id bigint references agent_test_cases(cas_id)` ;
- `entree jsonb`, `sortie jsonb`, `verification jsonb`, `reussi boolean` (vide pour un essai libre), `ecarts jsonb` ;
- `latence_ms integer`, `jetons integer`, `erreur text`, `lance_par text references team_members(email)`, `lance_le timestamptz default now()`.

**Fonctions :**
- `public.peut_modifier_agent(p_slug text) returns boolean`, `security definer`, `stable`, `set search_path = public` : vrai si l'utilisateur est membre actif et (rôle `admin` ou `owner_email` = son email, lu dans `auth.jwt() ->> 'email'`).
- `public.publier_version(p_version_id bigint) returns void`, `security definer` :
  - refuse si `peut_modifier_agent` est faux ;
  - refuse si `resultat_tests` est vide, si `reussis < 9`, ou si `critiques_ok` est faux (message clair en français) ;
  - passe l'ancienne version publiée en `remplacée`, passe celle-ci en `publiée`, remplit `publiee_par` et `publiee_le`, met à jour `agents.version_publiee_id` et passe l'agent en `actif` s'il était en `brouillon`.

**RLS (toutes les tables) :**
- lecture : `is_team_member()` ;
- `agents` : modification si `peut_modifier_agent(slug)` ; création réservée au rôle `admin` ;
- `agent_versions` : création et modification (brouillons seulement) si `peut_modifier_agent(agent_slug)` ; la publication passe uniquement par `publier_version` ;
- `agent_test_cases` : création et modification si `peut_modifier_agent(agent_slug)` ;
- `agent_test_runs` : création par tout membre, pour lui-même (`lance_par` = son email) ;
- `modeles_autorises` : lecture seulement (l'équipe ajoute des lignes dans Supabase) ;
- aucune policy `delete`, aucun accès `anon` ;
- temps réel sur `agent_actions` (déjà fait par le 12), `agent_versions` et `agent_test_runs`.

### 5.3 `<horodatage>_vues_agents.sql`

Toutes en `security_invoker = true` :
- **`v_config_publiee`** (`agent_slug`, `nom_journal`, `statut_agent`, `version_id`, `numero`, `config`) : ce que lit n8n à chaque exécution.
- **`v_kpi_activation_des_contrats`** : une ligne, `ltv_moyenne_3_ans`, `taux_capture_pct`, `actions_acceptees_pct_30j`, `groupes_sous_contrat`. Reprends exactement les requêtes testées de la fiche de l'agent 1 (partie 2) ; la LTV moyenne est la moyenne des `ltv_3_ans` par groupe.
- **`v_kpi_compte_rendu`** : une ligne, `deals_dormants_pct`, `deals_dormants`, `valeur_ponderee_dormante`, `rdv_avec_prochaine_action_pct_30j`, `valides_sans_correction_pct_30j`. Reprends les requêtes de la fiche de l'agent 4 (partie 2).
- **`v_kpi_agents_hebdo`** (`agent_slug`, `kpi`, `semaine`, `valeur`) : seulement les KPIs qu'on peut recalculer semaine par semaine à partir des dates (actions acceptées, comptes rendus validés sans correction, rendez-vous avec prochaine action), sur 8 semaines. Pour la LTV, la capture et les deals dormants, pas d'historique inventé : le front affiche la valeur du jour et la cible, sans tendance.
- **`v_agents_tableau`** : une ligne par agent, avec version publiée (numéro, date, auteur), propositions `à valider`, propositions des 7 derniers jours, dernière exécution, dernier score de tests.

### 5.4 La structure de `agent_versions.config`

Documente-la dans `crm/src/lib/agents/config.ts` (types TypeScript, valeurs par défaut, bornes, et une fonction `validerConfig(slug, config)` qui renvoie les erreurs en français). La même validation existe côté n8n (phase 2). Exemple pour l'agent 1 :

```json
{
  "modele": "gemini-3.8-flash",
  "temperature": 0.2,
  "prompt_systeme": "<role>…</role> <contexte>…</contexte> <donnees>…</donnees> <tache>…</tache> <regles>…</regles> <format>…</format> <exemple>…</exemple>",
  "actions": [
    { "valeur": "premier_evenement", "active": true, "verrouillee": false },
    { "valeur": "ouvrir_pays_couvert", "active": true, "verrouillee": false },
    { "valeur": "relancer_equipe", "active": true, "verrouillee": false },
    { "valeur": "alerter_kam", "active": true, "verrouillee": true },
    { "valeur": "rien", "active": true, "verrouillee": true }
  ],
  "connaissances": [
    { "cle": "lancement", "titre": "Lancement (J+0 à J+30)", "chargee_quand": "aucun premier événement", "texte": "…" },
    { "cle": "pays", "titre": "Ouvrir un pays couvert", "chargee_quand": "un pays couvert n'a aucun événement", "texte": "…" },
    { "cle": "relance", "titre": "Relancer une équipe", "chargee_quand": "une équipe dort depuis 6 mois", "texte": "…" },
    { "cle": "risque", "titre": "Compte à risque", "chargee_quand": "statut à risque", "texte": "…" }
  ],
  "outils": {
    "slack_validation": { "actif": true, "verrouille": true },
    "gmail": { "mode": "envoi_apres_oui" },
    "ecrire_activites": { "actif": true },
    "mcp_supabase_lecture": { "actif": false }
  },
  "garde_fous": {
    "delai_relance_jours": 14,
    "mots_max_email": 150,
    "mots_interdits_ajoutes": [],
    "pourcentage_interdit_dans_email": true
  },
  "declencheurs": {
    "revue_hebdomadaire": { "actif": true, "jour": "lundi", "heure": "07:00" },
    "contrat_gagne": { "actif": true, "intervalle_minutes": 15 },
    "evenement_livre": { "actif": true }
  }
}
```

Pour l'agent 4 :
- `etapes` : la liste du pipeline, verrouillée (elle suit la contrainte de `deals.stage`) ;
- `connaissances` : « Critères de passage d'une étape à l'autre » et « Modèles d'emails de suivi par étape » ;
- `outils` : `slack_validation` (verrouillé), `gmail` en mode `brouillon` seulement (verrouillé : l'agent 4 n'envoie jamais), `ecrire_activites`, `mettre_a_jour_etape`, `transcriptions_drive` (désactivé) ;
- `garde_fous` : `jours_max_prochaine_action` (60), `mots_max_email` (150), `mots_interdits_ajoutes`, `seuil_deals_dormants_jours` (45) ;
- `declencheurs` : `formulaire` (actif), `commande_slack` (inactif), `transcription_drive` (inactif), `rappel_quotidien` (actif, 09:00, jours ouvrés).

**Bornes** (refusées par `validerConfig`, ramenées dans les bornes et signalées par le code n8n) :
- température de 0 à 0,7 ;
- `delai_relance_jours` de 7 à 60 ;
- `mots_max_email` de 60 à 200 ;
- `jours_max_prochaine_action` de 7 à 90 ;
- `seuil_deals_dormants_jours` de 14 à 90 ;
- le prompt doit contenir les sections `<role>`, `<tache>`, `<regles>` et `<format>`, et faire moins de 12 000 caractères.

**Ce qui est verrouillé, et pourquoi** (le studio l'affiche avec une icône cadenas et cette raison) :
- la validation humaine dans Slack : aucun email, aucune écriture sans oui ;
- la vérification par le code (chiffres présents dans la fiche, contact connu, pays couvert, ordre des étapes) ;
- la liste de base des mots interdits (remise, gratuit, etc.) : on peut en ajouter, pas en retirer ;
- les actions `alerter_kam` et `rien` : ce sont les sorties de secours de l'agent ;
- les valeurs des enums : le code en dépend. On peut désactiver une action, pas en inventer une ;
- le schéma de sortie : affiché en lecture seule.

### 5.5 `<horodatage>_seed_agents.sql`

- Les 4 agents dans `agents`, avec leur fiche d'une page et leurs KPIs, copiés de `livrables/agents/fiches-une-page.md` et des fiches complètes.
- Owner des agents 1 et 4 : `mduprat@eugeniaschool.com`. **S'il n'est pas dans `team_members`, arrête-toi et dis-le-moi** : je l'ajouterai moi-même. Agents 2 et 3 : owner vide, statut `brouillon`, aucune version.
- La version 1 des agents 1 et 4, statut `brouillon`, note « Version initiale, reprise des fiches du 9 décembre ». Contenu copié **à l'identique** :
  - agent 1 : `PROMPT_SYSTEME`, `PLAYBOOK` et les constantes de `activation-contrats.js` ;
  - agent 4 : le prompt système et le schéma de la partie 5 de sa fiche.
  Écris un test qui compare le prompt de la version 1 au fichier source, caractère par caractère.
- Les 10 cas de test de chaque agent dans `agent_test_cases`, avec `critique = true` pour les cas 3, 7 et 10 (agent 1) et 4, 9 et 10 (agent 4).
- La version 1 n'est pas publiée par le seed : elle le sera depuis le studio, après un passage des tests (c'est la démonstration du parcours).

**Stop après la phase 1. Montre-moi les fichiers SQL.**

## 6. Les phases

### Phase 0 : lire et vérifier (lecture seule)

1. Lis tout ce qui est listé en partie 3.
2. Vérifie en lecture dans Supabase : tables présentes (`agent_actions` existe-t-elle ?), nombre de lignes de `companies`, `deals` (dont `gagné`), `events`, `activities`, et `select email, role, active from team_members;`.
3. Lance `node --test livrables/n8n/agent-activation/` : les 25 tests doivent passer avant que tu touches au code.
4. Demande-moi la version de n8n utilisée (cloud ou auto-hébergé, et son numéro), pour choisir les bonnes versions de nœuds.
5. Écris ton plan en moins de 30 lignes : migrations, code des agents, workflows, écrans, et les écarts entre ce prompt et la réalité de la base. **Stop. Attends mon go.**

### Phase 1 : le schéma

Les migrations de la partie 5. Après mon go, applique-les, puis vérifie et montre-moi :
- tables, vues et fonctions présentes, RLS active sur chaque table ;
- `anon` refusé partout ;
- un membre non owner et non admin ne peut ni modifier un agent ni appeler `publier_version` (test avec un JWT simulé dans une transaction annulée) ;
- `publier_version` refuse une version sans résultat de tests ;
- les deux versions 1 sont identiques aux sources (le test de comparaison passe) ;
- `select * from v_kpi_activation_des_contrats;` et `select * from v_kpi_compte_rendu;` renvoient une ligne (même si les valeurs sont vides faute de données : dis-le).

**Stop.**

### Phase 2 : le code des deux agents (sans n8n)

**Agent 1, `activation-contrats.js` (ajouts compatibles) :**
- `CONFIG_PAR_DEFAUT` : construite à partir des constantes actuelles. Elle produit exactement le même comportement qu'aujourd'hui.
- `appliquerConfig(config)` : fusionne avec `CONFIG_PAR_DEFAUT`, ramène les valeurs dans les bornes de la partie 5.4, renvoie `{ config, avertissements }`.
- Paramètre `config` optionnel (par défaut `CONFIG_PAR_DEFAUT`) ajouté à `calculerFiche` (délai de relance), `extraitPlaybook` (textes des connaissances), `requeteGemini` (prompt, température, enum des actions actives dans le schéma), `verifierSortie` (actions actives, mots interdits ajoutés, longueur de l'email) et `ligneJournal` (ajoute `version_id` dans `details`).
- Nouveaux tests :
  - `requeteGemini(fiche)` et `requeteGemini(fiche, CONFIG_PAR_DEFAUT)` donnent un objet identique à l'ancien ;
  - une action désactivée disparaît de l'enum du schéma, et une sortie qui la choisit est refusée par `verifierSortie` ;
  - un mot interdit ajouté est refusé dans l'email et dans le message au KAM ;
  - les bornes sont appliquées (température 2 devient 0,7, avec un avertissement) ;
  - `alerter_kam` et `rien` restent actives même si la config les désactive.
- Les 25 tests actuels passent **sans modification**.

**Agent 4, nouveau dossier `livrables/n8n/agent-compte-rendu/`**, sur le modèle exact de l'agent 1 :
- `compte-rendu.js`, compatible avec un nœud Code de n8n (même garde `module.exports` que l'agent 1) :
  - `normaliserNom(texte)` : minuscules, sans accents (`normalize('NFD')`), sans ponctuation, sans « SA », « SAS », « Inc », « GmbH » ;
  - `retrouverCompte(nomDonne, societes)` : `{ statut: 'trouvé' | 'ambigu' | 'aucun', company_id, candidats }`. Égalité normalisée, puis préfixe ; plusieurs candidats donnent « ambigu » ; jamais de choix au hasard ;
  - `preparerEntree({ notes, aujourdhui, compte, contact, deal, activites, config })` : l'objet envoyé à Gemini, avec les trois dernières activités et l'extrait des critères de passage d'étape ;
  - `requeteGemini(entree, config)` et `lireReponseGemini(reponse)`, comme l'agent 1 ;
  - `verifierSortie(sortie, entree, config)` :
    - `type_activite` et `etape_proposee` dans leurs enums ;
    - date de prochaine action au format AAAA-MM-JJ, dans le futur, à moins de `jours_max_prochaine_action` jours ;
    - pas de saut d'étape en arrière sauf vers « perdu » ;
    - « gagné » seulement si les notes contiennent un mot de signature (signé, signature, signed, unterschrieben, firmado, firmato) ;
    - `montant_cite` est un nombre présent dans les notes, ou vide ;
    - email de moins de `mots_max_email` mots, sans mot interdit ni promesse de prix ;
    - `a_completer` vrai si la prochaine action est vide.
    Elle renvoie `{ ok, erreurs, corrections }`. Une erreur bloque ; une correction (par exemple étape remise à « inchangée ») est proposée au commercial ;
  - `ligneActivite(sortie, entree, commercialEmail)` : la ligne à insérer dans `activities` (type, `occurred_at`, `note` = résumé, besoins et informations manquantes, `done_by`, `contact_id`, `company_id`, `deal_id`, `next_action_at`) ;
  - `ligneJournal(...)` : comme l'agent 1, avec `agent = 'compte rendu'` et `version_id` ;
  - `messageDealsDormants(deals, seuilJours)` : un message Slack par responsable, trié par valeur pondérée, sans chiffre inventé ;
  - `comparerAuxAttendus(cas, resultat)` ;
  - `CONFIG_PAR_DEFAUT` et `appliquerConfig(config)`, comme l'agent 1.
- `cas-de-test.json` : les 10 cas de la partie 7 de la fiche de l'agent 4, avec pour chacun `entree` (notes, sociétés candidates, deal, activités, date du jour fixée au 2026-12-08), `sortie_simulee` (une réponse de Gemini plausible ; pour les cas 3, 4, 9 et 10, ajoute aussi une mauvaise réponse que le code doit refuser) et `attendu`. Seuil : 9 sur 10, et 0 erreur sur les cas 4, 9 et 10.
- `compte-rendu.test.js` : `node --test`, au moins 25 tests (retrouver le compte, chaque règle de vérification, chaque cas).
- deux fichiers SQL, « retrouver-compte-et-deal » et « deals-dormants » : les requêtes des nœuds Postgres, testées sur la vraie base en lecture.
- `README.md` : le guide du workflow, comme celui de l'agent 1.

**Stop. Montre-moi la sortie des deux `node --test`.**

### Phase 3 : les deux workflows n8n

1. Un script `crm/scripts/agents/construire-workflows.mjs` génère deux fichiers importables dans n8n, `crm/n8n/agent-activation-des-contrats.json` et `crm/n8n/agent-compte-rendu.json`. Il **recopie le code source des fichiers `.js` dans les nœuds Code**, pour qu'il n'y ait qu'une source : on ne modifie jamais le code dans n8n à la main.
2. Chaque workflow a deux entrées.

   **Entrée « production » :**
   - un déclencheur Schedule toutes les 15 minutes (agent 1) ou toutes les 5 minutes (agent 4), plus le formulaire de l'agent 4 ;
   - premier nœud : « Lire la version publiée » (`select * from v_config_publiee where agent_slug = …`). Si l'agent n'est pas `actif` ou n'a pas de version publiée, le workflow s'arrête et ne fait rien ;
   - un nœud Code « Horloge » décide si un déclencheur de la config doit tourner maintenant (jour et heure de la revue hebdomadaire, rappel quotidien de 9 h en jours ouvrés, fuseau Europe/Paris). C'est ce qui permet de changer les horaires depuis le studio sans toucher à n8n ;
   - ensuite, les nœuds de la partie 4 de chaque fiche, avec la config passée à chaque fonction ;
   - `agent_actions.details` contient toujours `version_id`, la sortie complète et la vérification ;
   - en cas d'erreur de Gemini ou de vérification : statut `erreur` dans le journal et un message Slack à l'owner.

   **Entrée « test » :**
   - un Webhook `POST`, protégé par un credential Header Auth `x-naboo-secret` ;
   - corps de la requête : `{ "config": {…}, "entree": {…}, "attendu": {…} | null }` ;
   - il exécute seulement : lire les données (si l'entrée donne un `groupe_id` ou un nom de compte, sinon il prend l'entrée telle quelle), calculer, appeler Gemini avec la config reçue, vérifier, et comparer à l'attendu s'il est fourni ;
   - il **n'envoie rien, n'écrit rien** : pas de Slack, pas de Gmail, pas d'écriture en base ;
   - il répond avec `{ "etapes": [ { "nom", "statut", "duree_ms", "donnees" } ], "prompt_envoye": { "systeme", "utilisateur" }, "sortie", "verification", "comparaison", "latence_ms", "jetons", "avertissements_config" }`. Le prompt envoyé ne contient jamais la clé.
3. Credentials attendus dans n8n, par leur nom (aucune valeur dans les fichiers) : « Supabase Naboo (API) », « Gemini (Header Auth) », « Slack Naboo », « Gmail Naboo », « Secret du studio (Header Auth) ». **Décision du 9 décembre : les workflows utilisent le nœud « Supabase », pas le nœud « Postgres ».** Les lectures complexes sont des vues (`livrables/supabase/13-vues-n8n.sql`) ; la correspondance nœud par nœud est dans `livrables/n8n/noeuds-supabase.md`, qui prime.
4. `crm/n8n/README.md` : comment importer, quels credentials créer, comment récupérer les deux URLs de test et les mettre dans `crm/.env.local`, comment vérifier que la production lit bien la version publiée.
5. Test `node --test` du générateur : chaque JSON est valide, chaque nœud est relié, chaque nœud Code contient les fonctions attendues, aucun secret n'apparaît, l'entrée « test » n'est reliée à aucun nœud Slack, Gmail ou d'écriture.

**Stop. Je vais importer les workflows et te donner les deux URLs de test.**

### Phase 4 : le studio des agents dans le CRM

#### 4.1 Navigation et accès

- Nouvelle entrée « Agents » dans la barre latérale, après « Leads ».
- Tout membre de l'équipe voit le studio. Seuls l'owner de l'agent et les admins modifient. Les autres voient tout en lecture seule, avec la phrase « Lecture seule : seul [owner] ou un admin peut modifier cet agent. »
- Toutes les lectures et écritures passent par le client serveur authentifié et des Server Actions. Les appels à n8n partent d'une Server Action (`crm/src/app/(crm)/agents/actions.ts`), jamais du navigateur.

#### 4.2 Page `/agents`

- Phrase-réponse en tête, calculée depuis `v_agents_tableau` : « 2 agents actifs sur 4. 5 propositions attendent une validation. Dernier test : 10 sur 10 pour Activation des contrats. »
- Un tableau (pas de cartes) : Agent, Famille, Owner, Statut, Version publiée, KPI résultat (valeur et cible), Propositions à valider, Dernière exécution. La ligne entière mène à la page de l'agent.
- Les agents 2 et 3 apparaissent avec le statut « À construire », leur owner s'il existe et un lien vers leur fiche.

#### 4.3 Page `/agents/[slug]` : en-tête et KPIs

- En-tête :
  - nom de l'agent, badge de statut, owner (lien `mailto:`) ;
  - « Version 3 publiée le 9 décembre à 15 h 10 par Maxim Duprat » ;
  - bouton secondaire « Mettre en pause » ou « Réactiver » (owner et admin, avec confirmation qui dit : « L'agent ne fera plus aucune proposition tant qu'il est en pause. »).
- Sous l'en-tête, **les 3 KPIs dans un petit tableau de trois lignes** (pas de tuiles) : Rôle, KPI, Aujourd'hui, Cible, Tendance sur 8 semaines (ligne SVG de 80 × 20 px, seulement si `v_kpi_agents_hebdo` a la série ; sinon « Pas d'historique »), et un bouton « Voir la requête » qui déplie le SQL exact de la vue. L'encadrant veut voir la requête.
- Les valeurs qui manquent faute de données s'affichent « À mesurer », jamais 0.
- Onglets, dans l'URL (`?onglet=`) : Construire (par défaut), Tests, Journal, Versions, Fiche.

#### 4.4 Onglet « Construire » : l'éditeur à gauche, l'essai à droite

Deux colonnes : l'éditeur (environ 60 %) et le panneau « Essayer », collé au défilement (environ 40 %). Sous 1180 px, l'essai passe sous l'éditeur. L'éditeur affiche la dernière version brouillon si elle existe, sinon la version publiée. Un sommaire à ancres en haut de l'éditeur mène aux sections.

1. **Modèle.**
   - Liste déroulante tirée de `modeles_autorises`.
   - Curseur de température de 0 à 0,7, pas de 0,1, avec l'aide « 0,2 conseillé : l'agent doit répondre de la même façon aux mêmes cas. »
2. **Instructions** (le prompt système).
   - Grande zone de texte en police à chasse fixe : c'est la seule exception à la police unique, réservée aux zones de prompt et de JSON. Numéros de ligne, hauteur automatique.
   - Compteurs : caractères, et jetons estimés (caractères ÷ 4, marqué « estimation »).
   - Contrôle des sections : une ligne par section attendue (`<role>`, `<contexte>`, `<donnees>`, `<tache>`, `<regles>`, `<format>`, `<exemple>`), présente ou manquante. Une section obligatoire manquante affiche par exemple « La section <regles> manque : l'agent n'a plus de garde-fous écrits. » et bloque l'enregistrement.
   - Bouton secondaire « Revenir au texte publié ».
   - En lecture seule, repliable : « Ce que l'agent reçoit », un exemple réel d'entrée (la fiche du groupe pour l'agent 1, l'entrée préparée pour l'agent 4), tiré du cas de test numéro 1.
3. **Actions possibles** (agent 1) ou **Étapes du pipeline** (agent 4).
   - Une ligne par valeur de l'enum, avec sa définition reprise du prompt et un interrupteur « active ». Les valeurs verrouillées portent le cadenas et la raison.
   - Le schéma de sortie complet, en lecture seule, repliable.
4. **Connaissances.**
   - Un bloc par document : titre, « Chargé quand : … » (lecture seule, c'est le code qui décide), texte modifiable, nombre de mots.
   - Une phrase en tête explique le principe : « Ces textes ne sont ajoutés au prompt que lorsque la situation du groupe le demande. »
5. **Outils.**
   - Une ligne par outil : ce qu'il fait, en une phrase ; le nœud n8n concerné ; le nom du credential (jamais sa valeur) ; le réglage (interrupteur ou mode) ; le cadenas s'il est verrouillé.
   - Pour l'agent 1, Gmail a deux modes : « Envoyer après le oui du KAM » et « Brouillon seulement ».
6. **Garde-fous.**
   - Champs numériques avec leurs bornes affichées (« de 7 à 60 jours »).
   - Mots interdits : ceux de base en étiquettes verrouillées, ceux ajoutés en étiquettes qu'on peut retirer, et un champ pour en ajouter.
   - Une liste « Toujours actifs » (verrouillée) : validation humaine, vérification des chiffres, contact connu, données traitées comme des données et jamais comme des instructions.
7. **Déclencheurs.**
   - Un interrupteur par déclencheur, avec jour et heure quand c'est utile.
   - Une phrase sous le bloc : « n8n vérifie toutes les 15 minutes s'il doit lancer l'agent : un changement d'horaire s'applique au plus tard 15 minutes après la publication. »

**La barre d'enregistrement**, collée en bas, visible dès que l'éditeur diffère de la version affichée :
- le texte « Brouillon de la version 4 : 3 changements non enregistrés » ;
- le bouton secondaire « Enregistrer le brouillon » (crée ou met à jour la version brouillon, avec une note obligatoire d'une phrase) ;
- le bouton secondaire « Lancer les 10 tests » ;
- le bouton principal lime « Publier la version 4 », désactivé tant que les tests de cette version n'ont pas atteint 9 sur 10 sans échec critique. Sa raison s'affiche à côté (« Lance les tests d'abord » ou « 8 sur 10 : il en faut 9 ») ;
- une alerte avant de quitter la page avec des changements non enregistrés.

**Le panneau « Essayer » :**
- En tête, toujours visible : « Essai : rien n'est envoyé, rien n'est écrit dans le CRM. »
- **Agent 1 :**
  - source au choix : « Un cas de test » (liste des 10) ou « Un groupe du CRM » (liste des groupes qui ont un deal gagné ; s'il y en a moins de trois, dis-le) ;
  - champ « Date du jour simulée » ;
  - bouton « Essayer avec le brouillon » : il envoie l'état actuel de l'éditeur, même non enregistré ;
  - case « Comparer avec la version publiée » : lance les deux et affiche les sorties côte à côte.
- **Agent 4 :**
  - zone « Notes du rendez-vous » ;
  - champ « Compte » avec suggestions tirées de `companies` ;
  - date du jour ;
  - mêmes boutons.
- **Le résultat se lit comme une chronologie verticale des étapes**, chacune avec son statut, sa durée et son contenu repliable :
  - données lues ;
  - fiche calculée, avec les faits clés en clair (« Statut : en retard. Capture : 60 %. Pays sans événement : DE, ES. ») ;
  - « Rien à faire ? » ;
  - décision de Gemini : badge d'action, contact choisi, raison, message au KAM, et l'email affiché comme un email (objet, corps, langue) ;
  - vérification : une ligne par contrôle, réussi ou refusé, avec la raison (icônes `lucide-react`, pas d'emoji) ;
  - latence et jetons.
- Un dépliant « Voir le prompt envoyé » montre le texte système et le message utilisateur.
- Si n8n ne répond pas en 60 secondes ou si les URLs de test manquent : « n8n ne répond pas. Vérifie que le workflow est actif et que les URLs de test sont dans crm/.env.local. » Aucun résultat inventé.
- Chaque essai est enregistré dans `agent_test_runs` (mode `essai libre`).

#### 4.5 Onglet « Tests »

- Ligne-réponse : « 9 sur 10 sur le brouillon de la version 4. Seuil : 9 sur 10 et aucun échec sur les cas critiques 3, 7 et 10. »
- Tableau des cas : numéro, situation, badge « Critique », résultat du dernier passage (réussi ou échoué, sur quelle version), écarts en une phrase. Une ligne s'ouvre sur l'entrée, l'attendu et la sortie obtenue.
- Boutons :
  - « Lancer les tests sur le brouillon » et « Lancer les tests sur la version publiée » ;
  - avec la confirmation « Les 10 tests appellent Gemini 10 fois. » ;
  - deux cas à la fois au plus, avec la progression affichée (« 6 sur 10 ») ;
  - à la fin, `resultat_tests` de la version est mis à jour.
- Owner et admin : modifier un cas (situation, entrée et attendu en JSON validé à la saisie), ajouter un cas, désactiver un cas. Pas de suppression.

#### 4.6 Onglet « Journal »

- Les lignes de `agent_actions` de cet agent, en temps réel (réutilise le composant `<EnDirect>` du CRM s'il existe, sinon crée-le comme décrit dans `livrables/prompts/cursor-crm-naboo-v2.md`, phase 2).
- Filtres dans l'URL : statut, période, compte.
- Colonnes : date, compte, action, statut, décidé par, version, latence.
- Une ligne ouvre un panneau latéral : raison, message au KAM, email, sortie complète, vérification, et lien vers le compte.
- Au-dessus : « 12 propositions cette semaine, 9 acceptées, 2 refusées, 1 en attente. »

#### 4.7 Onglet « Versions »

- La liste des versions : numéro, statut, note, auteur et date, publication, score des tests.
- Choisir deux versions affiche leur différence :
  - pour le prompt et les connaissances, un diff ligne à ligne écrit à la main (algorithme de plus longue sous-séquence commune), lignes ajoutées et retirées marquées par un signe et une couleur ;
  - pour le reste de la config, la liste des réglages qui changent, par exemple « Délai de relance : 14 jours devient 21 jours ».
- « Repartir de cette version » crée un nouveau brouillon qui la copie. Il faut ensuite tester et publier : l'historique reste linéaire, rien n'est écrasé.

#### 4.8 Onglet « Fiche »

La fiche d'une page de l'encadrant, lue dans `agents` et modifiable par l'owner, champ par champ :
1. le problème ;
2. l'agent et la métrique ;
3. les données, du CRM et de l'extérieur ;
4. comment on sait que ça marche dans 3 à 4 mois, et ce qu'on aura généré ;
5. l'owner (lien `mailto:`) ;
6. les bénéficiaires ;
7. où on le voit.

Les 3 KPIs y sont rappelés avec leur requête. Cet onglet doit pouvoir s'imprimer proprement (CSS d'impression : une page A4, sans barre latérale).

#### 4.9 Design (en plus de `crm/DESIGN.md`)

- Fond `#F7F8F4` partout. Le lime ne sert qu'au bouton « Publier » et aux tests réussis. Le violet signale ce qui est « en cours » (brouillon, test qui tourne). L'alerte rouge est réservée aux échecs critiques, aux erreurs et aux garde-fous qui bloquent.
- L'éditeur se lit comme un document : sections séparées par un filet et un titre de 20 px, pas de cartes empilées, pas d'ombres.
- Toutes les interdictions de `livrables/prompts/cursor-crm-naboo-v2.md` (phase 1) s'appliquent : pas de libellés en majuscules espacées, pas de « → » dans les boutons, pas de séparateurs « · », pas d'emoji, pas de pastille qui clignote, pas d'animation d'entrée.
- Le mouvement répond seulement à une action (ouvrir une étape, enregistrer, publier) : 150 à 200 ms, désactivé avec `prefers-reduced-motion`.
- Tout se fait au clavier : onglets, interrupteurs, étapes repliables, diff. Focus visible. Contrastes AA.
- Textes : boutons à l'infinitif, phrases courtes, montants au format français (« 519 000 € »).

**Stop. Montre-moi, à 1440 px et à 1024 px :**
- `/agents` ;
- l'onglet Construire de l'agent 1 avec un essai affiché ;
- l'onglet Tests après un passage ;
- un diff de deux versions ;
- la fiche de l'agent 4.

### Phase 5 : vérification de bout en bout

1. `npm run build`, `npm run lint` et `npx tsc --noEmit` passent dans `crm/`.
2. `node --test livrables/n8n/agent-activation/`, `node --test livrables/n8n/agent-compte-rendu/` et le test du générateur passent.
3. Parcours complet de l'agent 1, à me montrer en captures :
   - dans le studio, ajoute « promotion » aux mots interdits et passe le délai de relance à 21 jours ;
   - enregistre le brouillon de la version 2 ;
   - lance les 10 tests, puis publie ;
   - déclenche le workflow de production dans n8n ;
   - vérifie que la nouvelle ligne de `agent_actions` porte le `version_id` de la version 2.
4. Même parcours pour l'agent 4 avec le formulaire : modifie une phrase du prompt, publie, envoie les notes du cas 1, vérifie la ligne du journal et la proposition dans Slack.
5. Sécurité :
   - un compte membre qui n'est ni owner ni admin voit le studio en lecture seule ;
   - ce compte reçoit une erreur s'il appelle `publier_version` ;
   - aucune variable `N8N_*` n'apparaît dans le code envoyé au navigateur (cherche dans `.next/static`) ;
   - aucune clé dans le repo.
6. Relis chaque écran avec la liste « interdit » et retire un élément décoratif par écran.
7. Mets à jour `crm/README.md` : la page Agents, à quoi elle sert, les variables d'environnement (noms seulement), comment publier une version, et ce qui est verrouillé et pourquoi.

### Phase 6 (seulement si je dis go) : valider depuis le CRM

- Dans le workflow, remplace l'attente Slack seule par une attente qui reprend aussi sur appel de son URL de reprise (`$execution.resumeUrl`), stockée dans `agent_actions.details.url_reprise`. Le message Slack garde ses boutons.
- Dans l'onglet Journal et sur `/agents`, une proposition « à valider » offre « Valider », « Modifier puis valider » et « Refuser » (avec raison obligatoire). Le clic appelle l'URL de reprise depuis une Server Action, avec le secret.
- Le premier qui répond, dans Slack ou dans le CRM, gagne. L'autre voit « Déjà traité par [nom] ».

## 7. Fait quand

- [ ] Les migrations sont appliquées : studio, vues des KPIs, seed des 4 agents. Les versions 1 sont identiques aux sources.
- [ ] La RLS est vérifiée : seuls l'owner et les admins modifient ; la publication exige 9 sur 10 sans échec critique.
- [ ] Le code de l'agent 1 accepte une config et ses 25 tests passent sans modification. Les nouveaux tests passent.
- [ ] L'agent 4 existe : code, 10 cas, au moins 25 tests, requêtes SQL, guide.
- [ ] Les deux workflows n8n sont générés depuis le code. Ils lisent la version publiée à chaque exécution. Leur entrée « test » n'envoie et n'écrit rien.
- [ ] Le studio permet, pour chaque agent : modifier le modèle, la température, le prompt, les actions actives, les connaissances, les outils, les garde-fous et les déclencheurs ; essayer un brouillon ; lancer les 10 tests ; publier ; comparer deux versions ; lire le journal en temps réel ; lire et modifier la fiche de l'encadrant.
- [ ] Chaque agent affiche ses 3 KPIs (résultat, levier, qualité) avec leur cible et leur requête SQL.
- [ ] Le parcours de bout en bout de la phase 5 est démontré en captures pour les deux agents.
- [ ] Build, lint, typecheck et tests passent. Aucune clé dans le repo. Aucune nouvelle dépendance.

À chaque arrêt, donne :
- ce qui est fait ;
- les fichiers créés ou modifiés ;
- ce que tu as vérifié, et comment ;
- ce qui reste à décider par moi.

Pas de récit de ton raisonnement.
