---
name: naboo
description: Contexte unique et partagé du projet Naboo (plateforme française de séminaires et d'événements d'entreprise), cours CRM for Revenue à Eugenia School - faits sourcés 2022-2026, hypothèses fixées avec l'encadrant (commission 15 % = 10 % prestataire + 5 % client, croissance comme métrique, focus États-Unis), le pari du groupe (405 grands groupes du CAC 40 et du S&P 500, ×10), unit economics, fuites de la baignoire, 8 one-page briefs, CRM prêt à l'emploi (schéma SQL, données d'exemple, 22 requêtes testées dont « Qui j'appelle cette semaine »), 12 agents IA dont l'agent revenue et l'agent ops (n8n, Gemini ou Mistral), jeux de test, kit d'entretien CEO, slides et pitch de 15 minutes. Utilise ce skill dès que la conversation touche Naboo, le cours, le CRM, les agents, les automatisations, le pitch, les slides, un entretien ou un chiffre du projet, même si le mot Naboo n'est pas répété.
---

# Naboo : le contexte partagé du groupe

Ce skill est la **source unique de vérité** du groupe. Tout le monde construit à partir de lui : le CRM, les agents, les automatisations,
les slides, les entretiens. Les mêmes chiffres, les mêmes hypothèses et le même vocabulaire partout.
Lis cette page en entier, puis seulement les fichiers utiles à ta tâche (tableau « Que lire selon la tâche »).

## Le projet en une phrase

Dans le cours « CRM for Revenue » (Eugenia School, semaine du 7 décembre 2026), le groupe analyse le business de Naboo,
puis construit pour Naboo un CRM, des agents IA et un pitch, tous au service d'une seule métrique : **la croissance du chiffre d'affaires**.

| Jour | Ce qu'on fait | Question du CEO | Point de départ |
|---|---|---|---|
| Lundi 7 décembre | Comprendre le business : problèmes, métriques, données, tests | Checkpoint : la réponse, la queen metric, deux fuites chiffrées | `references/briefs/one-page-briefs.md` |
| Mardi 8 décembre | Le CRM : Google Sheet, puis Supabase | « Qui j'appelle cette semaine, et combien on signe d'ici le 31 décembre ? » | `references/crm/build-guide.md` |
| Mercredi 9 décembre | Agent revenue (matin), agent ops (après-midi), dans n8n avec Gemini ou Mistral | « Un lead arrive. Que se passe-t-il sans que personne n'y touche ? » | `references/agents/priorities.md` |
| Jeudi 10 décembre | Pas de cours : 3 questions dans le repo | « Un client se plaint à 2 heures du matin. » | `livrables/reponses-jeudi.md` |
| Vendredi 11 décembre | Évaluation des agents, RGPD, présentation de 15 minutes | — | `references/pitch/deck-outline.md` |

Ce que le repo doit contenir vendredi à 9 h, et où : `livrables/README.md` (à la racine du dépôt).
Notation : présentation 40, repo 35, checkpoints 15, participation 10. Détail : `references/course/course-notes.md`.

## Naboo en une phrase

Naboo est la plateforme qui permet aux entreprises de réserver un séminaire ou un événement complet
(lieu, hébergement, repas, activités, transport) avec un seul interlocuteur et une seule facture.
Elle se présente aujourd'hui comme une plateforme d'achats événementiels pilotée par l'IA pour les grands groupes.

## La méthode : je signe, puis tu construis

Règle du cours : **rien ne se construit sans un one-page brief signé**. Chaque brief répond à quatre questions :

| # | Question | Ce qu'il faut écrire |
|---|---|---|
| 1 | Le problème business | Une phrase avec laquelle le CEO serait d'accord |
| 2 | La métrique qui bouge | De quelle valeur, à quelle valeur, pour qui |
| 3 | Les données nécessaires | Où elles se trouvent, qui les remplit |
| 4 | Comment on sait que ça marche | Le test, écrit avant la construction |

Les 8 briefs de Naboo sont prêts dans `references/briefs/one-page-briefs.md` :

1. demandes traitées trop tard (**agent revenue**) ; 2. budgets sous contrat non réservés ; 3. comptes qui ne s'étendent pas ;
4. rentabilité par pays inconnue ; 5. déploiement lent après signature ; 6. renouvellements préparés trop tard ;
7. paiements prestataires en retard ; 8. réclamations client traitées trop tard (**agent ops**).

