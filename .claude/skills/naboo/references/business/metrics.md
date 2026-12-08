# Dictionnaire des KPIs de Naboo

Pour chaque KPI : sa définition, sa formule, la valeur connue (avec son statut) ou « à mesurer », et la requête SQL qui le calcule
(numéro dans `references/crm/kpi-queries.md`). Utilise ces définitions telles quelles dans le CRM, les agents et les slides,
pour que tout le monde calcule la même chose.

## Métrique principale : la croissance

| KPI | Formule | Valeur | Requête |
|---|---|---|---|
| **Croissance annuelle du chiffre d'affaires** | chiffre d'affaires de l'année N ÷ chiffre d'affaires de N-1 − 1 | de 10 à 17 millions d'euros en 2025, soit +70 % ; objectif x3 en 2026 | 1 |
| Moteur 1 : **rétention nette du revenu (NRR)** | chiffre d'affaires N des comptes déjà clients en N-1 ÷ leur chiffre d'affaires N-1 (un compte perdu compte pour 0) | à mesurer ; cible au-dessus de 100 % ; hypothèse de travail 130 % en Europe, 120 % en Amérique du Nord | 3 |
| Moteur 2 : **chiffre d'affaires par pays** | somme du chiffre d'affaires des événements, par pays de l'entité cliente | plus de 50 % hors de France ; États-Unis environ 10 % [N] | 2 |

La NRR mesure l'expansion dans les comptes signés. Le chiffre d'affaires par pays mesure l'expansion internationale.
Le modèle complet est dans `references/growth/`.

## Leads et vitesse de réponse (étapes 1 à 3 de la baignoire)

| KPI | Formule | Valeur connue ou repère | Requête |
|---|---|---|---|
| Demandes entrantes | nombre de leads reçus par mois (demandes de démo, briefs de non-clients, formulaires) | à mesurer ; ordre de grandeur du cours : 200 par mois | 7 |
| Leads avec source et propriétaire | leads avec source et propriétaire renseignés ÷ leads reçus | cible 100 % | 7 |
| Délai de première réponse (speed to lead) | heure de la première réponse − heure de réception | repère marché : 34,5 heures en moyenne (26 à 40 heures pour une réponse humaine) [28] ; cible moins d'une heure | 7 |
| Part des leads traités en moins d'une heure | leads avec réponse en moins d'une heure ÷ leads reçus | contacter dans l'heure rend la qualification environ 7 fois plus probable qu'une heure plus tard [27] | 7 |
| Part des leads traités après 48 heures | leads sans réponse ou avec réponse après 48 heures ÷ leads reçus | exemple du cours : 30 % ; cible moins de 5 % | 7, 8 |
| Taux d'appel | leads appelés ÷ leads reçus | repère : 96 % des entreprises n'appellent jamais [28] | 7 |
| Taux de qualification | leads dans le persona ÷ leads reçus | à mesurer | 7 |
| Conversion lead → client, selon le délai | leads convertis ÷ leads, séparément pour les leads traités à temps et en retard | à mesurer | 8 |
| Revenu perdu par réponse tardive | leads en retard × (conversion à temps − conversion en retard) × revenu moyen par client | exemple du cours adapté à Naboo : 25 500 euros chaque mois | 8 |

## Acquisition

| KPI | Formule | Valeur connue | Requête |
|---|---|---|---|
| Contrats-cadres actifs | nombre de contrats-cadres en cours | un quart du CAC 40 sous exclusivité [F] | 10 |
| Taux de victoire en appel d'offres | appels d'offres gagnés ÷ appels d'offres soumis | plus de 90 % annoncés [A] | — |
| Cycle de vente | jours entre le premier contact et la signature | à mesurer | — |
| CAC par pays | (coûts commerciaux + coûts marketing du pays) ÷ nouveaux clients du pays | à mesurer ; hypothèse de travail : 2 000 euros (1 500 euros en France) | 6 |

## Onboarding et activation (étape 5)

| KPI | Formule | Valeur connue | Requête |
|---|---|---|---|
| Délai de déploiement | jours entre la signature du contrat-cadre et le premier événement livré | à mesurer ; cible moins de 60 jours | 9 |
| Équipes actives à 90 jours | équipes ayant réservé dans les 90 jours suivant la signature | à mesurer ; cible au moins 3 | 4 |
| Délai brief → devis | temps entre la réception du brief et l'envoi du premier devis complet | environ 10 minutes avec l'IA [N] | — |
| Conversion brief → réservation | réservations ÷ briefs reçus | à mesurer | — |
| Taux d'activation | organisateurs avec un deuxième événement en moins de 90 jours ÷ organisateurs avec un premier événement | à mesurer [H] | — |

## Expansion dans les comptes (moteur 1)

