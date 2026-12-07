# Naboo : modèle de croissance

Ce guide fixe **la direction** du projet. Le CRM (`references/crm/`), les agents (`references/agents/`) et le pitch (`references/pitch/`)
doivent tous la servir. Les faits et les unit economics de base sont dans `references/business/`.

## La direction en une phrase

Naboo doit faire croître son chiffre d'affaires (17 millions d'euros en 2025, objectif d'environ 50 millions d'euros en 2026)
avec deux moteurs, **faire grossir chaque compte signé** et **ouvrir de nouveaux pays** (les États-Unis d'abord),
et en **bouchant les fuites** qui font perdre du revenu à chaque étape du funnel.

## Pourquoi la croissance est la bonne métrique

- C'est ce que vise Naboo : tripler son chiffre d'affaires chaque année, atteindre 1 milliard de dollars de volume en 2027,
  avec une Série B de 70 millions de dollars levée pour les États-Unis.
- Elle résume les deux sujets qui comptent pour Naboo : l'international (plus de la moitié du chiffre d'affaires hors de France)
  et le développement des comptes après la signature.
- Les autres métriques (NRR, chiffre d'affaires par pays, CAC, vitesse de réponse) sont des **moteurs** ou des **freins** de la croissance.
  On les suit dans l'arbre ci-dessous, pas à sa place.
- Le nombre de clients seul serait trompeur : il met un groupe du CAC 40 au même niveau qu'une PME.

## L'arbre de la croissance

```
Croissance du chiffre d'affaires (année N par rapport à N-1)
└── Chiffre d'affaires = volume réservé × 15 % (10 % prestataire + 5 % client)
    = Σ pays [ comptes existants × revenu moyen × NRR  +  nouveaux comptes × revenu moyen × montée en charge ]
    │
    ├── MOTEUR 1 : expansion dans les comptes signés (NRR)
    │     revenu d'un compte = Σ équipes [ événements par an × personnes × jours × coût par personne ] × 15 %
    │     leviers : + équipes (marketing, sales, produit, tech, RH, direction)
    │               + fréquence (annuel → semestriel → trimestriel) + séminaire annuel d'entreprise
    │               + filiales et pays du même groupe ; + capture des budgets sous contrat (346 millions d'euros)
    │     fuites  : dépenses hors contrat (environ 10 %), équipes « one-shot », onboarding lent, contrat perdu au renouvellement
    │
    └── MOTEUR 2 : nouveaux comptes et nouveaux pays
          leviers : appels d'offres grands comptes, demandes de démo, rachats (BizMeeting, pro-ven), bureaux locaux
          fuites  : leads sans propriétaire, réponse tardive, mauvaise qualification
          coût    : nouveaux comptes × CAC du pays
          rentabilité : LTV ÷ CAC (cible au-dessus de 3), remboursement du CAC (cible moins de 12 mois)
```

Les formules exactes de chaque KPI sont dans `references/business/metrics.md`.

## La baignoire

Image du cours : ouvrir plus grand le robinet (plus d'acquisition) ne sert à rien si la baignoire fuit.
La croissance de Naboo, c'est **le robinet** (nouveaux comptes, nouveaux pays) **moins les trous** (les fuites des 8 étapes du funnel).
Chaque étape doit avoir **un responsable nommé et un chiffre suivi**.

Exemple du cours, adapté à Naboo : 200 demandes de démo par mois, 30 % traitées après 48 heures, 6 clients perdus par mois.
Au revenu moyen de Naboo (4 250 euros par client et par an), cela fait **25 500 euros de chiffre d'affaires annuel perdus chaque mois**,
soit **306 000 euros sur un an**.

Détail des 8 étapes, des fuites chez Naboo et du parcours automatisé d'une demande de démo : `references/growth/revenue-leaks.md`.

## Les chiffres clés du modèle (hypothèses de travail)

| Question | Réponse | Source du calcul |
|---|---|---|
| Combien rapporte un client ? | environ 4 250 euros par an en moyenne ; 150 000 euros à 1,5 million d'euros pour un grand compte | `references/business/` |
| Combien vaut un compte développé ? | 26 fois son premier séminaire : d'environ 3 600 à environ 94 000 euros par an | commande `compte` |
| Combien rapporte et coûte un client américain ? | 5 000 euros par an pour un CAC de 2 000 euros : remboursé en environ 5 mois, LTV ÷ CAC de 7,5 | `references/growth/countries.md` |
| Où peut aller le chiffre d'affaires 2026 avec le scénario de base ? | environ 26,9 millions d'euros (+58 %), loin des 50 millions d'euros visés | commande `pays` |
| Que rapportent les budgets déjà sous contrat ? | environ 46,7 millions d'euros de chiffre d'affaires à 90 % de capture ; chaque point de capture vaut environ 520 000 euros | commande `capture` |
| Combien coûte une réponse tardive aux demandes de démo ? | 25 500 euros chaque mois, 306 000 euros sur un an | commande `fuite` |

Lecture : de nouveaux clients seuls ne suffisent pas pour atteindre 50 millions d'euros. **Le levier principal est la capture
des budgets déjà signés** (346 millions d'euros), c'est-à-dire l'expansion dans les comptes. C'est le fil rouge du pitch.

## Fichiers de référence

| Besoin | Fichier |
|---|---|
| Les 8 étapes de la baignoire, les fuites chez Naboo, la demande de démo, le parcours automatisé | `references/growth/revenue-leaks.md` |
| Chiffres et hypothèses par pays, focus États-Unis | `references/growth/countries.md` |
| Valeur d'un compte selon ses équipes et sa fréquence (exemple « Apple ») | `references/growth/account-expansion.md` |
| Toutes les hypothèses de travail, leur origine, leur statut et la question qui les remplacerait | `references/growth/working-assumptions.md` |

## Le script de projection

`scripts/projection.py` ne demande aucune installation :

```bash
python3 scripts/projection.py pays    [hypotheses.json]  # chiffre d'affaires projeté par pays, CAC, LTV ÷ CAC, écart à l'objectif
python3 scripts/projection.py compte  [compte.json]      # ce que vaut un compte, étape par étape
python3 scripts/projection.py fuite   [fuite.json]       # chiffre d'affaires perdu par les demandes de démo traitées trop tard
python3 scripts/projection.py capture [capture.json]     # chiffre d'affaires selon la part des budgets sous contrat réellement réservée
```

Sans fichier, il utilise les exemples de `assets/`. Pour un nouveau scénario : copie l'exemple, change les valeurs, relance.
La sortie est un tableau Markdown avec des montants en toutes lettres.

## La phrase de pitch de l'encadrant

> « Nous gardons 15 % en moyenne sur chaque réservation. Nous avons 4 000 clients. Nous voulons nous développer aux États-Unis,
> où nous avons environ 340 clients et 1,7 million d'euros de chiffre d'affaires. Un client américain nous coûte 2 000 euros à acquérir
> et nous rapporte en moyenne 5 000 euros par an. Avec 600 nouveaux clients, nous pouvons viser environ 3,5 millions d'euros
> de chiffre d'affaires aux États-Unis l'an prochain. »

Les valeurs américaines sont des hypothèses de travail : dis-le une fois, clairement. Recalcule-les avec la commande `pays` si une hypothèse change.

## Règles

- Les valeurs de `working-assumptions.md` sont des **hypothèses de travail**. Dans un livrable, dis-le une fois, clairement.
- Dès que Naboo donne un vrai chiffre (CAC, chiffre d'affaires par pays, NRR), remplace l'hypothèse dans le fichier **et** dans le JSON du script.
- Raisonne toujours en deux segments (grands comptes et reste) : une moyenne sur 4 000 clients cache des comptes à plusieurs millions d'euros.
- Une fuite se chiffre toujours en euros de chiffre d'affaires, avec le calcul écrit en entier.
