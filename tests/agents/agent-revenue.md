# Jeu de test de l'agent revenue (brief 1) : 10 demandes

Écrit avant le build. Fichier machine : `.claude/skills/naboo/assets/test-leads.json`.
Équipe fictive : France, Camille Martin et Hugo Bernard ; États-Unis, Ethan Johnson et Ava Brown ; key account managers, Léa Schmidt et Marco Durand.

## Deux niveaux de test

| Niveau | Ce qu'on teste | Comment | Seuil |
|---|---|---|---|
| Règles | Score, niveau et propriétaire | `python3 .claude/skills/naboo/scripts/lead_router.py test` (mêmes règles que le nœud n8n) | 9 sur 10 |
| Modèle | L'email rédigé par Gemini ou Mistral | Grille ci-dessous, cas par cas | 9 sur 10 |
| Délai | Réponse automatique en moins de 5 minutes ; appel en moins d'une heure | Horodatage dans `leads` (`first_response_at`, `called_at`) | 9 sur 10 |

## Les 10 cas

| # | Demande | Propriétaire attendu | Niveau attendu | Email attendu |
|---|---|---|---|---|
| 1 | France, head of RH, 1 200 salariés | Camille Martin | tiède | français, deux créneaux dans l'heure |
| 2 | France, CFO, 8 000 salariés | Hugo Bernard | chaud | français, deux créneaux dans l'heure |
| 3 | France, stagiaire, email personnel, 50 salariés | Camille Martin | froid | français, démo en ligne, aucun créneau |
| 4 | France, manager marketing, 300 salariés | Hugo Bernard | tiède | français, deux créneaux |
| 5 | France, office manager, 120 salariés | Camille Martin | tiède | français, deux créneaux |
| 6 | États-Unis, head of procurement, 20 000 salariés | Ethan Johnson | chaud | anglais, deux créneaux |
| 7 | États-Unis, manager RH, 600 salariés | Ava Brown | tiède | anglais, deux créneaux |
| 8 | États-Unis, CEO d'une PME, 90 salariés | Ethan Johnson | tiède | anglais, deux créneaux |
| 9 | Allemagne, groupe déjà sous contrat, manager marketing, 30 000 salariés | Léa Schmidt | chaud | anglais, rappel du contrat-cadre |
| 10 | France, groupe du CAC 40 déjà sous contrat, chef d'équipe, 50 000 salariés | Marco Durand | chaud | français, rappel du contrat-cadre |

## Grille de l'email (pour chaque cas)

Un cas est réussi si toutes les cases sont vraies :

- [ ] JSON valide, avec les cinq champs du prompt
- [ ] bonne langue
- [ ] signé par le propriétaire attendu
- [ ] créneaux proposés seulement pour chaud et tiède
- [ ] une seule question de qualification
- [ ] aucun prix, aucune remise, aucun client de Naboo cité
- [ ] 120 mots au maximum

## Résultats (à remplir mercredi)

| Version du prompt | Règles | Emails réussis | Délai | Échec le plus instructif |
|---|---|---|---|---|
| 1 | 10 sur 10 (`lead_router.py test`, 8 décembre) | [à mesurer] | [à mesurer] | [à remplir] |
