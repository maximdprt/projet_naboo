# Réponses aux trois questions de jeudi

À remplir jeudi 10 décembre, avec les vrais résultats des tests de mercredi. Les cases [à remplir] ne s'inventent pas.

## 1. L'agent revenue sur ses 10 cas

| | Réponse |
|---|---|
| Taux de réussite | Règles : 10 sur 10 (`lead_router.py test`). Emails : [à remplir] sur 10. Délai : [à remplir] sur 10 sous une heure |
| L'échec le plus instructif | [à remplir : le cas, ce qui s'est passé, pourquoi] |
| Ce qu'on a changé | [à remplir : prompt, règle ou nœud modifié, et le résultat après le changement] |

## 2. L'agent ops : quelles actions demandent un oui humain, et où est-ce écrit ?

| Action | Oui humain ? | Qui dit oui | Où c'est écrit |
|---|---|---|---|
| Répondre au client, créer le ticket, alerter l'astreinte | non | — | — |
| Remboursement, avoir, geste commercial | oui | Responsable du compte, ou finance au-delà d'un seuil à fixer | Prompt (règle 4), nœud n8n « Oui humain ? », `agent_actions.requires_human_yes` |
| Annulation, changement de prestataire | oui | Event manager d'astreinte | Prompt (règle 5), nœud n8n « Oui humain ? » |
| Engagement auprès d'un prestataire (transport, chambres) | oui | Event manager d'astreinte | Nœud n8n « Oui humain ? » (type « engagement prestataire » ou montant au-dessus de 0 euro) |

Preuve : `python3 .claude/skills/naboo/scripts/ops_guard.py test` donne 10 sur 10. Résultat du modèle sur les 10 cas : [à remplir].

## 3. Le business case : ce que rapportent les agents, comparé à notre pari

Le pari : passer de 17 à 170 millions d'euros de chiffre d'affaires, soit 153 millions d'euros à créer (`.claude/skills/naboo/references/growth/pari.md`).

| Agent | Ce qu'il rapporte par an | Hypothèses | Part des 153 millions d'euros |
|---|---|---|---|
| Revenue | environ 255 000 euros | 200 demandes par mois ; retard de 30 % à 5 % ; conversion 15 % contre 5 % ; 4 250 euros par client | environ 0,2 % |
| Revenue, sur les grands comptes du pari | à calculer | Une demande d'un groupe cible vaut environ 378 000 euros par an si elle est gagnée : un seul groupe sauvé vaut plus que toute la fuite moyenne | [à remplir] |
| Ops | 150 000 euros à 1,5 million d'euros | Un grand compte gardé au renouvellement grâce à une nuit bien gérée | 0,1 à 1 % |
| **Conclusion** | | Les agents ne font pas le ×10 seuls. Ils protègent les comptes existants et accélèrent chaque grand compte gagné. Le ×10 vient de l'expansion des comptes et des 405 cibles | |

Chaque hypothèse est écrite dans `.claude/skills/naboo/references/growth/working-assumptions.md`.
