# Historique des changements

Une ligne par changement : date, auteur, fichier, ce qui a changé, et la source si c'est un chiffre.

## 11 décembre 2026 (12 h 30) : README complet (Maxim Duprat, avec Claude)

- README : les liens (CRM, présentation, Loom à ajouter), l'index de tous les livrables, une partie RGPD, une partie « Nos limites, dites franchement », et la trajectoire réaliste du pari.
- README : horizon du ×10 corrigé en 2027, comme dans `references/growth/pari.md` (décision du 10 décembre). `CONTEXT.md` était déjà juste.

## 11 décembre 2026 (11 h 40) : README complété pour la remise de 17 h (Maxim Duprat, avec Claude)

- README : ce qu'on a compris de Naboo, le pari pas à pas, le modèle de données (objets, règles du business, schéma), la visite guidée du CRM, comment on évalue les agents (mesures et dispositif de production), et combien ça coûte (prix des modèles relevés le 11 décembre, coût par requête et par mois, comment on a réduit le coût).
- Nouveaux chiffres mesurés dans `agent_test_runs` : latence moyenne de 7,4 et 10,4 secondes, 2 120 et 1 341 jetons par appel pour les agents 1 et 4. Les coûts des agents 2 et 3 sont des estimations, marquées comme telles.

## 11 décembre 2026 (11 h 00) : retour des personnages d'origine sur les îles (Maxim Duprat, avec Claude)

- `crm/src/app/(crm)/iles/` : retour à l'illustration d'origine (`iles-agents.jpg`) avec ses quatre personnages peints à leur bureau, et à l'animation d'avant (bulles, points d'activité, flux de données). Les personnages animés en SVG, le fond sans personnages et le sélecteur « Aperçu » sont retirés (annulation du commit `a91ee51`).

## 11 décembre 2026 (10 h 30) : les îles des agents prennent vie (Maxim Duprat, avec Claude)

- `crm/public/iles-agents-vide.jpg` : l'illustration des îles sans ses quatre personnages (effacés, puis le dessus des bureaux reconstruit avec le bois du même bureau).
- `crm/src/app/(crm)/iles/habitants.tsx` : un personnage animé par agent, qui suit son état réel. Au travail : au bureau, à fond. Attend ton oui : debout, il fait signe. En veille : il se promène et s'occupe sur son île. Clic sur un personnage : il saute, dit ce qu'il fait ou un chiffre du jour, et sa fiche s'ouvre.
- `crm/src/app/(crm)/iles/iles.tsx` : nouveau fond, queues des bulles qui suivent les personnages, sélecteur « Aperçu » (réel, tous au travail, tous en pause) pour les démos.
- Aucun chiffre ni aucune hypothèse modifiés.

## 11 décembre 2026 (9 h 30) : nouvelle carte des pays (Maxim Duprat, avec Claude)

- `crm/src/lib/carte-monde.ts` : fond de carte régénéré en Natural Earth 1:50m (frontières plus précises), avec méridiens et parallèles, et pour chaque pays le centre et le cadre de sa métropole. Script : `crm/scripts/carte-monde.mjs`.
- `crm/src/components/carte-pays.tsx` et `carte-pays-client.tsx` : la carte quitte `graphiques.tsx`. Plus de noir : vert pour le contrat (plus foncé quand le pays rapporte plus), taupe en pointillés pour la négociation, sable hachuré pour « à ouvrir ». Zoom par région (pays suivis, Europe, Amérique du Nord, monde), étiquettes directes avec le chiffre d'affaires, nombre de leads sans réponse par pays, fiche au survol, légende avec les comptes par état. Le fond est rendu côté serveur.
- Aucun chiffre ni aucune hypothèse modifiés.

## 11 décembre 2026 (10 h 22) : l'agent 4 au nom de Maxim (Maxim Duprat, avec Claude)

- Présentation, îles du CRM, README, CONTEXT, EVALUATION, fiches et prompts : l'agent 4 est présenté par Maxim, qui l'a construit. César n'apparaît plus.

## 11 décembre 2026 (9 h 50) : les livrables aux noms du cours (Maxim Duprat, avec Claude)

- À la racine : `CONTEXT.md` (le pari, la question du CRM, la métrique), `EVALUATION.md` (le résultat de chaque agent), `sheet-breaks.md` (les six cassures du Google Sheet et ce que fait Supabase, écrit après coup), `queries/README.md` (les requêtes enregistrées). Rien de nouveau n'est inventé : tout vient du repo et de la base.
- Présentation : le résultat mesuré de chaque agent sous sa question, et celui du scoring (105 leads notés, 15 tests sur 15). Le cours demande « vos agents, leurs chiffres ».

## 11 décembre 2026 (0 h 20) : /présentation avec l'accent (Maxim Duprat, avec Claude)

- `crm/next.config.ts` : l'adresse `/présentation` (avec l'accent) redirige vers `/presentation`.

## 11 décembre 2026 (0 h 10) : la présentation à l'adresse /presentation (Maxim Duprat, avec Claude)

- `crm/src/app/pitch` devient `crm/src/app/presentation`, et `crm/public/pitch` devient `crm/public/presentation`. La présentation s'ouvre à l'adresse du site suivie de `/presentation`, sans connexion ; aucun lien du CRM n'y mène.

## 11 décembre 2026 (0 h 00) : question de la slide 1 raccourcie (Maxim Duprat, avec Claude)

- `crm/src/app/pitch/` : slide 1, « Comment étendre Naboo dans le monde pour multiplier son chiffre d'affaires par 10, grâce à une stratégie commerciale automatisée ? ».

