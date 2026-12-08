# La baignoire : les fuites de revenu sur tout le funnel

## Le principe (cours du 7 décembre 2026)

Si on ouvre plus grand le robinet (plus d'acquisition) alors que la baignoire est trouée, le niveau d'eau ne monte pas.
Les fuites existent **à chaque étape** du funnel, pas seulement après la vente.
Le RevOps ne consiste pas à embaucher plus de commerciaux : il consiste à **boucher les trous** et à faire mieux avec les mêmes.

Deux règles :

1. **Chaque étape a un responsable nommé.** Une étape sans responsable est une fuite. Exemple du cours : si personne n'est chargé
   de l'extension vers de nouveaux pays, cette croissance n'arrive jamais.
2. **Chaque fuite se chiffre en euros**, avec les unit economics de `references/business/unit-economics.md`.

## Les 8 étapes chez Naboo

| # | Étape | Fuite typique chez Naboo | Chiffre à suivre | Cible | Responsable | Ce qui la bouche |
|---|---|---|---|---|---|---|
| 1 | **Acquisition** (source des leads) | Des demandes de démo et des briefs arrivent sans source connue ni propriétaire | Part des leads avec source et propriétaire | 100 % | Marketing ops / RevOps | Champs obligatoires dans `leads` ; routage automatique |
| 2 | **Première réponse** (speed to lead) | Un brief ou une demande de démo attend des heures, voire des jours | Délai de première réponse ; part traitée en moins d'une heure ; part traitée après 48 heures | Réponse automatique en moins de 5 minutes ; appel en moins d'une heure ; moins de 5 % après 48 heures | Commercial de la région (SDR) | Agent speed to lead et routage |
| 3 | **Qualification** | On ne vérifie pas que le contact correspond au persona (achats, CFO, office manager, chef d'équipe) | Part des leads qualifiés selon des critères écrits ; taux lead → opportunité | Critères partagés par le marketing et les ventes | Ventes + marketing | Enrichissement (Clay) et score |
| 4 | **Pipeline** | Appels d'offres et grands comptes suivis dans des fichiers, sans montant ni date | Valeur du pipeline par pays ; taux de victoire ; cycle de vente | Pipeline d'environ 3 fois l'objectif de nouveaux revenus | Head of sales, responsables pays | Pipeline appels d'offres dans le CRM |
| 5 | **Onboarding** (déploiement après signature) | Un contrat-cadre est signé, mais les équipes du client ne réservent pas | Jours entre signature et premier événement ; équipes actives à 90 jours | Premier événement en moins de 60 jours ; au moins 3 équipes actives à 90 jours | Key account manager | Agent onboarding |
| 6 | **Support et exécution** | Changement de dates, litige, prestataire payé en retard | Litiges pour 100 événements ; délai de paiement des prestataires | En baisse chaque trimestre | Opérations, finance | Agent litiges et paiements |
| 7 | **Renouvellement** | Contrat-cadre perdu au renouvellement, faute de bilan chiffré | Taux de renouvellement ; contrats à échéance dans 6 mois | Proche de 100 % ; bilan envoyé 6 mois avant | Key account manager | Alerte d'échéance, bilan automatique |
| 8 | **Extension** (équipes et pays) | Personne n'est chargé d'ouvrir les autres équipes, filiales et pays d'un groupe signé | Équipes actives par compte ; nouvelles entités ; NRR ; capture des budgets | NRR au-dessus de 100 % | Key account manager, responsables pays | Agents expansion, relance, ouverture de pays |

La question à se poser pour les étapes 5 à 8 : **« Est-ce qu'ils réservent à nouveau l'année prochaine ? »**

### Le chiffre exact demandé par le cours

Le récap du lundi donne, pour chaque étape, le chiffre qui mesure la fuite [40]. Dans une slide ou un brief, cite d'abord celui-ci.

| Étape | La fuite (cours) | Le chiffre à mettre dessus (cours) | Requête |
|---|---|---|---|
| Acquisition | Leads sans source ou sans propriétaire | % de nouveaux leads non attribués après 24 heures | 16 |
| Première réponse | Répondre trop tard | Délai médian de réponse ; conversion rapide contre lente | 7 et 8 |
| Qualification | Commerciaux qui courent après de mauvais profils | Taux de gain par segment | 17 |
| Pipeline | Deals qui meurent en silence | % de deals ouverts sans activité depuis 45 jours | 18 |
| Onboarding | Time to value trop long | Jours jusqu'à la première valeur ; churn dans les 90 premiers jours | 9 |
| Support | Questions traitées tard, ou deux fois | Délai de première réponse ; % de tickets répétés | 21 |
| Renouvellement | Renouvellements vus trop tard | % de renouvellements contactés 60 jours avant l'échéance | 11 et 19 |
| Expansion | Personne ne possède l'upsell | Revenu des clients existants (NRR) | 3 |

Les numéros de requête renvoient à `references/crm/kpi-queries.md`.

## Ce que coûte chaque fuite

**Formule du cours** : volume × écart de taux × valeur.
Exemple : 200 demandes × 30 % en retard × (15 % de conversion rapide − 5 % de conversion lente) = 6 clients perdus par mois.


| Fuite | Calcul | Chiffre d'affaires en jeu |
|---|---|---|
| Demandes de démo traitées après 48 heures (étape 2) | 6 clients perdus par mois × 4 250 euros | 25 500 euros chaque mois, 306 000 euros sur un an |
| Dépenses hors contrat (étape 8) | 10 % de 346 millions d'euros × 15 % | environ 5,2 millions d'euros par an |
| Un point de capture des budgets sous contrat (étape 8) | 1 % de 346 millions d'euros × 15 % | environ 520 000 euros par an |
| Une équipe qui ne revient pas (étapes 5 et 8) | 2 séminaires de 50 personnes par an × 24 000 euros × 15 % | environ 7 300 euros par an et par équipe |
| Un grand compte perdu au renouvellement (étape 7) | 1 à 10 millions d'euros de volume × 15 % | 150 000 euros à 1,5 million d'euros par an |

## La fuite des demandes de démo, chiffrée

Une **demande de démo** (demo request), c'est un visiteur qui remplit le formulaire du site pour être rappelé.

**L'exemple du cours** (chiffres inventés mais réalistes pour une entreprise comme Naboo) :

- 200 demandes de démo par mois ;
- 30 % traitées après 48 heures, soit 60 demandes par mois. Avoir 70 % de réponses en moins de 48 heures est déjà bien au-dessus du marché ;
- une demande traitée vite signe à 15 %, une demande traitée tard à 5 % : l'écart de 10 points fait **6 clients perdus par mois**
  (200 × 30 % × 10 %) ;
- dans le cours (logiciel en abonnement) : 6 clients × 500 euros de revenu mensuel = 3 000 euros de revenu mensuel,
  soit **36 000 euros de revenu annuel perdus chaque mois** et 432 000 euros sur une année de pertes.

Les 10 % de perte sont une hypothèse prudente : la recherche montre un écart de qualification de plus de 60 fois
entre une réponse dans l'heure et une réponse après 24 heures [27].

**La même fuite chez Naboo** (`python3 scripts/projection.py fuite`) :

| | Revenu moyen (4 250 euros par client et par an) | États-Unis (5 000 euros par client et par an) |
|---|---|---|
| Clients perdus | 6 par mois, 72 par an | 6 par mois, 72 par an |
| Chiffre d'affaires annuel perdu chaque mois | 25 500 euros | 30 000 euros |
| Chiffre d'affaires perdu sur un an de pertes | 306 000 euros | 360 000 euros |
| Volume réservé perdu sur un an | environ 2 millions d'euros | environ 2,4 millions d'euros |
| CAC gaspillé (CAC × clients perdus) | 108 000 euros | 144 000 euros |
| L'année suivante, avec l'expansion (NRR) | 397 800 euros | 432 000 euros |

**La phrase à retenir** : on peut optimiser l'acquisition autant qu'on veut ; si l'exécution est mal gérée et que les demandes
sont traitées trop tard, ce sont de vraies pertes de chiffre d'affaires, tous les mois. Chez Naboo, un client perdu au départ,
c'est aussi toute son expansion future (un compte peut être multiplié par 26, voir `references/growth/account-expansion.md`).

**Vocabulaire** : ce n'est pas du churn (perte d'un client déjà signé), ni un taux de clic. C'est une **perte de conversion due au délai**.

## Le parcours automatisé d'une demande de démo

Ce que fait l'entreprise de l'intervenant, et ce que l'équipe doit reproduire pour Naboo mercredi :

| # | Étape | Outil | Ce que ça produit |
|---|---|---|---|
| 1 | Le prospect remplit le formulaire « être rappelé » | Site, formulaire | Nom, entreprise, email, besoin |
| 2 | Le lead est créé dans le CRM, avec l'heure de réception | Outil d'orchestration (probablement n8n) | Une ligne dans `leads` |
| 3 | La personne est retrouvée sur LinkedIn | Clay | Niveau : dirigeant, head of, manager, stagiaire |
| 4 | Le téléphone est trouvé par enrichissement en cascade | Clay, qui interroge Lusha, FullEnrich… à la suite | Numéro de téléphone (outils payés sur le budget marketing) |
| 5 | L'entreprise et le contact sont notés | Règles de score | Score de 0 à 100 : intéressant ou pas |
| 6 | Le lead est routé selon la région | Règles de routage | France → commercial France ; États-Unis → commercial États-Unis ; groupe déjà sous contrat → son key account manager |
| 7 | Le commercial est prévenu | Slack | Alerte dans le canal de la région |
| 8 | Le commercial rappelle dans l'heure | Téléphone | Heure de la première réponse dans le CRM |

**Le vrai problème n'est pas l'automatisation, c'est l'humain.** Chez l'intervenant, les automatisations tournent ;
ce qui casse, c'est le commercial qui ne rappelle pas, parce qu'il ne perçoit pas la valeur du lead ou qu'il n'a pas d'objectif sur ce point.
Pour Naboo, il faut donc :

- afficher dans l'alerte le **potentiel en euros** du lead (revenu annuel estimé, groupe déjà client ou non), pas seulement son nom ;
- mettre le **délai de rappel dans les objectifs** des commerciaux (part des leads rappelés en moins d'une heure) ;
- **escalader** au responsable de la région si personne n'a rappelé après une heure ;
- **mesurer chaque commercial** sur ce délai, dans une vue du CRM visible par toute l'équipe.

## Ce que dit la recherche

- Harvard Business Review (2011, 1,25 million de leads) : contacter un lead **dans l'heure** rend sa qualification **près de 7 fois plus probable**
  qu'une heure plus tard, et **plus de 60 fois plus probable** qu'après 24 heures. Délai moyen de réponse observé : 42 heures ; 23 % des entreprises ne répondent jamais [27].
- Expérience Clay (22 septembre 2026, 6 346 demandes de démo) : **deux tiers des entreprises n'ont jamais répondu**, **96 % n'ont jamais appelé**,
  et l'attente moyenne a été de **34,5 heures** (26 à 40 heures selon les réponses) [28][41].
  Le cours précise : à utiliser comme une question à poser, pas comme une preuve.
- Les données de HBR sont américaines et d'avant les chatbots : à tester sur nos propres leads [40].
- Les entreprises équipées d'un outil de routage répondent en 6 heures en moyenne, contre plus de 10 heures sans [29].

Objectif pour Naboo : faire partie du tiers qui répond, et des 4 % qui appellent.

Les numéros entre crochets renvoient à `references/business/sources.md`.
