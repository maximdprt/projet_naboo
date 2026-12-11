# Évaluation des agents

Les résultats mesurés, agent par agent. La méthode complète (jeu de données, latence, coût, humain dans la boucle, dérive, RGPD) : `docs/fiche-evaluation.md`.
Le détail des cas : `tests/` et `agents/`. Ce qu'on mettrait en place en production, la latence et le coût par requête : README, parties « Comment on évalue nos agents » et « Combien ça coûte ». Ce qui n'est pas mesuré est écrit « à mesurer ».

| Agent | Responsable | Cas de test | Résultat | L'échec le plus instructif |
|---|---|---|---|---|
| 1, activer les contrats signés | Maxim | 10, écrits avant le build | 6 sur 10, puis 8, puis **10 sur 10** (version 1 publiée) | Cas 7 : « ouvrir l'Espagne » sans contact en Espagne ; le code a bloqué la proposition (`docs/reponses-jeudi.md`) |
| 2, conquérir de nouveaux groupes | Corentin | 10 | Code : 9 cas sur 10 couverts, 12 tests automatiques réussis. Dans n8n : 9 leads répondus le 10 décembre ; taux sur les 10 cas à mesurer | Cas 2 non couvert : signal de plus de 14 jours, email dans une autre langue |
| 3, répondre aux réclamations | Alexandre | 10 | Garde-fous : **10 sur 10**. En service : 5 réclamations de test le 10 décembre, toutes répondues en moins de 70 secondes, urgences escaladées | Le modèle a échoué sur les tickets réels : la réponse de secours est partie, les règles fixes ont escaladé quand même |
| 4, rédiger les comptes rendus | Maxim | 10 | 6 sur 10, puis **9 sur 10** (version 1 publiée) | Cas 1 : « Call Danone » classé « appel », le test attend « réunion » ; attente gardée, pas changée pour passer le test |
| Scoring des leads | Corentin | 15 tests du code | 15 sur 15 ; 105 leads notés le 10 décembre | Sans le modèle, le secteur n'est pas compté : le score baisse, il ne s'invente pas |

## Humain dans la boucle

Aucun email au client, aucun argent, aucun engagement ne part sans un oui humain. Où c'est écrit : `docs/reponses-jeudi.md`, partie 2.

## Essai sur des données fictives

Les quatre agents sur 100 leads fictifs, 8 réclamations, 2 groupes et une note de rendez-vous : `tests/essai-agents/README.md` (`node tests/essai-agents/essai.mjs`).