## 10 décembre 2026 (23 h 55) : nouvelle question sur la slide 1 (Maxim Duprat, avec Claude)

- `crm/src/app/pitch/` : slide 1, « Comment étendre Naboo dans le monde et gagner des clients, pour multiplier son chiffre d'affaires par 10 ? ».

## 10 décembre 2026 (23 h 50) : l'hypothèse posée en question (Maxim Duprat, avec Claude)

- `crm/src/app/pitch/` : slide 1, « Comment faire ×10 en signant 405 grands groupes, quand le chiffre d'affaires fuit à quatre endroits ? ».

## 10 décembre 2026 (23 h 40) : l'hypothèse sur la slide 1 (Maxim Duprat, avec Claude)

- `crm/src/app/pitch/` : une phrase courte sous les prénoms : « ×10 en signant 405 grands groupes, mais le chiffre d'affaires fuit à quatre endroits ».

## 10 décembre 2026 (23 h 30) : slide 1 à trois mots clés (Maxim Duprat, avec Claude)

- `crm/src/app/pitch/` : la slide 1 ne montre que « Projet Naboo », les quatre prénoms et trois mots clés : notre pari, notre métrique, ce qu'on a construit. Pas de bas de page sur cette slide. Le détail reste dans le script (touche N).

## 10 décembre 2026 (23 h 20) : slide d'introduction réduite aux chiffres clés (Maxim Duprat, avec Claude)

- `crm/src/app/pitch/` : la slide 1 ne garde que le titre, l'équipe, trois chiffres clés (15 %, de 17 à 170 millions d'euros, 405 groupes) et les quatre fuites, une par agent. Le détail reste dans le script (touche N).

## 10 décembre 2026 (23 h 10) : slide d'introduction reprise du README (Maxim Duprat, avec Claude)

- `crm/src/app/pitch/` : la slide 1 suit le début du README : titre, équipe, Naboo et ses 15 %, le pari de 17 à 170 millions d'euros avec les 405 groupes, ce qu'on a construit, la métrique et ses quatre fuites, une par agent. Script de la slide aligné.

## 10 décembre 2026 (22 h 55) : pitch de 6 minutes en 7 slides (Maxim Duprat, avec Claude)

- `crm/src/app/pitch/` : le deck passe à 7 slides : introduction (Naboo, 15 %, ×10 en 2027, 405 groupes, le problème), une slide par agent avec sa capture n8n, le scoring, la démo. Script d'environ 3 minutes, plus la démo.

## 10 décembre 2026 (22 h 40) : captures des workflows dans les slides (Maxim Duprat, avec Claude)

- `crm/public/pitch/` : les captures de n8n des agents 1, 2, 3 et 4 et du scoring remplacent les schémas.
- Slides : l'agent 2 a deux workflows (récupérer et répondre, puis noter les leads), suivis du barème. 16 slides. Mise en page adaptée à la forme de chaque capture ; touche Z pour voir le workflow en grand.
- `agents/workflows/scoring-des-leads.json` : export du workflow de scoring. Son code est identique à `agents/scoring/scoring-leads.js` (15 tests).

## 10 décembre 2026 (22 h 10) : slides du pitch en Next.js, ×10 en 2027 (Maxim Duprat, avec Claude)

- `crm/src/app/pitch/` : le deck de vendredi dans le CRM, à l'adresse `/pitch`. 15 slides 16:9, flèches pour avancer, N pour le script, S pour les sources, F pour le plein écran, Ctrl+P pour le PDF (une slide par page). Tout le texte est dans `contenu.ts`. Polices Archivo et Hanken Grotesk en fichiers locaux (licence OFL).
- `crm/public/pitch/agent-1.svg` à `agent-4.svg` : schémas des workflows, à remplacer par les captures de n8n.
- `/pitch` est lisible sans connexion (aucune donnée du CRM). `next.config.ts` : plus de pastille de développement à l'écran.
- `SKILL.md` et `references/growth/pari.md` : l'horizon du ×10 passe de « vers 2028 » à **2027** (décision du groupe). Ligne ajoutée dans `references/course/decisions.md`.

## 10 décembre 2026 (21 h 40) : le CRM garde les îles, sans le studio (Maxim Duprat, avec Claude)

- Navigation : l'onglet « Studio des agents » est retiré. Ses adresses (`/agents`, `/agents/…`) mènent aux îles ; le code du studio reste dans `crm/src/app/(crm)/agents`.
- Îles des agents : les quatre agents s'affichent « Actif ». Un clic sur une île ouvre la fiche de l'agent : ce qu'il fait en ce moment, trois chiffres du jour lus dans la base, sa mission, son déclencheur, ce qu'il lit, ce qu'il produit, son moteur et ses tests.
- Le fil d'activité réunit le journal `agent_actions`, les premières réponses de l'agent 2 (`leads`) et les réclamations traitées par l'agent 3 (`support_tickets`).
- Accueil, fiche compte et propositions : les liens vers le studio mènent à l'île de l'agent.

## 10 décembre 2026 (20 h 50) : essai des quatre agents sur des données fictives (Maxim Duprat, avec Claude)

- `tests/essai-agents/` : essai relançable (`node tests/essai-agents/essai.mjs`) sur les 100 leads fictifs du CSV, 8 réclamations, 2 groupes sous contrat et une note de rendez-vous. Résultats dans le README du dossier.
- Agent 2 (`corriger_agent2.py`, workflow régénéré) : plus d'alerte au commercial pour un P3 ou un P4 ; même règle d'email valide que le scoring (les emails avec accent sont écartés). Tests : 14 sur 14.

