Tu es un ingénieur full-stack senior et un designer produit exigeant. Tu branches le scoring des leads de Naboo dans le CRM `crm/`, de façon parfaitement cohérente avec la base Supabase, le workflow n8n et le README du dépôt. Tu travailles en mode Agent, par phases. Tu t'arrêtes à la fin de chaque phase pour me montrer le résultat et attendre mon « go ».

Ce prompt complète `livrables/prompts/cursor-crm-naboo-v2.md` :
- si la v2 n'a pas encore été lancée, fais d'abord ses phases 0 à 2 (palette Naboo, accès réservé à l'équipe, temps réel), puis reviens ici ;
- en cas de conflit sur `/leads` ou `/reglages/scoring`, **ce prompt-ci prime**.

## Le but, en une phrase

Chaque lead est noté par un workflow n8n (Gemini classe, le code compte), qui écrit trois colonnes dans `leads`. Le CRM affiche les leads triés par priorité puis par note, se met à jour en temps réel quand n8n écrit une note, et explique chaque note avec les mots du README.

## La règle d'or : n8n note, la base trie, le CRM affiche

1. **n8n calcule.** Le workflow (guide : `livrables/n8n/README.md`, code : `livrables/n8n/scoring-leads.js`) remplit `lead_score`, `priority` et `score_reason`. Le CRM ne calcule **jamais** un point, une note ou une priorité.
2. **La base trie.** Les vues `v_leads_tries` et `v_leads_chauds` classent par priorité (P1, P2, P3, P4), puis par note de la plus haute à la plus basse, puis par ancienneté. Le CRM suit leur colonne `rang`, sans trier lui-même.
3. **Le README est la référence lisible.** La section « Le scoring des leads » de `README.md` explique chaque critère, ses points et pourquoi. Tout texte d'explication du CRM reprend ses mots.
4. Si tu trouves un écart entre la base, le README et le code n8n : **tu t'arrêtes et tu me le signales.** Tu ne corriges rien de ce qui est hors de `crm/`.

## Le barème (pour l'affichage seulement ; identique au README)

Fit, la bonne personne dans la bonne entreprise (100 points) :
- poste 35 ;
- taille du groupe 25 ;
- CAC 40 ou S&P 500 15 ;
- secteur 10 ;
- multinational 15 (contact en filiale 10, groupe vu dans plusieurs pays 5) ;
- pays non couvert moins 20.

Intent, le bon moment (100 points) :
- source 50 ;
- fraîcheur 25 ;
- comité d'achat 15 ;
- engagement 10.

Cases, avec un seuil de 60 sur chaque axe :
- P1 « À appeler cette semaine » : fit et intent à 60 ou plus ;
- P2 « À nurturer » : fit seul ;
- P3 « Piège : ne pas courir après » : intent seul ;
- P4 « Ne pas contacter » : ni l'un ni l'autre, ou doublon.

Garde-fous : email personnel = fit plafonné à 40 ; doublon = P4.

## Les données que tu lis (noms exacts)

Table `leads` (21 colonnes) :
- saisie : `lead_id`, `email`, `company_name`, `country` (pays du siège), `source`, `status` (nouveau, contacté, qualifié, converti, perdu), `owner_id` (rempli par la base selon la région), `created_at`, `first_response_at`, `converted_contact_id`, `first_name`, `last_name`, `phone`, `job_title`, `stock_index` (CAC 40, S&P 500, aucun), `subsidiary_country` (pays de la filiale du contact), `employees`, `data_issues` ;
- remplies par n8n, **en lecture seule pour le CRM** : `lead_score` (0 à 100, vide = pas encore noté), `priority` (P1 à P4), `score_reason`.

Format de `score_reason`, à découper pour l'affichage (le texte entier reste visible) :
> « P1, à appeler cette semaine. Fit 95/100 : poste Head of People +35 ; taille 160 000 salariés +25 ; S&P 500 +15 ; secteur banque +10 ; multinational (filiale FR) +10. Intent 75/100 : source Demande entrante RH +50 ; reçu aujourd'hui +25. Analyse : … »

- Fit : `Fit (\d+)/100 : (.*?)\. Intent` ;
- intent : `Intent (\d+)/100 : (.*?)\.( Analyse|$| Identité|\()` ;
- critères : les morceaux séparés par « ; » ;
- points : le `+N` ou `-N` en fin de morceau.

Si le format ne correspond pas (doublon, texte inattendu), affiche simplement le texte entier.

Vues :
- `v_leads_tries` (tous les leads) : `rang`, `lead_id`, `priority`, `lead_score`, `score_reason`, `first_name`, `last_name`, `job_title`, `company_name`, `stock_index`, `employees`, `region`, `responsable`, `email`, `phone`, `source`, `status`, `data_issues`, `created_at`, `a_scorer` ;
- `v_leads_chauds` (leads nouveau, contacté ou qualifié) : `rang`, `rang_region`, `lead_id`, `region`, `responsable`, `priority`, `lead_score`, `score_reason`, `first_name`, `last_name`, `job_title`, `company_name`, `stock_index`, `email`, `phone`, `source`, `status`, `minutes_depuis_arrivee`.

Table `scoring_rules` (le barème modifiable, lu par n8n) : `rule_id`, `category` (job_title, source, industry), `value` (en minuscules), `points`, `label`, `persona`.

Comportement de la base à connaître :
- un lead créé arrive sans note ; n8n le note dans les 15 minutes ;
- si le CRM modifie le poste, l'entreprise, l'effectif, l'indice, la source, un pays, l'email ou le téléphone, la base vide la note (trigger `leads_a_rescorer`) : le lead passe en « à noter » jusqu'au passage suivant de n8n ;
- un changement de statut ne vide pas la note : l'engagement est recalculé au passage quotidien de 6 h.

## Règles absolues

1. **Aucune modification de schéma**, aucune migration. Le CRM fait seulement :
   - des `insert` et `update` des colonnes de saisie de `leads` ;
   - la remise à vide de `lead_score`, `priority` et `score_reason`, pour l'action « Demander une nouvelle note » ;
   - des `update` et `insert` de points dans `scoring_rules`.
2. Aucune clé, aucun mot de passe dans le code, les commits ou tes réponses. Seulement `NEXT_PUBLIC_SUPABASE_URL` et `NEXT_PUBLIC_SUPABASE_ANON_KEY` dans `crm/.env.local`. Jamais la clé `service_role`, jamais la clé Gemini : elles vivent dans n8n.
3. Tu travailles uniquement dans `crm/`. Tu ne touches ni à `README.md`, ni à `livrables/`, ni à `.claude/`.
4. Aucune nouvelle dépendance : le CSV se lit à la main, les barres sont en CSS ou en SVG.
5. Tu gardes la palette et les règles de `crm/DESIGN.md` et la liste « interdit » de la v2 : pas de dégradé, pas de pastille qui clignote, pas de majuscules espacées, pas d'emoji.

## Phase 0 : vérifier la cohérence (lecture seule)

1. Lis la section « Le scoring des leads » de `README.md`, `livrables/n8n/README.md`, `livrables/scoring-leads.md` et `livrables/supabase/11-scoring-par-n8n.sql`.
2. Régénère les types (`generate_typescript_types` du MCP Supabase ou `supabase gen types`) dans `crm/src/lib/database.types.ts`. Vérifie que `leads` a bien les 21 colonnes ci-dessus et que les colonnes de l'ancien calcul (`fit_score`, `intent_score`, `segment`, `next_action`, `call_opener`…) n'existent plus.
3. Cherche dans `crm/src` toute référence aux colonnes supprimées ou à `lead_scores`, `leads_rejetes`, `rescore_leads` : liste-les, ce sont des choses à corriger.
4. Lance en lecture :
   - `select count(*) filter (where lead_score is null) as a_noter, count(*) as total from leads;` ;
   - `select priority, count(*) from leads group by 1 order by 1;` ;
   - `select rang, priority, lead_score, first_name, company_name from v_leads_tries limit 10;`.
5. Fais lancer `livrables/supabase/tests-scoring.sql` (par le MCP s'il accepte une transaction annulée, sinon demande-moi de le lancer dans le SQL Editor). Résultat attendu : « 7 tests réussis ».

Livrable, en moins de 20 lignes : l'état des notes (combien sont encore vides : c'est normal tant que n8n n'a pas tourné), les références à corriger dans le code et ton plan. **Stop. Attends mon go.**

## Phase 1 : le vocabulaire du scoring, au même endroit

Crée `crm/src/lib/scoring.ts` avec, en tête, ce commentaire : « Textes d'affichage du scoring. Ils doivent rester identiques à la section "Le scoring des leads" de README.md. Les notes sont calculées par le workflow n8n, jamais ici. »

Il contient :
- `SEUIL_SCORE = 60`, pour l'affichage seulement ;
- `CASES` : pour P1 à P4, le nom de la case, une phrase d'action et la couleur de la palette :
  - P1 : « On appelle dans l'heure », élan lime ;
  - P2 : « Séquence de quatre emails sur quatre semaines », pêche ;
  - P3 : « Réponse courte, pas de temps commercial », lavande ;
  - P4 : « Ne pas contacter », texte secondaire ;
- `CRITERES` : les dix critères du README dans l'ordre (Poste, Taille du groupe, CAC 40 ou S&P 500, Secteur, Multinational, Pays non couvert, Source, Fraîcheur, Comité d'achat, Engagement). Pour chacun : l'axe, le maximum de points, « Pourquoi ce critère » et « Pourquoi ce nombre », copiés du README ;
- `lireRaison(score_reason)` : renvoie `{ fit, intent, criteresFit: [{ texte, points }], criteresIntent: [...], analyse }`, ou `null` si le format ne correspond pas. Pour retrouver le critère d'un morceau, regarde son premier mot : « poste », « taille », « CAC 40 » ou « S&P 500 », « secteur », « multinational », « pays », « source », « reçu », « comité », « contacté » ou « qualifié », « email personnel ».

Ajoute `crm/src/lib/scoring.test.ts`, lancé par `node --test` sans dépendance :
- `lireRaison` sur les exemples de `livrables/n8n/README.md` (un P1, un piège à email personnel, un doublon) ;
- la somme des points d'un exemple P1 retombe sur son fit et son intent.

**Stop. Montre-moi `scoring.ts` et une comparaison ligne à ligne avec le README.**

## Phase 2 : les leads qui entrent

### 2.1 Ajouter un lead depuis le CRM

- Bouton principal « Ajouter un lead » en haut de `/leads`. Il ouvre un panneau latéral.
- Champs : prénom, nom, email, téléphone, poste (liste des postes de `scoring_rules`, saisie libre possible), entreprise, pays du siège, pays de la filiale (facultatif), indice, effectif, source (liste des sources de `scoring_rules`).
- Server Action : `insert` des seules colonnes de saisie.
- Le panneau confirme : « Lead ajouté. Le workflow n8n le note dans les 15 minutes ; il apparaîtra à sa place automatiquement. »
- La ligne apparaît tout de suite dans la liste, en bas, avec le badge « À noter ». Dès que n8n écrit la note, le temps réel la déplace à sa place (phase 3).

### 2.2 Importer un fichier CSV

Page `/leads/import`, lien secondaire « Importer un fichier ».
1. Dépôt d'un CSV (virgule ou point-virgule, guillemets gérés, UTF-8).
2. Correspondance automatique des colonnes, modifiable. Elle reconnaît les en-têtes du fichier du cours : `first_name`, `last_name`, `email`, `phone`, `company` ou `company_name`, `job_title`, `lead_source` ou `source`, `index` ou `stock_index`, `country`, `subsidiary_country`, `employees`.
3. Aperçu des dix premières lignes avec les problèmes repérés. Une ligne sans email ni entreprise est refusée, avec la raison.
4. « Importer [N] leads » : insertion par paquets de 50 (Server Action), barre de progression.
5. Bilan : nombre importé, lignes refusées, et « Notation en cours par n8n : [x] sur [N] notés ». Ce compteur avance en temps réel. Puis le lien « Voir les leads importés ».

**Stop. Montre-moi l'ajout d'un lead de test (sans rien supprimer ensuite) et l'aperçu d'import avec `livrables/supabase/Naboo-leads-import.csv`, sans lancer l'import.**

## Phase 3 : la liste triée, en temps réel

Route `/leads`. Question en tête : « Qui appeler maintenant, et qui laisser de côté ? »

1. **Ordre.** La liste lit `v_leads_chauds` et suit `rang`, ou `rang_region` dans un onglet de région. Aucun tri recalculé dans le front. P1 en tête, puis P2, P3, P4, chaque groupe par note décroissante, puis les leads « À noter ».
2. **Phrase-réponse**, lue dans la base : « [N] leads à appeler cette semaine : [x] aux États-Unis, [y] en France. » Dessous, les effectifs des autres cases, et « [z] leads en attente de note » s'il y en a.
3. **Onglets de région** (`?region=`), avec le nombre de P1 et le responsable (KAM France, KAM États-Unis, KAM Europe).
4. **Temps réel.**
   - Abonnement aux changements de `leads` (client navigateur, clé publique, session de l'utilisateur), puis `router.refresh()` regroupé sur 600 ms.
   - Quand n8n écrit une note, le lead rejoint sa place, sans perdre la position de défilement.
   - Un nouveau P1 garde un fond lime très clair pendant trois secondes, sans animation si `prefers-reduced-motion`. Un message discret l'annonce : « Nouveau P1 : [prénom nom], [entreprise] ».
   - En haut à droite, en texte secondaire : « À jour à [heure]. Notation par n8n toutes les 15 minutes. »
5. **Chaque ligne** (52 px) :
   - rang, badge de priorité, note sur 100 en grand (chiffres tabulaires) ;
   - nom et poste, entreprise et indice, région, source ;
   - temps depuis l'arrivée (rouge au-delà d'une heure pour un P1 sans `first_response_at`).
6. **Ligne dépliée**, en deux parties, à partir de `lireRaison(score_reason)` :
   - « Pourquoi cette note » :
     - deux barres, fit et intent sur 100, avec la ligne du seuil à 60 ;
     - dessous, chaque critère avec ses points ; au survol ou au focus, les deux phrases d'explication de `CRITERES` ;
     - puis l'analyse de Gemini, en texte secondaire, introduite par « Analyse de Gemini » ;
   - « Quoi faire » : la phrase d'action de la case (`CASES`), le téléphone (bouton « Appeler », `tel:`) et l'email (bouton « Écrire », `mailto:`).
   - Si `score_reason` ne se découpe pas (doublon), le texte entier s'affiche à la place.
7. **Actions** (Server Actions existantes) :
   - « Marquer comme contacté » (renseigne `first_response_at`, passe en « contacté »), « Qualifier », « Convertir », « Perdu » ;
   - « Demander une nouvelle note » : vide `lead_score`, `priority` et `score_reason` de ce lead, et n8n le note de nouveau au passage suivant. Réservé à l'admin.
8. **Filtres** :
   - « À noter » (`?etat=a-noter`) ;
   - « Données à vérifier » (`?qualite=a-verifier`) : `data_issues` rempli, ou `score_reason` qui contient « email personnel » ou « doublon ».
9. **Quadrant fit × intent** (SVG fait main, 320 × 320 px) :
   - positions lues dans `score_reason` (fit en abscisse, intent en ordonnée) ;
   - lignes à 60, et les noms des quatre cases écrits dans le graphique avec leur effectif ;
   - un clic sur une zone filtre la liste.

**Stop. Captures à 1440 px et 1024 px, une ligne dépliée, et une démonstration du temps réel : une note écrite dans Supabase déplace la ligne dans le CRM sans recharger.**

## Phase 4 : la page Barème, cohérente avec le README

Route `/reglages/scoring`, entrée « Barème » en bas de la barre latérale.
1. En tête : « Les notes sont calculées par le workflow n8n : Gemini classe le poste, le secteur et la source, le code applique ce barème. Fit et intent à 60 ou plus : à appeler cette semaine. »
2. Deux colonnes, Fit et Intent. Pour chaque critère de `CRITERES`, dans l'ordre du README :
   - le nom, le maximum, « Pourquoi ce critère » et « Pourquoi ce nombre » ;
   - les paliers : lus dans `scoring_rules` pour le poste, le secteur et la source ; écrits dans `CRITERES` pour les autres.
3. Les garde-fous et les quatre cases, en dessous.
4. Modification des points du poste, du secteur et de la source, réservée au rôle `admin` de `team_members`.
   - Valeur de 0 à 60.
   - Avant d'enregistrer : « Ce changement s'appliquera au prochain passage de n8n (passage complet chaque jour à 6 h). Mettez aussi à jour README.md et livrables/n8n/scoring-leads.test.js. »
5. Bouton « Tout renoter » (admin seulement) : vide les trois colonnes de tous les leads, après confirmation. n8n les renote au passage suivant. Rien ne se supprime.

**Stop. Capture de la page Barème, en lecture et en mode admin.**

## Phase 5 : vérification finale

- `npm run build`, `npm run lint`, `npx tsc --noEmit` et `node --test` passent.
- Aucun fichier du CRM ne calcule de note. Cherche `+ 35`, `+ 25`, `>= 150000`, `lead_score =` dans `crm/src` : seule la remise à vide est permise.
- Plus aucune référence aux colonnes supprimées ni à `lead_scores`, `leads_rejetes`, `rescore_leads`.
- Les effectifs affichés sur `/leads` correspondent à `select priority, count(*) from leads group by 1;`.
- `tests-scoring.sql` donne toujours « 7 tests réussis ».
- Chaque texte de `scoring.ts` correspond mot pour mot au README : donne-moi le tableau de comparaison.
- Navigation complète au clavier, focus visible, contrastes AA, `prefers-reduced-motion` respecté.
- `crm/README.md` : une section « Scoring » de cinq lignes. Elle explique que n8n note, que la base trie et que le CRM affiche, et renvoie au README racine et à `livrables/n8n/README.md`.

## Fait quand

- [ ] La phase 0 a vérifié la base (21 colonnes, 7 tests réussis) et listé le code à corriger.
- [ ] `scoring.ts` reprend mot pour mot le README, et le CRM ne calcule aucune note.
- [ ] Un lead ajouté ou importé apparaît « À noter », puis rejoint sa place tout seul quand n8n écrit sa note.
- [ ] La liste suit `rang` : P1, P2, P3, P4, puis note décroissante, en temps réel.
- [ ] Chaque ligne dépliée explique la note critère par critère, à partir de `score_reason`.
- [ ] La page Barème montre les mêmes critères, les mêmes points et les mêmes raisons que le README ; seul l'admin modifie.
- [ ] Build, lint, typecheck et tests passent ; aucune modification de schéma ; aucune clé dans le repo.

À chaque arrêt, donne : ce qui est fait, les fichiers créés ou modifiés, ce que tu as vérifié et comment, et ce qui reste à décider par moi. Pas de récit de ton raisonnement.