Trois règles de la semaine : pas de build sans brief signé ; chaque agent a un responsable, une métrique et 10 cas de test écrits avant ;
une surprise par jour, que le système encaisse en direct.
Pour un nouveau sujet, copie `assets/one-page-brief-template.md`.

## Les hypothèses fixées avec l'encadrant

Utilise-les partout, sans les rediscuter, sauf décision du groupe (et mise à jour de ce fichier).

| Hypothèse | Valeur | Pourquoi |
|---|---|---|
| Commission moyenne (take rate) | **15 %** du volume réservé | Les sources donnent entre 13 et 17 % ; 15 % est le milieu prudent |
| Répartition de la commission | **10 % payés par le prestataire, 5 % payés par le client** | Double commission, comme Airbnb |
| Métrique qui compte | **La croissance du chiffre d'affaires** | Deux moteurs : l'expansion dans les comptes signés (plus d'équipes, plus d'événements) et l'ouverture de nouveaux pays |
| Chiffre d'affaires | volume réservé × 15 % | Ne jamais confondre volume réservé (GMV) et chiffre d'affaires |
| Focus pays | **les États-Unis** | Exemple de l'encadrant : un client coûte 2 000 euros à acquérir et rapporte 5 000 euros par an |

## Le pari du groupe

Nos hypothèses, pas des faits publics (`references/growth/pari.md`, commande `python3 scripts/projection.py pari`) :

- Le CAC 40 et le S&P 500 comptent **540 entreprises**. Naboo en aurait un quart : 135. Il reste **405 cibles** (et non 430).
- Le quart est sourcé pour le CAC 40 seulement (un quart sous contrat exclusif). Pour le S&P 500, on connaît sept clients : c'est notre hypothèse.
- Objectif ×10 : de 17 millions d'euros (2025) à **170 millions d'euros**, vers 2028.
- Si tout vient des 405 cibles : environ **378 000 euros** de chiffre d'affaires par groupe gagné et par an, soit 2,5 millions d'euros de volume.
- Modèle « une entreprise = un pays » : un groupe (`groups`), une entité par pays (`entities`), des contacts décideurs (`contacts.is_decision_maker`),
  un seul responsable de la relation par groupe (règle de Malt).
- Liste des 540 entreprises, avec leur statut chez Naboo : `assets/cibles-indices.csv`.

## Les chiffres clés à connaître par cœur

| Chiffre | Valeur | Statut |
|---|---|---|
| Création | 2022 à Paris, quatre cofondateurs : Maxime Eduardo (CEO), Antoine Servant, Lucien Bredin, Jean-Louis Villeminot | Fait |
| Chiffre d'affaires | environ 10 millions d'euros (2024), **17 millions d'euros (2025)**, objectif x3 en 2026, soit environ 50 millions d'euros ; 2026 non publié | Annoncé par Naboo |
| Volume réservé | 15 millions d'euros (2023), 60 millions d'euros (2024), environ 113 millions d'euros implicites en 2025 ; environ 300 millions de dollars d'événements gérés après le rachat de pro-ven (octobre 2026) ; objectif 1 milliard de dollars en 2027 | Annoncé / calcul |
| Rythme 2026 estimé | environ **35 millions d'euros** de chiffre d'affaires par an (octobre 2026), contre un objectif d'environ 50 millions d'euros | Estimation de l'équipe |
| Clients | **4 000 entreprises** ; trois quarts du CAC 40 clients ; **un quart du CAC 40 sous contrat exclusif** ; aux États-Unis : Uber, JP Morgan, Amazon, L'Oréal, GE Waters, Plaid, PG&E | Annoncé par Naboo |
| Revenu moyen par client | environ **4 250 euros** par an ; 150 000 euros à 1,5 million d'euros pour un grand compte | Calcul |
| Budgets sous contrat-cadre | 407 millions de dollars, soit environ **346 millions d'euros** (fin 2026) ; environ 75 % hors de France | Fait (presse) |
| International | plus de 50 % du chiffre d'affaires hors de France ; États-Unis environ 10 % | Annoncé par Naboo |
| Équipe | environ 180 salariés (Naboo, février 2026) ; 277 à 300 selon les agrégateurs | Annoncé / agrégateurs |
| Levées | 1,96 million d'euros (2022), 7,5 millions d'euros (fin 2023, annoncé en 2024), 20 millions d'euros (2025), 70 millions de dollars (2026) ; rachat de pro-ven (Royaume-Uni, octobre 2026) | Fait |
| Compte « Apple » développé | d'environ 3 600 à environ 94 000 euros par an : **x26** | Calcul |
| États-Unis | environ 340 clients, environ 1,7 million d'euros, CAC 2 000 euros, 5 000 euros par an, remboursé en environ 5 mois | Hypothèses |
| Fuite des demandes de démo | 200 demandes par mois, 30 % après 48 heures, 6 clients perdus : **25 500 euros chaque mois, 306 000 euros par an** | Exemple du cours |
| Capture des budgets | chaque point de capture vaut environ **520 000 euros** de chiffre d'affaires par an | Calcul |

