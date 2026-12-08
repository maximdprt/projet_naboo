# Projet Naboo : le contexte partagé du groupe

Cours « CRM for Revenue », Eugenia School, semaine du 7 décembre 2026.

Ce dépôt contient **un seul skill, `naboo`**, qui centralise tout ce que le groupe sait sur Naboo :
faits sourcés, hypothèses fixées avec l'encadrant, unit economics, modèle de croissance, one-page briefs,
CRM (schéma SQL, données d'exemple, requêtes), agents IA, kit d'entretien, slides et pitch.

Le but : que chaque membre du groupe, et son Claude, travaille avec **exactement le même contexte**.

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
