# Hypothèses de travail

Les hypothèses de l'équipe pour ce qui n'est pas public. Elles sont reprises dans les fichiers JSON de `assets/`.
Mets à jour ce tableau **et** les fichiers JSON dès qu'un vrai chiffre arrive, puis relance le script.

| Hypothèse | Valeur | Origine | Statut | Fichier JSON |
|---|---|---|---|---|
| Commission moyenne | 15 % (10 % prestataire + 5 % client) | Fourchette de 13 à 17 % des sources ; choix validé avec l'encadrant | Fixée | tous |
| Chiffre d'affaires de départ | 17 millions d'euros (2025) | Annoncé par Naboo | Fait | `assets/hypotheses-pays-exemple.json` |
| Clients de départ | 4 000 | Annoncé par Naboo | Fait | `assets/hypotheses-pays-exemple.json` |
| Revenu moyen par client | environ 4 250 euros (17 millions ÷ 4 000) | Calcul | Calculé | `assets/fuite-exemple.json` |
| Répartition du chiffre d'affaires 2025 par pays | France environ 47 %, Royaume-Uni environ 15 %, Allemagne environ 8 %, autres pays d'Europe environ 19 %, Amérique du Nord 10 % | Contraintes publiques : plus de 50 % hors de France, États-Unis environ 10 % | Hypothèse | `assets/hypotheses-pays-exemple.json` |
| Répartition des clients par pays | France 2 200, Royaume-Uni 500, Allemagne 300, autres pays d'Europe 660, Amérique du Nord 340 | Calée pour retrouver 4 000 clients et 17 millions d'euros | Hypothèse | `assets/hypotheses-pays-exemple.json` |
| Revenu moyen par client américain | 5 000 euros par an | Exemple de l'encadrant | Hypothèse | `assets/hypotheses-pays-exemple.json` |
| CAC | 2 000 euros (1 500 euros en France) | Exemple de l'encadrant | Hypothèse | `assets/hypotheses-pays-exemple.json` |
| NRR | 130 % en Europe, 120 % en Amérique du Nord | Prudent face au « x3 par an » annoncé | Hypothèse | `assets/hypotheses-pays-exemple.json` |
| Nouveaux clients en 2026 | 2 200 au total, dont 600 en Amérique du Nord | Scénario de base | Hypothèse | `assets/hypotheses-pays-exemple.json` |
| Montée en charge des nouveaux clients | une demi-année de revenu la première année | Signatures étalées sur l'année | Hypothèse | `assets/hypotheses-pays-exemple.json` |
| Durée de vie d'un client | 3 ans | Prudent (churn de 0 % annoncé chez les grands comptes, non vérifié) | Hypothèse | `assets/hypotheses-pays-exemple.json` |
| Rythme 2026 estimé | environ 35 millions d'euros par an | 300 millions de dollars gérés − 30 millions de pro-ven, × 0,85 × 15 % | Estimation | — |
| Objectif 2026 | 50 millions d'euros | x3 annoncé par Naboo | Annoncé | `assets/hypotheses-pays-exemple.json`, `assets/capture-exemple.json` |
| Coût d'un séminaire | 285 euros par personne et par jour, 1,7 jour | Unimev | Fait (marché) | `assets/compte-exemple.json` |
| Taille d'une équipe | 50 personnes | Exemple | Hypothèse | `assets/compte-exemple.json` |
| Fuite hors contrat | environ 10 %, soit environ 90 % de capture | Annoncé par le CEO | Annoncé | `assets/capture-exemple.json` |
| Demandes de démo | 200 par mois, 30 % traitées après 48 heures, 10 % des demandes tardives perdues | Exemple de l'intervenant | Hypothèse | `assets/fuite-exemple.json` |
| Pari : grands groupes déjà clients | un quart du CAC 40 et du S&P 500, soit 135 sur 540 ; 405 cibles | Pari du groupe ; sourcé pour le CAC 40 seulement | Hypothèse | `assets/pari-exemple.json` |
| Pari : objectif | ×10 sur 17 millions d'euros, soit 170 millions d'euros, vers 2028 | Pari du groupe | Hypothèse | `assets/pari-exemple.json` |
| Pari : pays par groupe | 5 | Choix du groupe, à mesurer dans le CRM | Hypothèse | `assets/pari-exemple.json` |
| Taux de conversion des demandes | 15 % si réponse rapide, 5 % si réponse tardive | Exemple du cours (récap du lundi) | Hypothèse | `scripts/seed_data.py` |

## Les questions qui remplaceraient ces hypothèses

| Hypothèse | Question à poser à Naboo |
|---|---|
| Répartition par pays | « Quel est votre chiffre d'affaires par pays en 2025, et combien de clients par pays ? » |
| CAC et revenu américains | « Combien vous coûte l'acquisition d'un client aux États-Unis, et combien rapporte-t-il la première année ? » |
| Expansion des comptes | « Combien d'équipes réservent en moyenne dans un grand compte la première année, puis la deuxième ? » |
| NRR | « Quelle est la rétention nette de vos comptes signés il y a plus d'un an, par zone ? » |
| Demandes de démo | « Combien de demandes de démo recevez-vous par mois, et quelle part est traitée après 48 heures ? » |
| Capture | « Quelle part des budgets confiés par vos clients sous contrat est réellement réservée via Naboo ? » |
| Pari | « Combien de groupes du CAC 40 et du S&P 500 sont clients, combien sous contrat, et dans combien de pays chacun réserve-t-il ? » |

La banque complète de questions est dans `references/discovery/`.
