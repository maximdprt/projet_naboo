# Les quatre agents de Naboo

Version du 9 décembre 2026, à discuter en groupe. Un agent par personne : deux agents business, deux agents support.
Tous dans n8n, avec Gemini Flash comme moteur. Claude reste l'assistant du dépôt.
Exception à trancher : le workflow construit de l'agent 2 utilise Claude (Haiku et Sonnet) dans n8n (`agent-2-conquete-internationale.md`, partie 8).

## Le fil rouge

Le plus gros problème de Naboo : **les contrats signés ne se transforment pas assez en réservations.**
- Environ 346 millions d'euros de budgets sont sous contrat (fait, presse).
- Le rythme 2026 est estimé à environ 35 millions d'euros de chiffre d'affaires (estimation du groupe).

Notre pari ×10 repose aux trois quarts sur l'expansion dans les comptes signés. Les agents servent donc deux moteurs :
- **faire réserver les comptes signés**, qui augmente la LTV (agent 1) ;
- **signer de nouveaux groupes à moindre coût**, qui fait baisser le CAC (agent 2).

Les agents support protègent la relation client (agent 3) et la qualité du pipeline (agent 4).
Le front du CRM affiche un chiffre central : **LTV ÷ CAC** (cible au-dessus de 3).

## Les quatre agents

La version d'une page, au format de l'encadrant (problème, métrique, données, preuve à 3-4 mois, owner, bénéficiaires, requête du dashboard) : `fiches-une-page.md`.

| # | Agent | Type | Fiche | Résultat (front) | Levier (preuve rapide) | Qualité |
|---|---|---|---|---|---|---|
| 1 | Activation des contrats | business | `agent-1-activation-contrats.md` | LTV par compte sous contrat | Taux de capture des budgets | Actions acceptées par le KAM |
| 2 | Conquête internationale | business | `agent-2-conquete-internationale.md` | CAC par pays | Conversion lead → rendez-vous | Leads créés notés P1 ou P2 |
| 3 | Réclamations 24 heures sur 24 | support (opérations) | `agent-3-reclamations.md` | Satisfaction après résolution | Délai de première réponse | Urgences bien escaladées |
| 4 | Compte rendu et mise à jour du CRM | support (sales) | `agent-4-compte-rendu.md` | Deals sans activité depuis 45 jours | Rendez-vous avec une prochaine action | Comptes rendus validés sans correction |

Chaque KPI a trois rôles, pas plus :
- **Résultat** : ce qui rapporte, affiché dans le front.
- **Levier** : ce que l'agent fait bouger en quelques semaines, et qui prouve l'effet.
- **Qualité** : ce qu'on teste vendredi pour savoir si l'agent travaille bien.

## Ce que chaque fiche contient

1. Le problème et la mission (brief, fuite de la baignoire).
2. Les trois KPIs : formule, valeur de départ, cible, requête SQL testée sur notre base, critère d'arrêt.
3. La structure : modèle, déclencheurs, prompt, skills, outils (API ou MCP), mémoire, boucle, sortie.
4. Le workflow n8n, nœud par nœud.
5. Le prompt système complet et le schéma de sortie structurée, avec des enums.
6. Les garde-fous, et où chacun est écrit (prompt, nœud, base).
7. Les 10 cas de test, écrits avant la construction, avec leur seuil.
8. Ce qu'il faut préparer avant de construire.

## Les règles communes aux quatre agents

- **Le code calcule, Gemini classe et rédige.** Aucun chiffre ne vient du modèle : c'est la même règle que pour le scoring.
- **Sortie structurée avec des enums :** le modèle choisit parmi des valeurs prévues, et n8n peut aiguiller ses réponses sans erreur.
- **Prompt court, skills à la demande :** le prompt donne le rôle, la tâche, les règles et le format. Les playbooks, messages types et procédures sont des documents chargés seulement quand c'est utile.
- **API ou MCP :** les enchaînements fixes utilisent les nœuds natifs de n8n (Postgres, Slack, Gmail). Le MCP sert quand l'agent doit choisir lui-même ses outils, par exemple pour interroger le CRM librement en lecture seule.
- **Humain dans la boucle :** aucun envoi à un client et aucun engagement d'argent sans un oui humain (bouton Slack). Une seule exception : l'email neutre de réponse à un lead entrant P1, validé une fois par le groupe.
- **Les données sont des données :** un email client, une note ou une page web ne donne jamais d'ordre à l'agent. Chaque agent a un cas de test d'injection.
- **Journal commun :** chaque proposition est écrite dans `agent_actions`, avec sa validation, sa latence et son coût. C'est ce qui permet de mesurer chaque agent.
- **Un agent qui ne fait pas bouger son KPI en 3 mois est revu ou arrêté.** Chaque agent est inscrit dans `docs/registre-agents.md`.

## Ce qu'il faut ajouter à la base

Proposition : `supabase/scripts/12-tables-agents.sql`, testée en local, **pas encore appliquée**.

| Table | Pour quel agent | Pourquoi |
|---|---|---|
| `agent_actions` | les quatre | Le journal : KPI de qualité, latence, coût |
| `support_tickets` | agent 3 | Les réclamations et leurs délais |
| `couts_acquisition` | agent 2 | Le CAC par pays (sinon : hypothèse de 2 000 euros par client) |

Il faut aussi :
- importer les 540 groupes du CAC 40 et du S&P 500 dans `companies` (agent 2) ;
- ajouter 5 à 6 contrats gagnés d'exemple, avec des événements (agent 1).

## Points à trancher ensemble

1. Le partage « agent 1 = LTV, agent 2 = CAC », avec LTV ÷ CAC dans le front.
2. Le CAC : coûts réels par pays, ou hypothèse de 2 000 euros par client.
3. La durée de vie de la LTV : 3 ans (choix du skill), ou calculée avec le taux de renouvellement.
4. Le responsable de chaque agent.
5. L'application de `12-tables-agents.sql` dans Supabase.
