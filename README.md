# Projet Naboo : le contexte partagé du groupe

Cours « CRM for Revenue », Eugenia School, semaine du 7 décembre 2026.

Ce dépôt contient **un seul skill, `naboo`**, qui centralise tout ce que le groupe sait sur Naboo :
faits sourcés, hypothèses fixées avec l'encadrant, unit economics, modèle de croissance, one-page briefs,
CRM (schéma SQL, données d'exemple, requêtes), agents IA, kit d'entretien, slides et pitch.

Le but : que chaque membre du groupe, et son Claude, travaille avec **exactement le même contexte**.

## Le scoring des leads

Chaque lead reçoit deux notes sur 100, calculées automatiquement dans Supabase à chaque lead créé ou modifié :

- le **fit** : est-ce la bonne personne, dans la bonne entreprise ?
- l'**intent** : est-ce le bon moment ?

Notre cible : les grands groupes du CAC 40 et du S&P 500, qui organisent beaucoup de séminaires dans plusieurs pays.

### Fit : la bonne personne dans la bonne entreprise (100 points)

| Critère | Points | Pourquoi ce critère | Pourquoi ce nombre |
|---|---|---|---|
| Poste | 35 | Sans la bonne personne, il n'y a pas de réservation, même dans le plus grand groupe. | Le plus gros bloc : un tiers du fit. Décideur (DRH, Head of People) ou responsable événementiel : 35, car l'un signe et l'autre réserve. Office manager ou travel manager : 25, il organise mais signe rarement. RH non décideur : 15, il influence seulement. Développeur, comptable : 0. |
| Taille du groupe | 25 | Plus de salariés, c'est plus d'équipes, donc plus de séminaires. Un contrat multinational ne se signe qu'avec un grand groupe. | Un quart du fit, pas plus : une grande entreprise sans le bon contact ne rapporte rien. 150 000 salariés et plus : 25 ; 75 000 : 20 ; 30 000 : 12 ; moins : 4. |
| CAC 40 ou S&P 500 | 15 | C'est la liste des 405 cibles du pari ×10. | Un bonus moyen : ces groupes sont déjà grands, la taille compte donc déjà en partie. |
| Secteur | 10 | Les secteurs de bureau (conseil, banque, assurance, tech) font plus de séminaires que l'industrie. Ce sont aussi les clients connus de Naboo. | Le plus petit bloc, car le secteur est déduit du nom de l'entreprise. Il restera petit tant que Clay ne l'a pas confirmé. Bureau : 10 ; télécom, pharma : 8 ; énergie, agroalimentaire : 6 ; industrie : 4. |
| Multinational | 15 | C'est notre pari : un contact en filiale est la porte d'entrée d'un contrat qui couvre tous les pays du groupe. | Autant que l'indice, car c'est le cœur de la stratégie. Contact en filiale : 10. Groupe qui nous écrit depuis plusieurs pays : 5 de plus. |
| Pays non couvert | moins 20 | Naboo ne peut pas organiser d'événement dans un pays où il n'opère pas. | Assez pour sortir le lead des priorités, sauf s'il est parfait partout ailleurs. |

### Intent : le bon moment (100 points)

| Critère | Points | Pourquoi ce critère | Pourquoi ce nombre |
|---|---|---|---|
| Source | 50 | Le meilleur signal de timing, c'est qu'il nous ait demandé quelque chose. | La moitié de l'intent. Demande entrante ou formulaire : 50, il a levé la main. Événement RH : 40, on lui a parlé. Recommandation : 35, un client nous ouvre la porte mais lui n'a rien demandé. Signal Clay : 15. Prospection LinkedIn : 10, c'est nous qui écrivons. |
| Fraîcheur | 25 | Un lead refroidit vite : c'est le speed to lead du cours. | Un quart de l'intent, qui baisse tout seul : 25 le premier jour, 15 jusqu'à 3 jours, 8 jusqu'à 7 jours, puis 0. |
| Comité d'achat | 15 | Plusieurs personnes de la même entreprise nous contactent : le projet circule en interne. | Une autre personne : 10. Deux ou plus : 15. |
| Engagement | 10 | Il nous a déjà répondu. | Petit bloc, car il dépend surtout de nous : 5 s'il est contacté, 10 s'il est qualifié. |

### Les quatre cases

Il faut 60 sur 100 sur un axe pour qu'il compte.
Avec ce seuil, un décideur (35) dans un grand groupe (25) atteint déjà 60 de fit. Une demande entrante reçue aujourd'hui (50 + 25) atteint 75 d'intent. En revanche, une prospection LinkedIn, même fraîche (10 + 25), n'y arrive pas seule.

| | Intent faible | Intent fort (60 et plus) |
|---|---|---|
| **Fit fort (60 et plus)** | **P2, à nurturer** : séquence de quatre emails | **P1, à appeler cette semaine** : dans l'heure |
| **Fit faible** | **P4, ne pas contacter** | **P3, piège** : réponse courte, pas de temps commercial |

### Les garde-fous

- **Email personnel** (gmail, hotmail…) pour un salarié de grand groupe : le fit est plafonné à 40. On ne peut pas vérifier qu'il travaille vraiment dans ce groupe. Il ne peut donc pas être P1.
- **Doublon** (même entreprise et même téléphone) : P4 d'office. On traite la fiche d'origine.
- **Email mal formé** : pas de pénalité, car c'est une faute de frappe. On appelle par téléphone.

Le détail complet, champ par champ, avec des exemples réels : `livrables/scoring-leads.md`. Les points se changent sans code, dans la table `scoring_rules`.

## Ce qu'il y a dedans

```
.github/workflows/check.yml   contrôles automatiques à chaque push
tools/                       check_skill.py, run_sql_tests.py, check_output.py
tests/                       demandes de test du skill et réponses à vérifier
schema.sql                   le schéma du CRM, demandé à la racine pour vendredi (copie de assets/schema.sql)
livrables/                   ce que le repo doit contenir vendredi à 9 h : briefs signés, prompts, jeux de test,
                             fiche d'évaluation, réponses de jeudi, registre des agents, réponses aux questions du CEO
.claude/skills/naboo/
├── SKILL.md            la page d'entrée : hypothèses, chiffres clés, méthode, que lire selon la tâche
├── references/         le détail par sujet (business, croissance, briefs, CRM, agents, entretiens, pitch, notes de cours)
├── scripts/            projection.py, seed_data.py, lead_router.py (agent revenue), ops_guard.py (agent ops)
└── assets/             schema.sql, hypothèses, cibles du pari, jeux de test, workflow n8n, modèle de brief
```

Commence par lire `.claude/skills/naboo/SKILL.md`.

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
  tests des briefs 1 et 8, même résultat entre le routeur Python et le workflow n8n, `schema.sql` de la racine à jour,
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