## 10 décembre 2026 (20 h 30) : les quatre agents sont terminés (Maxim Duprat, avec Claude)

- Fusion de la branche `fix-gemini-parts` (agent 3 : réponse de Gemini recollée, entrée ci-dessous).
- `agents/workflows/agent-2-conquete-Naboo.json` (travail de Corentin), corrigé par `agents/scripts/corriger_agent2.py` : nœud manquant « Filtrer les leads entrants » ajouté (le nœud « Préparer les emails » plantait) ; seuls les leads entrants récents avec un email sont traités ; accusé de réception vers l'adresse de test tant que `MODE_TEST` vaut `true` ; colonnes `nb_employee` et `type` lues ; cas 9 (alerte au manager) et cas 10 (email personnel) construits ; journal `agent_actions` sur les trois branches.
- `agents/scripts/agent2-conquete.test.mjs` : 12 tests qui exécutent les nœuds de code du workflow. Résultat : 12 sur 12. Cas couverts dans le code : 9 sur 10 (pas le cas 2). Résultat dans n8n : à mesurer.
- Contrôle statique des quatre workflows : chaque nœud cité existe, aucune clé API, les workflows 1, 3 et 4 se régénèrent à l'identique depuis le code testé. Tests : 105 sur 105 (Node), garde-fous de l'agent 3 à 10 sur 10, routeur à 10 sur 10.
- `README.md`, `docs/registre-agents.md`, `docs/reponses-jeudi.md`, `agents/agent-2-conquete-internationale.md`, `agents/agent-3-reclamations.md`, `agents/workflows/README.md` : les quatre agents sont marqués terminés, avec leur vrai niveau de preuve.
- Île des agents (`crm/src/app/(crm)/iles/page.tsx`) : les agents 2 et 3, livrés dans n8n hors studio, s'affichent « en veille » avec « workflow livré » au lieu de « en construction ». Le studio garde ses vrais statuts.

## 10 décembre 2026 (19 h 50) : agent 3, réponse de Gemini lue en entier (Alexandre, avec Claude)

- `agents/scripts/gen_n8n_reclamations.py` et les deux workflows `n8n-reclamations-24-7*.json` : le nœud « Oui humain ? » recolle tous les morceaux (`parts`) de la réponse de Gemini, sans les pensées, et enlève un éventuel bloc ```json. Avant, seul le premier morceau était lu : les modèles récents coupent la réponse, la lecture échouait et l'agent envoyait toujours la réponse de secours.
- Nœud Gemini : modèle `gemini-flash-lite-latest` (moins de surcharges 503) et 3 essais espacés de 2 secondes.

## 10 décembre 2026 (19 h 40) : îles des agents toujours vivantes et interactives (Maxim Duprat, avec Claude)

- Les données circulent en permanence entre chaque île et la tour (plus vite quand l'agent agit ou attend une décision) ; la balise de la tour pulse.
- Chaque personnage montre une activité : il tape quand l'agent est publié, un engrenage tourne quand il est en construction, un losange violet compte les décisions qui t'attendent.
- Survol d'une île : une carte avec l'état, les tests et la dernière action. Clic : un halo sur l'île et la fiche de l'agent sous la scène (version, tests, dernière action, à valider, liens vers le studio et le journal).

## 10 décembre 2026 (19 h 45) : les îles des agents reprennent l'illustration choisie (Maxim Duprat, avec Claude)

- `crm/public/iles-agents.jpg` : l'illustration des quatre îles et de la tour de contrôle, nettoyée de ses textes.
- `/iles` : calque SVG aux mêmes coordonnées : bulles d'état, noms et responsables, impulsions de données vers la tour, activité des personnages, îles cliquables. Tout vient du journal des agents.

## 10 décembre 2026 (20 h) : le CRM en bureau de verre, onglets essentiels, îles des agents (Maxim Duprat, avec Claude)

- Fond : un lieu de séminaire au bord d'un lac de montagne, au crépuscule, dessiné en code (`crm/public/fond-naboo.svg`).
- Verre fumé sur toute l'interface (`.verre` dans `globals.css`) : jetons passés en sombre, même sens ; surface pleine pour ce qui flotte ou colle.
- Navigation réduite aux onglets essentiels : Accueil, Prospection, Pipeline, Relances, Comptes, Pays ; Îles des agents, Studio des agents ; le reste dans « Plus ».
- Accueil : quatre chiffres, le pipeline par étape (brut, pondéré, signé) et les leads par priorité, avec survol (`src/components/graphiques.tsx`).
- Nouvel onglet `/iles` : une île en 2,5D par agent, avec son personnage, animé selon le journal `agent_actions` en temps réel.
- Police servie par `@fontsource/schibsted-grotesk` : le build ne dépend plus de Google Fonts.
- `crm/DESIGN.md` réécrit pour cette direction.
## 10 décembre 2026 (19 h 30) : README aligné sur l'agent 2 de Corentin (Maxim Duprat, avec Claude)

- `README.md` : tableau des agents (métriques, tests, état) et section de l'agent 2 repris du workflow construit (`agents/workflows/agent-2-conquete-Naboo.json`) : moteur Claude, rotation des cibles, canal `#conquete`, et ce qui n'est pas encore construit ou reste à corriger.
- `docs/reponses-jeudi.md` : l'agent 2 est dans le repo, sans résultats sur ses 10 cas.

## 10 décembre 2026 (soir) : le workflow de l'agent 2 dans le dépôt (Corentin, avec Claude)

