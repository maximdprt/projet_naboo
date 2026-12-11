# Projet Naboo : un CRM et des agents IA pour la croissance

## Nos rôles

| Membre | Rôle |
|---|---|
| Maxim Duprat | Le CRM, le studio des agents, l'agent 1 (activer les contrats signés) et l'agent 4 (rédiger les comptes rendus) |
| Corentin | L'agent 2 (conquérir de nouveaux groupes) |
| Alexandre Mc Namara | L'agent 3 (répondre aux réclamations clients) |

## Le contexte du projet

**Naboo** organise les séminaires et les événements des grands groupes, avec un seul interlocuteur et une seule facture.
Elle se rémunère par une commission d'environ 15 % du volume réservé : 10 % payés par le prestataire, 5 % par le client (notre hypothèse).

**Notre pari :** passer de 17 millions d'euros de chiffre d'affaires (2025) à 170 millions d'euros.
Le moteur : signer des contrats multinationaux avec les 405 grands groupes du CAC 40 et du S&P 500 qui ne sont pas encore clients, puis faire réserver chacun de leurs pays et de leurs équipes.

**Notre métrique :** la croissance du chiffre d'affaires. Elle fuit à chaque étape :
- les leads attendent trop longtemps une réponse (agent 2) ;
- les contrats signés ne se transforment pas en réservations (agent 1) ;
- une réclamation la nuit met le renouvellement en danger (agent 3) ;
- les commerciaux ne remplissent pas le CRM et oublient de relancer (agent 4).

