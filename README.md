# Projet Naboo : un CRM et des agents IA pour la croissance

Cours « CRM for Revenue », Eugenia School (encadrant : Léo Martin), semaine du 7 au 11 décembre 2026.

Naboo organise les séminaires et les événements des grands groupes, avec un seul interlocuteur et une seule facture.
Notre pari : passer de 17 millions d'euros de chiffre d'affaires (2025) à 170 millions d'euros, en signant des contrats multinationaux avec les 405 grands groupes du CAC 40 et du S&P 500 qui ne sont pas encore clients.
Notre métrique : la croissance du chiffre d'affaires. Notre hypothèse de commission : 15 % du volume réservé (10 % payés par le prestataire, 5 % par le client).

| Membre | Rôle |
|---|---|
| Maxim Duprat | CRM, studio des agents, agent 1 (activation des contrats) et agent 4 (compte rendu) |
| Alexandre Mc Namara | Agent 3 (réclamations 24 heures sur 24, l'agent ops du cours) |
| Corentin | Agent 2 (conquête internationale, l'agent revenue du cours) |

## Ce que l'encadrant attend vendredi 11 décembre à 9 h

État au jeudi 10 décembre, 18 h.

| Attendu | Où le trouver | État |
|---|---|---|
| Le contexte partagé | `.claude/skills/naboo/SKILL.md` | prêt |
| Le schéma du CRM | `schema.sql` : extrait de la base Supabase le 10 décembre (17 tables, 17 vues, 29 fonctions, RLS et 45 policies) | prêt, rejoué sans erreur sur un Postgres 16 vide |
| Les briefs signés | `livrables/briefs-signes.md` | **manque** : aucun brief n'est signé (noms et dates vides) ; le brief de l'agent 4 reste à écrire |
| Les prompts | agents 1 et 4 : `livrables/prompts/agent-activation-v1.md`, `livrables/prompts/agent-compte-rendu-v1.md` (copie de la version publiée dans le studio) ; agent 3 : `livrables/prompts/agent-ops.md` ; agent 2 : `livrables/prompts/agent-revenue.md` | agents 1, 3 et 4 prêts ; agent 2 : premier jet |
| Les jeux de test (10 cas par agent, écrits avant le build) | `livrables/n8n/agent-activation/cas-de-test.json`, `livrables/n8n/agent-compte-rendu/cas-de-test.json`, `livrables/tests/agent-ops.md`, `livrables/tests/agent-revenue.md` | prêts |
| La fiche d'évaluation | `livrables/fiche-evaluation.md` | agents 1 et 4 mesurés ; agent 3 : résultats du modèle à mesurer ; agent 2 : manque |
| Les réponses aux trois questions de jeudi | `livrables/reponses-jeudi.md` | prêtes (question 1 avec l'agent 1, faute d'agent 2) |
| Le registre des agents (responsable, métrique, coût, critère d'arrêt) | `livrables/registre-agents.md` | prêt, sauf le nom de famille de Corentin |
| La présentation de 15 minutes (le pari, le CRM, deux agents en direct, leurs chiffres) | trame : `.claude/skills/naboo/references/pitch/deck-outline.md` | **manque** : les slides |

Le détail de chaque livrable, fichier par fichier : `livrables/README.md`.

## Les quatre agents

Règle du cours : le code calcule, le modèle classe et rédige, le code vérifie, un humain valide.
Chaque action d'un agent est écrite dans la table `agent_actions` de Supabase.
Moteur : n8n avec Gemini (`gemini-3.5-flash-lite`). Claude est seulement l'assistant du repo.

| Agent | Nom | Responsable | Métrique | Tests (10 cas) | État |
|---|---|---|---|---|---|
| 1 | **Activer les contrats signés** | Maxim Duprat | Taux de capture du budget signé, donc LTV | 6 sur 10, puis **10 sur 10** | version 1 publiée, en service |
| 2 | **Conquérir de nouveaux groupes** | Corentin | CAC par pays, délai de première réponse | règles : 10 sur 10 ; modèle : pas encore testé | **manque** : rien n'est poussé. Le scoring des leads tourne : 105 leads notés |
| 3 | **Répondre aux réclamations clients** | Alexandre Mc Namara | Délai de première réponse, urgences escaladées | règles : 10 sur 10 ; modèle : à mesurer | en service : 91,7 % des réponses en moins de 15 minutes |
| 4 | **Rédiger les comptes rendus** | Maxim Duprat | Deals sans activité depuis 45 jours | 6 sur 10, puis **9 sur 10** | version 1 publiée, en service |

Dans les schémas ci-dessous, chaque couleur dit qui fait quoi :

```mermaid
flowchart LR
  A["Déclencheur"]:::declencheur --> B["Supabase : lire ou écrire"]:::base --> C["Code : calculer, vérifier"]:::code --> D["Gemini : classer, rédiger"]:::modele --> E["Humain : dire oui dans Slack"]:::humain --> F["Envoi : email"]:::email
  classDef declencheur fill:#334155,color:#fff,stroke:#334155
  classDef base fill:#1F8A5B,color:#fff,stroke:#1F8A5B
  classDef code fill:#C46A12,color:#fff,stroke:#C46A12
  classDef modele fill:#2563EB,color:#fff,stroke:#2563EB
  classDef humain fill:#7C3AED,color:#fff,stroke:#7C3AED
  classDef email fill:#C2410C,color:#fff,stroke:#C2410C
```

### Agent 1 : Activer les contrats signés

| | |
|---|---|
| **Le problème** | Naboo signe des contrats multinationaux, puis les filiales ne réservent pas. Sur 100 euros de budget signé, environ 35 deviennent des réservations (données d'exemple) |
| **Ce qu'il fait** | Chaque semaine, pour chaque groupe sous contrat, il trouve ce qui bloque : aucun premier événement, un pays couvert sans événement, une équipe qui ne réserve plus. Il propose au KAM une action et un email prêts à partir |
| **Responsable** | Maxim Duprat |
| **Bénéficiaires** | Les KAM (quoi faire, et l'email est prêt), le CEO (la part du budget signé qui devient du chiffre d'affaires), la finance (un chiffre d'affaires plus prévisible) |
| **Métriques** | Résultat : LTV par compte sous contrat. Levier : taux de capture, de 35 % vers 40 %. Qualité : au moins 70 % de propositions acceptées par le KAM |
| **Déclencheurs** | Revue de la semaine (jour et heure réglés dans le studio), contrat gagné, événement livré. n8n vérifie toutes les 15 minutes |
| **Oui humain** | Le KAM valide, modifie ou refuse chaque proposition dans Slack. Rien ne part sans lui |
| **Garde-fous (dans le code)** | Aucun chiffre absent de la fiche ; aucun contact inventé ; aucune remise, gratuité ni pourcentage ; jamais un contact relancé il y a moins de 14 jours ; jamais « ouvrir un pays » sans contact dans ce pays |
| **Comment on sait que ça marche** | Dans 3 à 4 mois, la capture des groupes suivis dépasse de 5 points celle de groupes témoins tirés au hasard. Cinq points valent environ 2,6 millions d'euros de chiffre d'affaires par an |
| **Coût** | Environ 2 200 jetons par groupe : moins d'un centime de dollar |
| **Critère d'arrêt** | La capture ne bouge pas en 3 mois, ou moins de 50 % de propositions acceptées sur un mois |

**Les données d'entrée, lues dans Supabase** (vue `v_agent1_groupes_sous_contrat`, une ligne par groupe) :

| Table | Colonnes utilisées | Pour quoi faire |
|---|---|---|
| `deals` | `stage` = gagné, `type` (multinational, renouvellement), `amount`, `countries_covered`, `close_date` | Le contrat : budget annuel, pays couverts, date de signature |
| `companies` | `nom`, `pays`, `filiale` (le groupe mère), `owner_id` (le KAM) | Le groupe et ses entités pays |
| `events` | `event_date`, `venue_country`, `revenue`, `status` (18 derniers mois) | Ce qui a déjà été réservé, par pays : le taux de capture |
| `contacts` | `first_name`, `last_name`, `job_title`, `is_decision_maker`, `email`, pays de l'entité | À qui écrire, dans quel pays |
| `agent_actions` | relances validées des 30 derniers jours | Ne pas relancer deux fois la même personne |
| `v_config_publiee` | la version publiée dans le studio (`agents`, `agent_versions`) | Prompt, modèle, garde-fous et déclencheurs actifs |

Il écrit dans : `agent_actions` (chaque proposition et la décision du KAM) et `activities` (l'email envoyé, rattaché au compte).

**Le workflow :**

```mermaid
flowchart LR
  T["Toutes les 15 min<br/>+ horloge du studio"]:::declencheur --> V["Lire la version publiée"]:::base --> G["Lire les groupes<br/>sous contrat"]:::base --> F["Calculer la fiche :<br/>capture, pays sans événement,<br/>statut"]:::code
  F --> R{"Rien à faire ?"}
  R -- oui --> J0["Journal : « rien »"]:::base
  R -- non --> M["Gemini : choisir l'action,<br/>rédiger l'email"]:::modele --> C["Vérifier : chiffres,<br/>contact, promesses"]:::code --> J["Journal :<br/>proposition"]:::base
  J --> K["Slack : le KAM valide,<br/>modifie ou refuse"]:::humain --> E["Gmail : email<br/>ou brouillon"]:::email --> A["Écrire l'activité<br/>et le journal"]:::base
  C -- sortie refusée --> O["Alerte à l'owner"]:::humain
  classDef declencheur fill:#334155,color:#fff,stroke:#334155
  classDef base fill:#1F8A5B,color:#fff,stroke:#1F8A5B
  classDef code fill:#C46A12,color:#fff,stroke:#C46A12
  classDef modele fill:#2563EB,color:#fff,stroke:#2563EB
  classDef humain fill:#7C3AED,color:#fff,stroke:#7C3AED
  classDef email fill:#C2410C,color:#fff,stroke:#C2410C
```

1. Le code calcule la fiche de chaque groupe : chiffre d'affaires des 12 derniers mois, taux de capture, statut (à risque, en retard, dans les temps), pays couverts sans événement, équipes dormantes.
2. Si rien n'est à faire, il l'écrit dans le journal et s'arrête : pas d'appel au modèle, donc pas de coût.
3. Sinon, Gemini choisit une action parmi cinq (premier événement, ouvrir un pays couvert, relancer une équipe, alerter le KAM, rien) et rédige l'email dans la langue du contact.
4. Le code vérifie la sortie. Une sortie fautive ne part jamais : elle déclenche une alerte au responsable de l'agent.
5. Le KAM reçoit la proposition dans Slack et décide. L'email part, ou reste en brouillon, seulement après son oui.

Le workflow complet dans n8n, nœud par nœud (cliquer pour agrandir) :

[![Workflow n8n de l'agent 1](docs/workflows/agent-1-activation-des-contrats.svg)](docs/workflows/agent-1-activation-des-contrats.svg)

Fichiers : `livrables/agents/agent-1-activation-contrats.md` (fiche complète), `livrables/prompts/agent-activation-v1.md` (prompt publié), `livrables/n8n/agent-activation/` (code, tests, cas de test), `crm/n8n/agent-activation-des-contrats.json` (workflow à importer).

### Agent 2 : Conquérir de nouveaux groupes

**Pas encore poussé dans le repo par Corentin.** Ce qui suit est la conception du 9 décembre (`livrables/agents/agent-2-conquete-internationale.md`).

| | |
|---|---|
| **Le problème** | Pour le pari ×10, Naboo doit signer de nouveaux grands groupes dans de nouveaux pays. La prospection se fait à la main, et des leads entrants attendent plus de 48 heures |
| **Ce qu'il fait** | Branche A : chaque jour, il cherche des signaux d'achat chez 20 des 405 groupes cibles, crée les leads et propose une approche au KAM. Branche B (l'agent revenue du cours) : il répond en moins d'une heure aux leads entrants chauds et prévient le commercial |
| **Responsable** | Corentin |
| **Bénéficiaires** | Les commerciaux, le marketing, le CEO |
| **Métriques** | Résultat : CAC par pays (LTV ÷ CAC au-dessus de 3). Levier : conversion lead → rendez-vous. Qualité : au moins 60 % des leads créés notés P1 ou P2. Engagement : leads P1 rappelés en moins d'une heure |
| **Déclencheurs** | Branche A : chaque jour ouvré à 7 h. Branche B : dès qu'un lead est noté par le workflow de scoring (toutes les 15 minutes) |
| **Oui humain** | Le KAM valide chaque approche. Seule exception : l'accusé de réception neutre d'un lead P1, un modèle fixe validé une fois, sans prix ni promesse |
| **Comment on sait que ça marche** | Dans 3 mois, les P1 convertissent au moins 2 fois mieux que les P3 et P4, et 95 % des P1 sont rappelés en moins d'une heure |
| **Critère d'arrêt** | Moins de 40 % de P1 ou P2 parmi les leads créés sur un mois, ou pas de meilleure conversion en 3 mois |

**Les données d'entrée, lues dans Supabase :**

| Table | Colonnes utilisées | Pour quoi faire |
|---|---|---|
| `leads` | `company_name`, `country`, `subsidiary_country`, `stock_index`, `employees`, `job_title`, `email`, `phone`, `source`, `created_at`, `status`, `owner_id`, `first_response_at` | Le lead, son entreprise, son poste, et s'il a déjà eu une réponse |
| `leads` (écrit par le scoring) | `lead_score`, `priority` (P1 à P4), `score_reason` | La priorité, calculée par le workflow de scoring |
| `scoring_rules` | points par poste, source et secteur | Le barème, modifiable sans code |
| `companies` | groupes du CAC 40 et du S&P 500 en statut « prospect » | Les 20 cibles du jour |
| `couts_acquisition` | `pays`, `mois`, `montant` | Le CAC par pays |
| `agent_actions`, `activities` | dernière veille par groupe, appels passés | Ne pas revoir une cible avant 30 jours ; vérifier le rappel à une heure |

**Le workflow prévu :**

```mermaid
flowchart LR
  subgraph B["Branche B : leads entrants"]
    T2["Toutes les 15 min"]:::declencheur --> L["Lire les leads notés<br/>sans réponse"]:::base --> P{"Priorité ?"}
    P -- P1 --> E1["Accusé de réception<br/>neutre"]:::email --> K1["Slack au commercial<br/>de la région"]:::humain --> W["1 heure plus tard :<br/>rappelé ?"]:::code --> M1["Sinon : alerte<br/>au manager"]:::humain
    P -- P2 --> N["Séquence de nurture"]:::email
    P -- "P3, P4" --> J["Journal"]:::base
  end
  subgraph A["Branche A : veille"]
    T1["Chaque jour à 7 h"]:::declencheur --> C["Choisir 20 cibles"]:::base --> S["Gemini + recherche :<br/>signaux d'achat"]:::modele --> V["Vérifier les sources"]:::code --> CL["Créer le lead"]:::base --> KA["Slack : le KAM valide<br/>l'approche"]:::humain
  end
  classDef declencheur fill:#334155,color:#fff,stroke:#334155
  classDef base fill:#1F8A5B,color:#fff,stroke:#1F8A5B
  classDef code fill:#C46A12,color:#fff,stroke:#C46A12
  classDef modele fill:#2563EB,color:#fff,stroke:#2563EB
  classDef humain fill:#7C3AED,color:#fff,stroke:#7C3AED
  classDef email fill:#C2410C,color:#fff,stroke:#C2410C
```

Capture du workflow n8n : à ajouter par Corentin dans `docs/workflows/`.

### Agent 3 : Répondre aux réclamations clients

| | |
|---|---|
| **Le problème** | Quand un client se plaint pendant un événement, la nuit ou le week-end, personne ne répond avant le lendemain matin. L'événement se dégrade, et la réservation de l'année suivante est en jeu |
| **Ce qu'il fait** | Il répond à chaque réclamation en moins de 15 minutes, classe sa gravité, réveille l'astreinte si c'est urgent, prévient le KAM, et ne promet jamais d'argent sans un humain |
| **Responsable** | Alexandre Mc Namara |
| **Bénéficiaires** | L'astreinte (réveillée seulement pour une vraie urgence), les clients, les KAM, le CEO (les renouvellements sont protégés) |
| **Métriques** | Résultat : satisfaction après résolution, au moins 8 sur 10. Levier : délai de première réponse, moins de 15 minutes. Qualité : 100 % des urgences escaladées à temps |
| **Déclencheurs** | Le formulaire de réclamation et la boîte email du support ; un filet de sécurité toutes les 5 minutes ; une demande de note toutes les heures |
| **Oui humain** | Remboursement, avoir, geste commercial, annulation, engagement auprès d'un prestataire, et tout montant au-dessus de 0 euro |
| **Comment on sait que ça marche** | Dans 3 mois, 100 % des réclamations ont une réponse en moins de 15 minutes, toutes les urgences sont escaladées et la satisfaction est au moins à 8 sur 10 |
| **Critère d'arrêt** | Une seule promesse d'argent sans validation, ou une urgence non escaladée |

**Les données d'entrée, lues dans Supabase :**

| Table | Colonnes utilisées | Pour quoi faire |
|---|---|---|
| `support_tickets` | `message`, `channel`, `from_email`, `from_name`, `received_at`, `language` | La réclamation elle-même |
| `contacts`, `companies` | le client, son groupe et son KAM (`owner_id`) | Qui se plaint, qui prévenir |
| `events` | l'événement en cours ou dans les 7 jours, son event manager | Le contexte de la réclamation |
| `astreinte` | `full_name`, `phone`, `slack_user_id`, `region`, `starts_at`, `ends_at` | Qui réveiller, cette nuit, dans cette région |
| `agent_actions` | actions d'argent en attente de oui (`requires_human_yes`) | Ne rien accorder sans validation |

Il écrit dans `support_tickets` (`category`, `severity`, `reply_text`, `first_response_at`, `escalated_at`, `kam_notified_at`, `csat`) et dans `agent_actions`, par des fonctions SQL appelées par n8n (`n8n_contexte_client`, `n8n_enregistrer_reclamation`, `n8n_noter_escalade`…).

**Le workflow :**

```mermaid
flowchart LR
  F["Formulaire ou<br/>email du client"]:::declencheur --> X["Lire le contexte client"]:::base --> G["Gemini : catégorie,<br/>gravité, réponse"]:::modele --> H["Oui humain ?<br/>argent, annulation"]:::code --> R["Répondre au client"]:::email --> S["Enregistrer<br/>la réclamation"]:::base
  S --> U{"Urgent ?"}
  U -- oui --> A["Réveiller l'astreinte :<br/>Slack et SMS"]:::humain
  S --> KQ{"Prévenir le KAM ?"} -- oui --> K["Slack au KAM"]:::humain
  S --> M{"Argent ou<br/>engagement ?"} -- oui --> V["Proposer l'action,<br/>attendre le oui"]:::humain
  T["Toutes les 5 min :<br/>filet de sécurité"]:::declencheur --> FS["Urgences non escaladées,<br/>réclamations sans réponse"]:::base
  classDef declencheur fill:#334155,color:#fff,stroke:#334155
  classDef base fill:#1F8A5B,color:#fff,stroke:#1F8A5B
  classDef code fill:#C46A12,color:#fff,stroke:#C46A12
  classDef modele fill:#2563EB,color:#fff,stroke:#2563EB
  classDef humain fill:#7C3AED,color:#fff,stroke:#7C3AED
  classDef email fill:#C2410C,color:#fff,stroke:#C2410C
```

Capture du workflow n8n : à ajouter par Alexandre dans `docs/workflows/`. Le workflow à importer : `.claude/skills/naboo/assets/n8n-reclamations-24-7-api.json`.
Fichiers : `livrables/agents/agent-3-reclamations.md`, `livrables/prompts/agent-ops.md`, `livrables/tests/agent-ops.md`, `livrables/supabase/12-reclamations-api-n8n.sql`.

### Agent 4 : Rédiger les comptes rendus

| | |
|---|---|
| **Le problème** | Après un rendez-vous, le commercial ne met pas le CRM à jour et oublie de relancer. Des deals meurent en silence : 20 % des deals ouverts n'ont aucune activité depuis 45 jours (données d'exemple) |
| **Ce qu'il fait** | Il transforme les notes d'un rendez-vous en compte rendu dans le CRM : résumé, besoins, prochaine action datée, étape du deal, email de suivi. Chaque jour, il rappelle aux commerciaux les deals qui dorment |
| **Responsable** | Maxim Duprat |
| **Bénéficiaires** | Les commerciaux (tout est rédigé pour eux), le head of sales (un pipeline fiable), le CEO (une prévision juste), les agents 1 et 2 (des données à jour) |
| **Métriques** | Résultat : moins de 5 % de deals sans activité depuis 45 jours. Levier : au moins 90 % des rendez-vous avec une prochaine action datée. Qualité : au moins 70 % des comptes rendus validés sans correction |
| **Déclencheurs** | Le formulaire de notes (`http://localhost:5678/form/naboo-compte-rendu-formulaire`) ; le rappel quotidien des deals qui dorment |
| **Oui humain** | Le commercial valide ou corrige le compte rendu dans Slack avant toute écriture dans le CRM. L'email de suivi reste un brouillon |
| **Garde-fous (dans le code)** | Aucun montant qui n'est pas dans les notes ; pas d'étape « gagné » sans signature écrite ; aucune remise, gratuité ni pourcentage dans l'email |
| **Comment on sait que ça marche** | Dans 3 mois, moins de 5 % de deals dormants et 90 % de rendez-vous avec une prochaine action datée |
| **Coût** | Environ 1 400 jetons par compte rendu : moins d'un centime de dollar |
| **Critère d'arrêt** | Moins de 50 % de comptes rendus validés sans correction sur un mois |

**Les données d'entrée :**

| Source | Colonnes utilisées | Pour quoi faire |
|---|---|---|
| Formulaire n8n | les notes ou la transcription, le nom du compte, le commercial | Ce qui s'est dit au rendez-vous |
| `companies` | `id`, `nom`, `pays` | Retrouver le compte à partir du nom écrit dans les notes |
| `v_agent4_contexte_compte` | le deal ouvert de `deals` (`type`, `stage`, `amount`, `probability`, `countries_covered`, `close_date`), les `contacts` du compte, les 3 dernières `activities` | Le contexte du compte pour Gemini |
| `v_agent4_deals_ouverts` | `jours_sans_activite`, `valeur_ponderee`, `owner_id` | Le rappel des deals qui dorment |
| `v_config_publiee` | la version publiée dans le studio | Prompt, modèle, garde-fous, heure du rappel |

Il écrit dans : `activities` (le compte rendu et la prochaine action), `deals` (`stage`, si le commercial valide le changement) et `agent_actions` (la proposition et la décision).

**Le workflow :**

```mermaid
flowchart LR
  F["Formulaire :<br/>notes du rendez-vous"]:::declencheur --> V["Lire la version publiée"]:::base --> C["Retrouver le compte"]:::code --> X["Lire le contexte :<br/>deal, contacts, activités"]:::base
  X --> G["Gemini : résumé, besoins,<br/>prochaine action, étape, email"]:::modele --> VE["Vérifier : montants,<br/>étape, promesses"]:::code --> J["Journal : proposition"]:::base
  J --> S["Slack : le commercial<br/>valide ou corrige"]:::humain --> A["Écrire l'activité"]:::base --> D["Changer l'étape du deal"]:::base --> B["Brouillon de suivi<br/>dans Gmail"]:::email
  C -- compte introuvable --> Q["Slack : demander<br/>le compte"]:::humain
  T["Rappel quotidien"]:::declencheur --> O["Lire les deals ouverts"]:::base --> R["Deals sans activité<br/>depuis 45 jours"]:::code --> SR["Slack : rappel<br/>au commercial"]:::humain
  classDef declencheur fill:#334155,color:#fff,stroke:#334155
  classDef base fill:#1F8A5B,color:#fff,stroke:#1F8A5B
  classDef code fill:#C46A12,color:#fff,stroke:#C46A12
  classDef modele fill:#2563EB,color:#fff,stroke:#2563EB
  classDef humain fill:#7C3AED,color:#fff,stroke:#7C3AED
  classDef email fill:#C2410C,color:#fff,stroke:#C2410C
```

1. Le commercial colle ses notes dans le formulaire.
2. Le code retrouve le compte dans `companies`. S'il ne le trouve pas, il demande le compte au commercial dans Slack.
3. Gemini classe l'échange (démo, réunion, appel, email, note), résume, liste les besoins, fixe la prochaine action et sa date, propose l'étape du deal et rédige l'email de suivi.
4. Le code vérifie : pas de montant inventé, pas de « gagné » sans signature, pas de remise.
5. Le commercial valide dans Slack. Alors seulement, l'activité est écrite, l'étape change et le brouillon de suivi est créé.

Le workflow complet dans n8n, nœud par nœud (cliquer pour agrandir) :

[![Workflow n8n de l'agent 4](docs/workflows/agent-4-compte-rendu.svg)](docs/workflows/agent-4-compte-rendu.svg)

Fichiers : `livrables/agents/agent-4-compte-rendu.md`, `livrables/prompts/agent-compte-rendu-v1.md`, `livrables/n8n/agent-compte-rendu/`, `crm/n8n/agent-compte-rendu.json`.

### Ajouter la capture d'un workflow

Deux façons :
- une capture d'écran de n8n, enregistrée dans `docs/workflows/` (par exemple `agent-3-reclamations.png`) ;
- ou le schéma dessiné depuis l'export du workflow : `python3 tools/dessiner_workflow.py mon-workflow.json docs/workflows/agent-3-reclamations.svg`.

Puis on ajoute l'image dans la section de l'agent : `![Workflow n8n de l'agent 3](docs/workflows/agent-3-reclamations.png)`.

## Ce qui reste à faire avant vendredi 9 h

| Quoi | Qui |
|---|---|
| Pousser l'agent 2 : workflow n8n, prompt, résultats sur ses 10 cas | Corentin |
| Lancer l'agent 3 sur ses 10 cas avec le modèle et reporter les résultats (`livrables/tests/agent-ops.md`, fiche d'évaluation) | Alexandre |
| Signer les briefs (le membre qui joue le CEO) et écrire le brief de l'agent 4 | le groupe |
| Faire les slides de la présentation de 15 minutes | le groupe |

## Lancer le projet

**Le CRM** (Next.js et Supabase) :

```bash
cd crm
npm install
npm run dev      # http://localhost:3100
```

Les variables d'environnement vont dans `crm/.env.local`, jamais dans le repo : liste dans `crm/README.md`.

**Les workflows n8n** : importer les fichiers de `crm/n8n/`, puis créer les credentials (Gemini, Supabase, Slack, Gmail, secret du studio).
Le guide : `crm/n8n/README.md`. Les clés vivent seulement dans les credentials de n8n.

**Le studio des agents** (page `/agents` du CRM) : modifier le prompt et les réglages d'un agent, l'essayer, le lancer sur ses 10 cas, puis publier une version.
La publication est refusée sous 9 cas réussis sur 10, ou si un cas critique échoue. n8n lit la version publiée à chaque exécution.

**Les tests** :

```bash
python3 tools/check_skill.py                                   # contrôles du repo, dont aucune clé API
node --test livrables/n8n/agent-activation/activation-contrats.test.js
node --test livrables/n8n/agent-compte-rendu/compte-rendu.test.js
node --test livrables/n8n/scoring-leads.test.js
python3 .claude/skills/naboo/scripts/lead_router.py test       # agent revenue : règles
python3 .claude/skills/naboo/scripts/ops_guard.py test         # agent ops : règles
```

**Aucune clé API dans ce repo.** Une clé collée par erreur : on la supprime, puis on en crée une nouvelle.

## Le scoring des leads

Le workflow qui note chaque lead entrant : il sert l'agent 2 et la page Leads du CRM.

Chaque lead est noté par un **workflow n8n** : Gemini classe le poste, le secteur et la source, puis le code applique le barème ci-dessous.
Le workflow calcule deux notes sur 100 :

- le **fit** : est-ce la bonne personne, dans la bonne entreprise ?
- l'**intent** : est-ce le bon moment ?

Il écrit trois colonnes dans la table `leads` de Supabase :
- `lead_score` : la note sur 100, moyenne du fit et de l'intent ;
- `priority` : P1, P2, P3 ou P4 ;
- `score_reason` : pourquoi ce score, avec le fit, l'intent et le détail des points.

Le guide pour construire ce workflow : `livrables/n8n/README.md`.

Notre cible : les grands groupes du CAC 40 et du S&P 500, qui organisent beaucoup de séminaires dans plusieurs pays.

### Fit : la bonne personne dans la bonne entreprise (100 points)

- **Poste : 35 points.** Sans la bonne personne, pas de réservation, même dans le plus grand groupe. C'est le plus gros bloc.
  - Décideur (DRH, Head of People) ou responsable événementiel : 35. L'un signe, l'autre réserve.
  - Office manager, travel manager : 25. Il organise, mais signe rarement.
  - RH non décideur : 15. Il influence seulement.
  - Développeur, comptable, juridique : 0. Ce n'est pas lui qui organise les séminaires.
- **Taille du groupe : 25 points.** Plus de salariés, c'est plus d'équipes, donc plus de séminaires. Un contrat multinational ne se signe qu'avec un grand groupe.
  - 150 000 salariés et plus : 25 ; 75 000 et plus : 20 ; 30 000 et plus : 12 ; moins : 4.
  - Pas plus de 25 : une grande entreprise sans le bon contact ne rapporte rien.
- **CAC 40 ou S&P 500 : 15 points.** C'est la liste des 405 cibles du pari ×10.
  - Un bonus moyen : ces groupes sont déjà grands, la taille compte donc déjà en partie.
- **Secteur : 10 points.** Les secteurs de bureau font plus de séminaires que l'industrie. Ce sont aussi les clients connus de Naboo.
  - Conseil, banque, assurance, tech : 10 ; télécom, communication, pharma, santé : 8 ; énergie, agroalimentaire, distribution : 6 ; industrie, matériaux, automobile, logistique, mobilité : 4.
  - Le plus petit bloc : le secteur est déduit du nom de l'entreprise, et il le restera tant que Clay ne l'a pas confirmé.
- **Multinational : 15 points.** C'est notre pari : un contact en filiale est la porte d'entrée d'un contrat qui couvre tous les pays du groupe.
  - Contact en filiale : 10. Groupe qui nous écrit depuis plusieurs pays : 5 de plus.
  - Autant que l'indice, car c'est le cœur de la stratégie.
- **Pays non couvert : moins 20 points.** Naboo ne peut pas organiser d'événement dans un pays où il n'opère pas.
  - Assez pour sortir le lead des priorités, sauf s'il est parfait partout ailleurs.

### Intent : le bon moment (100 points)

- **Source : 50 points.** Le meilleur signal de timing, c'est qu'il nous ait demandé quelque chose. C'est la moitié de l'intent.
  - Demande entrante ou formulaire : 50. Il a levé la main.
  - Événement RH : 40. On lui a parlé, mais il n'a rien demandé.
  - Recommandation : 35. Un client nous ouvre la porte, mais lui n'a rien demandé.
  - Signal Clay : 15. Un indice détecté, sans contact.
  - Prospection LinkedIn : 10. C'est nous qui écrivons.
- **Fraîcheur : 25 points.** Un lead refroidit vite : c'est le speed to lead du cours.
  - Moins de 24 heures : 25 ; moins de 3 jours : 15 ; moins de 7 jours : 8 ; au-delà : 0.
  - Les points baissent tout seuls avec le temps.
- **Comité d'achat : 15 points.** Plusieurs personnes de la même entreprise nous contactent : le projet circule en interne.
  - Une autre personne : 10. Deux ou plus : 15.
- **Engagement : 10 points.** Il nous a déjà répondu.
  - Contacté : 5. Qualifié : 10.
  - Petit bloc, car il dépend surtout de nous.

### Les quatre cases

- **Le seuil : 60 sur 100** sur un axe pour qu'il compte.
  - Un décideur (35) dans un grand groupe (25) atteint déjà 60 de fit.
  - Une demande entrante reçue aujourd'hui (50 + 25) atteint 75 d'intent.
  - Une prospection LinkedIn, même fraîche (10 + 25), n'y arrive pas seule.
- **P1, à appeler cette semaine** : fit et intent à 60 ou plus. On appelle dans l'heure.
- **P2, à nurturer** : bon fit, intent faible. Séquence de quatre emails sur quatre semaines.
- **P3, piège** : forte intention, mais pas la bonne personne ou la bonne entreprise. Réponse courte, pas de temps commercial.
- **P4, ne pas contacter** : ni fit ni intent.

### Les garde-fous

- **Email personnel** (gmail, hotmail…) pour un salarié de grand groupe : le fit est plafonné à 40. On ne peut pas vérifier qu'il travaille vraiment dans ce groupe. Il ne peut donc pas être P1.
- **Doublon** (même entreprise et même téléphone) : P4 d'office. On traite la fiche d'origine.
- **Email mal formé** : pas de pénalité, car c'est une faute de frappe. On appelle par téléphone.

### Qui fait quoi

- **Gemini classe, il ne compte pas.** Il range le poste écrit librement dans la bonne case (« Chief People Officer » = Head of People), devine le secteur et repère une adresse personnelle. Il répond en sortie structurée, avec des listes fermées.
- **Le code compte.** Il applique les points ci-dessus, toujours de la même façon : chaque note s'explique point par point. Ce code est dans `livrables/n8n/scoring-leads.js`, testé par 15 tests.
- **La base trie.** La vue `v_leads_tries` classe les leads par priorité (P1, P2, P3, P4), puis par note de la plus haute à la plus basse. Les leads pas encore notés sont à la fin.
- **Le barème est modifiable sans code** pour les postes, les sources et les secteurs : table `scoring_rules`, lue par le workflow à chaque passage.

### Quand les leads sont notés

- **Toutes les 15 minutes :** les leads sans note, et leurs collègues de la même entreprise (leur comité d'achat a changé).
- **Chaque jour à 6 h :** tous les leads, car la fraîcheur baisse avec le temps et l'engagement change.
- **Quand on envoie des leads au workflow** (webhook) : il les crée puis les note.
- **Quand une donnée qui compte change** (poste, entreprise, effectif, indice, source, pays, email, téléphone), la base vide la note : le lead est noté de nouveau au passage suivant.

### Vérifier que tout est cohérent

- **Le calcul :** `node --test livrables/n8n/scoring-leads.test.js` (15 tests qui reprennent ce barème).
- **La base :** `livrables/supabase/tests-scoring.sql` dans le SQL Editor de Supabase. Il vérifie les colonnes, l'absence d'ancien calcul, le barème, le tri et la remise à zéro. Résultat attendu : « 7 tests réussis ».
- Si vous changez un point, changez-le aussi dans ce README, dans `scoring-leads.js` (ou `scoring_rules`) et dans `scoring-leads.test.js`.

## Ce qu'il y a dedans

```
.github/workflows/check.yml   contrôles automatiques à chaque push
tools/                       check_skill.py, run_sql_tests.py, check_output.py
tests/                       demandes de test du skill et réponses à vérifier
schema.sql                   le schéma réel du CRM dans Supabase, demandé à la racine pour vendredi
crm/                         le CRM (Next.js et Supabase), le studio des agents, les workflows n8n des agents 1 et 4
livrables/                   ce que le repo doit contenir vendredi à 9 h : briefs signés, prompts, jeux de test,
                             fiche d'évaluation, réponses de jeudi, registre des agents, réponses aux questions du CEO
.claude/skills/naboo/
├── SKILL.md            la page d'entrée : hypothèses, chiffres clés, méthode, que lire selon la tâche
├── references/         le détail par sujet (business, croissance, briefs, CRM, agents, entretiens, pitch, notes de cours)
├── scripts/            projection.py, seed_data.py, lead_router.py (agent revenue), ops_guard.py (agent ops)
└── assets/             schema.sql, hypothèses, cibles du pari, jeux de test, workflow n8n, modèle de brief
```

Pour comprendre Naboo et nos hypothèses, commence par `.claude/skills/naboo/SKILL.md`.

## Installer le skill

**Claude Code** : clone le dépôt et travaille dedans. Le skill est dans `.claude/skills/naboo/`, Claude Code le charge automatiquement pour ce projet.
Pour l'avoir dans tous tes projets, copie le dossier dans `~/.claude/skills/naboo/`.

```bash
git clone [URL du dépôt]
cd [nom du dépôt]
claude
```

**Claude (application web ou desktop)** : zippe le dossier `.claude/skills/naboo/` (le fichier `SKILL.md` doit être à la racine du zip, dans un dossier `naboo/`)
et importe-le dans les réglages de skills, si ton organisation le permet.

**Autres outils (Cursor, ChatGPT…)** : donne-leur `SKILL.md` en contexte, puis les fichiers de `references/` utiles à la tâche.

## Utiliser les outils

Depuis `.claude/skills/naboo/` :

```bash
python3 scripts/projection.py pays      # projection du chiffre d'affaires par pays
python3 scripts/projection.py compte    # valeur d'un compte (exemple « Apple »)
python3 scripts/projection.py fuite     # chiffre d'affaires perdu par les demandes traitées trop tard
python3 scripts/projection.py capture   # chiffre d'affaires selon la capture des budgets sous contrat
python3 scripts/projection.py pari      # le pari recalculé : 405 cibles, objectif ×10
python3 scripts/lead_router.py test     # agent revenue : les 10 demandes de test
python3 scripts/ops_guard.py test       # agent ops : les 10 réclamations de test

psql "$DATABASE_URL" -f assets/schema.sql
python3 scripts/seed_data.py > seed.sql   # ajoute --echelle 0.1 pour une version légère (Supabase)
psql "$DATABASE_URL" -f seed.sql
```

Python 3 suffit, sans aucune bibliothèque. Le schéma et les requêtes ont été testés sur Postgres 16.

## Les contrôles automatiques

À chaque push, la GitHub Action (`.github/workflows/check.yml`) lance :

- `tools/check_skill.py` : liens entre fichiers, montants en toutes lettres, chiffres clés présents, fichiers JSON, scripts,
  tests des briefs 1 et 8, même résultat entre le routeur Python et le workflow n8n, `schema.sql` de la racine complet (CRM, scoring, réclamations, studio),
  liste des 540 cibles du pari, et **aucune clé API dans le dépôt** ;
- `tools/run_sql_tests.py` : le schéma du CRM, les données d'exemple (2025 doit donner 4 000 clients et 17 millions d'euros) et les 22 requêtes, sur un vrai Postgres.

En local : `python3 tools/check_skill.py` (et `python3 tools/run_sql_tests.py` si tu as Postgres).

## Tester le skill avec Claude

`tests/cases.json` contient 8 demandes typiques du groupe (pitch, vue CEO, agent speed to lead, chiffre 2026, entretien, nouveau brief, le pari, la question du CEO de mardi).
Lance-les avec Claude, colle chaque réponse dans `tests/sorties/<id>.md`, puis lance `python3 tools/check_output.py`.
Le script vérifie les chiffres attendus et le style. Un exemple de réponse conforme est déjà dans `tests/sorties/chiffre-2026.md`.

## Règles pour le groupe

1. **Rien ne se construit sans one-page brief signé** (`references/briefs/one-page-briefs.md`).
2. **Un chiffre ne vit qu'à un seul endroit.** Si tu changes un chiffre, change-le à sa place d'origine (voir « Règles de mise à jour » dans `SKILL.md`).
3. **Chaque chiffre a un statut, une source et une date.** Pas de chiffre inventé.
4. **Tout en français, montants en toutes lettres** (« 17 millions d'euros »).
5. **Une modification = une ligne dans `CHANGELOG.md`**, avec ton nom.
6. Travaille sur une branche et ouvre une pull request pour tout changement d'hypothèse ou de chiffre clé.

## Avertissement

Les données de `scripts/seed_data.py` sont **fictives** (noms inventés, domaines en `.example`). Elles servent à construire et démontrer le CRM.
Les chiffres de Naboo viennent de sources publiques datées (`references/business/sources.md`) ou sont des hypothèses signalées comme telles.
