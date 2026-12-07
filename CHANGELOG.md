# Historique des changements

Une ligne par changement : date, auteur, fichier, ce qui a changé, et la source si c'est un chiffre.

## 7 décembre 2026 (après-midi)

- Recherches ajoutées (sources 31 à 39) : rachat de pro-ven (environ 30 millions d'euros de volume, 20 salariés, financé moitié capital moitié dette,
  ensemble d'environ 300 millions de dollars d'événements gérés) ; volume de 12 millions de dollars par mois fin 2025 ; clients américains L'Oréal, GE Waters, Plaid, PG&E ;
  Allianz en Allemagne ; États-Unis priorité de 2027 ; ouvertures 2025 (Espagne, Italie, Portugal) et Asie-Pacifique ; carte de paiement MICE ;
  37 pays ; valorisation estimée ; marché européen de plus de 65 milliards d'euros.
- Nouvelle estimation : rythme de chiffre d'affaires 2026 d'environ 35 millions d'euros par an (hypothèse H13 à faire confirmer).
- Seed daté de novembre 2023 (annoncé en février 2024), selon FrenchWeb.
- Brief 1 rendu exécutable : `scripts/lead_router.py` (score et routage) et `assets/test-leads.json` (10 demandes de test, 10 sur 10 réussies).
- Workflow n8n du speed to lead (`assets/n8n-speed-to-lead.json`), mêmes règles que le script Python ; import dans n8n à tester.
- Contrôles automatiques : `tools/check_skill.py`, `tools/run_sql_tests.py`, GitHub Action.
- Tests du skill : `tests/cases.json` et `tools/check_output.py`.
- Ajout du journal des décisions et des rôles (`references/course/decisions.md`) et des exemples à ne pas faire / à faire (`references/examples.md`).

## 7 décembre 2026

- Création du skill unique `naboo`, qui remplace les six skills séparés de la première version
  (naboo-business-context, naboo-growth-model, naboo-crm-blueprint, naboo-ai-agents, naboo-ceo-discovery, naboo-pitch).
- Ajout des 7 one-page briefs (méthode du cours : problème, métrique qui bouge, données nécessaires, test écrit avant la construction).
- Ajout des notes de cours du lundi : direction du projet, baignoire et fuites, exemple de la demande de démo, parcours automatisé, livrable de fin de journée.
- CRM : schéma SQL (17 tables), générateur de données d'exemple, 13 requêtes testées sur Postgres 16.
- Corrections de faits : seed de 7,5 millions d'euros (février 2024) mené par ISAI, Kima Ventures et Better Angle, avec CapHorn et MAIF Avenir (et non Daphni) ;
  pre-seed de 1,96 million d'euros ; croissance du chiffre d'affaires 2025 de +70 % (les 260 % annoncés concernent sans doute le volume).
