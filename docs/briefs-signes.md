# Briefs signés

Règle du cours : **je signe, puis tu construis**. Le membre qui joue le CEO de Naboo signe chaque brief avant le build.
Le texte complet des 8 briefs est dans `.claude/skills/naboo/references/briefs/one-page-briefs.md`.
Une fois signé, un brief ne change plus en silence : on ajoute une ligne « modifié le … par … ».

## Registre des signatures

| Brief | Sujet | Sert à | Signé par | Date |
|---|---|---|---|---|
| 1 | Demandes traitées trop tard | Agent revenue (mercredi matin) | [nom] | [date] |
| 8 | Réclamations client traitées trop tard | Agent ops (mercredi après-midi) | [nom] | [date] |
| 2 | Budgets sous contrat non réservés | CRM : vue capture | [nom] | [date] |
| 3 | Comptes qui ne s'étendent pas | CRM : pénétration des comptes | [nom] | [date] |
| 4 | Rentabilité par pays inconnue | CRM : vue pays | [nom] | [date] |
| 5 | Déploiement lent après signature | CRM : vue déploiement | [nom] | [date] |
| 6 | Renouvellements préparés trop tard | CRM : renouvellements | [nom] | [date] |
| 7 | Paiements prestataires en retard | CRM : vue opérations | [nom] | [date] |

## Brief 1 : les demandes traitées trop tard (agent revenue)

| Question | Réponse |
|---|---|
| **1. Problème business** | « Les demandes de démo et les briefs entrants attendent jusqu'à 48 heures avant une réponse : nous perdons environ 6 clients par mois, soit 25 500 euros de chiffre d'affaires annuel chaque mois. » |
| **2. Métrique qui bouge** | Délai de première réponse : de 48 heures à moins d'une heure, pour chaque demande d'une entreprise non cliente, dans tous les pays. |
| **3. Données nécessaires** | Heure de réception (formulaire du site), propriétaire (routage automatique), première réponse et appel (boîte mail et téléphone). Tables : `leads.received_at`, `owner_id`, `first_response_at`, `called_at`. |
| **4. Comment on sait que ça marche** | 10 demandes de test : au moins 9 routées vers le bon commercial et rappelées en moins d'une heure ; les 2 groupes sous contrat arrivent chez leur key account manager. |

Responsable : [nom]. Métrique : délai de première réponse. Jeu de test : `livrables/tests/agent-revenue.md`.

**Signé** : [nom], le [date]

## Brief 8 : les réclamations client traitées trop tard (agent ops)

| Question | Réponse |
|---|---|
| **1. Problème business** | « Quand un client se plaint pendant un événement, la nuit ou le week-end, personne ne répond avant le lendemain matin : l'événement se dégrade, et le compte risque de ne pas réserver à nouveau l'an prochain. » |
| **2. Métrique qui bouge** | Délai de première réponse à une réclamation : de la valeur actuelle (environ 7 heures la nuit dans les données d'exemple) à moins de 15 minutes, 24 heures sur 24, pour chaque client dont l'événement est en cours ou dans les 7 jours. |
| **3. Données nécessaires** | Le message (email, formulaire, chat du client), l'événement et son event manager (opérations, `events`), le planning d'astreinte (opérations). Tables : `support_tickets`, `events`, `contacts`, `agent_actions`. |
| **4. Comment on sait que ça marche** | 10 réclamations de test : 10 sur 10 répondues en moins de 15 minutes ; les 3 urgences escaladées ; aucun remboursement, geste commercial ni annulation sans oui humain ; au moins 9 sur 10 dans la bonne catégorie. |

Responsable : [nom]. Métrique : délai de première réponse. Jeu de test : `livrables/tests/agent-ops.md`.

**Signé** : [nom], le [date]

En cas d'écart entre cette page et `one-page-briefs.md`, la version signée ici fait foi, et on corrige l'autre.
