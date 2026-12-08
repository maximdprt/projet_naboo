# Naboo : les agents IA

Chaque agent bouche une fuite de la baignoire (`references/growth/revenue-leaks.md`) et fait bouger un KPI de la croissance.
Les agents lisent et écrivent dans le CRM de `references/crm/` (tables, requêtes, journal `agent_actions`).
Leurs chiffres viennent de `references/business/`.

Naboo utilise déjà l'IA pour transformer un brief en devis en environ 10 minutes, et a automatisé 80 à 90 % de son back-office.
Ces agents ne refont pas ça : ils travaillent sur la **croissance commerciale**. Comme l'a dit l'intervenant :
« le RevOps, ce n'est pas plus de commerciaux, c'est faire mieux avec les mêmes ».

## La règle de priorisation

Un agent se construit à partir d'un one-page brief signé (`references/briefs/one-page-briefs.md`) : le brief donne le problème,
la métrique qui bouge, les données et le test à passer. Avant de construire un agent, réponds aussi à trois questions :

1. **Quel KPI fait-il bouger ?** (délai de réponse, NRR, équipes actives, capture, CAC, renouvellement…)
2. **Combien d'argent est en jeu ?** Calcule-le avec les unit economics (tableau ci-dessous).
3. **Comment mesurer l'effet en moins de 3 mois ?** (avant et après, ou comptes traités contre comptes non traités)

## Les 12 agents, par priorité

Les deux agents livrés mercredi : **1 (agent revenue)** le matin, **12 (agent ops)** l'après-midi.


| # | Agent | Fuite bouchée (étape) | KPI visé | Argent en jeu | Pourquoi ce rang |
|---|---|---|---|---|---|
| 1 | **Speed to lead et routage** | 1 à 3. Leads | Délai de première réponse ; part après 48 heures | 25 500 euros chaque mois, 306 000 euros par an | Le plus rapide à prouver ; sujet de mercredi |
| 2 | **Expansion de compte** | 8. Extension | Équipes actives par compte ; NRR | un compte développé vaut 26 fois son premier séminaire | Premier moteur de la croissance |
| 3 | **Capture et fuite** | 8. Extension | Capture des budgets ; dépenses hors contrat | environ 520 000 euros par point de capture | Le plus gros montant |
| 4 | **Relance des équipes** | 8. Extension | Événements par équipe ; équipes à relancer | environ 7 300 euros par an et par équipe | Simple, récurrent |
| 5 | **Onboarding après signature** | 5. Onboarding | Jours avant le premier événement | un contrat sans événement rapporte 0 | Prépare le renouvellement |
| 6 | **Enrichissement et signaux d'achat** | 3. Qualification | Taux de qualification ; opportunités issues de signaux | dépend du volume de leads | Nourrit les agents 1 et 7 |
| 7 | **Ouverture de pays et de filiales** | 8. Extension | Chiffre d'affaires par pays ; nouvelles entités | environ 12,5 millions d'euros de potentiel en Amérique du Nord | Moteur 2 à l'intérieur des comptes |
| 8 | **CAC par pays** | Moteur 2 | CAC, LTV ÷ CAC, remboursement | décide où investir les 70 millions de dollars | Pilotage, pas d'action client |
| 9 | **Brief CEO du lundi** | Toutes | Temps de préparation du comité | indirect | Montre la valeur du CRM |
| 10 | **Réponse aux appels d'offres** | 4 et 7. Pipeline, renouvellement | Taux de victoire ; temps par réponse | 150 000 euros à 1,5 million d'euros par grand compte | Fort enjeu, mais long à construire |
| 11 | **Litiges et paiements prestataires** | 6. Support | Litiges pour 100 événements ; délai de paiement | protège deux tiers du chiffre d'affaires (côté prestataires) | Qualité, moins de croissance directe |
| 12 | **Réclamations client 24 heures sur 24 (agent ops)** | 6. Support | Délai de première réponse ; urgences escaladées ; tickets répétés | la réservation de l'année suivante ; 150 000 euros à 1,5 million d'euros par grand compte | Agent ops imposé mercredi ; question du CEO de jeudi |

## Fichiers de référence

| Besoin | Fichier |
|---|---|
| Les fiches complètes des 12 agents (but, argent en jeu, déclencheur, données, étapes, sortie, KPI, garde-fous, mesure) | `references/agents/agents.md` |
| Les workflows pas à pas : speed to lead (n8n + Clay + Slack), relance des équipes, alerte d'onboarding ; règles de score et de routage ; messages types | `references/agents/workflows.md` |
| L'architecture commune : briques, outils, validation humaine, journal, mesure de l'effet | `references/agents/architecture.md` |

## Garde-fous communs

- **Humain dans la boucle** pour tout envoi à un client, tout engagement d'argent et toute écriture comptable : l'agent prépare, un humain valide.
  Seule exception prévue : le premier email automatique de réponse à une demande de démo, neutre et validé une fois pour toutes.
- **Chiffres traçables** : chaque chiffre produit par un agent cite sa source (table du CRM, date d'extraction) ou porte la mention « hypothèse ».
- **Données personnelles** : uniquement des données professionnelles, issues du CRM, du contrat ou de sources publiques autorisées.
  Les outils d'enrichissement (Clay, Lusha, FullEnrich) ne servent qu'à des contacts professionnels, dans le respect du RGPD.
- **Journal** : chaque proposition et chaque action est écrite dans `agent_actions`, pour mesurer l'effet de l'agent sur son KPI.
- **Un agent qui ne fait pas bouger son KPI en 3 mois est revu ou arrêté.**

## Format de sortie d'une spécification d'agent

```
# Agent : [nom]
Brief : [numéro dans references/briefs/one-page-briefs.md]
Fuite bouchée : [étape de la baignoire]
KPI visé : [nom exact] — valeur actuelle : [chiffre ou « à mesurer »] — cible : [ ]
Argent en jeu : [calcul écrit en entier, montants en toutes lettres]
Déclencheur : [événement ou planning]
Données lues (CRM) : [tables et champs]
Étapes : [1, 2, 3…]
Sortie : [ce que l'agent produit, et où]
Validation humaine : [qui valide quoi]
Garde-fous : [...]
Test du brief : [le test écrit avant la construction]
Mesure de l'effet : [comment, en combien de temps]
```