- `agents/workflows/agent-2-conquete-Naboo.json` : le workflow construit dans n8n. Veille quotidienne par Google News et Claude, réponse aux leads entrants toutes les 10 minutes.
- `agents/agent-2-conquete-internationale.md` : parties 3 à 8 réécrites d'après le workflow (structure, nœuds, prompts, garde-fous, couverture des 10 cas, ce qui reste à faire). Les 10 cas de test ne changent pas.
- Nouveaux : `agents/prompts/agent-conquete-v1.md` (les prompts des nœuds), `agents/workflows/agent-2-conquete.svg` (le schéma).
- `agents/scripts/dessiner_workflow.py` : dessine aussi les nœuds IA de n8n et le lancement à la main ; la légende dit « Modèle IA ».
- `README.md`, `agents/README.md`, `agents/workflows/README.md`, `agents/fiches-une-page.md`, `docs/README.md`, `docs/registre-agents.md` : l'agent 2 tel qu'il est construit.
- `README.md` : Claude ajouté comme moteur de l'agent 2 (présentation, schéma général, section de l'agent 2, credentials Anthropic).
- À trancher : le workflow utilise Claude, alors que la règle du dépôt (`CLAUDE.md`) dit Gemini ou Mistral. À corriger avant la mise en service : un nœud cité mais absent, le filtre des leads entrants, les colonnes `nb_employee` et `type` de `companies`.
- Aucun chiffre ni hypothèse modifié.

## 10 décembre 2026 (20 h) : rangement du dépôt (Maxim Duprat, avec Claude)

- Nouveaux dossiers : `crm/` (front-end seul), `supabase/` (migrations, scripts 01 à 13, requêtes des agents, tests SQL, import des leads), `agents/` (fiches, code testé, prompts, workflows n8n, scripts de génération), `tests/` (contrôles du repo et jeux de test écrits), `docs/` (livrables écrits de vendredi). `livrables/` et `tools/` disparaissent. `schema.sql` reste à la racine.
- Supprimés : les prompts Cursor déjà utilisés (`cursor-*.md`), `noeuds-supabase.md` de la racine et `prompt-workflow.md`.
- `tests/check_skill.py` : contrôle des liens sur les nouveaux dossiers ; la recherche de clés API ne lit plus que les fichiers du dépôt (ni `node_modules`, ni `.env.local`).
- Aucun chiffre ni hypothèse modifié.

## 10 décembre 2026 (19 h 15) : README recentré, César responsable de l'agent 4 (Maxim Duprat, avec Claude)

- `README.md` : dans l'ordre, nos rôles, le contexte du projet, le scoring des leads, les quatre agents ; puis la partie pour lancer le projet. Retiré : la liste des attendus du cours et ce qui reste à faire.
- Responsable de l'agent 4 : César (README, registre, fiches, prompt publié, guide n8n).

## 10 décembre 2026 (19 h) : README, une section par agent (Maxim Duprat, avec Claude)

- `README.md` : pour chacun des quatre agents, un nom en quelques mots, le problème, le responsable, les bénéficiaires, les métriques, les déclencheurs, le oui humain, les garde-fous, la preuve à 3 mois, le coût, le critère d'arrêt, les données d'entrée lues dans Supabase (tables et colonnes) et le workflow (schéma Mermaid et étapes).
- `docs/workflows/` : les workflows n8n des agents 1 et 4, dessinés nœud par nœud depuis leur export par `tools/dessiner_workflow.py`. Les captures des agents 2 et 3 sont à ajouter.

## 10 décembre 2026 (18 h 30) : schema.sql = le schéma réel de Supabase (Maxim Duprat, avec Claude)

- `schema.sql` (racine) : extrait du catalogue de la base Supabase : 17 tables, 17 vues, 29 fonctions, 8 déclencheurs, RLS et 45 policies. Rejoué sans erreur sur un Postgres 16 vide (avec des bouchons pour le schéma `auth`).
- Le modèle de départ du skill reste dans `.claude/skills/naboo/assets/schema.sql`, toujours testé par `tools/run_sql_tests.py`.
- `tools/check_skill.py` : le contrôle vérifie que `schema.sql` contient les tables du CRM, du scoring, de l'agent 3, du studio et la sécurité, au lieu d'exiger une copie du modèle. Décision notée dans `references/course/decisions.md`.

## 10 décembre 2026 (18 h) : agents 1 et 4 testés, publiés et en service (Maxim Duprat, avec Claude)

