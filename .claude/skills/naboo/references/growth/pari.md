# Le pari du groupe

Ce fichier répond aux quatre questions du récap du lundi 7 décembre [40].
Le pari, ce sont nos hypothèses. Ce ne sont pas des faits publics.
Chaque chiffre porte son statut : **[F]** fait sourcé, **[N]** annoncé par Naboo, **[H]** hypothèse du groupe.

Calcul automatique : `python3 scripts/projection.py pari` (exemple : `assets/pari-exemple.json`).
Liste des cibles : `assets/cibles-indices.csv` (540 entreprises, une ligne par entreprise, statut Naboo et source).

## 1. Le pari en une phrase

Naboo a un quart des entreprises du CAC 40 et du S&P 500. On vise un chiffre d'affaires multiplié par dix,
en allant chercher les trois quarts restants, pays par pays.

- Modèle « une entreprise = un pays » : un groupe multinational compte pour un compte par pays.
- Question que le CRM doit savoir traiter : quels grands comptes cibler, dans quel pays, qui décide.
- Il faut aussi savoir représenter un groupe et ses filiales par pays.

## 2. Le « quart » et les « environ 430 » : le calcul refait

| Indice | Entreprises | Source |
|---|---|---|
| CAC 40 | 40 | Euronext, composition de décembre 2025, inchangée en 2026 [42][43] |
| S&P 500 | 500 (503 lignes, car trois entreprises ont deux classes d'actions) | Liste publique des composants, à jour au 4 décembre 2026 [44] |
| **Total** | **540** | |

- Un quart de 540 = **135 entreprises** déjà clientes [H].
- Les trois quarts restants = **405 entreprises**, et non 430.
- 430 cibles supposeraient un univers de 573 entreprises. Aucune liste ne donne ce total.
- **Chiffre à dire : 405 cibles (540 moins 135).**

### Ce que les sources confirment

| Indice | Ce que dit le pari | Ce que disent les sources | Statut |
|---|---|---|---|
| CAC 40 | 10 clients | Un quart sous contrat exclusif, soit environ 10 groupes : Capgemini, Danone, Société Générale sont nommés [2][14] | [F] |
| CAC 40 | — | Trois quarts du CAC 40 sont clients, sans exclusivité : Veolia, Thales, Airbus sont nommés [12] | [N] |
| S&P 500 | 125 clients | Aucun chiffre public. Sept clients nommés : Alphabet, Meta, Microsoft, Amazon, Uber, JPMorgan, PG&E [2][3][10][13] | [H] |

- Le quart est sourcé pour le CAC 40 seulement.
- Pour le S&P 500, on connaît sept clients sur 500, soit environ 1 %. Le quart est notre hypothèse.
- En France, le levier n'est pas de trouver de nouveaux clients : la plupart le sont déjà.
  Le levier est de **transformer un client en contrat exclusif**, puis d'étendre ce contrat à d'autres pays.
- Aux États-Unis, le levier est la conquête : presque tout le S&P 500 reste à signer.

### Composition à revérifier

- Changements récents du CAC 40 : Bureau Veritas remplace Vivendi (décembre 2024) ; Euronext remplace Teleperformance
  (22 septembre 2025) ; Eiffage remplace Edenred (22 décembre 2025) [42][43].
- Prochaine revue trimestrielle : jeudi 10 décembre 2026. Mettre à jour `assets/cibles-indices.csv` après cette date.

## 3. Le ×10 : à partir de quoi, pour quand

| Point de départ | Montant | Objectif ×10 | À créer | Statut |
|---|---|---|---|---|
| Chiffre d'affaires 2025 | 17 millions d'euros [14] | 170 millions d'euros | 153 millions d'euros par an | [F] puis [H] |
| Rythme 2026 estimé | environ 35 millions d'euros (`references/business/unit-economics.md`) | — | encore ×4,9 pour atteindre 170 millions d'euros | [H] |

- **Point de départ retenu : 17 millions d'euros en 2025.** C'est le seul chiffre public.
- Horizon retenu : **2027** [H], décidé par le groupe le 10 décembre 2026 (avant : 2028).
- C'est plus ambitieux que l'objectif de Naboo : Naboo vise 1 milliard de dollars de volume en 2027 [15], soit environ 850 millions d'euros.
  Avec 15 % de commission, cela fait environ 127 millions d'euros de chiffre d'affaires, soit ×7,5.
  Notre ×10 en 2027 demande donc environ 43 millions d'euros de plus que l'objectif de Naboo : c'est la part du pari portée par les 405 cibles.
- Il faut 1,02 milliard d'euros de volume réservé en plus pour créer 153 millions d'euros de chiffre d'affaires.

## 4. Combien par compte groupe et par pays

Hypothèses [H] : tout le chiffre d'affaires à créer vient des 405 cibles ; 5 pays par groupe ;
un événement moyen = 50 personnes × 1,7 jour × 285 euros = 24 225 euros de volume (`references/growth/account-expansion.md`).

| Part des cibles gagnée | Groupes gagnés | Revenu par groupe et par an | Volume par groupe | Revenu par groupe et par pays | Événements par pays et par an |
|---|---|---|---|---|---|
| 100 % | 405 | 377 778 euros | 2,52 millions d'euros | 75 556 euros | 21 |
| 50 % | 202 | 755 556 euros | 5,04 millions d'euros | 151 111 euros | 42 |
| 25 % | 101 | 1,51 million d'euros | 10,07 millions d'euros | 302 222 euros | 83 |

- Contrôle de vraisemblance : en 2024, Naboo a signé une dizaine de contrats de 1 à 10 millions d'euros de volume par an [10].
  Un groupe à 2,5 millions d'euros de volume est dans cette fourchette. À 10 millions d'euros, on est au plafond.
- Aujourd'hui, un client rapporte en moyenne 4 250 euros par an. Un groupe cible doit rapporter près de 90 fois plus.
  C'est pour ça que le CRM raisonne en groupes et en pays, pas en nombre de clients.

### Une trajectoire plus réaliste

- On gagne un quart des cibles (101 groupes) à 2,5 millions d'euros de volume : environ 38 millions d'euros de chiffre d'affaires.
- Il reste environ 115 millions d'euros à trouver chez les 135 comptes déjà clients.
- Cela fait environ 850 000 euros de chiffre d'affaires en plus par compte existant et par an,
  soit environ 5,7 millions d'euros de volume : nouveaux pays, nouvelles équipes, budgets sous contrat enfin réservés.
- Conclusion : le ×10 repose autant sur l'**expansion des comptes signés** que sur la conquête des cibles.
  Les agents doivent servir les deux : capter les budgets sous contrat, et ouvrir un pays de plus par groupe.

## 5. Commission et fréquence de réservation

| Source | Commission | Statut |
|---|---|---|
| Hypothèse du projet, fixée avec l'encadrant | **15 % = 10 % payés par le prestataire + 5 % payés par le client** | [H] retenue |
| TechCrunch, janvier 2025 | 17 % (10 à 12 % prestataires, 5 à 6 % clients) [1] | [F] |
| Une source de 2024, citée dans le récap | 6 % [40] | à identifier |

- Volume nécessaire pour créer 153 millions d'euros : 1,02 milliard d'euros à 15 % ; 900 millions d'euros à 17 % ;
  2,55 milliards d'euros à 6 %.
- On garde 15 %. Le chiffre de 6 % est sans doute la seule part payée par le client.
- Fréquence supposée [H] : 21 événements par an et par pays pour un groupe gagné (scénario à 100 %).
  Avec 2 événements par équipe et par an, cela fait environ 10 équipes actives par pays.
- Cœur de cible de Naboo : 50 à 150 personnes par événement [3]. Notre événement moyen (50 personnes) est prudent.

## 6. Ce que le CRM doit distinguer

| Question du CEO | Table | Champs |
|---|---|---|
| Quel groupe cibler ? | `groups` | `index_membership` (CAC 40, S&P 500, aucun), `is_target`, `status`, `segment`, `kam_id` (le responsable unique de la relation) |
| Dans quel pays ? | `entities` | une ligne par groupe et par pays : `country`, `status` (active, à ouvrir) |
| Qui décide ? | `contacts` | `is_decision_maker`, `role` (achats, CFO, organisateur…), `entity_id` |
| Le contrat couvre quoi ? | `framework_contracts` | `exclusive`, `annual_budget`, `countries`, `renewal_contacted_at` |
| Combien en jeu ? | `opportunities` | `annual_amount`, `probability`, `expected_close_date`, `last_activity_at` |

- Règle de Malt reprise par le cours : **un groupe, un responsable de la relation**.
- Requêtes associées : 13 « Qui j'appelle cette semaine », 14 « Combien on signe d'ici le 31 décembre »,
  15 « Groupes cibles par pays » (`references/crm/kpi-queries.md`).

## 7. Ce qu'il reste à vérifier

- Le nombre réel de groupes du CAC 40 sous contrat, et lesquels (question pour le CEO).
- Le nombre de clients dans le S&P 500.
- Le nombre moyen de pays par groupe client (hypothèse : 5).
- La source du chiffre de 6 %.
- La composition du CAC 40 après la revue du 10 décembre 2026.
