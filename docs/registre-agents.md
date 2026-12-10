# Registre des agents

Niveau 3 du Demo Day : chaque agent a un responsable, une métrique, un coût et un critère d'arrêt.
Règle du cours : pas d'agent sans responsable, sans métrique et sans jeu de test de 10 cas.

Proposition du 9 décembre 2026 : quatre agents, un par personne (fiches complètes dans `agents/`).
Le 10 décembre au soir, **les quatre agents sont terminés** : workflows livrés dans le repo, code testé.

| Agent | Brief | Responsable | KPI résultat (front) | KPI levier | KPI qualité | Cible principale | Coût | Critère d'arrêt | Statut |
|---|---|---|---|---|---|---|---|---|---|
| 1. Activation des contrats (business) | 2, 3, 5 | Maxim Duprat | LTV par compte sous contrat | Taux de capture | Actions acceptées par le KAM | + 5 points de capture en 3 mois | environ 2 200 jetons par groupe traité, moins d'un centime de dollar (mesuré le 10 décembre) | Capture qui ne bouge pas en 3 mois, ou moins de 50 % d'actions acceptées sur un mois | terminé : version 1 publiée le 10 décembre (10 sur 10), déclencheurs actifs |
| 2. Conquête internationale (business ; contient l'agent revenue du cours) | 1 | Corentin | CAC par pays | Conversion lead → rendez-vous | Leads créés notés P1 ou P2 | LTV ÷ CAC au-dessus de 3 | [à mesurer] par cible | Moins de 40 % de P1 ou P2 sur un mois, ou conversion pas meilleure en 3 mois | terminé le 10 décembre : workflow livré (`agents/workflows/agent-2-conquete-Naboo.json`), 9 cas sur 10 couverts dans le code, 12 tests automatiques réussis ; mesure dans n8n à faire |
| 3. Réclamations 24 heures sur 24 (support, l'agent ops du cours) | 8 | Alexandre Mc Namara | Satisfaction après résolution | Délai de première réponse | Urgences bien escaladées | 100 % des réponses en moins de 15 minutes | [à mesurer] par réclamation | Une seule promesse d'argent sans validation, ou une urgence non escaladée | terminé, en service (91,7 % des réponses en moins de 15 minutes le 10 décembre) ; règles 10 sur 10 |
| 4. Compte rendu et mise à jour du CRM (support) | pipeline (à rédiger) | César | Deals sans activité depuis 45 jours | Rendez-vous avec une prochaine action | Comptes rendus validés sans correction | moins de 5 % de deals dormants | environ 1 400 jetons par compte rendu, moins d'un centime de dollar (mesuré le 10 décembre) | Moins de 50 % validés sans correction sur un mois | terminé : version 1 publiée le 10 décembre (9 sur 10), formulaire et rappel actifs |

Agent revenue du cours (branche agent-reclamations-24-7), mêmes colonnes que la première version du registre :

| Agent | Brief | Responsable | Métrique | Valeur de départ | Cible | Coût | Critère d'arrêt | Statut |
|---|---|---|---|---|---|---|---|---|
| Agent revenue : speed to lead et routage | 1 | Corentin | Délai de première réponse | 48 heures pour 30 % des demandes (exemple du cours) | moins d'une heure ; moins de 5 % après 48 heures | [à mesurer] par demande | Moins de 9 sur 10 au test hebdomadaire, ou plus de 10 % de leads réaffectés à la main sur un mois | intégré à l'agent 2 (branche B : première réponse en moins de 10 minutes ; branche C : alerte au manager après une heure) ; routeur testé à 10 sur 10 |

## Si on coupe un agent, le système tient

| Agent coupé | Ce qui se passe | Qui reprend |
|---|---|---|
| Agent 1 (activation) | La requête de capture reste dans le CRM ; les groupes « à risque » restent visibles | Les KAM, avec leur liste de groupes |
| Agent 2 (conquête) | Les leads entrants arrivent quand même et sont notés par le workflow de scoring ; `v_leads_chauds` reste la liste d'appel | Le responsable pays, qui route à la main |
| Agent 3 (réclamations) | Le filet de sécurité n8n (toutes les 5 minutes) envoie l'accusé de réception fixe et réveille l'astreinte pour toute urgence pas encore escaladée ; la page Support montre les réclamations sans réponse | L'event manager d'astreinte (planning `astreinte`) |
| Agent 4 (compte rendu) | Le commercial saisit ses activités à la main ; le rappel des deals dormants reste une requête | Chaque commercial |
| Agent revenue | Le lead est quand même créé dans `leads` ; la requête 16 le montre « sans propriétaire » ; la vue commercial l'affiche en rouge | Le responsable pays, qui route à la main |

## Les autres agents du skill (pas livrés cette semaine)

Les fiches des 12 agents sont dans `.claude/skills/naboo/references/agents/agents.md`. Un agent entre dans ce registre le jour où son brief est signé.
