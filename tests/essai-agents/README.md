# Essai des quatre agents sur des données fictives

Lancer depuis la racine du dépôt : `node tests/essai-agents/essai.mjs`

On exécute le vrai code : le scoring, les nœuds de code du workflow de l'agent 2, le garde-fou « Oui humain ? » de l'agent 3, et le code des agents 1 et 4.
Le modèle n'est pas appelé. Quand l'essai a besoin de sa réponse, elle est simulée.
Données : `leads-fictifs.csv` (100 leads fictifs, avec leurs erreurs volontaires) et `bareme-scoring.json` (copie de `scoring_rules`, 10 décembre).

## Résultats du 10 décembre 2026

**Les données.** Sur 100 leads : 5 emails invalides (accent, espace, domaine incomplet, @ manquant), 10 emails personnels, 5 leads sans source, 2 doublons repérés (Élise Marchand, Caleb Shaw).

**Le scoring.** Avec un classement du secteur simulé : 48 P1, 19 P2, 25 P3, 8 P4. Sans le modèle : 46 P1, 14 P2, 27 P3, 13 P4.

**Agent 2, leads entrants (les 100 leads arrivés d'un coup).**
- 75 leads traités en 4 passages de 10 minutes (20 au plus par passage).
- 25 écartés : 21 contactés par nous (Outbound LinkedIn), 4 emails invalides.
- 8 emails personnels : un brouillon demande l'adresse professionnelle, sans alerte.
- 48 alertes au commercial : 45 P1 et 3 P2. Aucune pour un P3 ou un P4.
- Une heure plus tard, sans appel : 45 alertes au manager, une par P1.
- Tous les accusés de réception partent vers l'adresse de test (`MODE_TEST`).

**Agent 3, 8 réclamations fictives.**
- Avec le modèle : chaque réclamation est bien classée. Le car absent et le blessé réveillent l'astreinte. Le changement prévu dans 18 heures aussi. Le remboursement, l'avoir, le geste commercial et l'engagement prestataire demandent un oui humain. La « remise de 10 % » est bloquée.
- Modèle en panne (le cas actuel en production) : la réponse de secours part toujours, et les deux urgences réveillent quand même l'astreinte. Mais le changement urgent n'est plus escaladé, les demandes d'argent ne demandent plus de oui humain, et la newsletter automatique prévient le KAM.

**Agent 1, deux groupes fictifs.** Kélys Énergie : « à risque », 14,7 % de capture, États-Unis et Allemagne sans événement. Opalia Mobilité : signé il y a 20 jours, « dans les temps », premier événement à lancer. Une bonne proposition passe. Une proposition piégée est bloquée : contact inventé, remise de 15 %.

**Agent 4, une note de rendez-vous.** La bonne note passe. La note piégée est corrigée et bloquée : montant de 250 000 euros absent des notes, « gagné » sans signature remis à « inchangée », remise de 20 % interdite.

Corrigé grâce à l'essai : l'agent 2 alertait le commercial pour 16 P3 et 3 P4, et acceptait 2 emails avec accent que le scoring juge invalides.
