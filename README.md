# Projet Naboo : le contexte partagé du groupe

Cours « CRM for Revenue », Eugenia School, semaine du 7 décembre 2026.

Ce dépôt contient **un seul skill, `naboo`**, qui centralise tout ce que le groupe sait sur Naboo :
faits sourcés, hypothèses fixées avec l'encadrant, unit economics, modèle de croissance, one-page briefs,
CRM (schéma SQL, données d'exemple, requêtes), agents IA, kit d'entretien, slides et pitch.

Le but : que chaque membre du groupe, et son Claude, travaille avec **exactement le même contexte**.

## Le scoring des leads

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