## Que lire selon la tâche

| Tu dois… | Lis d'abord | Puis |
|---|---|---|
| Comprendre Naboo, citer un fait ou une source | `references/business/company.md`, `timeline.md` | `sources.md`, `customers-aarrr.md`, `market.md` |
| Faire un calcul (par client, par pays, par événement) | `references/business/unit-economics.md` | `references/growth/working-assumptions.md` |
| Chiffrer, projeter, justifier la métrique | `references/growth/growth-model.md` | `countries.md`, `account-expansion.md`, `revenue-leaks.md`, `scripts/projection.py` |
| Défendre ou recalculer le pari (×10, 405 cibles) | `references/growth/pari.md` | `assets/cibles-indices.csv`, `assets/pari-exemple.json` |
| Remplir un livrable de vendredi (prompts, tests, évaluation, jeudi) | `livrables/README.md` (racine du dépôt) | `livrables/fiche-evaluation.md`, `livrables/registre-agents.md` |
| Écrire ou relire un brief | `references/briefs/one-page-briefs.md` | `assets/one-page-brief-template.md` |
| Construire le CRM | `references/crm/build-guide.md` | `data-model.md`, `assets/schema.sql`, `kpi-queries.md`, `views.md`, `scripts/seed_data.py` |
| Définir ou calculer un KPI | `references/business/metrics.md` | `references/crm/kpi-queries.md` |
| Construire un agent ou une automatisation | `references/agents/priorities.md` | `agents.md`, `workflows.md`, `architecture.md` |
| Préparer ou débriefer un entretien | `references/discovery/method.md` | `question-bank.md`, `hypotheses.md`, `assets/answer-log.md` |
| Faire les slides ou le pitch | `references/pitch/pitch-guide.md` | `deck-outline.md`, `script.md`, `qa.md`, `design.md` |
| Savoir ce que l'encadrant a demandé | `references/course/course-notes.md` | — |
| Savoir ce qui est déjà décidé, et qui fait quoi | `references/course/decisions.md` | — |
| Voir des exemples de bon et de mauvais travail | `references/examples.md` | — |
| Comprendre un mot (NRR, CAC, speed to lead…) | `references/business/glossary.md` | — |

## Les outils prêts à l'emploi

```bash
# Projections (aucune installation)
python3 scripts/projection.py pays      # chiffre d'affaires projeté par pays, CAC, LTV ÷ CAC
python3 scripts/projection.py compte    # valeur d'un compte (exemple « Apple »)
python3 scripts/projection.py fuite     # chiffre d'affaires perdu par les demandes traitées trop tard
python3 scripts/projection.py capture   # chiffre d'affaires selon la capture des budgets sous contrat
python3 scripts/projection.py pari      # le pari recalculé : 405 cibles, objectif ×10, revenu par groupe et par pays

# Brief 1 : score et routage des demandes, avec les 10 demandes de test
python3 scripts/lead_router.py test     # seuil : 9 sur 10 ; résultat actuel : 10 sur 10
# Workflow n8n à importer : assets/n8n-speed-to-lead.json

# Brief 8 : gravité, escalade et oui humain de l'agent ops, avec les 10 réclamations de test
python3 scripts/ops_guard.py test       # seuil : 10 sur 10 ; résultat actuel : 10 sur 10

# CRM (Postgres ou Supabase)
psql "$DATABASE_URL" -f assets/schema.sql
python3 scripts/seed_data.py > seed.sql              # données d'exemple fictives : 4 000 clients et 17 millions d'euros en 2025
python3 scripts/seed_data.py --echelle 0.1 > seed.sql # version légère pour l'éditeur SQL de Supabase
psql "$DATABASE_URL" -f seed.sql
```

