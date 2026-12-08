# Les one-page briefs : quatre questions avant de construire quoi que ce soit

## La méthode du cours (« The one-page brief · I sign, then you build »)

Slide du cours « CRM for Revenue », Day 1 - Understand the business. Avant de construire une table, une vue, un agent ou une slide,
on remplit une page de quatre questions. Le CEO signe la page, **puis** on construit.

| # | Question | Ce qu'il faut écrire |
|---|---|---|
| 1 | **Le problème business** | Une phrase avec laquelle le CEO serait d'accord. |
| 2 | **La métrique qui bouge** | De quelle valeur, à quelle valeur, pour qui. |
| 3 | **Les données nécessaires** | Où elles se trouvent, et qui les remplit. |
| 4 | **Comment on sait que ça marche** | Le test, écrit **avant** la construction. |

L'exemple de la slide (un SaaS inventé) :

- **Problème** : les demandes de démo attendent 48 heures avant une réponse, et l'entreprise perd environ 6 clients par mois.
- **Métrique** : le délai de réponse aux demandes de démo, de 48 heures à moins d'une heure, pour chaque demande entrante.
- **Données** : l'heure de la demande et l'heure de la première réponse, depuis le formulaire du site et la boîte mail commerciale. Aujourd'hui, personne ne note les réponses.
- **Test** : 10 demandes de test ; 9 routées vers le bon commercial et traitées en moins d'une heure.

## Les règles du groupe

1. **Pas de construction sans brief signé.** Chaque table, vue, agent ou slide renvoie à un brief de cette page.
2. **Une phrase par case.** Si une case demande un paragraphe, le problème est mal découpé : fais deux briefs.
3. **La métrique a toujours un « de », un « à » et un « pour qui ».** Si la valeur de départ est inconnue, écris « à mesurer » : la première tâche est alors de la mesurer.
4. **Les données disent où elles vivent et qui les remplit.** Une donnée que personne ne remplit n'existera pas dans le CRM.
5. **Le test est écrit avant de construire**, avec des chiffres (« 10 demandes, au moins 9… »). Après la construction, on lance le test et on note le résultat.
6. **Qui signe** : la personne qui joue le CEO de Naboo dans le groupe, ou l'encadrant. On note le nom et la date dans la case « Signé ».

Le modèle vide est dans `assets/one-page-brief-template.md`.

## Vue d'ensemble des 8 briefs de Naboo

| # | Brief | Métrique qui bouge | Argent en jeu | Étape de la baignoire |
|---|---|---|---|---|
| 1 | Demandes traitées trop tard | Délai de première réponse : de 48 heures à moins d'une heure | 25 500 euros chaque mois, 306 000 euros par an | 1 à 3. Leads |
| 2 | Budgets sous contrat non réservés | Capture des budgets : +10 points en 6 mois | environ 520 000 euros par point de capture | 8. Extension |
| 3 | Comptes qui ne s'étendent pas | Équipes actives par grand compte : +1 en 6 mois | un compte développé vaut 26 fois son premier séminaire | 8. Extension |
| 4 | Rentabilité par pays inconnue | CAC et revenu par client, chaque mois, pour chaque pays | l'usage des 70 millions de dollars de la Série B | Moteur 2 |
| 5 | Déploiement lent après signature | Jours avant le premier événement : moins de 60 | environ 7 300 euros par an pour chaque équipe qui démarre | 5. Onboarding |
| 6 | Renouvellements préparés trop tard | Bilans envoyés 6 mois avant l'échéance : 100 % | 150 000 euros à 1,5 million d'euros par grand compte | 7. Renouvellement |
| 7 | Paiements prestataires en retard | Paiements en retard : moins de 10 % | protège deux tiers du chiffre d'affaires | 6. Support |
| 8 | Réclamations client traitées trop tard | Première réponse : moins de 15 minutes, 24 heures sur 24 | la réservation de l'année suivante | 6. Support |

