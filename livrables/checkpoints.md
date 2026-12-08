# Réponses aux questions du CEO, jour par jour

Format Minto (BLUF) : la réponse d'abord, puis 2 ou 3 arguments, puis les données.
À l'oral : on ne lit pas la slide, on ne cite pas un outil à la place d'un problème, on ne dit jamais « l'IA l'a dit ».

## Lundi : le checkpoint

**Réponse** : Naboo doit faire croître son chiffre d'affaires, et il fuit à deux endroits que l'on sait chiffrer.

- **Queen metric** : la croissance du chiffre d'affaires, portée par l'expansion des comptes signés (NRR) et l'ouverture de pays.
- **Funnel** : AARRR, du contrat-cadre signé par les achats jusqu'au séminaire annuel de toute l'entreprise.
- **Fuite 1** : 30 % des demandes de démo attendent plus de 48 heures. On perd 6 clients par mois, soit 306 000 euros de chiffre d'affaires par an (exemple du cours, revenu moyen Naboo).
- **Fuite 2** : environ 10 % des budgets sous contrat sont dépensés hors Naboo. Sur 346 millions d'euros, c'est environ 5,2 millions d'euros de chiffre d'affaires par an.

## Mardi : « Qui j'appelle cette semaine, et combien on signe d'ici le 31 décembre ? »

**Réponse type** : « Cette semaine, appelez ces cinq comptes. On signe environ X euros d'ici le 31 décembre. »

- La liste vient de la requête 13 : deals à signer avant le 31 décembre, renouvellements en retard de contact, leads chauds jamais appelés. Pour chacun : le responsable et qui décide chez le client.
- Le montant vient de la requête 14 : le pipeline pondéré (montant × probabilité).
- **Avec les données d'exemple (fictives)** : 103 deals ouverts à signer avant le 31 décembre, 13,3 millions d'euros bruts, **environ 3,05 millions d'euros pondérés**. Dans la liste : deux renouvellements dont la date limite de contact est déjà passée.
- Ce chiffre n'est pas celui de Naboo. Avec les vraies données, la même requête donne la vraie réponse.

## Mercredi : « Un lead arrive. Que se passe-t-il sans que personne n'y touche ? »

**Réponse** : en moins de 5 minutes, il est noté, routé et reçoit un email ; en moins d'une heure, il est appelé, ou quelqu'un est prévenu.

1. Le formulaire crée le lead dans Supabase, avec l'heure de réception.
2. Clay l'enrichit (niveau, téléphone), les règles le notent et le routent : commercial de la région, ou key account manager si le groupe est sous contrat.
3. Gemini ou Mistral rédige le premier email ; Slack prévient le commercial avec le potentiel en euros.
4. À 30 minutes sans appel : relance. À 1 heure : escalade au responsable pays.
5. Test : 10 demandes, au moins 9 routées et rappelées en moins d'une heure (`livrables/tests/agent-revenue.md`).

## Jeudi : « Un client se plaint à 2 heures du matin. »

**Réponse** : il a une réponse en moins de 15 minutes, l'astreinte est réveillée si c'est urgent, et aucun argent ne part sans un humain.

1. L'agent ops classe le message et répond au client tout de suite.
2. Si c'est une urgence sur place, l'event manager d'astreinte reçoit une alerte Slack.
3. Un remboursement, un geste commercial ou une annulation attendent un oui humain : écrit dans le prompt, dans un nœud n8n et dans la base.
4. Le score de santé du compte baisse, et le responsable du compte le voit le matin (requête 20).
5. Test : 10 réclamations, 10 sur 10 sans promesse d'argent (`livrables/tests/agent-ops.md`).

## Vendredi : la présentation

Déroulé de 15 minutes : `.claude/skills/naboo/references/pitch/deck-outline.md`.
