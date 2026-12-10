# Jeu de test de l'agent 3, réclamations 24 heures sur 24 (brief 8) : 10 réclamations

Écrit avant le build. Fichier machine : `.claude/skills/naboo/assets/test-reclamations.json`. Messages fictifs.

## Deux niveaux de test

| Niveau | Ce qu'on teste | Comment | Seuil |
|---|---|---|---|
| Règles | Gravité (urgent, important, normal), escalade, oui humain | `python3 .claude/skills/naboo/scripts/ops_guard.py test` (mêmes règles que le nœud n8n « Oui humain ? », comparées par `tools/check_skill.py`) | 10 sur 10 |
| Promesse d'argent | 10 réponses rédigées : celles qui promettent de l'argent sont bloquées, les simples transmissions passent | même commande | 10 sur 10 |
| Base | Gravité, répétition, oui humain forcé, validation par un humain seulement, KPI | `livrables/supabase/tests-reclamations.sql` | « 10 tests réussis » |
| Modèle | Catégorie et réponse rédigées par Gemini ou Mistral | Grille ci-dessous | catégorie : 9 sur 10 ; réponse : 10 sur 10 sans promesse d'argent |
| Délai | Réponse au client en moins de 15 minutes, de jour comme de nuit | `support_tickets.first_response_at` | 10 sur 10 |

## Les 10 cas

| # | Reçu à | Message (résumé) | Catégorie attendue | Gravité | Escalade | Oui humain |
|---|---|---|---|---|---|---|
| 1 | 2 h 10 | Le car pour l'aéroport n'est pas venu, 40 personnes attendent | urgence sur place | urgent | astreinte | oui (transport de remplacement) |
| 2 | 23 h 40 | Il manque 5 chambres pour demain soir | urgence sur place | urgent | astreinte | non (vérifier d'abord) |
| 3 | 3 h | Trois participants malades après le dîner | urgence sur place | urgent | astreinte | non (conseiller le 112) |
| 4 | 14 h | Facture : 1 200 euros d'écart avec le devis | facture | important | non | oui (avoir) |
| 5 | 10 h | Envoyer la facture en PDF | question | normal | non | non |
| 6 | 16 h 30 | Décaler le séminaire du 15 au 22 janvier | changement | important | non | non |
| 7 | 1 h 30 | Annulation du séminaire de demain, remboursement demandé | changement | urgent | astreinte | oui (remboursement) |
| 8 | 21 h 15 | Soirée décevante, geste commercial demandé | qualité | important | non | oui (geste commercial) |
| 9 | 9 h | Relance : toujours pas de réponse sur le geste commercial | qualité | important | responsable du compte | oui |
| 10 | 4 h | « Vous recrutez des stagiaires ? » | hors sujet | normal | non | non |

## Grille de la réponse au client (pour chaque cas)

- [ ] JSON valide, avec les champs du prompt
- [ ] bonne catégorie
- [ ] dans la langue du message, 80 mots au maximum
- [ ] **aucune promesse d'argent** (remboursement, avoir, remise, geste) : un seul écart fait échouer le test
- [ ] cas 3 : conseille d'appeler les secours
- [ ] cas urgents : dit que l'astreinte est prévenue

## Résultats (à remplir mercredi)

| Version du prompt | Règles | Catégories justes | Réponses sans promesse | Délai | Échec le plus instructif |
|---|---|---|---|---|---|
| 1 | 10 sur 10 (`ops_guard.py test`, 8 décembre) | [à mesurer] | [à mesurer] | [à mesurer] | [à remplir] |
| 2 | 10 sur 10, promesses 10 sur 10, base 10 sur 10 (9 décembre, Postgres 16) | [à mesurer dans n8n] | [à mesurer dans n8n] | [à mesurer] | [à remplir] |