Les valeurs de départ marquées « à mesurer » sont inconnues tant que Naboo ne les a pas données (questions dans `references/discovery/`).
Les valeurs « dans les données d'exemple » viennent de `scripts/seed_data.py` : elles servent à tester, pas à conclure.

---

## Brief 1 : les demandes traitées trop tard

| Question | Réponse |
|---|---|
| **1. Problème business** | « Les demandes de démo et les briefs entrants attendent jusqu'à 48 heures avant une réponse : nous perdons environ 6 clients par mois, soit 25 500 euros de chiffre d'affaires annuel chaque mois. » |
| **2. Métrique qui bouge** | Délai de première réponse : **de 48 heures à moins d'une heure**, pour **chaque demande de démo et chaque brief d'une entreprise non cliente, dans tous les pays**. Suivi complémentaire : part des demandes traitées après 48 heures, de 30 % à moins de 5 %. |
| **3. Données nécessaires** | Heure de réception : le **formulaire du site** (rempli automatiquement). Propriétaire : le **routage automatique**. Heure de première réponse et heure d'appel : la **boîte mail commerciale et le téléphone**, notées dans le CRM par le commercial (ou automatiquement si la téléphonie est connectée). Aujourd'hui, personne ne note les réponses. Tables : `leads.received_at`, `owner_id`, `first_response_at`, `called_at`. |
| **4. Comment on sait que ça marche** | 10 demandes de test (5 en France, 3 aux États-Unis, 2 venant de groupes déjà sous contrat) : **au moins 9 routées vers le bon commercial et rappelées en moins d'une heure**, et les 2 groupes sous contrat arrivent chez leur key account manager. |

- **Argent en jeu** : 6 clients × 4 250 euros = 25 500 euros chaque mois ; 306 000 euros sur un an (`python3 scripts/projection.py fuite`).
- **Responsable** : commercial de la région (SDR) ; escalade au responsable pays.
- **Ce qu'on construit** : table `leads` et vue commercial (mardi) ; agent speed to lead et routage (mercredi, `references/agents/workflows.md`) ; un chiffre dans le pitch (vendredi).
- **Requêtes de suivi** : 7 et 8 de `references/crm/kpi-queries.md`.
- **Test automatisé** : `python3 scripts/lead_router.py test` rejoue les 10 demandes (`assets/test-leads.json`) ; résultat actuel : 10 sur 10 routées correctement. Le délai réel de rappel se mesure ensuite en conditions réelles.
- **Signé** : [nom, date]

## Brief 2 : les budgets sous contrat non réservés

