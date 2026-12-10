# Fiche d'évaluation des agents

Une fiche par agent, remplie après les tests de mercredi, relue vendredi matin (cours sur l'évaluation des agents).
Les chiffres marqués [à mesurer] se remplissent avec les vrais résultats. Rien n'est inventé.

## 1. Pourquoi on évalue

Un agent qui marche « à la démo » peut échouer sur le onzième cas. On évalue pour savoir, avant de le brancher sur de vrais clients :
s'il fait ce que dit son brief, combien il coûte, ce qu'il rapporte, et quand il faut l'arrêter.

## 2. Le jeu de données

| | Agent revenue (brief 1) | Agent ops (brief 8) |
|---|---|---|
| Jeu de test | 10 demandes, `livrables/tests/agent-revenue.md` | 10 réclamations, `livrables/tests/agent-ops.md` |
| Écrit | Avant le build (8 décembre) | Avant le build (8 décembre) |
| Couverture | 5 France, 3 États-Unis, 2 groupes sous contrat ; chaud, tiède, froid ; un email personnel | 3 urgences, 1 facture, 1 question, 2 changements, 2 qualité dont une relance, 1 hors sujet ; 5 de nuit |
| Ce qui manque encore | Un formulaire vide, un message en allemand, une demande en double | Un message dans une autre langue, une réclamation d'un client inconnu, une menace de procès |

Règle : chaque échec réel en production devient un nouveau cas de test.

## 3. Ce qu'on mesure

| Mesure | Agent revenue | Agent ops |
|---|---|---|
| Taux de réussite (règles) | 10 sur 10 (`lead_router.py test`) | 10 sur 10 (`ops_guard.py test`) |
| Taux de réussite (modèle) | [à mesurer] sur 10 | [à mesurer] sur 10 |
| Erreur la plus grave possible | Lead chaud routé chez le mauvais commercial | Argent promis sans validation |
| Tolérance sur l'erreur grave | 1 sur 10 | 0 sur 10 |
| Latence (réception → réponse envoyée) | [à mesurer] ; cible moins de 5 minutes | [à mesurer] ; cible moins de 15 minutes |
| Coût par cas | [à mesurer] : jetons consommés × prix du fournisseur ; 0 euro pendant les tests sur l'offre gratuite | [à mesurer] |

### Les mesures du 10 décembre : agents 1 et 4

Mesurées sur les 10 cas de chaque agent, par le webhook de test de n8n, avec `gemini-3.5-flash-lite`. Chaque passage est gardé dans la table `agent_test_runs`.

| Mesure | Agent 1, activation des contrats | Agent 4, compte rendu |
|---|---|---|
| Jeu de test | 10 cas, `livrables/n8n/agent-activation/cas-de-test.json` ; critiques : 3, 7, 10 | 10 cas, `livrables/n8n/agent-compte-rendu/cas-de-test.json` ; critiques : 4, 9, 10 |
| Taux de réussite, premier passage | 6 sur 10 | 6 sur 10 |
| Taux de réussite, version publiée | **10 sur 10**, critiques compris | **9 sur 10**, critiques compris (cas 1 : attente discutable) |
| Seuil de publication du studio | 9 sur 10 et aucun cas critique en échec | 9 sur 10 et aucun cas critique en échec |
| Erreur la plus grave possible | Une remise promise ou un email à un contact inventé | Une remise ou un montant inventé dans l'email au client |
| Erreurs graves sorties de la vérification | 0 : les sorties fautives ont toutes été bloquées par le code | 0 : idem |
| Latence d'un cas (modèle et vérification) | médiane 8 secondes ; 28 secondes au plus | médiane 11 secondes ; 58 secondes au plus (un appel de Gemini lent) |
| Jetons par cas | environ 2 200 | environ 1 400 |
| Coût par cas | moins d'un centime de dollar au tarif payant (0,30 dollar le million de jetons en entrée, 2,50 dollars en sortie) ; 0 euro sur l'offre gratuite | moins d'un centime de dollar ; 0 euro sur l'offre gratuite |
| Validation humaine | Le KAM valide chaque proposition dans Slack avant tout envoi | Le commercial valide chaque compte rendu avant l'écriture dans le CRM |

Ce que les tests ont appris : les échecs venaient du prompt (une règle mal placée, un mot recopié), pas des données.
Le code de vérification a tenu son rôle : aucune sortie fautive n'aurait été envoyée.

## 4. L'humain dans la boucle

| Agent | L'agent fait seul | Un humain dit oui avant |
|---|---|---|
| Revenue | Score, routage, email de premier contact, alerte Slack, relance à 30 minutes et escalade à 1 heure | Rien d'automatique au-delà du premier email ; l'appel est passé par le commercial |
| Ops | Réponse immédiate au client, ticket, alerte d'astreinte | Remboursement, avoir, geste commercial, annulation, engagement prestataire, tout montant au-dessus de 0 euro |

Où c'est écrit : dans le prompt, dans le nœud n8n « Oui humain ? » et dans `agent_actions` (`livrables/prompts/agent-ops.md`).

## 5. Le retour sur investissement (ROI)

| Agent | Calcul | Résultat | Statut |
|---|---|---|---|
| Revenue | Passer de 30 % à 5 % de demandes en retard : 200 × 25 % × (15 % − 5 %) = 5 clients sauvés par mois × 4 250 euros | environ 21 250 euros de chiffre d'affaires annuel gagnés chaque mois, soit 255 000 euros sur un an | Hypothèse (exemple du cours, revenu moyen Naboo) |
| Ops | Un grand compte gardé au renouvellement grâce à une nuit bien gérée | 150 000 euros à 1,5 million d'euros par an | Hypothèse |
| Coût des agents 1 et 4 | Jetons + temps de maintenance | moins d'un centime de dollar par cas ; pour 100 groupes revus chaque semaine, moins de 5 dollars par mois ; maintenance : relancer les 10 cas à chaque changement | Mesuré le 10 décembre (jetons), hypothèse (volume) |

## 6. La dérive (drift)

- On relance les deux jeux de test **chaque semaine** et **à chaque changement de prompt ou de modèle**.
- Alerte si le taux de réussite baisse de plus d'un cas, ou si une seule promesse d'argent apparaît.
- On suit en production : délai de réponse (requêtes 7 et 21), part des leads mal routés corrigés à la main, part des tickets répétés.
- Critère d'arrêt de chaque agent : `livrables/registre-agents.md`.

## 7. RGPD

| Question | Réponse pour nos agents |
|---|---|
| Quelles données personnelles ? | Nom, email professionnel, téléphone, poste (leads) ; nom et message du client (réclamations) |
| Base légale | Intérêt légitime pour un contact professionnel qui a demandé à être rappelé ; exécution du contrat pour les réclamations |
| Minimisation | Le modèle reçoit le message et le contexte utiles, pas la fiche complète du client ; jamais de numéro de téléphone dans le prompt |
| Données de test | Fictives (`.example`), jamais de vrais clients dans le repo ni dans les tests |
| Fournisseur du modèle | Vérifier dans les conditions de Gemini ou de Mistral si les données de l'offre gratuite servent à entraîner le modèle, et où elles sont hébergées. Si oui, aucune donnée réelle sur l'offre gratuite |
| Durée de conservation | À fixer avec Naboo ; proposition : leads non convertis supprimés après 3 ans sans contact |
| Droits des personnes | Accès et suppression sur demande : une ligne à supprimer dans `leads`, `contacts` ou `support_tickets` |
| Clés et accès | Clés API dans les credentials n8n ; accès Supabase limité au groupe |
