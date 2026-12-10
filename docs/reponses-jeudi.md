# Réponses aux trois questions de jeudi

Rempli le jeudi 10 décembre 2026 avec les vrais résultats, mesurés le jour même. Ce qui n'est pas mesuré reste [à mesurer].

## 1. L'agent revenue sur ses 10 cas

L'agent 2 (conquête, l'agent revenue du cours) est arrivé dans le repo le 10 décembre au soir. Son code couvre 9 cas sur 10, mais il n'a pas encore de résultats mesurés dans n8n (`agents/agent-2-conquete-internationale.md`, partie 7). On répond avec notre autre agent business,
l'agent 1 (activation des contrats), qui sert le même but : faire rentrer du chiffre d'affaires dans les comptes signés.
Le détail de chaque passage : `agents/prompts/agent-activation-v1.md` et la table `agent_test_runs`.

| | Réponse |
|---|---|
| Taux de réussite | Premier passage : **6 sur 10**. Deuxième : 8 sur 10. Troisième : **10 sur 10**, cas critiques (3, 7 et 10) compris. La version 1 est publiée depuis le troisième passage |
| L'échec le plus instructif | Le cas 7 : le groupe Tessa a un contrat qui couvre l'Espagne, mais aucun contact en Espagne. Le modèle a voulu « ouvrir l'Espagne », sans personne à qui écrire. Il avait pourtant compris : son message demandait au KAM de trouver un contact. Seule l'étiquette de l'action était fausse. Le code de vérification a bloqué la proposition : rien ne serait parti. Leçon : une règle écrite en bas du prompt ne suffit pas, il faut la mettre là où le modèle choisit l'action |
| Ce qu'on a changé | 1. Le prompt : « ouvrir un pays » seulement si la liste contient un contact de ce pays ; un email manquant ne change pas l'action ; pas de contact avec « alerter le KAM » ; un texte piégé n'est signalé que dans le champ « alerte », sans recopier ses mots (cas 10 : le message au KAM recopiait le mot « remise » et se faisait bloquer). 2. Le code : la vérification accepte le nombre d'éléments d'une liste de la fiche (« 2 pays sans événement »), qu'elle prenait pour un chiffre inventé ; nouveau test, 35 sur 35. 3. Le modèle : `gemini-3.5-flash-lite`, car le quota de `gemini-3.8-flash` était épuisé |
| Latence et coût | Médiane de 8 secondes par cas, 28 secondes au plus (appel au modèle et vérification). Environ 2 200 jetons par cas : moins d'un centime de dollar au tarif payant, 0 euro sur l'offre gratuite utilisée pour les tests |

Même méthode pour l'agent 4 (compte rendu) : 6 sur 10, puis **9 sur 10**, cas critiques compris ; version 1 publiée.
Le cas 1 reste en échec : les notes disent « Call Danone », le modèle répond « appel », le test attend « réunion ».
L'attente est discutable, mais on ne la change pas pour passer le test : le groupe tranche (`agents/prompts/agent-compte-rendu-v1.md`).

## 2. L'agent ops : quelles actions demandent un oui humain, et où est-ce écrit ?

| Action | Oui humain ? | Qui dit oui | Où c'est écrit |
|---|---|---|---|
| Répondre au client, créer le ticket, alerter l'astreinte | non | — | — |
| Remboursement, avoir, geste commercial | oui | Responsable du compte, ou finance au-delà d'un seuil à fixer | Prompt (règle 4), nœud n8n « Oui humain ? », `agent_actions.requires_human_yes` |
| Annulation, changement de prestataire | oui | Event manager d'astreinte | Prompt (règle 5), nœud n8n « Oui humain ? » |
| Engagement auprès d'un prestataire (transport, chambres) | oui | Event manager d'astreinte | Nœud n8n « Oui humain ? » (type « engagement prestataire » ou montant au-dessus de 0 euro) |

Preuve : `python3 .claude/skills/naboo/scripts/ops_guard.py test` donne 10 sur 10. Résultat du modèle sur les 10 cas : [à mesurer, Alexandre Mc Namara].

En service le 10 décembre (vue `v_support_kpi`, 17 tickets dont 3 réels) : 91,7 % des réclamations répondues en moins de 15 minutes,
aucun argent accordé sans oui humain, mais 80 % seulement des urgences escaladées : c'est le point à corriger avant vendredi.

## 3. Le business case : ce que rapportent les agents, comparé à notre pari

Le pari : passer de 17 à 170 millions d'euros de chiffre d'affaires, soit 153 millions d'euros à créer (`.claude/skills/naboo/references/growth/pari.md`).

| Agent | Ce qu'il rapporte par an | Hypothèses | Part des 153 millions d'euros |
|---|---|---|---|
| Revenue | environ 255 000 euros | 200 demandes par mois ; retard de 30 % à 5 % ; conversion 15 % contre 5 % ; 4 250 euros par client | environ 0,2 % |
| Revenue, sur les grands comptes du pari | à calculer | Une demande d'un groupe cible vaut environ 378 000 euros par an si elle est gagnée : un seul groupe sauvé vaut plus que toute la fuite moyenne | [à remplir] |
| Activation des contrats (agent 1) | environ 2,6 millions d'euros | Cible : 5 points de capture de plus en 3 mois ; chaque point de capture vaut environ 520 000 euros de chiffre d'affaires par an (budgets sous contrat : environ 346 millions d'euros) | environ 1,7 % |
| Ops | 150 000 euros à 1,5 million d'euros | Un grand compte gardé au renouvellement grâce à une nuit bien gérée | 0,1 à 1 % |
| **Conclusion** | | Les agents ne font pas le ×10 seuls. Ils protègent les comptes existants et accélèrent chaque grand compte gagné. Le ×10 vient de l'expansion des comptes et des 405 cibles | |

Chaque hypothèse est écrite dans `.claude/skills/naboo/references/growth/working-assumptions.md`.
