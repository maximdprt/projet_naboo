# Naboo : le CRM

Le CRM doit répondre en quelques secondes aux trois questions qui pilotent la croissance de Naboo (`references/growth/growth-model.md`) :

1. **Combien chaque pays rapporte-t-il, et combien coûte un client dans ce pays ?**
2. **Combien chaque compte signé rapporte-t-il, combien d'équipes l'utilisent, et quand est leur prochain événement ?**
3. **Où l'argent fuit-il, et qui en est responsable ?** Sur les 8 étapes de la baignoire : source des leads, vitesse de réponse,
   qualification, pipeline, déploiement après signature, support, renouvellement, extension.

Si une table, un champ ou une vue n'aide pas à répondre à l'une de ces trois questions, il peut attendre.

**La question du CEO de mardi (15 h 30)** : « Qui j'appelle cette semaine, et combien on signe d'ici le 31 décembre ? »
Le CRM y répond avec deux requêtes : 13 (la liste d'appels, avec qui décide chez le client) et 14 (le pipeline pondéré, total en un chiffre).
Réponse attendue, façon Minto : « Cette semaine, j'appelle ces cinq comptes. On signe environ X euros d'ici le 31 décembre. »

**L'outil, dans l'ordre du cours** : d'abord un Google Sheet (un onglet par table), puis Supabase (le vrai CRM, que les agents de mercredi
liront et écriront). On construit sur notre ordinateur, pas sur HubSpot ni Salesforce [40].
Pour le Google Sheet : un onglet par table de `assets/schema.sql`, avec les mêmes noms de colonnes, pour passer ensuite à Supabase sans rien renommer.
La liste des cibles du pari (`assets/cibles-indices.csv`) s'importe telle quelle en onglet ou en table.

## Point de départ : les one-page briefs

Avant de créer une table ou une vue, ouvre `references/briefs/one-page-briefs.md`. Chacun des 8 briefs répond aux quatre questions du cours
(problème, métrique qui bouge, données nécessaires, test écrit avant la construction). **Pas de construction sans brief signé.**
Chaque table du CRM doit servir au moins une métrique d'un brief, et chaque brief a son test : lance-le une fois l'élément construit.

## Principes

- **Trois niveaux de client** : le groupe (« Apple »), ses entités par pays, ses équipes. Sans les équipes, pas de mesure de l'expansion ;
  sans les pays, pas de pilotage de l'international.
- **Le chiffre d'affaires se calcule, il ne se saisit pas** : chaque événement porte son volume et ses taux (10 % prestataire, 5 % client) ;
  la base calcule la commission, les frais et le chiffre d'affaires. Stocke le taux réel par événement si Naboo le fournit.
- **Chaque étape a un propriétaire** : lead, compte, équipe, contrat, opportunité. Un propriétaire vide est une fuite.
- **Chaque lead porte son heure de réception et son heure de première réponse** : la vitesse de réponse est la fuite la plus facile à mesurer.
- **Une seule définition par KPI**, celle de `references/business/metrics.md`.
- **Données d'exemple clairement marquées** tant que Naboo n'a pas fourni ses données.
- **Données personnelles** : organisateurs et participants sont des personnes réelles ; ne stocke que l'utile, jamais de données de paiement.

## Ce qui est prêt à l'emploi

| Élément | Fichier | État |
|---|---|---|
| Schéma SQL : 17 tables, index, 2 vues | `assets/schema.sql` | Testé sur Postgres 16 |
| Générateur de données d'exemple fictives | `scripts/seed_data.py` | Testé : 2025 donne exactement 4 000 clients et 17 millions d'euros |
| 22 requêtes des KPIs (0 à 21) | `references/crm/kpi-queries.md` | Toutes exécutées sans erreur sur les données d'exemple |

Mise en route (Postgres local ou Supabase) :

```bash
psql "$DATABASE_URL" -f assets/schema.sql
python3 scripts/seed_data.py > seed.sql                  # échelle complète, environ 11 Mo
python3 scripts/seed_data.py --echelle 0.1 > seed.sql    # 10 %, environ 1 Mo : pratique pour l'éditeur SQL de Supabase
psql "$DATABASE_URL" -f seed.sql
```

Puis lance la requête 0 de `kpi-queries.md` pour vérifier les totaux.

Ce que montrent les données d'exemple (fictives, mais calées sur les hypothèses du projet) :

- chiffre d'affaires de 10 millions d'euros en 2024, 17 millions d'euros en 2025, environ 24 millions d'euros en 2026 jusqu'au 7 décembre ;
- NRR d'environ 155 % en 2025 et 134 % en 2026 ; environ 60 % du volume vient des clients sous contrat-cadre ;
- environ 200 leads par mois, dont plus d'un tiers traités après 48 heures ou jamais ; une centaine de clients perdus sur 12 mois ;
- 112 contrats-cadres pour 346 millions d'euros de budgets, avec une capture médiane d'environ 28 % : le levier de croissance est visible.

## Fichiers de référence

| Besoin | Fichier |
|---|---|
| Les 8 one-page briefs : problème, métrique, données, test, responsable | `references/briefs/one-page-briefs.md` |
| Tables, champs, relations, pipelines, correspondance Salesforce et HubSpot, règles de saisie | `references/crm/data-model.md` |
| Les 22 requêtes SQL des KPIs (0 à 21) | `references/crm/kpi-queries.md` |
| Les vues par utilisateur (CEO, key account manager, commercial, pays, opérations) | `references/crm/views.md` |

## Ordre de construction (mardi)

1. Créer le schéma (`assets/schema.sql`) ou ses équivalents dans l'outil choisi (correspondances dans `data-model.md`).
2. Charger les données d'exemple et vérifier les totaux (requête 0).
3. Construire la **vue CEO** : d'abord la réponse à la question de mardi (13, 14), puis croissance (1), pays (2), NRR (3),
   capture (10), vitesse de réponse (7). C'est la démo principale.
4. Construire la **vue key account manager** : pénétration (4), équipes à relancer (5), capture (10), renouvellement (11).
5. Construire la **vue commercial** : leads du jour avec potentiel en euros, leads non rappelés, délai de rappel (7, 8).
6. Ajouter les pipelines : leads, expansion de compte, appels d'offres, renouvellement. Chaque deal a une probabilité et une date de dernière activité (14, 18).
7. Ajouter la **vue du pari** : groupes cibles par indice et par pays, et qui décide (15).
8. Préparer pour mercredi : la table `agent_actions` est déjà dans le schéma ; chaque agent y écrit ses propositions.

## Format d'une spécification d'élément du CRM

```
# [Élément du CRM]
Brief : [numéro et titre dans references/briefs/one-page-briefs.md]
Question à laquelle il répond : [une des trois questions du CRM]
Tables et champs : [...]
KPI calculé : [nom exact] — formule : [...] — requête : [numéro]
Vue et utilisateur : [...]
Responsable : [rôle]
Test du brief : [le test écrit avant la construction, et son résultat]
```
