# Croissance par pays

## Où Naboo est présent

- Pays servis : France, Belgique, Suisse, Royaume-Uni, Pays-Bas, Italie, Espagne, Allemagne, Canada, États-Unis [F].
- Bureaux : Paris (siège), Londres (pro-ven devient la base britannique en octobre 2026), Hambourg, Barcelone, Montréal, New York (hub nord-américain, 2026) [F].
- Logique d'expansion : « on va à la vitesse de nos clients, là où ils nous poussent à ouvrir des marchés » [N]. Naboo suit ses grands comptes dans leurs filiales.
- Complexité rappelée par l'encadrant : un même groupe a des entités dans plusieurs pays. Le CRM doit donc rattacher chaque client et chaque événement à un pays.

## Ce que l'on sait par zone

| Zone | Budgets sous contrat-cadre (fin 2026) | Chiffre d'affaires potentiel à 15 % (capture de 100 %) | Autres faits |
|---|---|---|---|
| France | 103 millions de dollars (environ 88 millions d'euros) | environ 13,1 millions d'euros | Marché historique ; marché du séminaire d'environ 9 milliards d'euros |
| Amérique du Nord | 98 millions de dollars (environ 83 millions d'euros) | environ 12,5 millions d'euros | États-Unis : environ 5 % du chiffre d'affaires (septembre 2025), puis environ 10 % (février 2026) ; Uber, JP Morgan, Amazon, Google, Meta, Microsoft |
| Royaume-Uni | 64 millions de dollars (environ 54 millions d'euros) | environ 8,2 millions d'euros | Ouvert en octobre 2024 ; rachat de pro-ven (octobre 2026) |
| Allemagne | 27 millions de dollars (environ 23 millions d'euros) | environ 3,4 millions d'euros | Ouverte en février 2025 ; bureau à Hambourg |
| Autres pays | environ 115 millions de dollars (environ 98 millions d'euros) | environ 14,7 millions d'euros | Espagne, Italie, Benelux, Suisse, Canada |
| **Total** | **407 millions de dollars (environ 346 millions d'euros)** | **environ 52 millions d'euros** | Environ 75 % des budgets hors de France |

Le potentiel suppose que 100 % des budgets confiés passent par Naboo : c'est un plafond, pas une prévision.
Pour d'autres taux de capture : `python3 scripts/projection.py capture`.

## La répartition de travail par pays (hypothèse)

Le chiffre d'affaires par pays n'est pas public. Pour modéliser, l'équipe utilise une répartition qui respecte les deux contraintes connues
(plus de 50 % hors de France, États-Unis environ 10 %) et retombe sur 17 millions d'euros et 4 000 clients :

| Zone | Clients | Revenu moyen par client | Chiffre d'affaires 2025 | Part |
|---|---|---|---|---|
| France | 2 200 | 3 636 euros | environ 8 millions d'euros | environ 47 % |
| Royaume-Uni | 500 | 5 200 euros | environ 2,6 millions d'euros | environ 15 % |
| Allemagne | 300 | 4 667 euros | environ 1,4 million d'euros | environ 8 % |
| Autres pays d'Europe | 660 | 5 000 euros | environ 3,3 millions d'euros | environ 19 % |
| Amérique du Nord | 340 | 5 000 euros | environ 1,7 million d'euros | 10 % |
| **Total** | **4 000** | **4 250 euros** | **17 millions d'euros** | **100 %** |

## Ce que Naboo dit des États-Unis

- Marché américain estimé à près de 40 milliards de dollars [13].
- Ouverture tirée par les antennes américaines de grands groupes européens déjà clients [13][35].
- Clients : Uber, JP Morgan, Amazon [13] ; contrat centralisé avec PG&E [3] ; appels d'offres gagnés auprès de L'Oréal, GE Waters, Plaid [32].
- Bureaux à New York et Montréal ; recrutement de commerciaux locaux ; « les résultats dépassent nos attentes » [32].
- **Les États-Unis sont la priorité de 2027** (Chief of Staff, octobre 2026) [32].
- Le Royaume-Uni (pro-ven) sert aussi de porte d'entrée vers les groupes qui ont des bureaux à Londres et aux États-Unis [32].

## Focus États-Unis : la trame chiffrée

| Donnée | Valeur de travail | Statut |
|---|---|---|
| Part du chiffre d'affaires réalisée aux États-Unis | environ 10 % | Annoncé par Naboo (février 2026) |
| Chiffre d'affaires américain sur la base 2025 | environ 1,7 million d'euros (10 % de 17 millions) | Calcul de l'équipe |
| Revenu moyen par client américain (ARPA) | 5 000 euros par an | Exemple de l'encadrant |
| Nombre de clients américains | environ 340 (1,7 million ÷ 5 000) | Calcul de l'équipe |
| CAC d'un client américain | 2 000 euros | Exemple de l'encadrant |
| Remboursement du CAC | environ 5 mois (2 000 ÷ (5 000 ÷ 12)) | Calcul |
| LTV sur 3 ans ÷ CAC | 15 000 ÷ 2 000 = 7,5 | Calcul |
| Budgets nord-américains déjà sous contrat | environ 83 millions d'euros, soit environ 12,5 millions d'euros de chiffre d'affaires si tout est capté | Fait + calcul |

**Projection 2026** (commande `pays`, scénario de base) :
340 clients × 5 000 euros × 120 % de NRR = 2,04 millions d'euros,
plus 600 nouveaux clients × 5 000 euros × une demi-année = 1,5 million d'euros,
soit **environ 3,5 millions d'euros de chiffre d'affaires américain en 2026** (+108 %), pour 1,2 million d'euros de dépense d'acquisition.

**Message clé** : aux États-Unis, l'argent est déjà sous contrat (environ 83 millions d'euros de budgets).
Le levier numéro un est de **capter ces budgets** chez les grands comptes déjà signés.
Le levier numéro deux est de signer de nouveaux comptes avec un CAC rentable.

## Ce qui n'est pas public (à demander à Naboo)

Chiffre d'affaires réel par pays, nombre de clients par pays, CAC par pays, cycle de vente par pays, NRR par pays,
nombre de commerciaux par bureau. Questions prêtes dans `references/discovery/`.
