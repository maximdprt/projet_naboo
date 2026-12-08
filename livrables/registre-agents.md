# Registre des agents

Niveau 3 du Demo Day : chaque agent a un responsable, une métrique, un coût et un critère d'arrêt.
Règle du cours : pas d'agent sans responsable, sans métrique et sans jeu de test de 10 cas.

| Agent | Brief | Responsable | Métrique | Valeur de départ | Cible | Coût | Critère d'arrêt | Statut |
|---|---|---|---|---|---|---|---|---|
| Agent revenue : speed to lead et routage | 1 | [nom] | Délai de première réponse | 48 heures pour 30 % des demandes (exemple du cours) | moins d'une heure ; moins de 5 % après 48 heures | [à mesurer] par demande | Moins de 9 sur 10 au test hebdomadaire, ou plus de 10 % de leads réaffectés à la main sur un mois | en construction |
| Agent ops : réclamations 24 heures sur 24 | 8 | [nom] | Délai de première réponse à une réclamation | environ 7 heures la nuit (données d'exemple) | moins de 15 minutes, 24 heures sur 24 | [à mesurer] par réclamation | Une seule promesse d'argent sans validation, ou une urgence non escaladée | en construction |

## Si on coupe un agent, le système tient

| Agent coupé | Ce qui se passe | Qui reprend |
|---|---|---|
| Agent revenue | Le lead est quand même créé dans `leads` ; la requête 16 le montre « sans propriétaire » ; la vue commercial l'affiche en rouge | Le responsable pays, qui route à la main |
| Agent ops | Le formulaire envoie un accusé de réception fixe ; la requête 21 montre les tickets sans réponse | L'event manager d'astreinte, alerté par un email simple |

## Les autres agents du skill (pas livrés cette semaine)

Les fiches des 12 agents sont dans `.claude/skills/naboo/references/agents/agents.md`. Un agent entre dans ce registre le jour où son brief est signé.