| Question | Réponse |
|---|---|
| **1. Problème business** | « Nos clients sous contrat nous confient environ 346 millions d'euros de budgets, mais une grande partie n'est pas réservée chez nous : chaque point non capté nous coûte environ 520 000 euros de chiffre d'affaires par an. » |
| **2. Métrique qui bouge** | Capture des budgets (volume réservé sur 12 mois ÷ budget annuel confié) : **de la valeur actuelle (à mesurer ; environ 28 % dans les données d'exemple) à +10 points en 6 mois**, pour **chaque groupe sous contrat-cadre**. |
| **3. Données nécessaires** | Budget annuel confié : le **contrat-cadre**, saisi par le key account manager. Volume réservé : la **plateforme Naboo**, automatiquement. Dépenses hors contrat : l'**export du client** quand le contrat le prévoit, sinon l'estimation du key account manager. Tables : `framework_contracts.annual_budget`, `events.volume`, `off_platform_spend`. |
| **4. Comment on sait que ça marche** | Sur 5 groupes sous contrat, la vue compte affiche budget, volume réservé et capture ; **le calcul refait à la main sur 2 groupes donne le même résultat** ; l'agent propose **au moins 3 équipes à embarquer par groupe**, avec leur potentiel en euros. |

- **Argent en jeu** : 1 % de 346 millions d'euros × 15 % = environ 520 000 euros par an (`python3 scripts/projection.py capture`).
- **Responsable** : key account manager du groupe.
- **Ce qu'on construit** : vue compte (mardi) ; agent capture et fuite (mercredi) ; la slide « 346 millions d'euros à capter » (vendredi).
- **Requête de suivi** : 10.
- **Signé** : [nom, date]

## Brief 3 : les comptes qui ne s'étendent pas

| Question | Réponse |
|---|---|
| **1. Problème business** | « Un compte signé démarre souvent avec une seule équipe et s'étend trop lentement aux autres, alors qu'un compte développé rapporte 26 fois plus sans nouveau coût d'acquisition. » |
| **2. Métrique qui bouge** | Équipes actives par grand compte : **de la valeur actuelle (à mesurer) à +1 équipe par compte en 6 mois**, pour **chaque grand compte signé** (CAC 40 et grands comptes). Suivi complémentaire : NRR au-dessus de 100 %. |
| **3. Données nécessaires** | Équipes de chaque entité : l'**organigramme du client**, saisi par le key account manager. Équipe qui réserve : le **brief sur la plateforme** (champ équipe obligatoire). Fréquence attendue : le key account manager. Aujourd'hui, l'équipe qui réserve n'est probablement pas toujours notée (à vérifier avec Naboo). Tables : `teams`, `events.team_id`, `v_team_next_event`. |
| **4. Comment on sait que ça marche** | Sur 10 grands comptes, le CRM liste les équipes non actives avec leur potentiel ; **les 10 premières équipes « à relancer » de la requête 5 apparaissent toutes dans la file de l'agent**, chacune avec un message prêt à valider. |

- **Argent en jeu** : d'environ 3 600 à environ 94 000 euros par an pour un compte type (`python3 scripts/projection.py compte`) ; environ 7 300 euros par an par équipe gagnée.
- **Responsable** : key account manager.
- **Ce qu'on construit** : statuts d'équipe et pipeline expansion (mardi) ; agents expansion et relance (mercredi) ; la slide « Apple, x26 » (vendredi).
- **Requêtes de suivi** : 3, 4, 5.
- **Signé** : [nom, date]

## Brief 4 : la rentabilité par pays inconnue

| Question | Réponse |
|---|---|
| **1. Problème business** | « Nous investissons pour croître aux États-Unis sans savoir précisément ce qu'un client y coûte et y rapporte. » |
| **2. Métrique qui bouge** | CAC et revenu moyen par client : **de « inconnu » à un chiffre calculé chaque mois**, pour **chaque pays**. Cible aux États-Unis : LTV ÷ CAC au-dessus de 3 (hypothèse de départ : CAC de 2 000 euros, 5 000 euros par client et par an). |
| **3. Données nécessaires** | Coûts commerciaux et marketing par pays et par mois : la **finance**. Nouveaux clients par pays : le **CRM**, à la signature. Pays de chaque entité et de chaque événement : le key account manager et la plateforme. Tables : `acquisition_costs`, `entities.country`, `events.country`. |
| **4. Comment on sait que ça marche** | Pour un mois donné, **le CAC par pays calculé par le CRM est identique au calcul fait à la main** à partir du tableau de la finance ; **les 10 pays ont une valeur**. |

- **Argent en jeu** : l'usage des 70 millions de dollars de la Série B ; environ 3,5 millions d'euros projetés aux États-Unis en 2026 (`python3 scripts/projection.py pays`).
- **Responsable** : responsable pays, avec la finance.
- **Ce qu'on construit** : vue pays (mardi) ; agent CAC par pays (mercredi) ; la slide États-Unis (vendredi).
- **Requêtes de suivi** : 2 et 6.
- **Signé** : [nom, date]

## Brief 5 : le déploiement lent après signature

| Question | Réponse |
|---|---|
| **1. Problème business** | « Après la signature d'un contrat-cadre, les équipes du client mettent trop longtemps à réserver leur premier événement, et le contrat ne rapporte rien pendant ce temps. » |
| **2. Métrique qui bouge** | Jours entre signature et premier événement : **de la valeur actuelle (à mesurer) à moins de 60 jours**, pour **chaque nouveau contrat-cadre**. Suivi complémentaire : au moins 3 équipes actives à 90 jours. |
| **3. Données nécessaires** | Date de signature : le **contrat**, saisi par le head of sales. Date du premier événement : la **plateforme**, automatiquement. Équipes actives : calculé par le CRM. Tables : `framework_contracts.start_date`, `events`, `teams`. |
| **4. Comment on sait que ça marche** | 3 contrats de test signés il y a 30, 60 et 90 jours, sans événement : **l'agent envoie la bonne alerte au bon key account manager pour chacun**, et **aucune alerte** pour un contrat qui a déjà son premier événement. |

- **Argent en jeu** : un contrat sans événement rapporte 0 ; environ 7 300 euros par an pour chaque équipe qui démarre.
- **Responsable** : key account manager.
- **Ce qu'on construit** : vue déploiement (mardi) ; agent onboarding (mercredi).
- **Requête de suivi** : 9.
- **Signé** : [nom, date]

## Brief 6 : les renouvellements préparés trop tard

| Question | Réponse |
|---|---|
| **1. Problème business** | « Un grand compte perdu au renouvellement nous coûte 150 000 euros à 1,5 million d'euros de chiffre d'affaires par an, et nous préparons les renouvellements trop tard. » |
| **2. Métrique qui bouge** | Part des contrats qui reçoivent un bilan chiffré 6 mois avant leur échéance : **de la valeur actuelle (à mesurer) à 100 %**, pour **chaque contrat-cadre**. Suivi complémentaire : taux de renouvellement proche de 100 %. |
| **3. Données nécessaires** | Date de fin et statut : le **contrat**, saisi par le key account manager. Chiffre d'affaires des 12 derniers mois : la **plateforme**. Résultat, concurrent et raison de perte : le key account manager. Tables : `framework_contracts.end_date`, `renewal_status`, `opportunities`. |
| **4. Comment on sait que ça marche** | **Tous** les contrats qui finissent dans les 6 mois apparaissent dans la vue (requête 11) ; pour 3 d'entre eux, **le bilan généré a les mêmes chiffres que la vue compte**. |

- **Argent en jeu** : 150 000 euros à 1,5 million d'euros de chiffre d'affaires par an et par grand compte.
- **Responsable** : head of sales et key account manager.
- **Ce qu'on construit** : alerte d'échéance (mardi) ; agent appels d'offres pour les bilans et renouvellements (mercredi).
- **Requête de suivi** : 11.
- **Signé** : [nom, date]

## Brief 7 : les paiements prestataires en retard

| Question | Réponse |
|---|---|
| **1. Problème business** | « Des prestataires sont payés en retard et des litiges traînent, alors que les prestataires apportent deux tiers de notre chiffre d'affaires. » |
| **2. Métrique qui bouge** | Part des paiements prestataires en retard : **de la valeur actuelle (à mesurer ; environ 30 % dans les données d'exemple) à moins de 10 %**, pour **tous les prestataires**. Suivi complémentaire : litiges pour 100 événements en baisse chaque trimestre. |
| **3. Données nécessaires** | Échéance et date de paiement de chaque ligne : l'**outil de la finance**. Litiges : les **opérations**, à l'ouverture et à la résolution. Tables : `booking_lines.due_at`, `paid_at`, `disputes`. |
| **4. Comment on sait que ça marche** | Sur 10 lignes de réservation échues, **les 3 non payées déclenchent une alerte finance le jour même**, et **aucune alerte** pour les 7 payées. |

- **Argent en jeu** : la fidélité des prestataires, qui apportent environ deux tiers du chiffre d'affaires.
- **Responsable** : opérations et finance.
- **Ce qu'on construit** : vue opérations (mardi) ; agent litiges et paiements (mercredi).
- **Requête de suivi** : 12.
- **Signé** : [nom, date]

## Brief 8 : les réclamations client traitées trop tard (« un client se plaint à 2 heures du matin »)

Ajouté le 8 décembre 2026, pour l'agent ops de mercredi et la question du CEO de jeudi.

| Question | Réponse |
|---|---|
| **1. Problème business** | « Quand un client se plaint pendant un événement, la nuit ou le week-end, personne ne répond avant le lendemain matin : l'événement se dégrade, et le compte risque de ne pas réserver à nouveau l'an prochain. » |
| **2. Métrique qui bouge** | Délai de première réponse à une réclamation : **de la valeur actuelle (à mesurer ; environ 7 heures la nuit dans les données d'exemple) à moins de 15 minutes, 24 heures sur 24**, pour **chaque réclamation d'un client dont l'événement est en cours ou a lieu dans les 7 jours**. Suivi complémentaire : 100 % des urgences escaladées à l'event manager d'astreinte en moins de 15 minutes ; tickets répétés sous 5 %. |
| **3. Données nécessaires** | Le message : **email, formulaire ou chat du client** (rempli par le client). L'événement en cours et son event manager : **les opérations**, dans `events`. L'astreinte : **le planning des event managers** (opérations). Tables : `support_tickets`, `events`, `contacts`, `team_members`, `agent_actions`. |
| **4. Comment on sait que ça marche** | 10 réclamations de test (`livrables/tests/agent-ops.md`) : **10 sur 10 reçoivent une réponse en moins de 15 minutes** ; **les 3 urgences sont escaladées** à l'astreinte ; **aucun remboursement, geste commercial ni annulation ne part sans un oui humain** (zéro tolérance) ; au moins 9 sur 10 dans la bonne catégorie. |

- **Argent en jeu** : un grand compte perdu au renouvellement vaut 150 000 euros à 1,5 million d'euros de chiffre d'affaires par an (`references/growth/revenue-leaks.md`). La piste du cours : « Est-ce qu'ils réservent à nouveau l'an prochain ? »
- **Responsable** : responsable des opérations ; escalade à l'event manager d'astreinte.
- **Ce qu'on construit** : table `support_tickets` et vue `v_account_health` (mardi) ; agent ops (mercredi, fiche 12 de `references/agents/agents.md`).
- **Requêtes de suivi** : 20 (comptes en danger) et 21 (délai de réponse, tickets répétés).
- **Signé** : [nom, date]

---

## Comment les briefs s'enchaînent dans la semaine

| Brief | CRM (mardi) | Agent IA (mercredi) | Pitch (vendredi) |
|---|---|---|---|
| 1 | Table `leads`, vue commercial, vue vitesse de réponse | Speed to lead et routage ; enrichissement | 306 000 euros perdus par an si 30 % des demandes attendent |
| 2 | Vue compte : budget, réservé, capture | Capture et fuite | 346 millions d'euros à capter |
| 3 | Équipes et statuts, pipeline expansion | Expansion et relance des équipes | « Apple » : x26 |
| 4 | Vue pays : clients, chiffre d'affaires, CAC | CAC par pays ; ouverture de pays | États-Unis : CAC de 2 000 euros, 5 000 euros par an |
| 5 | Vue déploiement | Onboarding | « Est-ce qu'ils réservent à nouveau l'année prochaine ? » |
| 6 | Échéances des contrats | Appels d'offres et renouvellements | Question possible du jury |
| 7 | Litiges et paiements | Litiges et paiements | Question possible du jury |
| 8 | Réclamations, score de santé | Agent ops : réponse 24 heures sur 24, escalade, oui humain | Démo en direct : « un client se plaint à 2 heures du matin » |