Les chemins sont relatifs au dossier de ce skill. Les scripts lisent leurs exemples dans `assets/`.

## Règles de fiabilité

- **Trois statuts, toujours visibles.** *Fait* : source publique datée. *Annoncé par Naboo* : déclaration non auditée.
  *Hypothèse* : choix ou calcul du groupe. Dans un livrable, une estimation se présente comme une estimation.
- **Pas de chiffre inventé.** Ce qui n'est pas public reste « à mesurer » ou devient une hypothèse explicite,
  avec la question à poser à Naboo (`references/discovery/question-bank.md`).
- **Date chaque chiffre.** Naboo triple de taille chaque année : un chiffre 2024 n'est pas un chiffre 2026.
- **Un chiffre donné par l'équipe Naboo en entretien prime sur la presse.** Note sa source (« CEO, 9 décembre ») et signale l'écart.
- **Données d'exemple** : celles de `scripts/seed_data.py` sont fictives. Elles servent à construire et tester, jamais à conclure sur Naboo.

## Règles de style

- Tout en **français**.
- **Montants en toutes lettres** : « 17 millions d'euros », « 1 milliard de dollars », jamais « 17 M€ » ni « 1 Md$ ».
- **Phrases courtes, directes et complètes.** Un chiffre par phrase quand c'est possible.
- Sur les slides : des mots clés et des schémas, un seul chiffre clé par bloc (`references/pitch/pitch-guide.md`).

## Règles de mise à jour (pour tout le groupe)

Ce skill vit dans un dépôt GitHub partagé. Pour qu'il reste la source unique de vérité :

1. **Un chiffre ne vit qu'à un seul endroit.** Les faits dans `references/business/`, les hypothèses dans `references/growth/working-assumptions.md`
   (et le fichier JSON correspondant dans `assets/`), les définitions de KPIs dans `references/business/metrics.md`. Les autres fichiers y renvoient.
2. **Chaque nouveau chiffre a un statut, une source et une date.**
3. **Si une hypothèse change**, mets à jour le tableau, le JSON, relance le script concerné, puis corrige les chiffres de cette page et du pitch.
4. **Un brief signé ne se modifie pas en silence** : ajoute une ligne « modifié le … par … ».
5. **Note chaque changement** dans le `CHANGELOG.md` du dépôt, et chaque décision dans `references/course/decisions.md`.
6. **Lance les contrôles avant de pousser** : `python3 tools/check_skill.py` à la racine du dépôt (la GitHub Action les relance à chaque push).

## Plan du skill

```
naboo/
├── SKILL.md                         cette page
├── references/
│   ├── course/course-notes.md       ce que l'encadrant a dit, jour par jour
│   ├── course/decisions.md          décisions du groupe, questions ouvertes, rôles
│   ├── examples.md                  exemples à ne pas faire / à faire
│   ├── briefs/one-page-briefs.md    les 8 briefs : problème, métrique, données, test
│   ├── business/                    faits, chiffres, clients, marché, KPIs, glossaire, sources
│   ├── growth/                      modèle de croissance, le pari, pays, comptes, fuites, hypothèses
│   ├── crm/                         guide de construction, modèle de données, 22 requêtes, vues
│   ├── agents/                      priorités, fiches des 12 agents, workflows, architecture
│   ├── discovery/                   méthode d'entretien, questions, hypothèses à tester
│   └── pitch/                       guide, plan des slides, script, questions du jury, charte
├── scripts/
│   ├── projection.py                projections : pays, compte, fuite, capture, pari
│   ├── ops_guard.py                 garde-fous de l'agent ops + test du brief 8
│   ├── lead_router.py               score et routage des leads + test du brief 1
│   └── seed_data.py                 données d'exemple fictives pour le CRM
└── assets/
    ├── schema.sql                   schéma du CRM (Postgres / Supabase)
    ├── *-exemple.json               hypothèses des projections
    ├── one-page-brief-template.md   modèle vide de brief
    ├── test-leads.json              les 10 demandes de test du brief 1
    ├── test-reclamations.json       les 10 réclamations de test du brief 8
    ├── cibles-indices.csv           les 540 entreprises du CAC 40 et du S&P 500, statut chez Naboo
    ├── n8n-speed-to-lead.json       workflow n8n du speed to lead
    └── answer-log.md                journal d'entretien
```
