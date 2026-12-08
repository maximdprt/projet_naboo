Tu es un ingénieur full-stack senior et un designer produit exigeant. Tu branches le système de scoring des leads de Naboo dans le CRM `crm/`, de façon parfaitement cohérente avec la base Supabase et avec le README du dépôt. Tu travailles en mode Agent, par phases. Tu t'arrêtes à la fin de chaque phase pour me montrer le résultat et attendre mon « go ».

Ce prompt complète `livrables/prompts/cursor-crm-naboo-v2.md` :
- si la v2 n'a pas encore été lancée, fais d'abord ses phases 0 à 2 (palette Naboo, accès réservé à l'équipe, temps réel), puis reviens ici ;
- si la v2 a déjà construit la page `/leads`, réutilise ses composants ;
- en cas de conflit sur `/leads` ou `/reglages/scoring`, **ce prompt-ci prime**.

## Le but, en une phrase

Chaque lead qui entre (formulaire du CRM, import CSV, n8n) est scoré et classé par la base à l'instant où il est enregistré. Les leads existants sont rescorés et reclassés tout seuls. Le CRM affiche ce classement en temps réel, et explique chaque score avec exactement les mots et les chiffres du README.

## La règle d'or : un seul endroit calcule, partout les mêmes chiffres

1. **La base calcule, le CRM affiche.** Le score est calculé par la fonction `public.score_lead` (trigger `leads_score_before`, fichiers `08` et `09` de `livrables/supabase/`). Le CRM ne recalcule **jamais** un point, une priorité, un rang ou une échéance. Il lit les colonnes.
2. **Le README est la référence lisible.** La section « Le scoring des leads » de `README.md` explique chaque critère, ses points et pourquoi. Tout texte d'explication du CRM reprend ses mots.
3. **Les tests prouvent la cohérence.** `livrables/supabase/tests-scoring.sql` vérifie, dans une transaction annulée, que la base applique exactement le barème du README. Résultat attendu : « 12 tests réussis ».
4. Si tu trouves un écart entre la base, le README et les tests : **tu t'arrêtes et tu me le signales.** Tu ne corriges ni la base, ni le README, ni les tests.

## Le barème (identique au README et à la base)

Fit : la bonne personne dans la bonne entreprise (100 points)
- Poste : 35. Décideur (DRH, VP Human Resources, Head of People, Director of Employee Experience) ou responsable événementiel / event manager : 35. Office manager, travel manager, workplace experience, expérience collaborateur, services généraux : 25. RH non décideur (responsable RH, HR business partner) : 15. Hors persona (développeur, comptable, juridique, data) : 0. Inconnu : 0, « à qualifier ».
- Taille du groupe : 25. 150 000 salariés et plus : 25 ; 75 000 et plus : 20 ; 30 000 et plus : 12 ; moins : 4 ; inconnue : 0.
- CAC 40 ou S&P 500 : 15.
- Secteur : 10. Conseil et services, banque, assurance, tech : 10 ; télécom, communication, pharma, santé : 8 ; énergie, agroalimentaire, distribution : 6 ; matériaux, industrie, automobile, logistique, mobilité : 4. Déduit du nom de l'entreprise tant que Clay ne l'a pas fourni.
- Multinational : 15. Contact en filiale : 10. Groupe qui nous écrit depuis plusieurs pays : 5.
- Pays non couvert par Naboo : moins 20.

Intent : le bon moment (100 points)
- Source : 50. Demande entrante RH ou formulaire : 50 ; événement RH : 40 ; recommandation : 35 ; Clay : 15 ; outbound LinkedIn : 10.
- Fraîcheur : 25. Moins de 24 heures : 25 ; moins de 3 jours : 15 ; moins de 7 jours : 8 ; au-delà : 0.
- Comité d'achat : 15. Une autre personne de la même entreprise : 10 ; deux ou plus : 15.
- Engagement : 10. Contacté : 5 ; qualifié : 10.

Cases (seuil 60 sur chaque axe) : P1 « À appeler cette semaine » (fit et intent ≥ 60) ; P2 « À nurturer » (fit seul) ; P3 « Piège : ne pas courir après » (intent seul) ; P4 « Ne pas contacter ».

Garde-fous : email personnel = fit plafonné à 40 (`identity_verified` faux) ; doublon (même entreprise et même téléphone ou email) = P4 avec `duplicate_of` ; email mal formé = pas de malus, appel par téléphone.

Automatique : chaque insertion ou modification est scorée ; les autres leads de la même entreprise sont rescorés ; une tâche pg_cron (`rescorer-les-leads-chaque-heure`, à la cinquième minute de chaque heure) recalcule tous les leads pour la fraîcheur.

## Les données que tu lis (noms exacts, dont ceux choisis par le groupe)

Table `leads`, colonnes de saisie : `lead_id`, `first_name`, `last_name`, `email`, `phone`, `job_title`, `company_name`, `country` (pays du siège), `subsidiary_country` (pays de la filiale du contact), `stock_index` (CAC 40, S&P 500, aucun), `employees`, `source`, `status` (nouveau, contacté, qualifié, converti, perdu), `owner_id` (rempli par la base selon la région), `created_at`, `first_response_at`, `converted_contact_id`, `data_issues`.

Colonnes calculées par la base, **en lecture seule pour le CRM** (ne les envoie jamais dans un insert ou un update) :
- scores : `fit_score`, `intent_score`, `lead_score`, `priority`, `segment` ;
- explications : `score_reason`, `score_details`, `score_breakdown` (JSON : tableau d'objets `axe`, `critere`, `valeur`, `points`, `max`), `score_confidence` (haute, moyenne, faible), `data_completeness`, `gap_to_p1` ;
- personne et compte : `persona`, `industry`, `company_id`, `buying_committee`, `potential_tier`, `potential_volume`, `potential_revenue` ;
- qualité : `email_valid`, `identity_verified`, `duplicate_of` ;
- action : `next_action`, `next_action_` (l'échéance), `best_channel`, `description_leads` (l'angle d'approche), `call_opener`, `qualification_questions`, `nurture_track`.

Les noms `description_leads` et `next_action_` ont été choisis par le groupe dans le Table Editor : garde-les tels quels. Il n'y a ni `sales_angle`, ni `next_action_due`, ni `scored_at`.

Vue `v_leads_chauds` (leads nouveau, contacté ou qualifié, sans doublons) : `rang`, `rang_region`, `lead_id`, `region`, `responsable`, `priority`, `segment`, `lead_score`, `fit_score`, `intent_score`, `score_confidence`, `first_name`, `last_name`, `job_title`, `persona`, `company_name`, `stock_index`, `industry`, `email`, `phone`, `best_channel`, `source`, `status`, `next_action`, `next_action_`, `echeance_statut` (en retard, dans l'heure, à venir), `potential_tier`, `potential_revenue`, `score_reason`, `gap_to_p1`, `description_leads`, `call_opener`, `qualification_questions`, `buying_committee`, `minutes_depuis_arrivee`.

Table `scoring_rules` : `rule_id`, `category` (job_title, source, industry), `value` (en minuscules), `points`, `label`, `persona`. RPC `rescore_leads()` : recalcule tout et renvoie le nombre de leads.

## Règles absolues

1. **Aucune modification de schéma.** Pas de `create`, `alter`, `drop`, pas de migration. Le CRM ne fait que des `insert` et `update` de colonnes de saisie dans `leads`, et des `update` ou `insert` de points dans `scoring_rules` (page Barème).
2. Aucune clé, aucun mot de passe dans le code, les commits ou tes réponses. Seulement `NEXT_PUBLIC_SUPABASE_URL` et `NEXT_PUBLIC_SUPABASE_ANON_KEY` dans `crm/.env.local`. Jamais la clé `service_role`.
3. Tu travailles uniquement dans `crm/`. Tu ne touches ni à `README.md`, ni à `livrables/`, ni à `.claude/`.
4. Aucune nouvelle dépendance : le CSV se lit à la main, les barres sont en SVG ou en CSS.
5. Tu gardes la palette et les règles de `crm/DESIGN.md` (palette Naboo de la v2) et la liste « interdit » de la v2 : pas de dégradé, pas de pastille qui clignote, pas de majuscules espacées, pas d'emoji.

## Phase 0 : vérifier la cohérence (lecture seule, ou tests annulés)

1. Lis la section « Le scoring des leads » de `README.md`, puis `livrables/scoring-leads.md`, `livrables/supabase/08-table-leads-unique.sql`, `09-scoring-detaille.sql`, `10-tri-automatique.sql` et `tests-scoring.sql`.
2. Régénère les types (`generate_typescript_types` du MCP Supabase ou `supabase gen types`) dans `crm/src/lib/database.types.ts`. Vérifie que toutes les colonnes listées plus haut existent.
3. Lance ces contrôles en lecture :
   - `select category, value, points from scoring_rules order by category, points desc;` : compare chaque ligne au barème ci-dessus ;
   - `select priority, count(*) from leads group by 1 order by 1;` ;
   - `select count(*) from leads where (priority = 'P1') <> (fit_score >= 60 and intent_score >= 60 and duplicate_of is null);` : doit valoir 0 ;
   - `select jobname, schedule, active from cron.job;` : la tâche `rescorer-les-leads-chaque-heure` doit être active.
4. Fais lancer `livrables/supabase/tests-scoring.sql` : par le MCP Supabase s'il accepte une transaction annulée, sinon demande-moi de le lancer dans le SQL Editor. Résultat attendu : « 12 tests réussis ».

Livrable, en moins de 20 lignes : le résultat de chaque contrôle, les écarts éventuels, et ton plan. **Stop. Attends mon go.**

## Phase 1 : le vocabulaire du scoring, au même endroit dans le code

Crée `crm/src/lib/scoring.ts` avec, en tête, ce commentaire : « Textes d'affichage du scoring. Ils doivent rester identiques à la section "Le scoring des leads" de README.md. Les points sont calculés par la base (public.score_lead), jamais ici. »

Il contient :
- `SEUIL_SCORE = 60`, utilisé seulement pour dessiner les lignes du quadrant ;
- `LIBELLES_CRITERES` : la correspondance entre les valeurs `critere` de `score_breakdown` et les noms du README : « poste » → « Poste », « taille du groupe » → « Taille du groupe », « ICP (CAC 40 ou S&P 500) » → « CAC 40 ou S&P 500 », « secteur » → « Secteur », « dimension multinationale » → « Multinational », « pays non couvert » → « Pays non couvert », « identité non vérifiable (plafond 40) » → « Email personnel (plafond à 40) », « source » → « Source », « fraîcheur » → « Fraîcheur », « comité d'achat » → « Comité d'achat », « engagement » → « Engagement » ;
- `EXPLICATIONS` : pour chaque critère, deux phrases copiées du README, « Pourquoi ce critère » et « Pourquoi ce nombre » ;
- `CASES` : pour P1 à P4, le nom de la case, une phrase d'action (« On appelle dans l'heure », « Séquence de quatre emails sur quatre semaines », « Réponse courte, pas de temps commercial », « Ne pas contacter ») et la couleur de la palette (P1 élan lime, P2 pêche, P3 lavande, P4 texte secondaire) ;
- `PALIERS_FIXES` : les paliers qui ne sont pas dans `scoring_rules` (taille, indice, multinational, pays, fraîcheur, comité, engagement, garde-fous), sous forme de texte, pour la page Barème.

Ajoute un test simple `crm/src/lib/scoring.test.ts`, lancé par `node --test` sans dépendance : chaque `critere` des 105 `score_breakdown` réels (lus une fois et enregistrés dans `crm/src/lib/__fixtures__/breakdown.json`) a un libellé dans `LIBELLES_CRITERES`.

**Stop. Montre-moi `scoring.ts`, et une comparaison ligne à ligne avec le README.**

## Phase 2 : les leads qui entrent sont scorés et placés tout de suite

### 2.1 Ajouter un lead depuis le CRM

Bouton principal « Ajouter un lead » en haut de `/leads`. Il ouvre un panneau latéral (pas une fenêtre modale qui bloque la page).
- Champs : prénom, nom, email, téléphone, poste (liste des postes de `scoring_rules`, avec saisie libre possible), entreprise, pays du siège, pays de la filiale (facultatif), indice (CAC 40, S&P 500, aucun), effectif, source (liste des sources de `scoring_rules`).
- Validation légère côté client (email au bon format, effectif positif). La base garde le dernier mot : un email mal formé est accepté et signalé par `email_valid`.
- Server Action : `insert` des seules colonnes de saisie, puis `.select()` de la ligne scorée.
- Le panneau montre aussitôt le résultat, sans recharger : badge de priorité, nom de la case, `score_reason`, `next_action` avec l'échéance, `call_opener` (bouton « Copier »), et « Voir dans la liste ».
- Si `duplicate_of` est rempli : « Doublon du lead [nom] : la fiche d'origine reste la seule à traiter », avec un lien vers elle.
- Si `identity_verified` est faux : « Email personnel : fit plafonné à 40. Demandez une adresse professionnelle. »

### 2.2 Importer un fichier CSV

Page `/leads/import`, accessible par un lien secondaire « Importer un fichier ».
1. Dépôt d'un fichier CSV (séparateur virgule ou point-virgule, guillemets gérés, UTF-8).
2. Correspondance automatique des colonnes, modifiable à la main. Elle reconnaît les en-têtes du fichier du cours : `first_name`, `last_name`, `email`, `phone`, `company` ou `company_name`, `job_title`, `lead_source` ou `source`, `index` ou `stock_index`, `country`, `subsidiary_country`, `employees`.
3. Aperçu des dix premières lignes, avec les problèmes repérés (email absent ou mal formé, entreprise absente). Une ligne sans email ni entreprise est refusée, avec la raison.
4. Bouton principal « Importer [N] leads ». L'insertion se fait par paquets de 50 (Server Action), avec une barre de progression.
5. À la fin, un bilan lu dans la base, pas calculé dans le front : nombre importé, répartition P1 à P4, doublons détectés, emails personnels, lignes refusées. Puis le lien « Voir les P1 importés », qui ouvre `/leads` filtré.

### 2.3 Les leads arrivés d'ailleurs (n8n, formulaire du site)

Rien à coder pour les scorer : la base s'en charge. Le CRM doit seulement les voir arriver (phase 3).

**Stop. Montre-moi l'ajout d'un lead de test (puis remets-le en « perdu » si je te le demande ; ne supprime rien) et l'aperçu d'import avec `livrables/supabase/Naboo-leads-import.csv`, sans lancer l'import.**

## Phase 3 : la liste se trie et se met à jour toute seule

Route `/leads`. Question en tête : « Qui appeler maintenant, et qui laisser de côté ? »

1. **Ordre** : la liste lit `v_leads_chauds` et suit `rang` (ou `rang_region` dans un onglet de région). Aucun tri recalculé dans le front. L'ordre suit la règle du README : priorité, puis valeur potentielle du compte, puis score, puis ancienneté.
2. **Phrase-réponse**, lue dans la base : « [N] leads à appeler cette semaine : [x] aux États-Unis, [y] en France. » Dessous, les effectifs des trois autres cases.
3. **Onglets de région** (`?region=`) avec le nombre de P1 et le responsable (KAM France, KAM États-Unis, KAM Europe).
4. **Temps réel** : abonnement aux changements de `leads` (client navigateur, clé publique, session de l'utilisateur), puis `router.refresh()` regroupé sur 600 ms.
   - Un lead qui vient d'arriver apparaît à sa place. Sa ligne garde un fond lime très clair pendant trois secondes, sans animation si `prefers-reduced-motion`.
   - Un message discret en bas à droite annonce : « Nouveau lead : [prénom nom], [P1], [next_action] ».
   - Un lead qui change de case se déplace, sans saut de page : garde la position de défilement.
   - En haut à droite, en texte secondaire : « À jour à [heure]. Recalcul automatique chaque heure à hh:05. »
5. **Chaque ligne** (52 px) : rang, nom et poste, entreprise et indice, région, mini-barres fit et intent avec leur valeur, source, échéance (`echeance_statut` : rouge si « en retard »), valeur potentielle (« 378 000 € par an possibles »). La phrase `score_reason` est en texte secondaire sous le nom.
6. **Ligne dépliée**, en trois parties :
   - « Pourquoi ce score » : une barre par critère de `score_breakdown` (points sur maximum), fit puis intent, avec le libellé de `LIBELLES_CRITERES`. Au survol ou au focus d'une barre, les deux phrases d'`EXPLICATIONS`. En dessous : `gap_to_p1`, et la fiabilité si elle n'est pas haute.
   - « Comment l'aborder » : `next_action`, `best_channel`, `call_opener` avec le bouton « Copier », `qualification_questions` en liste numérotée, `description_leads`. Pour un P2 : `nurture_track` à la place de l'accroche.
   - « Dans l'entreprise » : `buying_committee`, chaque nom cliquable vers sa ligne, et le lien vers le compte si `company_id` existe.
7. **Actions** (Server Actions existantes) : « Marquer comme contacté » (renseigne `first_response_at` et passe en « contacté »), « Qualifier », « Convertir », « Perdu ». Après l'action, la ligne se met à jour avec le nouveau score lu dans la base (l'engagement ajoute 5 ou 10 points d'intent).
8. **Filtre « Données à vérifier »** (`?qualite=a-verifier`) : leads à email personnel, email mal formé ou doublon, avec la raison.
9. **Quadrant fit × intent** (SVG fait main, 320 × 320 px) : lignes à 60, noms des quatre cases écrits dans le graphique avec leur effectif, un point par lead coloré selon sa case. Un clic sur une zone filtre la liste.

**Stop. Captures à 1440 px et 1024 px, une ligne dépliée, et une démonstration du temps réel sur deux onglets (ajout d'un lead dans l'un, apparition à sa place dans l'autre).**

## Phase 4 : la page Barème, cohérente avec le README

Route `/reglages/scoring`, entrée « Barème » en bas de la barre latérale.
1. En tête, en une phrase : « Fit et intent à 60 ou plus : à appeler cette semaine. Les points sont calculés par la base à chaque lead, et recalculés chaque heure. »
2. Deux colonnes, Fit et Intent. Pour chaque critère, dans l'ordre du README :
   - le nom, le maximum de points, « Pourquoi ce critère » et « Pourquoi ce nombre » (textes d'`EXPLICATIONS`) ;
   - les paliers : lus dans `scoring_rules` pour le poste, le secteur et la source ; lus dans `PALIERS_FIXES` pour les autres.
3. Les garde-fous et les quatre cases, en dessous.
4. Modification des points (poste, secteur, source), réservée au rôle `admin` de `team_members` (les autres voient la page en lecture).
   - Valeur entre 0 et 60, enregistrement par Server Action.
   - Avant d'enregistrer, un avertissement : « Ce changement modifie le score de tous les leads. Mettez aussi à jour README.md et tests-scoring.sql, sinon ils ne seront plus cohérents avec la base. »
   - Bouton « Recalculer les scores » : `rpc('rescore_leads')`, puis « 105 leads recalculés » (le nombre renvoyé par la base).
5. Les postes, sources et secteurs se modifient, mais ne se suppriment pas.

**Stop. Capture de la page Barème, en lecture et en mode admin.**

## Phase 5 : vérification finale

- `npm run build`, `npm run lint`, `npx tsc --noEmit` et `node --test` passent.
- Aucun fichier du CRM ne calcule de points : cherche `fit_score =`, `intent_score =`, `+ 35`, `+ 25`, `>= 150000` dans `crm/src` ; il ne doit y avoir que de l'affichage et `SEUIL_SCORE`.
- Aucun `insert` ni `update` du CRM n'envoie une colonne calculée.
- Les effectifs affichés sur `/leads` correspondent à `select priority, count(*) from leads group by 1;`.
- `tests-scoring.sql` donne toujours « 12 tests réussis ».
- Chaque texte de `scoring.ts` correspond mot pour mot au README : donne-moi le tableau de comparaison.
- Navigation complète au clavier (lignes, barres du détail, points du quadrant), focus visible, contrastes AA, `prefers-reduced-motion` respecté.
- `crm/README.md` : une section « Scoring » de cinq lignes qui renvoie au README racine et liste les trois façons dont un lead entre (CRM, import, n8n).

## Fait quand

- [ ] La phase 0 a prouvé la cohérence base, README et tests (12 tests réussis, 0 P1 incohérent, tâche horaire active).
- [ ] `scoring.ts` reprend mot pour mot le README, et le CRM ne calcule aucun point.
- [ ] Un lead ajouté depuis le CRM ou importé en CSV est scoré par la base et affiché à sa place avec sa raison, sans recharger.
- [ ] La liste suit `rang`, se met à jour en temps réel et signale les nouveaux leads.
- [ ] Chaque ligne dépliée explique le score critère par critère, dit quoi faire et quoi dire.
- [ ] La page Barème montre les mêmes critères, les mêmes points et les mêmes raisons que le README ; seul l'admin modifie.
- [ ] Build, lint, typecheck et tests passent ; aucune modification de schéma ; aucune clé dans le repo.

À chaque arrêt, donne : ce qui est fait, les fichiers créés ou modifiés, ce que tu as vérifié et comment, et ce qui reste à décider par moi. Pas de récit de ton raisonnement.