- Modèle des agents 1 et 4 : `gemini-3.5-flash-lite` (quota de `gemini-3.8-flash` épuisé), ajouté à `modeles_autorises`.
- Agent 1 : la vérification accepte le nombre d'éléments d'une liste de la fiche (« 2 pays sans événement ») : `activation-contrats.js`, nouveau test (35 sur 35), workflow n8n régénéré (`crm/n8n/agent-activation-des-contrats.json`).
- Tests sur les 10 cas, tous gardés dans `agent_test_runs` : agent 1 : 6, puis 8, puis 10 sur 10 ; agent 4 : 6, puis 9 sur 10. Les attentes des tests n'ont pas changé.
- Prompts corrigés et versions 1 publiées dans le studio : `livrables/prompts/agent-activation-v1.md`, `livrables/prompts/agent-compte-rendu-v1.md`.
- Déclencheurs de production actifs dans n8n : agent 1 (toutes les 15 minutes, filtré par l'horloge), agent 4 (formulaire de notes, rappel quotidien des deals qui dorment).
- `livrables/reponses-jeudi.md`, `livrables/fiche-evaluation.md`, `livrables/registre-agents.md` : vrais résultats, latence, jetons, coût (tarif de `gemini-3.5-flash-lite` : 0,30 dollar le million de jetons en entrée, 2,50 dollars en sortie, ai.google.dev, consulté le 10 décembre) ; responsables des agents 2 et 3.
- `README.md` : réécrit autour des attendus de vendredi 9 h, de l'état de chaque livrable, des quatre agents et de ce qui manque.

## 10 décembre 2026 (17 h) : agents 1 et 4 reliés aux écrans du CRM

- Accueil : panneau « Agents » (propositions à valider, capture des budgets, deals qui dorment), mis à jour en temps réel.
- Fiche compte : panneau « Agents sur ce compte » (capture et LTV du groupe, propositions de l'agent 1 ; deals qui dorment et comptes rendus de l'agent 4), avec la requête de chaque bloc.
- Pipeline : les deals qui n'avancent plus renvoient vers l'agent compte rendu.
- Navigation : compteur des propositions des agents à valider.
- Base : vue `v_activation_par_groupe` (migration `crm/supabase/migrations/20261210160000_activation_par_groupe.sql`, appliquée et vérifiée : 3,5 % de capture pour Alphabet, comme la vue de l'agent 1).
- n8n : délai de 90 secondes sur les nœuds Gemini (générateur et workflows publiés), credentials renommés comme le générateur les attend.

## 9 décembre 2026 (15 h 20) : nœud Supabase à la place du nœud Postgres dans n8n

- Décision du groupe : les workflows des agents 1 et 4 utilisent le nœud « Supabase ».
- `livrables/supabase/13-vues-n8n.sql` (à appliquer après le 12) : trois vues pour les lectures que le nœud Supabase ne sait pas faire (jointures, agrégats) : `v_agent1_groupes_sous_contrat`, `v_agent4_contexte_compte`, `v_agent4_deals_ouverts`. Testées sur la copie locale ; accès anonyme refusé.
- `livrables/n8n/noeuds-supabase.md` : la correspondance nœud par nœud, le credential et le message à envoyer à Cursor.

## 9 décembre 2026 (14 h) : prompt Cursor des agents 1 et 4 et du studio des agents

- `livrables/prompts/cursor-agents-1-4-studio.md` : Cursor construit les agents 1 (activation des contrats) et 4 (compte rendu), et un studio dans le CRM pour modifier l'intérieur de chaque agent (modèle, prompt, connaissances, outils, garde-fous, déclencheurs), l'essayer, le tester sur ses 10 cas, le publier en versions et suivre ses 3 KPIs.
  - Le moteur reste n8n avec Gemini : la configuration vit dans Supabase, versionnée, et n8n lit la version publiée à chaque exécution.
  - Publication bloquée sous 9 tests réussis sur 10, ou si un cas critique échoue.
- Owner des agents 1 et 4 : Maxim Duprat (fiches complètes, fiches d'une page, registre).

## 9 décembre 2026 (12 h 45) : une page par agent et par workflow

- `livrables/agents/fiches-une-page.md` : au format de l'encadrant, pour les quatre agents et le workflow de scoring.
  - Les quatre points : le problème, l'agent et sa métrique, les données (CRM et externe), comment on sait que ça marche dans 3 à 4 mois et ce qu'on aura généré.
  - En plus : l'owner, les bénéficiaires, et la requête du dashboard (testée sur notre base).
- Owners à remplir par le groupe.

## 9 décembre 2026 (12 h 30) : kit de construction de l'agent 1

- `livrables/n8n/agent-activation/` : le code de l'agent 1 (`activation-contrats.js`).
  - Ce qu'il fait : calcul de la fiche du groupe, filtre « rien à faire », prompt avec exemple, requête Gemini à enums, vérification de la sortie, journal et évaluation.
  - Avec lui : 25 tests, les 10 cas de test au format SQL, la requête de lecture testée sur notre schéma, le guide n8n nœud par nœud, le playbook et le prompt pour le Claude du responsable.
- La fiche de l'agent 1 reprend le prompt du code (source unique).
- Kit zip envoyé au collègue responsable de l'agent 1.

## 9 décembre 2026 (12 h) : démonstration des agents 1 et 2

- Le groupe se concentre d'abord sur les agents business 1 (activation des contrats) et 2 (conquête internationale).
- `livrables/prompts/cursor-agents-impact.md` : prompt Cursor pour générer une année 2026 fictive et réaliste, calée sur les ordres de grandeur du skill.
  Le calage : environ 35 millions d'euros de chiffre d'affaires, 120 groupes sous contrat, 346 millions d'euros de budgets, 35 % de capture, CAC de 2 000 euros aux États-Unis.
  Le prompt simule aussi un pilote des agents à partir du 1er septembre 2026 (groupes traités et témoins) et construit la page « Impact des agents » du CRM.
- Fiche de l'agent 1 : ajout de la LTV « au rythme de la période », pour mesurer le pilote.

## 9 décembre 2026 (11 h 30) : les quatre agents

- `livrables/agents/` : fiches complètes de quatre agents (un par personne), à discuter en groupe :
  - 1, activation des contrats (business) : LTV, taux de capture, actions acceptées ;
  - 2, conquête internationale (business, contient l'agent revenue du cours) : CAC, conversion lead → rendez-vous, leads P1 ou P2 ;
  - 3, réclamations 24 heures sur 24 (support, agent ops du cours) : satisfaction, délai de première réponse, urgences escaladées ;
  - 4, compte rendu et mise à jour du CRM (support) : deals dormants, prochaine action, comptes rendus validés.
  Chaque fiche contient les trois KPIs, leurs requêtes SQL testées, la structure, le workflow n8n, le prompt complet avec un schéma à enums, les garde-fous et 10 cas de test.
- `livrables/supabase/12-tables-agents.sql` : proposition de tables `agent_actions`, `support_tickets`, `couts_acquisition`. Testée en local, pas encore appliquée.
- `livrables/registre-agents.md` mis à jour avec les quatre agents.

## 8 décembre 2026 (17 h 15) : kit pour construire le workflow n8n

- `livrables/n8n/prompt-workflow.md` : le prompt à donner à un assistant IA, avec le kit en pièce jointe, pour écrire le workflow n8n importable.
- Kit zip envoyé au collègue chargé du workflow : guide, code et tests, barème (README et `scoring_rules` en CSV), leads d'exemple, fichiers de la base.

## 8 décembre 2026 (17 h) : le scoring passe à n8n

- Décision du groupe : le workflow n8n (Gemini) note les leads ; la base ne calcule plus, elle trie.
- `livrables/supabase/11-scoring-par-n8n.sql`, appliqué. Changements :
  - triggers, fonctions et tâche pg_cron de scoring retirés ;
  - 25 colonnes calculées supprimées (dont `fit_score` et `intent_score`) ; restent `lead_score`, `priority` et `score_reason` ;
  - notes vidées ;
  - remise à zéro de la note quand une donnée qui compte change ;
  - vues `v_leads_tries` et `v_leads_chauds` triées par priorité puis par note décroissante ;
  - Éli Marchand marqué « doublon de 54 » dans `data_issues`.
- `livrables/n8n/scoring-leads.js` : le calcul du workflow (Gemini classe, le code compte), 15 tests. Simulé sur les 105 leads : même répartition que l'ancien calcul (48 P1, 19 P2, 29 P3, 9 P4).
- `livrables/n8n/README.md` : le guide pour construire le workflow, nœud par nœud.
- `tests-scoring.sql` réécrit (7 tests). README, `scoring-leads.md` et les deux prompts Cursor mis à jour.
## 9 décembre 2026 (15 h 45) : agent 3 branché par l'API Supabase (Alexandre, avec Claude)

- `livrables/supabase/12-reclamations-api-n8n.sql` : 11 fonctions pour n8n (contexte client, enregistrer la réclamation, escalade, KAM, action à valider, filets, note), appelables seulement avec la clé secrète. Testées sur Postgres 16.
- `.claude/skills/naboo/assets/n8n-reclamations-24-7-api.json` : le même workflow, nœuds Postgres remplacés par des appels HTTP (en-tête `apikey`). Généré par `tools/gen_n8n_reclamations_api.py` (option `--demo` pour une version prête à importer).

## 9 décembre 2026 : agent 3, réclamations 24 heures sur 24 (Alexandre, avec Claude)

- `livrables/supabase/11-reclamations-24-7.sql` (à appliquer) : tables `support_tickets`, `astreinte`, `agent_actions` ; gravité et répétition calculées par la base ;
  contrainte « aucun argent sans humain » ; vues des 3 KPI (`v_support_kpi`, `v_support_tickets`, `v_support_a_traiter`) ; RLS et temps réel ; 14 réclamations d'exemple.
- `livrables/supabase/tests-reclamations.sql` : 10 tests, réussis sur Postgres 16.
- `.claude/skills/naboo/assets/n8n-reclamations-24-7.json` : workflow n8n (email et formulaire, Gemini, Slack et SMS d'astreinte, KAM, oui humain, filets toutes les 5 minutes, note de satisfaction). Généré par `tools/gen_n8n_reclamations.py`.
- Gravité renommée **urgent, important, normal** (avant : urgent, normal, faible) dans `ops_guard.py`, `test-reclamations.json`, `schema.sql`, `seed_data.py` et le jeu de test. Colonne `csat` ajoutée à `support_tickets` dans `schema.sql`.
- `ops_guard.py` : KAM à prévenir et blocage des réponses qui promettent de l'argent (10 réponses de test). `tools/check_skill.py` compare Python et le nœud n8n « Oui humain ? ».
- `livrables/prompts/agent-ops.md` : version 2. Registre des agents, README Supabase et fiche 12 mis à jour.
- CRM : page « Support » (4 indicateurs, argent à valider, astreinte du moment, réclamations ouvertes) ; types `database.types.ts` complétés à la main (à régénérer après application du SQL).

## 8 décembre 2026 (16 h 45) : le scoring retenu, vérifié et automatique

- Le groupe retient ce système de scoring.
- `livrables/supabase/tests-scoring.sql` : 12 tests (barème identique au README, P1, comité d'achat, rescoring des voisins, engagement, doublon, piège, email personnel, nurture, pays non couvert, fraîcheur, cohérence des P1). Réussis en local et dans Supabase.
- `livrables/supabase/10-tri-automatique.sql`, appliqué : pg_cron recalcule tous les leads chaque heure à la cinquième minute.
- `README.md` : secteur « mobilité » ajouté ; nouvelles parties « Le tri se fait tout seul », « Ce que chaque fiche donne au commercial », « Vérifier que la base applique exactement ce barème ».
- `livrables/prompts/cursor-scoring-leads.md` : prompt Cursor pour brancher le scoring dans le CRM (ajout et import de leads scorés à l'entrée, liste triée en temps réel, explications identiques au README, page Barème).

## 8 décembre 2026 (16 h 15) : le scoring expliqué dans le README

- `README.md` : nouvelle section « Le scoring des leads ». Chaque critère du fit et de l'intent, avec ses points, la raison du critère et la raison du nombre de points ; les quatre cases, le seuil de 60 et les garde-fous.

## 8 décembre 2026 (15 h 45) : scoring détaillé au maximum

- `livrables/supabase/09-scoring-detaille.sql`, appliqué dans Supabase. Fit sur cinq critères (poste 35, taille 25, ICP 15, secteur 10,
  multinational 15) et intent sur quatre (source 50, fraîcheur 25, comité d'achat 15, engagement 10).
- 13 champs ajoutés : secteur (déduit du nom, à confirmer), compte connu, détail JSON, fiabilité, ce qui manque pour passer P1, comité d'achat,
  valeur potentielle (hypothèses du skill : modèle « Apple » et pari ×10), accroche, questions de qualification, séquence de nurture.
- Classement par région et statut d'échéance dans `v_leads_chauds`.
- Renommages faits par le groupe dans le Table Editor, gardés : `sales_angle` devenu `description_leads`, `next_action_due` devenu `next_action_`,
  `scored_at` supprimée. Le calcul a été adapté (avant la correction, toute écriture sur un lead échouait).
- Résultat : 48 P1 (29 aux États-Unis, 19 en France), 19 P2, 29 P3, 9 P4.
- `livrables/scoring-leads.md` et le prompt Cursor v2 mis à jour.

## 8 décembre 2026 (15 h) : une seule table de leads et le système de scoring

- `livrables/supabase/08-table-leads-unique.sql`, appliqué dans Supabase : les 16 leads écartés reviennent dans `leads` ;
  `lead_scores` et `leads_rejetes` sont supprimées après contrôle (aucune ligne perdue). 16 champs ajoutés : scores, priorité,
  raison du score, rôle, qualité de la donnée, doublon, canal, prochaine action et échéance, angle d'approche.
- Garde-fous : email personnel = fit plafonné à 40 ; doublon = P4 (Éli Marchand, doublon d'Élise Marchand) ; pays non couvert par Naboo = moins 20.
- Résultat : 105 leads, 50 P1 (30 aux États-Unis, 20 en France), 21 P2, 27 P3, 7 P4.
- `livrables/scoring-leads.md` : le système de scoring complet (barème, garde-fous, quatre cases, exemples, version LLM pour n8n).
- Prompt Cursor v2 mis à jour pour la table unique.

## 8 décembre 2026 (16 h) : scoring des leads et prompt Cursor v2

- `livrables/supabase/07-scoring-leads.sql`, appliqué dans Supabase : scoring fit × intent (cours de mardi), règles de points dans `scoring_rules`,
  résultat dans `lead_scores`, routage par région, vue `v_leads_chauds`. 46 leads P1 (30 aux États-Unis, 16 en France), 20 P2, 19 P3, 4 P4.
- « Qui j'appelle cette semaine » ne remonte plus que les leads P1 sans réponse (au lieu des 83 leads importés).
- Suppression des policies « tout utilisateur connecté » créées par Cursor : seul `team_members` donne accès.
- `livrables/prompts/cursor-crm-naboo-v2.md` : palette de Naboo, page Objectif 2027 (×10), carte des pays à ouvrir, salle de tri des leads en temps réel.
- Écart à trancher : le groupe vise le ×10 en 2027 ; `pari.md` le place vers 2028 (1 milliard de dollars de volume en 2027 donne environ ×7,5).

## 8 décembre 2026 (14 h 15) : sécurité et temps réel

- Table `team_members` et fonction `is_team_member()` : seuls les emails de l'équipe lisent et écrivent ; la clé publique ne lit rien ; aucune suppression depuis l'application.
- Temps réel : companies, contacts, deals, activities, leads et events publiés dans `supabase_realtime`, avec les anciennes valeurs (replica identity full).
- À trancher : 3 policies par table créées par ailleurs (`*_authenticated`, « tout utilisateur connecté ») annulent la restriction à l'équipe.

## 8 décembre 2026 (14 h) : tri des leads

- 16 leads déplacés de `leads` vers `leads_rejetes`, avec la raison : 5 emails inutilisables, 10 emails personnels (identité non vérifiable), 1 doublon probable (Éli Marchand).
- 83 leads importés gardés : 63 propres, 15 hors persona et 5 sans source, toujours signalés dans `data_issues`.
- Rien n'est effacé : un lead rejeté peut être remis dans `leads`.

## 8 décembre 2026 (13 h 30) : import des leads

- Fichier `Naboo-leads.csv` (100 lignes) : 1 doublon exact retiré, 99 leads importés dans Supabase.
- 8 colonnes ajoutées à `leads` pour ne rien perdre : `first_name`, `last_name`, `phone`, `job_title`, `stock_index`, `subsidiary_country`, `employees`, `data_issues`.
- Qualité : 62 leads propres ; 37 signalés dans `data_issues` (15 hors persona, 10 emails personnels, 5 sources manquantes, 5 emails mal formés, 2 doublons probables). Rien n'est corrigé au hasard.

## 8 décembre 2026 (midi) : le CRM du groupe dans Supabase

- Modèle V2 décidé par le groupe : companies (noms de colonnes du groupe : id, nom, pays, secteur, statut, filiale, owner_id, siret_ein, nb_employee, type),
  contacts, deals, activities, puis leads et events (notre objet métier, chiffre d'affaires = 15 % du montant réservé).
- Pari reformulé par le groupe : ×10 en 2027, avec des contrats multinationaux signés au niveau du groupe (à reporter dans `references/growth/pari.md` une fois validé).
- `livrables/supabase/` : tables, exemples (clients réels cités par la presse, personnes et montants fictifs), vues « Qui j'appelle cette semaine »
  et « Combien on signe d'ici le 31 décembre » (338 000 euros pondérés avec les exemples). Appliqué au projet Supabase du groupe.
- Google Sheet `CRM_naboo` : 6 onglets avec les mêmes en-têtes. Board Miro : modèle V1 et V2.

## 8 décembre 2026

Source : récap du jour 1 et slides du jour 1 (sources 40 et 41), plus les compositions des indices (sources 42 à 44).

- **Le pari recalculé** (`references/growth/pari.md`) : 540 entreprises (CAC 40 + S&P 500), un quart = 135, **405 cibles** et non 430 ;
  ×10 depuis 17 millions d'euros = 170 millions d'euros, vers 2028 ; environ 378 000 euros par groupe gagné ; quart sourcé pour le CAC 40 seulement.
  Nouvelle commande `projection.py pari`, liste `assets/cibles-indices.csv` (composition du CAC 40 de décembre 2025, S&P 500 au 4 décembre 2026).
- Hypothèses ajoutées dans `working-assumptions.md` : part des grands groupes déjà clients, objectif ×10, 5 pays par groupe, conversion 15 % contre 5 %.
- Commission : 15 % maintenu ; conflit signalé avec une source de 2024 à 6 % (`company.md`, `pari.md`).
- Équipe : environ 180 salariés selon Naboo (février 2026), ajouté à la chronologie.
- Notes de cours : programme, question du CEO par jour, trois règles, notation (le récap prime sur les slides), contenu du repo, niveaux du Demo Day,
  fiches mémo (iceberg, boucles, théorie des contraintes, Minto, RevOps), iceberg appliqué à Naboo, sécurité des clés API.
- Fuites : le chiffre exact du cours pour chacune des 8 étapes ; formule volume × écart de taux × valeur ; Clay : 34,5 heures en moyenne, « une question, pas une preuve ».
  La commande `fuite` accepte la conversion rapide et lente.
- CRM : champs `groups.index_membership`, `groups.is_target`, `contacts.is_decision_maker`, `opportunities.probability`, `opportunities.last_activity_at`,
  `framework_contracts.renewal_contacted_at` ; table `support_tickets` ; vue `v_account_health` (score de santé) ; requêtes 13 à 21
  (dont 13 « Qui j'appelle cette semaine » et 14 « Combien on signe d'ici le 31 décembre »). 22 requêtes testées ; totaux 2025 inchangés.
- Brief 8 (réclamations client, agent ops) et fiche de l'agent 12 ; `scripts/ops_guard.py` et 10 réclamations de test (10 sur 10).
- Pitch : format de 15 minutes, slide 7 « notre pari », réponses du jury sur le pari.
- Livrables de vendredi : `schema.sql` à la racine, dossier `livrables/` (briefs à signer, prompts, jeux de test, fiche d'évaluation, réponses de jeudi,
  registre des agents, réponses aux questions du CEO).
- Contrôles : liens depuis la racine du dépôt, `schema.sql` identique, liste des cibles, test du brief 8, recherche de clés API.

## 7 décembre 2026 (après-midi)

- Recherches ajoutées (sources 31 à 39) : rachat de pro-ven (environ 30 millions d'euros de volume, 20 salariés, financé moitié capital moitié dette,
  ensemble d'environ 300 millions de dollars d'événements gérés) ; volume de 12 millions de dollars par mois fin 2025 ; clients américains L'Oréal, GE Waters, Plaid, PG&E ;
  Allianz en Allemagne ; États-Unis priorité de 2027 ; ouvertures 2025 (Espagne, Italie, Portugal) et Asie-Pacifique ; carte de paiement MICE ;
  37 pays ; valorisation estimée ; marché européen de plus de 65 milliards d'euros.
- Nouvelle estimation : rythme de chiffre d'affaires 2026 d'environ 35 millions d'euros par an (hypothèse H13 à faire confirmer).
- Seed daté de novembre 2023 (annoncé en février 2024), selon FrenchWeb.
- Brief 1 rendu exécutable : `scripts/lead_router.py` (score et routage) et `assets/test-leads.json` (10 demandes de test, 10 sur 10 réussies).
- Workflow n8n du speed to lead (`assets/n8n-speed-to-lead.json`), mêmes règles que le script Python ; import dans n8n à tester.
- Contrôles automatiques : `tools/check_skill.py`, `tools/run_sql_tests.py`, GitHub Action.
- Tests du skill : `tests/cases.json` et `tools/check_output.py`.
- Ajout du journal des décisions et des rôles (`references/course/decisions.md`) et des exemples à ne pas faire / à faire (`references/examples.md`).

## 7 décembre 2026

- Création du skill unique `naboo`, qui remplace les six skills séparés de la première version
  (naboo-business-context, naboo-growth-model, naboo-crm-blueprint, naboo-ai-agents, naboo-ceo-discovery, naboo-pitch).
- Ajout des 7 one-page briefs (méthode du cours : problème, métrique qui bouge, données nécessaires, test écrit avant la construction).
- Ajout des notes de cours du lundi : direction du projet, baignoire et fuites, exemple de la demande de démo, parcours automatisé, livrable de fin de journée.
- CRM : schéma SQL (17 tables), générateur de données d'exemple, 13 requêtes testées sur Postgres 16.
- Corrections de faits : seed de 7,5 millions d'euros (février 2024) mené par ISAI, Kima Ventures et Better Angle, avec CapHorn et MAIF Avenir (et non Daphni) ;
  pre-seed de 1,96 million d'euros ; croissance du chiffre d'affaires 2025 de +70 % (les 260 % annoncés concernent sans doute le volume).