| KPI | Formule | Valeur connue | Requête |
|---|---|---|---|
| Équipes actives par compte | équipes ayant réservé dans les 12 derniers mois | à mesurer | 4 |
| Taux de pénétration d'un compte | équipes actives ÷ équipes connues chez le client | à mesurer | 4 |
| Événements par équipe et par an | événements livrés ÷ équipes actives | à mesurer (trimestriel = 4, semestriel = 2, annuel = 1) | 4 |
| Équipes à relancer | équipes dont le prochain événement attendu est dépassé | à mesurer | 5 |
| Capture des budgets sous contrat | volume réservé sur 12 mois ÷ budget annuel confié par le compte | à mesurer ; environ 90 % selon le CEO | 10 |
| Nouvelles entités par compte | filiales ou pays ajoutés à un contrat existant | à mesurer | — |
| Revenu moyen par compte (ARPA) | chiffre d'affaires ÷ comptes actifs | environ 4 250 euros tous clients ; 150 000 euros à 1,5 million d'euros pour un grand compte [H] | 6 |

## Rétention et renouvellement (étapes 6 et 7)

| KPI | Formule | Valeur connue | Requête |
|---|---|---|---|
| Churn de comptes | comptes perdus sur la période ÷ comptes en début de période | 0 % chez les grands comptes annoncé [A] | 3 |
| Comptes en baisse | comptes dont le chiffre d'affaires N est inférieur à N-1 | à mesurer | 3 |
| Taux de renouvellement des contrats-cadres | contrats renouvelés ÷ contrats arrivés à échéance | à mesurer ; cible proche de 100 % | 11 |
| Contrats à échéance dans 6 mois | contrats dont la date de fin tombe dans les 6 mois | liste | 11 |

## Revenue

| KPI | Formule | Valeur connue | Requête |
|---|---|---|---|
| Volume réservé (GMV) | somme des montants réservés | 60 millions d'euros en 2024 ; environ 113 millions d'euros implicites en 2025 | 1 |
| Take rate | chiffre d'affaires transactionnel ÷ volume réservé | hypothèse : 15 % (10 % prestataire, 5 % client) ; sources : 13 à 17 % | — |
| Chiffre d'affaires | commissions prestataires + frais clients + abonnements | environ 10 millions d'euros en 2024, 17 millions d'euros en 2025 | 1 |
| Panier moyen par événement | volume ÷ nombre d'événements | à mesurer ; séminaire type de 100 personnes : environ 48 000 euros | — |
| Marge après service | (chiffre d'affaires − coût des event managers et du support) ÷ chiffre d'affaires | à mesurer | — |

## Rentabilité par pays

| KPI | Formule | Valeur connue | Requête |
|---|---|---|---|
| Clients par pays | comptes actifs dont l'entité est dans le pays | à mesurer ; hypothèse États-Unis : environ 340 | 2 |
| LTV ÷ CAC | (ARPA × durée de vie de 3 ans) ÷ CAC | à mesurer ; cible au-dessus de 3 ; hypothèse États-Unis : 7,5 | 6 |
| Délai de remboursement du CAC | CAC ÷ (ARPA ÷ 12), en mois | à mesurer ; cible moins de 12 mois ; hypothèse États-Unis : environ 5 mois | 6 |

## Fuites et qualité (étape 6)

| KPI | Formule | Valeur connue | Requête |
|---|---|---|---|
| Dépenses hors contrat | 1 − part des dépenses captée | environ 10 % [N] | 10 |
| Litiges pour 100 événements | litiges ouverts ÷ événements livrés × 100 | à mesurer | 12 |
| Délai de paiement des prestataires | jours entre la fin de l'événement et le paiement du prestataire | à mesurer | 12 |
| Taux de modification | événements avec changement de date ou de jauge ÷ événements | à mesurer | — |

## Repères donnés par le cours

| KPI | Repère | Source |
|---|---|---|
| LTV ÷ CAC | au-dessus de 3 ; 7 à 8 chez les meilleurs | David Skok [41] |
| Remboursement du CAC | moins de 12 mois | David Skok [41] |
| NRR | médiane 101 % | SaaS Capital, 2025 [41] |
| GRR | médiane 91 % | SaaS Capital, 2025 [41] |
| Rule of 40 | croissance + marge au-dessus de 40 % | Brad Feld [41] |
| Churn mensuel | 5 % par mois = 46 % par an | Récap du lundi [40] |
| Temps de vente des commerciaux | environ 40 % de leur temps | Salesforce, *State of Sales*, février 2026 [41] |

Ce sont des repères SaaS. Naboo vit de commissions : on les cite comme ordre de grandeur, jamais comme objectif de Naboo.

## L'arbre des KPIs

```
Croissance du chiffre d'affaires
└── Chiffre d'affaires = volume réservé × 15 %
    = Σ pays [ comptes × revenu moyen par compte ]
    ├── comptes existants × NRR                 ← moteur 1 : équipes × événements par équipe × panier
    │     − dépenses hors contrat (environ 10 %), − équipes one-shot, − comptes perdus au renouvellement
    └── nouveaux comptes                         ← moteur 2 : appels d'offres, demandes de démo, rachats, nouveaux pays
          − leads perdus (sans propriétaire, réponse tardive, mal qualifiés)
          coût : nouveaux comptes × CAC du pays
```