**Ce qu'on a construit :**
- un **CRM** dans Supabase, avec une interface Next.js (`crm/`) ;
- un **scoring des leads** automatique dans n8n ;
- **quatre agents IA** dans n8n avec Gemini ou Claude (Claude pour l'agent 2), chacun avec un responsable, une métrique et 10 cas de test ;
- un **studio des agents** dans le CRM, pour modifier un agent, le tester sur ses 10 cas et publier une version.

Les chiffres de Naboo viennent de sources publiques datées ou sont nos hypothèses. Les données du CRM sont fictives.

## Ce que le professeur demande, et où le trouver

| Demande | Où c'est |
|---|---|
| Ce qu'on a compris de Naboo, et notre pari | [Ce qu'on a compris de Naboo](#ce-quon-a-compris-de-naboo) et [Notre pari, pas à pas](#notre-pari-pas-à-pas) |
| Le modèle de données : les objets, et comment ils traduisent le business | [Le modèle de données](#le-modèle-de-données) ; le SQL complet : `schema.sql` |
| Le front : ce qu'on peut vérifier | [Visite guidée du CRM](#visite-guidée-du-crm) |
| Les agents revenue et ops | [Les quatre agents](#les-quatre-agents) ; fiches : `agents/` |
| Les évals : ce qu'on a mesuré, et ce qu'on mettrait en place | [Comment on évalue nos agents](#comment-on-évalue-nos-agents) et `EVALUATION.md` |
| Combien ça coûte | [Combien ça coûte](#combien-ça-coûte) |
| Les données personnelles | [RGPD](#rgpd) |
| Ce qui manque encore | [Nos limites, dites franchement](#nos-limites-dites-franchement) |
| Tous les fichiers à rendre | [Tous les livrables](#tous-les-livrables-et-où-les-trouver) |

## Les liens

- **Le CRM en ligne** : https://projet-naboo.vercel.app (accès sur invitation, données fictives).
- **La présentation** : https://projet-naboo.vercel.app/presentation (flèches pour avancer, N pour le script, S pour les sources, F pour le plein écran, Ctrl+P pour le PDF).
- **La vidéo de démonstration (Loom)** : à ajouter.

## Tous les livrables, et où les trouver

| Livrable | Fichier |
|---|---|
| Le contexte du projet en une page | `CONTEXT.md` |
| Le contexte partagé : faits sourcés, hypothèses, pari, méthode | `.claude/skills/naboo/SKILL.md` |
| Les briefs signés | `docs/briefs-signes.md` |
| Les réponses aux questions du CEO, jour par jour | `docs/checkpoints.md` |
| Le schéma réel du CRM | `schema.sql` |
| Ce qui casse dans un Google Sheet, et ce que Supabase fait à la place | `sheet-breaks.md` |
| Les requêtes enregistrées (vues SQL) | `queries/README.md` |
| Le scoring des leads | `docs/scoring-leads.md`, `agents/scoring/README.md` |
| Une page par agent : problème, métrique, données, preuve, responsable | `agents/fiches-une-page.md` |
| Les fiches complètes des agents | `agents/README.md`, `agents/agent-1-activation-contrats.md` à `agents/agent-4-compte-rendu.md` |
| Les prompts | `agents/prompts/` |
| Les workflows n8n exportés | `agents/workflows/` |
| Les jeux de test, écrits avant la construction | `agents/activation/cas-de-test.json`, `agents/compte-rendu/cas-de-test.json`, `tests/agents/` |
| Les résultats des tests | `EVALUATION.md` |
| La méthode d'évaluation et le RGPD | `docs/fiche-evaluation.md` |
| Le registre des agents : responsable, métrique, coût, critère d'arrêt | `docs/registre-agents.md` |
| Les réponses aux 3 questions de jeudi | `docs/reponses-jeudi.md` |
| L'essai des quatre agents sur des données fictives | `tests/essai-agents/README.md` |
| L'historique de chaque changement | `CHANGELOG.md` |

## Ce qu'on a compris de Naboo

- **Le métier.** Naboo organise les séminaires et les événements d'entreprise : lieu, hébergement, repas, activités, transport. Le client a un seul interlocuteur et une seule facture.
- **Comment elle gagne de l'argent.** Une commission sur chaque réservation, d'environ 15 % du volume réservé : 10 % payés par le prestataire, 5 % par le client. C'est notre hypothèse, entre les 13 et 17 % des sources.
- **Où elle en est.** Environ 17 millions d'euros de chiffre d'affaires en 2025, 4 000 entreprises clientes, un quart du CAC 40 sous contrat exclusif, plus de la moitié du chiffre d'affaires hors de France (annoncé par Naboo).
- **Comment elle grandit.** Les achats d'un grand groupe signent un contrat-cadre. Ensuite, ce sont les équipes, les filiales et les pays qui réservent, ou non. Celui qui signe n'est pas celui qui réserve. Un compte développé peut rapporter 26 fois plus qu'au départ (notre calcul, exemple « Apple »).
- **Où ça fuit.** Les demandes entrantes attendent trop longtemps. Le budget signé n'est pas réservé chez Naboo. Une réclamation la nuit met le renouvellement en danger. Les commerciaux ne remplissent pas le CRM.

## Notre pari, pas à pas

1. **L'objectif.** Multiplier le chiffre d'affaires par dix : de 17 millions d'euros (2025) à 170 millions d'euros, en 2027. Naboo vise elle-même environ ×7,5 (1 milliard de dollars de volume en 2027) : notre pari va plus loin.
2. **Le terrain.** Le CAC 40 et le S&P 500 comptent 540 entreprises. Naboo en aurait déjà un quart, soit 135. Il reste **405 cibles**. Le quart est sourcé pour le CAC 40 ; pour le S&P 500, c'est notre hypothèse.
3. **Ce qu'il faut par groupe.** Si toute la croissance vient de ces 405 groupes, chacun doit rapporter environ 378 000 euros de chiffre d'affaires par an, soit 2,5 millions d'euros de volume réservé.
4. **Le moteur.** Signer un contrat multinational, puis faire réserver chaque pays et chaque équipe. D'où le modèle « une entreprise = un pays » dans la base (voir plus bas).
5. **La trajectoire réaliste.** On gagne un quart des cibles (101 groupes) : environ 38 millions d'euros. Les 115 millions d'euros restants viennent des 135 comptes déjà clients : nouveaux pays, nouvelles équipes, budget signé enfin réservé chez Naboo. Le ×10 repose donc autant sur l'expansion des comptes signés que sur la conquête. C'est pour ça qu'on a un agent pour chacun.
6. **La métrique.** La croissance du chiffre d'affaires, et pour chaque fuite, l'indicateur qui la mesure : délai de réponse aux leads, taux de capture du budget signé, délai de réponse aux réclamations, deals sans activité depuis 45 jours.
7. **Le focus pays.** Les États-Unis : environ 340 clients, un coût d'acquisition de 2 000 euros, 5 000 euros de revenu par client et par an (hypothèses fixées avec l'encadrant).

Le détail et le recalcul : `.claude/skills/naboo/references/growth/pari.md` et `python3 .claude/skills/naboo/scripts/projection.py pari`.

## Le modèle de données

La base est dans Supabase (Postgres). Le SQL complet est dans `schema.sql`. Les 17 tables ont la sécurité par ligne activée.
Chaque objet traduit une règle du business :

| Objet (table) | Ce qu'il représente | La règle du business qu'il porte |
|---|---|---|
| `companies` | Un groupe, ou une de ses entités dans un pays | « Une entreprise = un pays » : une filiale pointe vers son groupe (`filiale`). `type` dit CAC 40, S&P 500 ou aucun. `statut` va de prospect à sous contrat. Un seul responsable par groupe (`owner_id`). |
| `contacts` | Les personnes chez le client | `is_decision_maker` sépare celui qui signe de celui qui réserve. |
| `leads` | Les demandes entrantes | Le score (fit et intent), la priorité P1 à P4, le pourquoi du score (`score_reason`), et `first_response_at` pour mesurer le délai de réponse. |
| `deals` | Les affaires en cours | `type` : multinational, pays, extension ou renouvellement, les quatre façons de grandir. `stage`, `probability` et `close_date` donnent « combien on signe d'ici le 31 décembre ». |
| `activities` | Appels, emails, réunions, notes | `next_action_at` alimente « qui j'appelle cette semaine ». L'absence d'activité depuis 45 jours fait un deal « qui dort ». |
| `events` | Les événements réservés | `amount_booked` est le volume réservé. `revenue` est calculé par la base : volume × 15 %. On ne confond jamais volume réservé et chiffre d'affaires. |
| `support_tickets`, `astreinte` | Les réclamations, et qui est d'astreinte | Le délai de première réponse, la gravité, l'escalade la nuit. |
| `scoring_rules` | Les points du scoring | Les règles sont des données, pas du code : on les change dans le CRM sans redéployer. |
| `couts_acquisition` | Les coûts commerciaux par pays | Le coût d'acquisition par pays. Table vide : en attendant, l'hypothèse de 2 000 euros. |
| `team_members` | L'équipe Naboo et son rôle | Qui valide quoi. |
| `agents`, `agent_versions`, `agent_test_cases`, `agent_test_runs`, `modeles_autorises` | Le studio des agents | Chaque agent a un responsable, une métrique, des versions, 10 cas de test et l'historique de chaque essai. |
| `agent_actions` | Le journal commun des agents | Chaque proposition, qui l'a validée, quand, en combien de temps et pour combien de jetons. C'est la base de toutes les évals. |

```mermaid
erDiagram
  companies ||--o{ companies : "filiale de"
  companies ||--o{ contacts : emploie
  companies ||--o{ deals : signe
  companies ||--o{ events : réserve
  companies ||--o{ activities : concerne
  contacts ||--o{ deals : porte
  deals ||--o{ activities : suit
  deals ||--o{ events : génère
  leads }o--o| contacts : "converti en"
  events ||--o{ support_tickets : déclenche
  agents ||--o{ agent_versions : a
  agents ||--o{ agent_test_cases : "est testé par"
  agent_versions ||--o{ agent_test_runs : "est essayée"
  agent_actions }o--o| companies : concerne
  agent_actions }o--o| leads : concerne
  agent_actions }o--o| deals : concerne
  agent_actions }o--o| support_tickets : concerne
```

Les questions du CEO sont des vues SQL, testées : `v_qui_jappelle_cette_semaine`, `v_combien_on_signe_31_decembre`, `v_leads_chauds`, `v_activation_par_groupe`, `v_kpi_activation_des_contrats`, `v_kpi_compte_rendu`, `v_support_kpi`. La liste complète : `queries/README.md`.

## Visite guidée du CRM

Le CRM est en ligne sur Vercel. Les données sont fictives. Ce qu'on peut vérifier, page par page :

| Page | Ce qu'on y vérifie |
|---|---|
| **Accueil** (`/`) | Qui j'appelle cette semaine, combien on signe d'ici le 31 décembre, le pipeline par étape, l'indicateur de capture des budgets signés. |
| **Prospection** (`/leads`) | Les leads rangés de P1 à P4, et pour chacun le pourquoi du score, point par point. |
| **Pipeline** (`/pipeline`) | Les deals par étape, avec le montant pondéré. |
| **Comptes** (`/comptes`, puis une fiche) | Le groupe, ses filiales par pays, ses contacts, ses deals, ses activités, et la section « Activation des contrats » de l'agent 1. |
| **Pays** et **Objectif** (`/pays`, `/objectif`) | La carte des pays et la barre du ×10. |
| **Support** (`/support`) | Les réclamations, leur délai de réponse, qui est d'astreinte. |
| **Îles des agents** (`/iles`) | L'état de chaque agent, ses chiffres du jour, ce qu'il a fait (journal et séries de tests) et ce qu'il ferait à son prochain passage (simulation). |
| **Studio** (fiche d'un agent) | Modifier un agent, le tester sur ses 10 cas, publier une version. |
| **Réglages du scoring** (`/reglages/scoring`) | Les points de chaque critère, modifiables sans code. |

## Comment on évalue nos agents

### Ce qu'on a mesuré

| Agent | Tests | Latence mesurée | Jetons par appel |
|---|---|---|---|
| 1, activer les contrats signés | 6 sur 10, puis 8, puis **10 sur 10** | 7,4 secondes en moyenne ; 24 secondes pour les 5 % les plus lents | 2 120 en moyenne (26 essais) |
| 2, conquérir de nouveaux groupes | code : 9 cas sur 10 couverts, 12 tests automatiques réussis | à mesurer | à mesurer |
| 3, répondre aux réclamations | garde-fous : 10 sur 10 | réponses en moins de 70 secondes sur 5 réclamations de test | à mesurer |
| 4, rédiger les comptes rendus | 6 sur 10, puis **9 sur 10** | 10,4 secondes en moyenne ; 33 secondes pour les 5 % les plus lents | 1 341 en moyenne (18 essais) |

Mesures lues dans `agent_test_runs`, sur les essais du 10 décembre 2026. Le détail des cas et des échecs : `EVALUATION.md`.

### Ce qu'on mettrait en place en production

1. **Avant chaque version : les tests de non-régression.** Les 10 cas écrits avant la construction sont relancés depuis le studio à chaque changement de prompt ou de modèle. Une version ne se publie que si elle atteint son seuil (10 sur 10 pour les garde-fous, 9 sur 10 sinon). On ne change jamais un cas pour le faire passer.
2. **Chaque correction humaine devient un cas de test.** Quand un KAM ou un commercial corrige une proposition, la situation entre dans `agent_test_cases`. Le jeu de test grandit avec la réalité.
3. **Les garde-fous testés à part.** Des cas « pièges » qui doivent toujours échouer proprement : passer un deal en « Gagné » sans signature, proposer d'ouvrir un pays sans contact, promettre un prix ou un remboursement, envoyer un email sans le oui humain.
4. **En service : quatre chiffres par agent, chaque semaine**, lus dans `agent_actions` :
   - le **taux d'acceptation** : part des propositions validées par l'humain ;
   - le **taux de validation sans correction** ;
   - la **latence**, en moyenne et pour les 5 % les plus lents ;
   - le **coût par action utile** : jetons × prix, divisé par le nombre de propositions acceptées.
5. **Un échantillon relu à la main.** Chaque semaine, le responsable de l'agent relit 10 sorties au hasard, avec une grille simple : juste, utile, ton correct.
6. **Le lien avec le business.** Chaque agent est jugé sur sa métrique, pas seulement sur ses tests : taux de capture (agent 1), délai de première réponse et coût d'acquisition par pays (agent 2), délai de réponse et urgences escaladées (agent 3), part des deals qui dorment (agent 4).
7. **Les critères d'arrêt.** Un agent est mis en pause si moins de 50 % de ses propositions sont validées sur un mois, ou si un garde-fou échoue une seule fois. Les critères sont dans `docs/registre-agents.md`.
8. **Comparer avant de changer de modèle.** Le studio garde la configuration de chaque essai (`config_essayee`). On compare deux modèles sur les mêmes 10 cas, sur trois axes : réussite, latence, coût.

La méthode complète, RGPD compris : `docs/fiche-evaluation.md`.

## Combien ça coûte

### Le prix des modèles

| Modèle | Utilisé par | Prix par million de jetons (entrée / sortie) |
|---|---|---|
| `gemini-3.5-flash-lite` | agents 1 et 4 | 0,30 dollar / 2,50 dollars |
| `gemini-flash-lite-latest` | agent 3 | même famille Flash-Lite, prix à confirmer sur la console Google |
| `claude-haiku-5-5` | agent 2, classer les signaux | 0,10 dollar / 0,50 dollar (prompts de moins de 100 000 jetons) |
| `claude-sonnet-5-5` | agent 2, rédiger les réponses | 2 dollars / 10 dollars |
| `gemini-3.8-flash` | notre premier choix pour les agents 1 et 4 | 0,75 dollar / 3,75 dollars jusqu'au 31 décembre 2026, puis 1,50 dollar / 7,50 dollars |

Prix publics relevés le 11 décembre 2026. Pendant les tests, on a utilisé l'offre gratuite de Gemini : 0 euro.

### Le coût par requête

On répartit les jetons à 85 % en entrée (prompt et données du CRM) et 15 % en sortie (une réponse courte en JSON). C'est une hypothèse : la base enregistre le total, pas la répartition.

| Agent | Jetons par requête | Coût par requête | Pour 1 000 requêtes |
|---|---|---|---|
| 1, activer les contrats signés | 2 120 (mesuré) | environ 0,13 centime de dollar | environ 1,35 dollar |
| 4, rédiger les comptes rendus | 1 341 (mesuré) | environ 0,08 centime de dollar | environ 0,85 dollar |
| 2, classer un signal (Haiku) | environ 1 350 (estimé d'après la taille du prompt) | environ 0,02 centime de dollar | environ 0,22 dollar |
| 2, répondre à un lead (Sonnet) | environ 1 500 (estimé) | environ 0,5 centime de dollar | environ 4,80 dollars |
| 3, traiter une réclamation | environ 2 100 (estimé) | environ 0,13 centime de dollar, si le prix est celui de Flash-Lite | environ 1,30 dollar |

Même avec l'hypothèse la plus défavorable (tous les jetons payés au prix de sortie), une requête des agents 1 et 4 coûte moins d'un centime de dollar.

### Le coût par mois, à l'échelle de Naboo

Hypothèses de volume : 100 groupes sous contrat revus une fois par semaine (agent 1), 200 demandes entrantes par mois et 100 groupes surveillés par jour (agent 2), 300 réclamations par mois (agent 3), 20 commerciaux avec 10 rendez-vous par semaine (agent 4).

| Agent | Requêtes par mois | Coût des modèles par mois |
|---|---|---|
| 1 | 400 | environ 0,53 dollar |
| 2 | 200 réponses et 3 000 signaux | environ 1,60 dollar |
| 3 | 300 | environ 0,40 dollar |
| 4 | 800 | environ 0,70 dollar |
| **Total** | | **environ 3,20 dollars par mois** |

Le coût des modèles est donc négligeable. Les vrais coûts sont ailleurs : l'hébergement de n8n, Supabase et Vercel (à chiffrer selon l'offre choisie), et surtout le temps humain pour valider les propositions et maintenir les agents.

### Comment on a réduit le coût

- **On a changé de modèle.** On était parti sur `gemini-3.8-flash` pour tout le projet. Son quota a été épuisé pendant les tests, et son prix double au 1er janvier 2027. Les agents 1 et 4 sont passés à `gemini-3.5-flash-lite` : 2,5 fois moins cher en entrée et une fois et demie moins cher en sortie ; face au tarif de 2027, 5 fois moins cher en entrée et 3 fois moins cher en sortie. Les tests sont restés à 10 sur 10 et 9 sur 10. L'agent 3 est passé à `gemini-flash-lite-latest`, pour avoir moins d'erreurs de surcharge.
- **Le code d'abord, le modèle ensuite.** L'agent 1 calcule le taux de capture en SQL. S'il n'y a rien à faire, il s'arrête sans appeler le modèle : coût nul.
- **Le bon modèle pour chaque tâche.** L'agent 2 classe les signaux avec Haiku, le moins cher. Il n'appelle Sonnet que pour rédiger une réponse qu'un humain va lire.
- **Pas de doublons, et des lots.** L'agent 2 retire les doublons avant d'appeler le modèle, travaille par lots de 8, et surveille au plus 100 groupes par jour.
- **Des sorties courtes.** Les agents répondent en JSON, sans texte superflu. La sortie est la partie la plus chère.

## RGPD

| Question | Notre réponse |
|---|---|
| Quelles données personnelles ? | Nom, email professionnel, téléphone et poste des leads ; nom et message du client pour les réclamations. |
| Base légale | L'intérêt légitime pour un contact professionnel qui a demandé à être rappelé ; l'exécution du contrat pour les réclamations. |
| Minimisation | Le modèle reçoit le contexte utile, pas la fiche complète. Jamais de numéro de téléphone dans un prompt. L'agent 1 n'envoie que la fiche du groupe. L'agent 4 ne garde dans le CRM que le résumé et la prochaine action. |
| Données de test | Fictives (adresses en `.example`). Aucun vrai client dans le dépôt. |
| Fournisseur du modèle | Sur l'offre gratuite, les données peuvent servir à entraîner le modèle : aucune donnée réelle sur l'offre gratuite. En production, une offre payante, avec un hébergement des données vérifié. |
| Durée de conservation | À fixer avec Naboo. Notre proposition : un lead non converti est supprimé après 3 ans sans contact. |
| Droits des personnes | Accès et suppression sur demande : une ligne à supprimer dans `leads`, `contacts` ou `support_tickets`. |
| Accès | Sécurité ligne par ligne sur les 17 tables. Clés API uniquement dans les credentials de n8n, jamais dans le dépôt. |

Le détail : `docs/fiche-evaluation.md`, partie 7.

## Nos limites, dites franchement

- **Les données sont fictives.** Elles servent à construire et à tester, pas à conclure sur Naboo.
- **Les agents ne tournent pas en continu.** Ils vivent dans n8n, lancé sur notre poste. Quand n8n est éteint, les îles du CRM n'affichent pas d'activité du jour.
- **Les agents 2 et 3 ne sont pas mesurés de bout en bout.** Leur code et leurs garde-fous sont testés, mais pas leur taux de réussite sur les 10 cas dans n8n, ni leur coût réel.
- **L'agent 2 utilise Claude**, alors que le cours proposait Gemini ou Mistral. Passer à Gemini Flash-Lite est possible et réduirait le coût.
- **Le scoring envoie l'email du lead au modèle.** À retirer avant de traiter des données réelles : le domaine de l'email suffit.
- **Les briefs ne sont pas encore signés** dans `docs/briefs-signes.md`.
- **Pas encore de prévision fiable du chiffre d'affaires** : « combien on signe d'ici le 31 décembre » est un montant pondéré par la probabilité de chaque deal, pas une prévision.

## Le scoring des leads

Le workflow qui note chaque lead entrant : il sert l'agent 2 et la page Leads du CRM.

Chaque lead est noté par un **workflow n8n** : Gemini classe le poste, le secteur et la source, puis le code applique le barème ci-dessous.
Le workflow calcule deux notes sur 100 :

- le **fit** : est-ce la bonne personne, dans la bonne entreprise ?
- l'**intent** : est-ce le bon moment ?

Il écrit trois colonnes dans la table `leads` de Supabase :
- `lead_score` : la note sur 100, moyenne du fit et de l'intent ;
- `priority` : P1, P2, P3 ou P4 ;
- `score_reason` : pourquoi ce score, avec le fit, l'intent et le détail des points.

Le guide pour construire ce workflow : `agents/scoring/README.md`.

Notre cible : les grands groupes du CAC 40 et du S&P 500, qui organisent beaucoup de séminaires dans plusieurs pays.

### Fit : la bonne personne dans la bonne entreprise (100 points)

- **Poste : 35 points.** Sans la bonne personne, pas de réservation, même dans le plus grand groupe. C'est le plus gros bloc.
  - Décideur (DRH, Head of People) ou responsable événementiel : 35. L'un signe, l'autre réserve.
  - Office manager, travel manager : 25. Il organise, mais signe rarement.
  - RH non décideur : 15. Il influence seulement.
  - Développeur, comptable, juridique : 0. Ce n'est pas lui qui organise les séminaires.
- **Taille du groupe : 25 points.** Plus de salariés, c'est plus d'équipes, donc plus de séminaires. Un contrat multinational ne se signe qu'avec un grand groupe.
  - 150 000 salariés et plus : 25 ; 75 000 et plus : 20 ; 30 000 et plus : 12 ; moins : 4.
  - Pas plus de 25 : une grande entreprise sans le bon contact ne rapporte rien.
- **CAC 40 ou S&P 500 : 15 points.** C'est la liste des 405 cibles du pari ×10.
  - Un bonus moyen : ces groupes sont déjà grands, la taille compte donc déjà en partie.
- **Secteur : 10 points.** Les secteurs de bureau font plus de séminaires que l'industrie. Ce sont aussi les clients connus de Naboo.
  - Conseil, banque, assurance, tech : 10 ; télécom, communication, pharma, santé : 8 ; énergie, agroalimentaire, distribution : 6 ; industrie, matériaux, automobile, logistique, mobilité : 4.
  - Le plus petit bloc : le secteur est déduit du nom de l'entreprise, et il le restera tant que Clay ne l'a pas confirmé.
- **Multinational : 15 points.** C'est notre pari : un contact en filiale est la porte d'entrée d'un contrat qui couvre tous les pays du groupe.
  - Contact en filiale : 10. Groupe qui nous écrit depuis plusieurs pays : 5 de plus.
  - Autant que l'indice, car c'est le cœur de la stratégie.
- **Pays non couvert : moins 20 points.** Naboo ne peut pas organiser d'événement dans un pays où il n'opère pas.
  - Assez pour sortir le lead des priorités, sauf s'il est parfait partout ailleurs.

### Intent : le bon moment (100 points)

- **Source : 50 points.** Le meilleur signal de timing, c'est qu'il nous ait demandé quelque chose. C'est la moitié de l'intent.
  - Demande entrante ou formulaire : 50. Il a levé la main.
  - Événement RH : 40. On lui a parlé, mais il n'a rien demandé.
  - Recommandation : 35. Un client nous ouvre la porte, mais lui n'a rien demandé.
  - Signal Clay : 15. Un indice détecté, sans contact.
  - Prospection LinkedIn : 10. C'est nous qui écrivons.
- **Fraîcheur : 25 points.** Un lead refroidit vite : c'est le speed to lead.
  - Moins de 24 heures : 25 ; moins de 3 jours : 15 ; moins de 7 jours : 8 ; au-delà : 0.
  - Les points baissent tout seuls avec le temps.
- **Comité d'achat : 15 points.** Plusieurs personnes de la même entreprise nous contactent : le projet circule en interne.
  - Une autre personne : 10. Deux ou plus : 15.
- **Engagement : 10 points.** Il nous a déjà répondu.
  - Contacté : 5. Qualifié : 10.
  - Petit bloc, car il dépend surtout de nous.

### Les quatre cases

- **Le seuil : 60 sur 100** sur un axe pour qu'il compte.
  - Un décideur (35) dans un grand groupe (25) atteint déjà 60 de fit.
  - Une demande entrante reçue aujourd'hui (50 + 25) atteint 75 d'intent.
  - Une prospection LinkedIn, même fraîche (10 + 25), n'y arrive pas seule.
- **P1, à appeler cette semaine** : fit et intent à 60 ou plus. On appelle dans l'heure.
- **P2, à nurturer** : bon fit, intent faible. Séquence de quatre emails sur quatre semaines.
- **P3, piège** : forte intention, mais pas la bonne personne ou la bonne entreprise. Réponse courte, pas de temps commercial.
- **P4, ne pas contacter** : ni fit ni intent.

### Les garde-fous

- **Email personnel** (gmail, hotmail…) pour un salarié de grand groupe : le fit est plafonné à 40. On ne peut pas vérifier qu'il travaille vraiment dans ce groupe. Il ne peut donc pas être P1.
- **Doublon** (même entreprise et même téléphone) : P4 d'office. On traite la fiche d'origine.
- **Email mal formé** : pas de pénalité, car c'est une faute de frappe. On appelle par téléphone.

### Qui fait quoi

- **Gemini classe, il ne compte pas.** Il range le poste écrit librement dans la bonne case (« Chief People Officer » = Head of People), devine le secteur et repère une adresse personnelle. Il répond en sortie structurée, avec des listes fermées.
- **Le code compte.** Il applique les points ci-dessus, toujours de la même façon : chaque note s'explique point par point. Ce code est dans `agents/scoring/scoring-leads.js`, testé par 15 tests.
- **La base trie.** La vue `v_leads_tries` classe les leads par priorité (P1, P2, P3, P4), puis par note de la plus haute à la plus basse. Les leads pas encore notés sont à la fin.
- **Le barème est modifiable sans code** pour les postes, les sources et les secteurs : table `scoring_rules`, lue par le workflow à chaque passage.

### Quand les leads sont notés

- **Toutes les 15 minutes :** les leads sans note, et leurs collègues de la même entreprise (leur comité d'achat a changé).
- **Chaque jour à 6 h :** tous les leads, car la fraîcheur baisse avec le temps et l'engagement change.
- **Quand on envoie des leads au workflow** (webhook) : il les crée puis les note.
- **Quand une donnée qui compte change** (poste, entreprise, effectif, indice, source, pays, email, téléphone), la base vide la note : le lead est noté de nouveau au passage suivant.

### Vérifier que tout est cohérent

- **Le calcul :** `node --test agents/scoring/scoring-leads.test.js` (15 tests qui reprennent ce barème).
- **La base :** `supabase/tests/tests-scoring.sql` dans le SQL Editor de Supabase. Il vérifie les colonnes, l'absence d'ancien calcul, le barème, le tri et la remise à zéro. Résultat attendu : « 7 tests réussis ».
- Si vous changez un point, changez-le aussi dans ce README, dans `scoring-leads.js` (ou `scoring_rules`) et dans `scoring-leads.test.js`.

## Les quatre agents

Notre règle : le code calcule, le modèle classe et rédige, le code vérifie, un humain valide.
**Les quatre agents sont terminés.** Leurs workflows sont dans le repo, prêts à importer dans n8n, et leur code passe ses tests.
Les quatre écrivent chaque action dans la table `agent_actions` de Supabase ; l'agent 2 écrit aussi les leads qu'il crée dans `leads`.
Moteur : n8n, avec Gemini pour les agents 1 et 4 (`gemini-3.5-flash-lite`) et 3 (`gemini-flash-lite-latest`), et Claude pour l'agent 2 (`claude-haiku-5-5` et `claude-sonnet-5-5`).

| Agent | Nom | Responsable | Métrique | Tests (10 cas) | État : terminé |
|---|---|---|---|---|---|
| 1 | **Activer les contrats signés** | Maxim Duprat | Taux de capture du budget signé, donc LTV | 6 sur 10, puis **10 sur 10** | version 1 publiée dans le studio, en service |
| 2 | **Conquérir de nouveaux groupes** | Corentin | CAC par pays, conversion lead → rendez-vous | code : **9 cas sur 10 couverts**, 12 tests automatiques réussis ; dans n8n : à mesurer | workflow livré : veille Google News, réponse aux leads entrants, alerte au manager |
| 3 | **Répondre aux réclamations clients** | Alexandre Mc Namara | Délai de première réponse, urgences escaladées | règles : **10 sur 10** ; modèle : à mesurer | workflow livré, en service : 91,7 % des réponses en moins de 15 minutes |
| 4 | **Rédiger les comptes rendus** | Maxim | Deals sans activité depuis 45 jours | 6 sur 10, puis **9 sur 10** | version 1 publiée dans le studio, en service |

Dans les schémas ci-dessous, chaque couleur dit qui fait quoi :

```mermaid
flowchart LR
  A["Déclencheur"]:::declencheur --> B["Supabase : lire ou écrire"]:::base --> C["Code : calculer, vérifier"]:::code --> D["Gemini ou Claude : classer, rédiger"]:::modele --> E["Humain : dire oui dans Slack"]:::humain --> F["Envoi : email"]:::email
  classDef declencheur fill:#334155,color:#fff,stroke:#334155
  classDef base fill:#1F8A5B,color:#fff,stroke:#1F8A5B
  classDef code fill:#C46A12,color:#fff,stroke:#C46A12
  classDef modele fill:#2563EB,color:#fff,stroke:#2563EB
  classDef humain fill:#7C3AED,color:#fff,stroke:#7C3AED
  classDef email fill:#C2410C,color:#fff,stroke:#C2410C
```

### Agent 1 : Activer les contrats signés

| | |
|---|---|
| **Le problème** | Naboo signe des contrats multinationaux, puis les filiales ne réservent pas. Sur 100 euros de budget signé, environ 35 deviennent des réservations (données d'exemple) |
| **Ce qu'il fait** | Chaque semaine, pour chaque groupe sous contrat, il trouve ce qui bloque : aucun premier événement, un pays couvert sans événement, une équipe qui ne réserve plus. Il propose au KAM une action et un email prêts à partir |
| **Responsable** | Maxim Duprat |
| **Bénéficiaires** | Les KAM (quoi faire, et l'email est prêt), le CEO (la part du budget signé qui devient du chiffre d'affaires), la finance (un chiffre d'affaires plus prévisible) |
| **Métriques** | Résultat : LTV par compte sous contrat. Levier : taux de capture, de 35 % vers 40 %. Qualité : au moins 70 % de propositions acceptées par le KAM |
| **Déclencheurs** | Revue de la semaine (jour et heure réglés dans le studio), contrat gagné, événement livré. n8n vérifie toutes les 15 minutes |
| **Oui humain** | Le KAM valide, modifie ou refuse chaque proposition dans Slack. Rien ne part sans lui |
| **Garde-fous (dans le code)** | Aucun chiffre absent de la fiche ; aucun contact inventé ; aucune remise, gratuité ni pourcentage ; jamais un contact relancé il y a moins de 14 jours ; jamais « ouvrir un pays » sans contact dans ce pays |
| **Comment on sait que ça marche** | Dans 3 à 4 mois, la capture des groupes suivis dépasse de 5 points celle de groupes témoins tirés au hasard. Cinq points valent environ 2,6 millions d'euros de chiffre d'affaires par an |
| **Coût** | Environ 2 200 jetons par groupe : moins d'un centime de dollar |
| **Critère d'arrêt** | La capture ne bouge pas en 3 mois, ou moins de 50 % de propositions acceptées sur un mois |

**Les données d'entrée, lues dans Supabase** (vue `v_agent1_groupes_sous_contrat`, une ligne par groupe) :

| Table | Colonnes utilisées | Pour quoi faire |
|---|---|---|
| `deals` | `stage` = gagné, `type` (multinational, renouvellement), `amount`, `countries_covered`, `close_date` | Le contrat : budget annuel, pays couverts, date de signature |
| `companies` | `nom`, `pays`, `filiale` (le groupe mère), `owner_id` (le KAM) | Le groupe et ses entités pays |
| `events` | `event_date`, `venue_country`, `revenue`, `status` (18 derniers mois) | Ce qui a déjà été réservé, par pays : le taux de capture |
| `contacts` | `first_name`, `last_name`, `job_title`, `is_decision_maker`, `email`, pays de l'entité | À qui écrire, dans quel pays |
| `agent_actions` | relances validées des 30 derniers jours | Ne pas relancer deux fois la même personne |
| `v_config_publiee` | la version publiée dans le studio (`agents`, `agent_versions`) | Prompt, modèle, garde-fous et déclencheurs actifs |

Il écrit dans : `agent_actions` (chaque proposition et la décision du KAM) et `activities` (l'email envoyé, rattaché au compte).

**Le workflow :**

```mermaid
flowchart LR
  T["Toutes les 15 min<br/>+ horloge du studio"]:::declencheur --> V["Lire la version publiée"]:::base --> G["Lire les groupes<br/>sous contrat"]:::base --> F["Calculer la fiche :<br/>capture, pays sans événement,<br/>statut"]:::code
  F --> R{"Rien à faire ?"}
  R -- oui --> J0["Journal : « rien »"]:::base
  R -- non --> M["Gemini : choisir l'action,<br/>rédiger l'email"]:::modele --> C["Vérifier : chiffres,<br/>contact, promesses"]:::code --> J["Journal :<br/>proposition"]:::base
  J --> K["Slack : le KAM valide,<br/>modifie ou refuse"]:::humain --> E["Gmail : email<br/>ou brouillon"]:::email --> A["Écrire l'activité<br/>et le journal"]:::base
  C -- sortie refusée --> O["Alerte à l'owner"]:::humain
  classDef declencheur fill:#334155,color:#fff,stroke:#334155
  classDef base fill:#1F8A5B,color:#fff,stroke:#1F8A5B
  classDef code fill:#C46A12,color:#fff,stroke:#C46A12
  classDef modele fill:#2563EB,color:#fff,stroke:#2563EB
  classDef humain fill:#7C3AED,color:#fff,stroke:#7C3AED
  classDef email fill:#C2410C,color:#fff,stroke:#C2410C
```

1. Le code calcule la fiche de chaque groupe : chiffre d'affaires des 12 derniers mois, taux de capture, statut (à risque, en retard, dans les temps), pays couverts sans événement, équipes dormantes.
2. Si rien n'est à faire, il l'écrit dans le journal et s'arrête : pas d'appel au modèle, donc pas de coût.
3. Sinon, Gemini choisit une action parmi cinq (premier événement, ouvrir un pays couvert, relancer une équipe, alerter le KAM, rien) et rédige l'email dans la langue du contact.
4. Le code vérifie la sortie. Une sortie fautive ne part jamais : elle déclenche une alerte au responsable de l'agent.
5. Le KAM reçoit la proposition dans Slack et décide. L'email part, ou reste en brouillon, seulement après son oui.

Le workflow complet dans n8n, nœud par nœud (cliquer pour agrandir) :

[![Workflow n8n de l'agent 1](agents/workflows/agent-1-activation-des-contrats.svg)](agents/workflows/agent-1-activation-des-contrats.svg)

Fichiers : `agents/agent-1-activation-contrats.md` (fiche complète), `agents/prompts/agent-activation-v1.md` (prompt publié), `agents/activation/` (code, tests, cas de test), `agents/workflows/agent-activation-des-contrats.json` (workflow à importer).

### Agent 2 : Conquérir de nouveaux groupes

Workflow construit par Corentin dans n8n le 10 décembre, puis corrigé et complété le soir même (`agents/workflows/agent-2-conquete-Naboo.json`). Moteur : Claude (`claude-haiku-5-5` pour classer le signal, `claude-sonnet-5-5` pour rédiger la réponse). Le code couvre 9 des 10 cas de test.

| | |
|---|---|
| **Le problème** | Pour le pari ×10, Naboo doit signer de nouveaux grands groupes dans de nouveaux pays. La prospection se fait à la main, et des leads entrants attendent plus de 48 heures |
| **Ce qu'il fait** | Branche A : chaque jour ouvré, il lit les actualités des groupes cibles dans Google News, garde les signaux d'achat sourcés (nomination, nouveau bureau, levée de fonds, appel d'offres), crée le lead et prévient le commercial avec une accroche. Branche B : toutes les 10 minutes, il accuse réception des leads entrants et prépare un brouillon de réponse personnalisé. Branche C : il alerte le manager quand un P1 attend un appel depuis une heure |
| **Responsable** | Corentin |
| **Bénéficiaires** | Les commerciaux, le marketing, le CEO |
| **Métriques** | Résultat : CAC par pays (LTV ÷ CAC au-dessus de 3). Levier : conversion lead → rendez-vous. Qualité : au moins 60 % des leads créés notés P1 ou P2 |
| **Déclencheurs** | Branche A : chaque jour ouvré à 7 h. Branche B : toutes les 10 minutes. « Lancer à la main » : les deux, avec 5 groupes au plus |
| **Oui humain** | L'email personnalisé reste un brouillon : un commercial le relit et l'envoie. Seul envoi automatique : l'accusé de réception, un texte fixe sans IA, sans prix ni promesse |
| **Garde-fous (dans le code)** | Pas de lead sans URL de source ; seuls les quatre signaux de la liste passent ; aucun nom inventé ; pas de nouveau lead sur un groupe vu depuis moins de 30 jours ; seuls les groupes « prospect » sont lus ; accusé de réception vers l'adresse de test tant que `MODE_TEST` vaut `true` ; pas d'alerte au commercial pour un email personnel |
| **Comment on sait que ça marche** | Dans 3 mois, les leads de la veille sont au moins à 60 % notés P1 ou P2, et la conversion des leads traités dépasse celle d'avant |
| **Critère d'arrêt** | Moins de 40 % de P1 ou P2 parmi les leads créés sur un mois, ou pas de meilleure conversion en 3 mois |

**Les données d'entrée, lues dans Supabase :**

| Table | Colonnes utilisées | Pour quoi faire |
|---|---|---|
| `companies` | `nom`, `pays`, `nb_employee`, `type`, `statut` = prospect | Les groupes à surveiller, leur effectif et leur indice |
| `leads` (source « Agent conquête ») | `company_name`, `created_at` | Ne pas revoir un groupe avant 30 jours |
| `leads` (sans réponse) | `first_name`, `last_name`, `email`, `job_title`, `company_name`, `country`, `subsidiary_country`, `source`, `priority`, `first_response_at` | Les leads entrants à qui répondre |
| `leads` (P1 « nouveau ») | `priority`, `status`, `first_response_at` | L'alerte au manager une heure après |
| Google News (RSS public) | titre, date, média, URL des 14 derniers jours | Les signaux d'achat |

Il écrit dans `leads` : un nouveau lead (source « Agent conquête », sans email), et `first_response_at` pour chaque lead entrant traité. Le workflow de scoring note ensuite les leads créés.
Il écrit aussi une ligne dans `agent_actions` pour chaque signal, chaque brouillon à envoyer et chaque alerte au manager.

**Le workflow :**

```mermaid
flowchart LR
  subgraph A["Branche A : veille"]
    T1["Chaque jour ouvré<br/>à 7 h"]:::declencheur --> C["Lire les cibles<br/>et les leads de l'agent"]:::base --> P["Choisir les cibles :<br/>30 jours, rotation"]:::code --> N["Google News :<br/>titres sur 14 jours"]:::code --> M["Claude : classer<br/>le signal"]:::modele --> V["Garder les signaux<br/>avec une source"]:::code --> CL["Créer le lead"]:::base --> KA["Slack : signal<br/>et accroche"]:::humain
  end
  subgraph B["Branche B : leads entrants"]
    T2["Toutes les 10 min"]:::declencheur --> L["Lire les leads<br/>sans réponse"]:::base --> FI["Filtrer : entrants,<br/>moins de 48 h, email"]:::code --> R["Claude : rédiger<br/>la réponse"]:::modele --> AR["Accusé de réception<br/>(texte fixe)"]:::email --> F["first_response_at"]:::base --> BR["Brouillon Gmail"]:::email --> SI{"Email pro ?"}
    SI -- oui --> K["Slack au commercial"]:::humain --> J["Journal"]:::base
    SI -- non --> J
  end
  subgraph CC["Branche C : alerte"]
    T3["Toutes les 10 min"]:::declencheur --> P1["Lire les P1<br/>« nouveau »"]:::base --> H["Garder ceux d'il y a<br/>une heure"]:::code --> MG["Slack au manager"]:::humain
  end
  classDef declencheur fill:#334155,color:#fff,stroke:#334155
  classDef base fill:#1F8A5B,color:#fff,stroke:#1F8A5B
  classDef code fill:#C46A12,color:#fff,stroke:#C46A12
  classDef modele fill:#2563EB,color:#fff,stroke:#2563EB
  classDef humain fill:#7C3AED,color:#fff,stroke:#7C3AED
  classDef email fill:#C2410C,color:#fff,stroke:#C2410C
```

1. Le code choisit les cibles : groupes « prospect », sans lead de l'agent depuis 30 jours, 100 au plus par jour (un cinquième des groupes chaque jour ouvré quand il y en a plus de 100 ; 5 au plus quand on le lance à la main).
2. Google News donne les titres datés des 14 derniers jours. S'il n'y a rien, le modèle n'a rien à classer.
3. Claude classe le signal dans une liste fermée. Le code ne garde que les signaux avec une URL de source.
4. Le lead est créé sans email ; le scoring le note ; le commercial reçoit le signal, la source et l'accroche dans le canal Slack `#conquete`.
5. Pour un lead entrant : l'accusé de réception part, `first_response_at` est rempli, le brouillon attend le commercial. Un email personnel reçoit un brouillon qui demande l'adresse professionnelle, sans alerte.
6. Un P1 que personne n'a appelé une heure après la première réponse : le manager reçoit une alerte, une seule fois.

Le workflow complet dans n8n, nœud par nœud (cliquer pour agrandir) :

[![Workflow n8n de l'agent 2](agents/workflows/agent-2-conquete.svg)](agents/workflows/agent-2-conquete.svg)

Corrigé le 10 décembre au soir (fiche, partie 8) : le nœud manquant « Filtrer les leads entrants », le filtre des leads entrants, l'adresse de l'accusé (`MODE_TEST`), les colonnes `nb_employee` et `type`, les cas 9 et 10, et le journal `agent_actions`.
Reste : le cas 2 (signal de plus de 14 jours, email en espagnol), et le moteur (Claude, alors que `CLAUDE.md` dit Gemini ou Mistral : on garde le travail de Corentin pour vendredi).

Fichiers : `agents/agent-2-conquete-internationale.md` (fiche complète), `agents/prompts/agent-conquete-v1.md` (prompts), `agents/workflows/agent-2-conquete-Naboo.json` (workflow à importer), `agents/workflows/scoring-des-leads.json` (le workflow qui note les leads), `agents/scripts/agent2-conquete.test.mjs` (tests), `agents/scripts/corriger_agent2.py` (corrections).

### Agent 3 : Répondre aux réclamations clients

| | |
|---|---|
| **Le problème** | Quand un client se plaint pendant un événement, la nuit ou le week-end, personne ne répond avant le lendemain matin. L'événement se dégrade, et la réservation de l'année suivante est en jeu |
| **Ce qu'il fait** | Il répond à chaque réclamation en moins de 15 minutes, classe sa gravité, réveille l'astreinte si c'est urgent, prévient le KAM, et ne promet jamais d'argent sans un humain |
| **Responsable** | Alexandre Mc Namara |
| **Bénéficiaires** | L'astreinte (réveillée seulement pour une vraie urgence), les clients, les KAM, le CEO (les renouvellements sont protégés) |
| **Métriques** | Résultat : satisfaction après résolution, au moins 8 sur 10. Levier : délai de première réponse, moins de 15 minutes. Qualité : 100 % des urgences escaladées à temps |
| **Déclencheurs** | Le formulaire de réclamation et la boîte email du support ; un filet de sécurité toutes les 5 minutes ; une demande de note toutes les heures |
| **Oui humain** | Remboursement, avoir, geste commercial, annulation, engagement auprès d'un prestataire, et tout montant au-dessus de 0 euro |
| **Comment on sait que ça marche** | Dans 3 mois, 100 % des réclamations ont une réponse en moins de 15 minutes, toutes les urgences sont escaladées et la satisfaction est au moins à 8 sur 10 |
| **Critère d'arrêt** | Une seule promesse d'argent sans validation, ou une urgence non escaladée |

**Les données d'entrée, lues dans Supabase :**

| Table | Colonnes utilisées | Pour quoi faire |
|---|---|---|
| `support_tickets` | `message`, `channel`, `from_email`, `from_name`, `received_at`, `language` | La réclamation elle-même |
| `contacts`, `companies` | le client, son groupe et son KAM (`owner_id`) | Qui se plaint, qui prévenir |
| `events` | l'événement en cours ou dans les 7 jours, son event manager | Le contexte de la réclamation |
| `astreinte` | `full_name`, `phone`, `slack_user_id`, `region`, `starts_at`, `ends_at` | Qui réveiller, cette nuit, dans cette région |
| `agent_actions` | actions d'argent en attente de oui (`requires_human_yes`) | Ne rien accorder sans validation |

Il écrit dans `support_tickets` (`category`, `severity`, `reply_text`, `first_response_at`, `escalated_at`, `kam_notified_at`, `csat`) et dans `agent_actions`, par des fonctions SQL appelées par n8n (`n8n_contexte_client`, `n8n_enregistrer_reclamation`, `n8n_noter_escalade`…).

**Le workflow :**

```mermaid
flowchart LR
  F["Formulaire ou<br/>email du client"]:::declencheur --> X["Lire le contexte client"]:::base --> G["Gemini : catégorie,<br/>gravité, réponse"]:::modele --> H["Oui humain ?<br/>argent, annulation"]:::code --> R["Répondre au client"]:::email --> S["Enregistrer<br/>la réclamation"]:::base
  S --> U{"Urgent ?"}
  U -- oui --> A["Réveiller l'astreinte :<br/>Slack et SMS"]:::humain
  S --> KQ{"Prévenir le KAM ?"} -- oui --> K["Slack au KAM"]:::humain
  S --> M{"Argent ou<br/>engagement ?"} -- oui --> V["Proposer l'action,<br/>attendre le oui"]:::humain
  T["Toutes les 5 min :<br/>filet de sécurité"]:::declencheur --> FS["Urgences non escaladées,<br/>réclamations sans réponse"]:::base
  classDef declencheur fill:#334155,color:#fff,stroke:#334155
  classDef base fill:#1F8A5B,color:#fff,stroke:#1F8A5B
  classDef code fill:#C46A12,color:#fff,stroke:#C46A12
  classDef modele fill:#2563EB,color:#fff,stroke:#2563EB
  classDef humain fill:#7C3AED,color:#fff,stroke:#7C3AED
  classDef email fill:#C2410C,color:#fff,stroke:#C2410C
```

Capture du workflow n8n : à ajouter par Alexandre dans `agents/workflows/`. Le workflow à importer : `.claude/skills/naboo/assets/n8n-reclamations-24-7-api.json`.
Fichiers : `agents/agent-3-reclamations.md`, `agents/prompts/agent-ops.md`, `tests/agents/agent-ops.md`, `supabase/scripts/12-reclamations-api-n8n.sql`.

### Agent 4 : Rédiger les comptes rendus

| | |
|---|---|
| **Le problème** | Après un rendez-vous, le commercial ne met pas le CRM à jour et oublie de relancer. Des deals meurent en silence : 20 % des deals ouverts n'ont aucune activité depuis 45 jours (données d'exemple) |
| **Ce qu'il fait** | Il transforme les notes d'un rendez-vous en compte rendu dans le CRM : résumé, besoins, prochaine action datée, étape du deal, email de suivi. Chaque jour, il rappelle aux commerciaux les deals qui dorment |
| **Responsable** | Maxim |
| **Bénéficiaires** | Les commerciaux (tout est rédigé pour eux), le head of sales (un pipeline fiable), le CEO (une prévision juste), les agents 1 et 2 (des données à jour) |
| **Métriques** | Résultat : moins de 5 % de deals sans activité depuis 45 jours. Levier : au moins 90 % des rendez-vous avec une prochaine action datée. Qualité : au moins 70 % des comptes rendus validés sans correction |
| **Déclencheurs** | Le formulaire de notes (`http://localhost:5678/form/naboo-compte-rendu-formulaire`) ; le rappel quotidien des deals qui dorment |
| **Oui humain** | Le commercial valide ou corrige le compte rendu dans Slack avant toute écriture dans le CRM. L'email de suivi reste un brouillon |
| **Garde-fous (dans le code)** | Aucun montant qui n'est pas dans les notes ; pas d'étape « gagné » sans signature écrite ; aucune remise, gratuité ni pourcentage dans l'email |
| **Comment on sait que ça marche** | Dans 3 mois, moins de 5 % de deals dormants et 90 % de rendez-vous avec une prochaine action datée |
| **Coût** | Environ 1 400 jetons par compte rendu : moins d'un centime de dollar |
| **Critère d'arrêt** | Moins de 50 % de comptes rendus validés sans correction sur un mois |

**Les données d'entrée :**

| Source | Colonnes utilisées | Pour quoi faire |
|---|---|---|
| Formulaire n8n | les notes ou la transcription, le nom du compte, le commercial | Ce qui s'est dit au rendez-vous |
| `companies` | `id`, `nom`, `pays` | Retrouver le compte à partir du nom écrit dans les notes |
| `v_agent4_contexte_compte` | le deal ouvert de `deals` (`type`, `stage`, `amount`, `probability`, `countries_covered`, `close_date`), les `contacts` du compte, les 3 dernières `activities` | Le contexte du compte pour Gemini |
| `v_agent4_deals_ouverts` | `jours_sans_activite`, `valeur_ponderee`, `owner_id` | Le rappel des deals qui dorment |
| `v_config_publiee` | la version publiée dans le studio | Prompt, modèle, garde-fous, heure du rappel |

Il écrit dans : `activities` (le compte rendu et la prochaine action), `deals` (`stage`, si le commercial valide le changement) et `agent_actions` (la proposition et la décision).

**Le workflow :**

```mermaid
flowchart LR
  F["Formulaire :<br/>notes du rendez-vous"]:::declencheur --> V["Lire la version publiée"]:::base --> C["Retrouver le compte"]:::code --> X["Lire le contexte :<br/>deal, contacts, activités"]:::base
  X --> G["Gemini : résumé, besoins,<br/>prochaine action, étape, email"]:::modele --> VE["Vérifier : montants,<br/>étape, promesses"]:::code --> J["Journal : proposition"]:::base
  J --> S["Slack : le commercial<br/>valide ou corrige"]:::humain --> A["Écrire l'activité"]:::base --> D["Changer l'étape du deal"]:::base --> B["Brouillon de suivi<br/>dans Gmail"]:::email
  C -- compte introuvable --> Q["Slack : demander<br/>le compte"]:::humain
  T["Rappel quotidien"]:::declencheur --> O["Lire les deals ouverts"]:::base --> R["Deals sans activité<br/>depuis 45 jours"]:::code --> SR["Slack : rappel<br/>au commercial"]:::humain
  classDef declencheur fill:#334155,color:#fff,stroke:#334155
  classDef base fill:#1F8A5B,color:#fff,stroke:#1F8A5B
  classDef code fill:#C46A12,color:#fff,stroke:#C46A12
  classDef modele fill:#2563EB,color:#fff,stroke:#2563EB
  classDef humain fill:#7C3AED,color:#fff,stroke:#7C3AED
  classDef email fill:#C2410C,color:#fff,stroke:#C2410C
```

1. Le commercial colle ses notes dans le formulaire.
2. Le code retrouve le compte dans `companies`. S'il ne le trouve pas, il demande le compte au commercial dans Slack.
3. Gemini classe l'échange (démo, réunion, appel, email, note), résume, liste les besoins, fixe la prochaine action et sa date, propose l'étape du deal et rédige l'email de suivi.
4. Le code vérifie : pas de montant inventé, pas de « gagné » sans signature, pas de remise.
5. Le commercial valide dans Slack. Alors seulement, l'activité est écrite, l'étape change et le brouillon de suivi est créé.

Le workflow complet dans n8n, nœud par nœud (cliquer pour agrandir) :

[![Workflow n8n de l'agent 4](agents/workflows/agent-4-compte-rendu.svg)](agents/workflows/agent-4-compte-rendu.svg)

Fichiers : `agents/agent-4-compte-rendu.md`, `agents/prompts/agent-compte-rendu-v1.md`, `agents/compte-rendu/`, `agents/workflows/agent-compte-rendu.json`.

### Ajouter la capture d'un workflow

Deux façons :
- une capture d'écran de n8n, enregistrée dans `agents/workflows/` (par exemple `agent-3-reclamations.png`) ;
- ou le schéma dessiné depuis l'export du workflow : `python3 agents/scripts/dessiner_workflow.py mon-workflow.json agents/workflows/agent-3-reclamations.svg`.

Puis on ajoute l'image dans la section de l'agent : `![Workflow n8n de l'agent 3](agents/workflows/agent-3-reclamations.png)`.

---

# Pour lancer le projet

Cette partie sert à chaque membre du groupe, et à son Claude, pour faire tourner le projet.

## Lancer le CRM, n8n et le studio

**Le CRM** (Next.js et Supabase) :

```bash
cd crm
npm install
npm run dev      # http://localhost:3100
```

Les variables d'environnement vont dans `crm/.env.local`, jamais dans le repo : liste dans `crm/README.md`.

**Les slides de la présentation** : http://localhost:3100/presentation (ou l'adresse du site en ligne suivie de `/presentation`). Aucun lien du CRM n'y mène. Touches : flèches pour avancer, N pour le script, S pour les sources, Z pour voir le workflow en grand, F pour le plein écran, Ctrl+P pour le PDF. Le texte est dans `crm/src/app/presentation/contenu.ts` ; les captures des workflows sont dans `crm/public/presentation/`.

**Les workflows n8n** : importer les fichiers de `agents/workflows/`, puis créer les credentials (Gemini, Anthropic pour Claude dans l'agent 2, Supabase, Slack, Gmail, secret du studio).
Le guide : `agents/workflows/README.md`. Les clés vivent seulement dans les credentials de n8n.

**Le studio des agents** (page `/agents` du CRM) : modifier le prompt et les réglages d'un agent, l'essayer, le lancer sur ses 10 cas, puis publier une version.
La publication est refusée sous 9 cas réussis sur 10, ou si un cas critique échoue. n8n lit la version publiée à chaque exécution.

**Les tests** :

```bash
python3 tests/check_skill.py                                   # contrôles du repo, dont aucune clé API
node --test agents/activation/activation-contrats.test.js
node --test agents/compte-rendu/compte-rendu.test.js
node --test agents/scoring/scoring-leads.test.js
node --test agents/scripts/agent2-conquete.test.mjs              # agent 2 : nœuds de code du workflow
node tests/essai-agents/essai.mjs                               # essai des 4 agents sur des données fictives
node --test agents/scripts/construire-workflows.test.mjs agents/scripts/seed.test.mjs   # workflows et seed à jour
python3 .claude/skills/naboo/scripts/lead_router.py test       # agent revenue : règles
python3 .claude/skills/naboo/scripts/ops_guard.py test         # agent ops : règles
```

**Aucune clé API dans ce repo.** Une clé collée par erreur : on la supprime, puis on en crée une nouvelle.

## Ce qu'il y a dedans

```
.github/workflows/check.yml   contrôles automatiques à chaque push
crm/                         le front-end du CRM (Next.js), dont le studio des agents
supabase/                    tout le SQL : migrations, scripts 01 à 13, requêtes des agents, tests SQL, import des leads
schema.sql                   le schéma réel du CRM dans Supabase (demandé à la racine pour vendredi)
agents/                      les 4 agents : fiches, code testé, prompts, workflows n8n, scripts de génération
tests/                       contrôles du repo (check_skill.py, run_sql_tests.py, check_output.py), demandes de test du skill,
                             jeux de test écrits des agents
docs/                        les livrables écrits : briefs signés, fiche d'évaluation, registre des agents, réponses de jeudi
.claude/skills/naboo/
├── SKILL.md            la page d'entrée : hypothèses, chiffres clés, méthode, que lire selon la tâche
├── references/         le détail par sujet (business, croissance, briefs, CRM, agents, entretiens, pitch, notes de cours)
├── scripts/            projection.py, seed_data.py, lead_router.py (agent revenue), ops_guard.py (agent ops)
└── assets/             schema.sql, hypothèses, cibles du pari, jeux de test, workflow n8n, modèle de brief
```

Pour comprendre Naboo et nos hypothèses, commence par `.claude/skills/naboo/SKILL.md`.

## Installer le skill

**Claude Code** : clone le dépôt et travaille dedans. Le skill est dans `.claude/skills/naboo/`, Claude Code le charge automatiquement pour ce projet.
Pour l'avoir dans tous tes projets, copie le dossier dans `~/.claude/skills/naboo/`.

```bash
git clone [URL du dépôt]
cd [nom du dépôt]
claude
```

**Claude (application web ou desktop)** : zippe le dossier `.claude/skills/naboo/` (le fichier `SKILL.md` doit être à la racine du zip, dans un dossier `naboo/`)
et importe-le dans les réglages de skills, si ton organisation le permet.

**Autres outils (Cursor, ChatGPT…)** : donne-leur `SKILL.md` en contexte, puis les fichiers de `references/` utiles à la tâche.

## Utiliser les outils

Depuis `.claude/skills/naboo/` :

```bash
python3 scripts/projection.py pays      # projection du chiffre d'affaires par pays
python3 scripts/projection.py compte    # valeur d'un compte (exemple « Apple »)
python3 scripts/projection.py fuite     # chiffre d'affaires perdu par les demandes traitées trop tard
python3 scripts/projection.py capture   # chiffre d'affaires selon la capture des budgets sous contrat
python3 scripts/projection.py pari      # le pari recalculé : 405 cibles, objectif ×10
python3 scripts/lead_router.py test     # agent revenue : les 10 demandes de test
python3 scripts/ops_guard.py test       # agent ops : les 10 réclamations de test

psql "$DATABASE_URL" -f assets/schema.sql
python3 scripts/seed_data.py > seed.sql   # ajoute --echelle 0.1 pour une version légère (Supabase)
psql "$DATABASE_URL" -f seed.sql
```

Python 3 suffit, sans aucune bibliothèque. Le schéma et les requêtes ont été testés sur Postgres 16.

## Les contrôles automatiques

À chaque push, la GitHub Action (`.github/workflows/check.yml`) lance :

- `tests/check_skill.py` : liens entre fichiers, montants en toutes lettres, chiffres clés présents, fichiers JSON, scripts,
  tests des briefs 1 et 8, même résultat entre le routeur Python et le workflow n8n, `schema.sql` de la racine complet (CRM, scoring, réclamations, studio),
  liste des 540 cibles du pari, et **aucune clé API dans le dépôt** ;
- `tests/run_sql_tests.py` : le schéma du CRM, les données d'exemple (2025 doit donner 4 000 clients et 17 millions d'euros) et les 22 requêtes, sur un vrai Postgres.

En local : `python3 tests/check_skill.py` (et `python3 tests/run_sql_tests.py` si tu as Postgres).

## Tester le skill avec Claude

`tests/cases.json` contient 8 demandes typiques du groupe (pitch, vue CEO, agent speed to lead, chiffre 2026, entretien, nouveau brief, le pari, la question du CEO de mardi).
Lance-les avec Claude, colle chaque réponse dans `tests/sorties/<id>.md`, puis lance `python3 tests/check_output.py`.
Le script vérifie les chiffres attendus et le style. Un exemple de réponse conforme est déjà dans `tests/sorties/chiffre-2026.md`.

## Règles pour le groupe

1. **Rien ne se construit sans one-page brief signé** (`references/briefs/one-page-briefs.md`).
2. **Un chiffre ne vit qu'à un seul endroit.** Si tu changes un chiffre, change-le à sa place d'origine (voir « Règles de mise à jour » dans `SKILL.md`).
3. **Chaque chiffre a un statut, une source et une date.** Pas de chiffre inventé.
4. **Tout en français, montants en toutes lettres** (« 17 millions d'euros »).
5. **Une modification = une ligne dans `CHANGELOG.md`**, avec ton nom.
6. Travaille sur une branche et ouvre une pull request pour tout changement d'hypothèse ou de chiffre clé.

## Avertissement

Les données de `scripts/seed_data.py` sont **fictives** (noms inventés, domaines en `.example`). Elles servent à construire et démontrer le CRM.
Les chiffres de Naboo viennent de sources publiques datées (`references/business/sources.md`) ou sont des hypothèses signalées comme telles.
