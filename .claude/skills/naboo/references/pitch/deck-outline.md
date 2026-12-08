# Plan des slides

Chaque slide : un titre court, un visuel, des mots clés. Un seul message par slide.

## Présentation de vendredi : 15 minutes

Le récap du lundi fixe le contenu : **notre pari, notre CRM, deux agents en direct, leurs chiffres** [40].
La présentation compte pour 40 points sur 100. Réponse d'abord (Minto), puis 2 ou 3 arguments, puis les données.

| Minutes | Bloc | Support |
|---|---|---|
| 0 à 2 | Naboo en chiffres, puis notre pari | Slides 1 et 7 |
| 2 à 4 | La métrique et la baignoire : deux fuites chiffrées | Slides 2 à 6, en version courte |
| 4 à 7 | Le CRM en direct : il répond à « Qui j'appelle cette semaine, et combien on signe d'ici le 31 décembre ? » | Requêtes 13 et 14, vue « CEO » |
| 7 à 12 | Les deux agents en direct : l'agent revenue, puis l'agent ops (dont l'escalade vers un humain) | Score sur les 10 cas de chaque agent |
| 12 à 14 | Le business case : ce que rapportent les agents, comparé au pari | `livrables/reponses-jeudi.md` |
| 14 à 15 | Ce qu'on ferait ensuite, et ce qu'il reste à vérifier | Une slide |

Les slides 1 à 6 restent le pitch court de 2 à 3 minutes, si on nous le demande seul.

## Slide 1 : Naboo en chiffres

- **Message** : Naboo est déjà un acteur important, qui gagne de l'argent des deux côtés.
- **Titre** : « Naboo : les séminaires des entreprises, en une plateforme »
- **Visuel** : 4 gros chiffres
  - **17 millions d'euros** de chiffre d'affaires (2025)
  - **4 000** clients
  - **un quart du CAC 40** sous contrat exclusif
  - **plus de 50 %** du chiffre d'affaires hors de France
- **Bandeau** : « 15 % par réservation = 10 % prestataire + 5 % client »

## Slide 2 : AARRR

- **Message** : on sait comment les clients arrivent, restent et rapportent.
- **Visuel** : les lettres A A R R R en très grand ; sous chaque lettre : Qui, Canaux, un KPI avec un seul chiffre.

| Lettre | Qui | Canaux | KPI : chiffre |
|---|---|---|---|
| Acquisition | Grands comptes ; les achats signent | Appels d'offres, demandes de démo, commerciaux, rachats | Contrats exclusifs : un quart du CAC 40 |
| Activation | Office managers, RH, communication | Brief en ligne, conseiller, devis par IA | Brief → devis : 10 minutes |
| Rétention | Toutes les équipes du compte | Contrat exclusif, plateforme, event manager, prix plus bas | Part des dépenses captée : environ 90 % |
| Referral | Filiales et pays du client | Bureaux à Londres, Hambourg, Barcelone, Montréal, New York | Chiffre d'affaires hors de France : plus de 50 % |
| Revenue | Prestataires et clients | 10 % + 5 % + abonnement | Commission : 15 % |

## Slide 3 : un compte signé grandit (exemple « Apple »)

- **Message** : le même client rapporte 26 fois plus, sans nouveau coût d'acquisition.
- **Visuel** : un escalier de 4 marches
  1. 1 équipe, 1 séminaire : environ 3 600 euros
  2. l'équipe revient chaque semestre : environ 7 300 euros
  3. 3 équipes : environ 22 000 euros
  4. 6 équipes + séminaire annuel : environ 94 000 euros
- **Gros chiffre** : **x26**

## Slide 4 : croître par pays, focus États-Unis

- **Message** : les États-Unis sont rentables et l'argent y est déjà sous contrat.
- **Visuel** : barres des budgets sous contrat par zone (fin 2026) : France 103, Amérique du Nord 98, Royaume-Uni 64, Allemagne 27 millions de dollars.
- **Bloc États-Unis** : environ 340 clients · environ 1,7 million d'euros · CAC 2 000 euros · 5 000 euros par client et par an · **remboursé en environ 5 mois**.
- **Mention discrète** : « hypothèses de travail ».

## Slide 5 : la projection de l'an prochain

- **Message** : les nouveaux clients ne suffisent pas ; l'objectif se gagne dans les comptes déjà signés.
- **Visuel** : barres par pays (commande `pays`) : environ 26,9 millions d'euros projetés, contre un objectif d'environ 50 millions d'euros.
  À côté : 346 millions d'euros de budgets sous contrat ; **chaque point de capture vaut environ 520 000 euros** (commande `capture`).
- **Gros chiffre** : **346 millions d'euros à capter**

## Slide 6 : la métrique et la baignoire

- **Message** : notre métrique est la croissance ; le CRM et les agents bouchent les fuites.
- **Visuel** : une baignoire. Le robinet = nouveaux comptes et nouveaux pays. Le niveau d'eau = **croissance du chiffre d'affaires**.
  Trois gouttes rouges sous la baignoire, une par fuite :
  - demandes traitées trop tard ;
  - équipes qui ne reviennent pas ;
  - budgets sous contrat non réservés.
- **Un seul chiffre** : **306 000 euros perdus par an** si 30 % des demandes de démo attendent plus de 48 heures.
- **Variante validée précédemment** : le flux « aha moment (brief de 3 lignes → séminaire en 10 minutes) → flèche → croissance », avec les gouttes rouges sous la flèche.

## Slide 7 : notre pari

- **Message** : le ×10 se gagne en groupes et en pays, pas en nombre de clients.
- **Titre** : « Notre pari : ×10 avec les grands groupes, pays par pays »
- **Visuel** : 540 carrés (CAC 40 + S&P 500). 135 colorés (déjà clients, notre hypothèse), 405 en gris (les cibles).
- **Trois chiffres** :
  - **405 cibles** (et non 430)
  - **170 millions d'euros** visés, contre 17 millions d'euros en 2025
  - **environ 378 000 euros** par groupe gagné et par an
- **Mention discrète** : « quart sourcé pour le CAC 40 seulement ; S&P 500 = hypothèse ».
- Détail et calcul : `references/growth/pari.md`, commande `python3 scripts/projection.py pari`.
