# Les fiches des 12 agents

Montants calculés avec la commission de 15 % et les valeurs de `references/growth/working-assumptions.md`. Tables : `assets/schema.sql`.
Chaque agent écrit ses propositions dans `agent_actions` (statut « à valider »), et le chiffre d'affaires obtenu dans `outcome_revenue`.

---

## 1. Agent speed to lead et routage

- **But** : qu'aucune demande de démo ni aucun brief n'attende. Réponse automatique en moins de 5 minutes, appel humain en moins d'une heure.
- **Brief** : 1 (demandes traitées trop tard), dans `references/briefs/one-page-briefs.md`. Le test du brief est la condition de réussite de l'agent.
- **Fuite bouchée** : étapes 1 à 3 (leads sans source ni propriétaire, réponse tardive, qualification).
- **Argent en jeu** : 200 demandes par mois dont 30 % traitées après 48 heures, c'est environ 6 clients perdus par mois,
  soit 25 500 euros de chiffre d'affaires annuel perdus chaque mois et 306 000 euros sur un an (commande `fuite` de `scripts/projection.py`).
- **Déclencheur** : un formulaire est envoyé (demande de démo, brief d'une entreprise non cliente, contact).
- **Données lues** : `leads`, `groups` (l'entreprise est-elle déjà cliente ou sous contrat ?), `team_members` (commerciaux par région), `framework_contracts`.
- **Étapes** :
  1. Créer le lead dans `leads` avec l'heure de réception et la source.
  2. Enrichir avec Clay : poste et niveau (dirigeant, head of, manager, stagiaire) depuis LinkedIn, taille et secteur de l'entreprise,
     téléphone par enrichissement en cascade (Lusha, FullEnrich…).
  3. Calculer le score (0 à 100) et le potentiel annuel en euros (règles dans `references/agents/workflows.md`).
  4. Router : groupe déjà sous contrat → son key account manager ; sinon commercial de la région, à tour de rôle.
  5. Envoyer l'email automatique de première réponse avec un lien de prise de rendez-vous (moins de 5 minutes).
  6. Poster l'alerte Slack dans le canal de la région, avec le **potentiel en euros** en premier.
  7. Relancer le propriétaire sur Slack à 30 minutes sans appel ; escalader au responsable pays à 1 heure.
  8. Chaque lundi, publier le classement des commerciaux par délai de rappel.
- **Sortie** : lead enrichi, noté et attribué ; email envoyé ; alertes Slack ; classement hebdomadaire.
- **KPI** : délai de première réponse ; part traitée en moins d'une heure ; part traitée après 48 heures ; part appelée ; leads sans propriétaire (cible 0) ; conversion lead → client.
- **Garde-fous** : l'email automatique est neutre et validé une fois pour toutes ; l'appel reste humain ; aucun lead n'est refusé automatiquement (un humain revoit les scores faibles) ;
  données professionnelles uniquement.
- **Mesure de l'effet** : requêtes 7 et 8 du CRM, mois par mois, avant et après la mise en route.
- **Prêt à l'emploi** : `scripts/lead_router.py` (règles + test du brief 1) et `assets/n8n-speed-to-lead.json` (workflow n8n).
- **Pourquoi l'humain compte** : chez l'intervenant, les automatisations tournent, mais les commerciaux ne rappellent pas toujours,
  faute de voir la valeur du lead ou d'avoir un objectif. D'où le potentiel en euros dans l'alerte, l'escalade et le classement.

## 2. Agent expansion de compte

- **But** : faire passer chaque groupe signé d'une équipe à toutes ses équipes, et ajouter le séminaire annuel d'entreprise.
- **Brief** : 3 (comptes qui ne s'étendent pas), dans `references/briefs/one-page-briefs.md`. Le test du brief est la condition de réussite de l'agent.
- **Fuite bouchée** : étape 8 (extension sans responsable).
- **Argent en jeu** : un compte développé rapporte 26 fois son premier séminaire (d'environ 3 600 à environ 94 000 euros par an, exemple « Apple ») ;
  une équipe de 50 personnes gagnée en semestriel vaut environ 7 300 euros par an.
- **Déclencheur** : 30 jours après le premier événement d'une équipe ; puis chaque trimestre pour chaque groupe signé.
- **Données lues** : `groups`, `entities`, `teams` (statut « à ouvrir »), `events`, `contacts` ; organigramme public du groupe.
- **Étapes** :
  1. Lister les équipes connues mais pas encore actives, et les départements absents.
  2. Estimer le potentiel annuel de chacune (effectif × 1,7 jour × 285 euros × fréquence × 15 %).
  3. Identifier le chef d'équipe à approcher, et l'organisateur déjà client qui peut faire l'introduction.
  4. Rédiger un message d'introduction pour l'organisateur.
  5. Créer une opportunité « expansion équipe » dans le CRM.
- **Sortie** : liste priorisée des équipes à ouvrir, avec potentiel en euros, contact et message prêt à valider.
- **KPI** : équipes actives par compte, pénétration, NRR.
- **Garde-fous** : le key account manager valide chaque prise de contact ; pas de démarchage de salariés sans l'accord de l'acheteur.
- **Mesure de l'effet** : équipes actives et NRR des comptes traités, comparés à des comptes comparables non traités, sur 3 mois.

## 3. Agent capture des budgets et détection de fuite

- **But** : faire passer par Naboo la totalité des budgets sous contrat (environ 346 millions d'euros fin 2026) et récupérer les dépenses qui fuient.
- **Brief** : 2 (budgets sous contrat non réservés), dans `references/briefs/one-page-briefs.md`. Le test du brief est la condition de réussite de l'agent.
- **Fuite bouchée** : étape 8 (dépenses hors contrat).
- **Argent en jeu** : chaque point de capture vaut environ 520 000 euros de chiffre d'affaires par an ; 10 % de fuite valent environ 5,2 millions d'euros.
- **Déclencheur** : chaque mois ; ou capture d'un groupe sous 50 % ; ou export des dépenses du client (si le contrat le prévoit).
- **Données lues** : `framework_contracts` (budget annuel), `events` (volume sur 12 mois), `off_platform_spend`, `teams`.
- **Étapes** :
  1. Calculer la capture de chaque groupe (requête 10).
  2. Repérer les entités et équipes qui réservent peu ou pas, et les dépenses hors contrat connues.
  3. Chiffrer le chiffre d'affaires restant à capter.
  4. Préparer un point de compte pour le key account manager et l'acheteur.
- **Sortie** : rapport mensuel par groupe : budget, réservé, capture, chiffre d'affaires restant, équipes à embarquer.
- **KPI** : capture des budgets ; dépenses hors contrat.
- **Garde-fous** : uniquement les données partagées dans le cadre du contrat ; rapport destiné au key account manager et à l'acheteur.
- **Mesure de l'effet** : capture des groupes traités, trimestre par trimestre.

## 4. Agent relance des équipes

- **But** : que chaque équipe active refasse son prochain séminaire avec Naboo, au bon moment.
- **Brief** : 3 (comptes qui ne s'étendent pas), dans `references/briefs/one-page-briefs.md`. Le test du brief est la condition de réussite de l'agent.
- **Fuite bouchée** : étape 8 (équipes « one-shot »).
- **Argent en jeu** : environ 7 300 euros par an et par équipe de 50 personnes qui revient chaque semestre.
- **Déclencheur** : 60 jours avant la date du prochain événement attendu (`v_team_next_event`) ; et chaque lundi pour les équipes « à relancer ».
- **Données lues** : `teams` (fréquence, dernier événement), `events` (lieux, satisfaction, budget passés), `contacts`.
- **Étapes** :
  1. Lister les équipes dont le prochain événement attendu approche ou est dépassé (requête 5).
  2. Proposer deux idées de lieux dans le budget habituel de l'équipe, en tenant compte de la satisfaction passée.
  3. Rédiger un message personnalisé (« votre séminaire de printemps ? »).
  4. Créer une tâche pour l'event manager.
- **Sortie** : message prêt à valider et tâche dans le CRM.
- **KPI** : événements par équipe et par an ; équipes à relancer ; taux de deuxième réservation.
- **Garde-fous** : validation humaine avant envoi ; 2 relances maximum ; jamais de relance après une mauvaise satisfaction (escalade au key account manager à la place).
- **Mesure de l'effet** : part des équipes relancées qui réservent dans les 90 jours.

## 5. Agent onboarding après signature

- **But** : qu'un contrat-cadre signé devienne vite des événements réels. « Est-ce qu'ils réservent à nouveau l'année prochaine ? » se joue ici.
- **Brief** : 5 (déploiement lent après signature), dans `references/briefs/one-page-briefs.md`. Le test du brief est la condition de réussite de l'agent.
- **Fuite bouchée** : étape 5 (déploiement lent).
- **Argent en jeu** : un contrat sans événement rapporte 0 ; chaque équipe qui démarre vaut environ 7 300 euros par an.
- **Déclencheur** : contrat-cadre signé ; puis chaque semaine tant que le compte n'a pas 3 équipes actives.
- **Données lues** : `framework_contracts`, `entities`, `teams`, `contacts`, `events`.
- **Étapes** :
  1. Créer un plan de déploiement : équipes et pays à activer, contacts à former, premier événement à viser.
  2. Alerter le key account manager à 30, 60 puis 90 jours sans événement (requête 9).
  3. Lister les équipes du groupe pas encore actives.
- **Sortie** : plan de déploiement et alertes.
- **KPI** : jours entre signature et premier événement (cible moins de 60) ; équipes actives à 90 jours (cible au moins 3).
- **Garde-fous** : aucun email aux équipes du client sans validation du key account manager.
- **Mesure de l'effet** : délai moyen avant le premier événement, contrat par contrat.

## 6. Agent enrichissement et signaux d'achat

- **But** : savoir qui est le lead avant d'appeler, et repérer les entreprises prêtes à acheter avant qu'elles ne demandent.
- **Brief** : 1 (demandes traitées trop tard), dans `references/briefs/one-page-briefs.md`. Le test du brief est la condition de réussite de l'agent.
- **Fuite bouchée** : étape 3 (qualification).
- **Argent en jeu** : un lead bien qualifié est appelé en premier ; un signal détecté tôt devient une opportunité sans coût publicitaire.
- **Déclencheur** : nouveau lead (en appui de l'agent 1) ; surveillance hebdomadaire des comptes cibles et des groupes sous contrat.
- **Données lues** : `leads`, `groups`, `entities` ; sources externes autorisées via Clay (site de l'entreprise, offres d'emploi, annonces publiques).
- **Étapes** :
  1. Enrichir la fiche : effectif, secteur, pays, bureaux, poste et niveau du contact, persona (oui ou non).
  2. Détecter les signaux : recrutement massif, nouveau CFO, DRH ou directeur achats, nouveau bureau ou pays, levée de fonds, séminaire annoncé.
  3. Créer l'opportunité adaptée (« nouveau compte », « expansion équipe » ou « expansion pays ») avec le signal en justification.
- **Sortie** : fiches enrichies et opportunités justifiées.
- **KPI** : taux de qualification ; opportunités issues de signaux ; CAC par pays.
- **Garde-fous** : données professionnelles publiques uniquement ; un humain décide du contact ; budget d'enrichissement suivi (payé sur le budget marketing).
- **Mesure de l'effet** : conversion des opportunités issues de signaux, comparée aux autres.

## 7. Agent ouverture de pays et de filiales

- **But** : ouvrir les entités et pays des groupes déjà clients, puis de nouveaux comptes dans les pays prioritaires (États-Unis d'abord).
- **Brief** : 4 (rentabilité par pays inconnue), dans `references/briefs/one-page-briefs.md`. Le test du brief est la condition de réussite de l'agent.
- **Fuite bouchée** : étape 8 (extension pays sans responsable).
- **Argent en jeu** : environ 83 millions d'euros de budgets déjà sous contrat en Amérique du Nord, soit environ 12,5 millions d'euros de chiffre d'affaires si tout est capté.
- **Déclencheur** : chaque trimestre ; ou un signal (nouvelle filiale, nouveau bureau d'un client, organisateur qui change de pays).
- **Données lues** : `groups`, `entities` (actives ou à ouvrir), `framework_contracts.countries`, couverture prestataires par pays.
- **Étapes** :
  1. Lister les couples « groupe × pays » où le groupe a une entité non active.
  2. Estimer le potentiel annuel et trouver l'interlocuteur achats local.
  3. Préparer l'argumentaire et créer une opportunité « expansion pays ».
- **Sortie** : liste priorisée « groupe × pays » avec potentiel, contact et argumentaire.
- **KPI** : chiffre d'affaires par pays ; nouvelles entités par groupe.
- **Garde-fous** : estimations marquées « hypothèse » ; sources publiques uniquement pour la structure des groupes.
- **Mesure de l'effet** : entités ouvertes et chiffre d'affaires des pays ciblés, par trimestre.

## 8. Agent CAC par pays

- **But** : savoir chaque mois ce que coûte et rapporte un client dans chaque pays, pour décider où investir.
- **Brief** : 4 (rentabilité par pays inconnue), dans `references/briefs/one-page-briefs.md`. Le test du brief est la condition de réussite de l'agent.
- **Fuite bouchée** : aucune directement ; pilote le moteur 2.
- **Argent en jeu** : l'allocation des 70 millions de dollars de la Série B entre pays et canaux.
- **Déclencheur** : clôture mensuelle des coûts d'acquisition.
- **Données lues** : `acquisition_costs`, `events`, `groups`.
- **Étapes** : calculer CAC, revenu moyen, LTV ÷ CAC et mois de remboursement par pays (requête 6) ; signaler les pays hors cible ; commenter les écarts.
- **Sortie** : tableau mensuel par pays (exemple de travail aux États-Unis : CAC de 2 000 euros, 5 000 euros par an, remboursé en environ 5 mois).
- **KPI** : CAC, LTV ÷ CAC (cible au-dessus de 3), remboursement (cible moins de 12 mois).
- **Garde-fous** : mêmes conventions de pays que le CRM ; hypothèses signalées.
- **Mesure de l'effet** : décisions d'investissement prises sur la base du tableau.

## 9. Agent brief CEO du lundi

- **But** : répondre en 5 lignes à « que regardez-vous en premier le lundi ? ».
- **Brief** : tous (vue d'ensemble), dans `references/briefs/one-page-briefs.md`. Le test du brief est la condition de réussite de l'agent.
- **Déclencheur** : chaque lundi à 8 heures.
- **Données lues** : les vues du CRM (requêtes 1, 2, 3, 6, 7, 10, 11).
- **Sortie** : chiffre d'affaires cumulé et objectif, croissance par pays, NRR glissante, nouveaux comptes et CAC, vitesse de réponse aux leads,
  capture, contrats à renouveler, le groupe et le pays qui ont le plus bougé, et pourquoi.
- **KPI** : temps de préparation du comité de direction.
- **Garde-fous** : chaque chiffre cite sa source et sa date d'extraction ; montants en toutes lettres.

## 10. Agent réponse aux appels d'offres

- **But** : gagner plus d'appels d'offres grands comptes, et plus vite, y compris les renouvellements formels.
- **Brief** : 6 (renouvellements préparés trop tard), dans `references/briefs/one-page-briefs.md`. Le test du brief est la condition de réussite de l'agent.
- **Argent en jeu** : 150 000 euros à 1,5 million d'euros de chiffre d'affaires par an et par grand compte.
- **Déclencheur** : nouveau dossier d'appel d'offres ; contrat à 6 mois de son échéance.
- **Données lues** : cahier des charges, réponses passées, références autorisées, couverture pays et prestataires, chiffres validés du compte.
- **Sortie** : grille de conformité, premier jet de réponse, questions à poser à l'acheteur, estimation du budget annuel ; pour un renouvellement, bilan chiffré du contrat.
- **KPI** : taux de victoire ; temps passé par réponse ; taux de renouvellement.
- **Garde-fous** : uniquement des chiffres et références validés ; relecture commerciale et juridique.

## 11. Agent litiges et paiements prestataires

- **But** : réduire les frictions après réservation, qui font perdre des clients et des prestataires.
- **Brief** : 7 (paiements prestataires en retard), dans `references/briefs/one-page-briefs.md`. Le test du brief est la condition de réussite de l'agent.
- **Argent en jeu** : les prestataires apportent environ deux tiers du chiffre d'affaires.
- **Déclencheur** : modification d'un événement confirmé ; litige ouvert ; paiement prestataire en retard (requête 12).
- **Données lues** : `events`, `booking_lines`, `disputes`, `suppliers`, factures.
- **Sortie** : recalcul des montants de chaque côté, proposition de réponse, alerte finance.
- **KPI** : litiges pour 100 événements ; délai de paiement des prestataires.
- **Garde-fous** : aucune écriture comptable ni paiement sans validation de la finance.

## 12. Agent réclamations client 24 heures sur 24 (l'agent ops de mercredi)

- **But** : qu'aucun client ne reste sans réponse pendant son événement, même à 2 heures du matin, sans jamais engager d'argent seul.
- **Brief** : 8 (réclamations traitées trop tard), dans `references/briefs/one-page-briefs.md`. Le test du brief est la condition de réussite de l'agent.
- **Argent en jeu** : la réservation de l'année suivante ; un grand compte perdu vaut 150 000 euros à 1,5 million d'euros par an.
- **Déclencheur** : un message arrive (email, formulaire, chat), à toute heure.
- **Données lues** : `events` (événement en cours ou dans les 7 jours), `groups`, `contacts`, `support_tickets` (même sujet récent ?), planning d'astreinte.
- **Sortie** : réponse immédiate au client ; une ligne dans `support_tickets` (catégorie, gravité urgent, important ou normal) ; Slack et SMS à l'event manager d'astreinte si c'est urgent ;
  le KAM prévenu des problèmes de ses comptes ; une proposition dans `agent_actions` avec `requires_human_yes = true` dès qu'il y a de l'argent ou un engagement.
- **KPI** : résultat, satisfaction après résolution (`csat` sur 10, cible : au moins 8) ; levier, délai médian de première réponse et part sous 15 minutes (cible : 100 %) ;
  qualité, urgences escaladées en moins de 15 minutes (cible : 100 %, aucune promesse d'argent sans humain). Vue `v_support_kpi` de `livrables/supabase/11-reclamations-24-7.sql`, page « Support » du CRM.
- **Livré** : workflow `assets/n8n-reclamations-24-7.json`, base `livrables/supabase/11-reclamations-24-7.sql`, tests `livrables/supabase/tests-reclamations.sql`.
- **Garde-fous (où c'est écrit)** :
  - dans le **prompt** : liste des actions interdites sans oui humain (`livrables/prompts/agent-ops.md`) ;
  - dans un **nœud n8n** « Oui humain ? » : toute action de type remboursement, geste commercial, annulation ou engagement prestataire part en validation Slack ;
  - dans la **base** : `agent_actions.status` reste « à valider » tant qu'un humain n'a pas validé (`validated_by`).
- **Moteur** : Gemini ou Mistral dans n8n. Claude n'est que l'assistant du repo.
- **Responsable, coût, critère d'arrêt** : `livrables/registre-agents.md`.

