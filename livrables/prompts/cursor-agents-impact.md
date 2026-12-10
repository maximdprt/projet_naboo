Tu es un ingénieur full-stack senior, un data engineer rigoureux et un designer produit exigeant. Tu construis dans le CRM de Naboo (`crm/`) la démonstration de l'effet de nos deux agents business, avec des données 2026 fictives mais réalistes. Tu travailles en mode Agent, par phases. Tu t'arrêtes à la fin de chaque phase pour me montrer le résultat et attendre mon « go ».

## Le but, en une phrase

Générer une année 2026 fictive et réaliste de Naboo (clients, contrats, événements, leads, coûts), y simuler un pilote des agents 1 et 2 à partir du 1er septembre 2026, puis afficher dans le front, pour chaque agent, son problème et ses trois KPIs, avant et après l'agent, et entre comptes traités et comptes témoins.

## Le contexte (à garder en tête du début à la fin)

- **Naboo** organise les séminaires et événements des grandes entreprises. Il garde **15 %** de chaque réservation (10 % payés par le prestataire, 5 % par le client). Chiffre d'affaires = montant réservé × 0,15. La constante `COMMISSION = 0.15` existe dans `crm/src/lib/naboo.ts`.
- **Notre pari :** ×10 sur le chiffre d'affaires en 2027 avec des contrats multinationaux signés au niveau du groupe. Les trois quarts du pari dépendent de l'expansion dans les comptes déjà signés.
- **Le plus gros problème de Naboo :** les contrats signés ne se transforment pas assez en réservations.
- **Les fiches des deux agents :** lis-les en entier avant tout.
  - `livrables/agents/agent-1-activation-contrats.md`
  - `livrables/agents/agent-2-conquete-internationale.md`
  - la vue d'ensemble : `livrables/agents/README.md`
- **Les agents eux-mêmes sont construits dans n8n avec Gemini, pas par toi.** Toi, tu construis :
  - les tables qui leur manquent ;
  - le générateur de données 2026 et la simulation du pilote ;
  - les vues SQL des KPIs ;
  - la page du front qui montre leur effet.
- Aujourd'hui, c'est le 9 décembre 2026. Les données s'arrêtent au 8 décembre 2026. Aucune date future.

## Les deux problèmes concrets, et leurs KPIs

### Agent 1 : activation des contrats

**Le problème, tel qu'il doit s'afficher en tête de section :**
« Sur 100 euros de budget séminaire signé, Naboo n'en voit passer qu'environ 35. Les groupes signent un contrat multinational, puis n'activent en moyenne que 2 des 5 pays couverts, et 4 contrats sur 10 n'ont aucun événement 90 jours après la signature. »

| Rôle | KPI | Définition exacte |
|---|---|---|
| Résultat | **LTV par compte sous contrat** | Chiffre d'affaires du groupe (société mère et filiales) au rythme de la période × 3 ans. « Au rythme de la période » = chiffre d'affaires de la période ÷ nombre de jours × 365. On affiche aussi la LTV sur 12 mois glissants, plus lente à bouger |
| Levier | **Taux de capture** | Chiffre d'affaires réalisé sous contrat, annualisé, ÷ chiffre d'affaires annuel prévu par les contrats actifs (`deals.amount` des deals gagnés de type multinational ou renouvellement) |
| Qualité | **Actions acceptées par le KAM** | Lignes de `agent_actions` de l'agent « activation des contrats » au statut « validée », « modifiée puis validée » ou « exécutée », ÷ lignes tranchées (hors « à valider » et « erreur ») |

Plus deux chiffres de contexte : pays couverts actifs par groupe, et part des contrats sans événement 90 jours après la signature.

### Agent 2 : conquête internationale

**Le problème, tel qu'il doit s'afficher en tête de section :**
« Signer un nouveau client coûte trop cher : les commerciaux prospectent à la main, sans signal d'achat, et 3 demandes entrantes sur 10 attendent plus de 48 heures. Une demande traitée vite convertit 3 fois mieux : 15 % contre 5 %. »

| Rôle | KPI | Définition exacte |
|---|---|---|
| Résultat | **CAC par pays** | Coûts commerciaux et marketing de la période dans le pays (`couts_acquisition`) ÷ nouveaux clients de la période dans le pays. Un nouveau client est une société dont le premier deal gagné tombe dans la période |
| Levier | **Conversion lead → rendez-vous** | Leads créés dans la période, âgés d'au moins 14 jours, au statut « qualifié » ou « converti », ÷ leads créés dans la période et âgés d'au moins 14 jours |
| Qualité | **Leads créés par l'agent notés P1 ou P2** | Leads à `source = 'Agent conquête'` notés P1 ou P2 ÷ leads à cette source qui sont notés |

Plus un chiffre de contexte : le délai médian de première réponse aux leads entrants P1 (`first_response_at − created_at`).

### Le chiffre central du front

**LTV ÷ CAC** : l'agent 1 fait monter la LTV, l'agent 2 fait baisser le CAC. Pour ce ratio, la LTV est celle d'un nouveau client moyen : son chiffre d'affaires annuel × 3 ans. La cible est au-dessus de 3. Le repère du skill pour les États-Unis est de 7,5 : 5 000 euros par an × 3 ans ÷ 2 000 euros.

## Le plan d'expérience (comment on prouve l'effet)

Deux comparaisons, affichées côte à côte :
1. **Avant et après :** du 1er janvier au 31 août 2026 (sans agent), contre du 1er septembre au 8 décembre 2026 (avec agent).
2. **Traités et témoins (agent 1) :** au 1er septembre, les groupes sous contrat sont répartis au hasard, moitié traités, moitié témoins, avec un tirage stratifié par taille de budget. On garde ainsi la saisonnalité et la conjoncture. C'est la comparaison qui prouve vraiment l'effet.

Pour l'agent 2, la comparaison avant et après s'appuie sur la même saison de 2025 : le générateur produit aussi septembre à décembre 2025, avec les mêmes paramètres que 2026 sans agent. On montre que l'écart ne vient pas de la saison.

**Honnêteté :** le front affiche partout un bandeau :
« Données fictives générées pour la démonstration. Elles reprennent les ordres de grandeur publics de Naboo, mais ce ne sont pas des chiffres de Naboo. L'effet des agents est simulé à partir de nos hypothèses. »

## Règles absolues

1. **Changements de schéma :** uniquement par des fichiers SQL numérotés dans `crm/supabase/migrations/`, que tu me montres **avant** de les appliquer. Tu les appliques après mon « go » (MCP Supabase, ou `psql` avec la chaîne de connexion de `crm/.env.local`).
2. **Aucune clé dans le code ni dans les commits.**
   - La chaîne de connexion à la base et la clé `service_role` restent dans `crm/.env.local` (déjà ignoré par git) et ne servent qu'aux scripts locaux.
   - Le front n'utilise que l'URL et la clé publique.
   - Vérifie avec `git status` et une recherche avant chaque commit.
3. **Ne touche à aucune donnée existante.**
   - Les lignes déjà dans la base (les 105 leads, les 12 sociétés d'exemple, leurs deals et événements) restent intactes.
   - Toutes les lignes générées portent `source_donnees = 'fictif-2026'`.
   - Pour régénérer, tu supprimes seulement ces lignes-là.
4. **Noms fictifs uniquement.**
   - Aucune vraie entreprise, aucune vraie personne.
   - Entreprises : sur le modèle des leads du cours (« Kélys Énergie », « Vérane Pharma ») : une syllabe inventée et un mot de secteur.
   - Emails : domaines en `.example`.
   - Téléphones : plages réservées à la fiction (France : `+33 1 99 00 xx xx` ; États-Unis : `+1 202 555 01xx`).
5. **Le front ne calcule aucun KPI.** Il lit des vues SQL. Le front ne fait que mettre en forme.
6. **Les scores des faux leads** sont calculés avec le vrai code de scoring : `livrables/n8n/scoring-leads.js` (fonctions `rangerBareme`, `contexteDuLead`, `calculerScore`, sans Gemini), et le barème lu dans `scoring_rules`. Les faux leads ont ainsi les mêmes notes que de vrais leads.
7. **Aucune nouvelle dépendance npm.**
   - Le générateur est en JavaScript (`.mjs`), lancé par `node`.
   - Le hasard vient d'un générateur pseudo-aléatoire à graine fixe (mulberry32, graine `20261209`) : deux lancements donnent exactement les mêmes données.
8. Tu gardes la palette et les règles de `crm/DESIGN.md` (lis sa version actuelle, un coéquipier l'a modifiée le 9 décembre) et la liste « interdit » de `livrables/prompts/cursor-crm-naboo-v2.md`.

## Phase 0 : lire et vérifier (lecture seule)

1. Lis :
   - `livrables/agents/README.md` et les fiches des agents 1 et 2 ;
   - `livrables/supabase/README.md`, les fichiers `01` à `12` de `livrables/supabase/` (le `12` n'est pas encore appliqué) ;
   - `livrables/n8n/scoring-leads.js` ;
   - `crm/DESIGN.md`, et la structure de `crm/src`.
2. État de la base, en lecture : nombre de lignes de chaque table, colonnes de `companies`, `deals`, `events`, `leads`, `activities`, tables présentes (`agent_actions` et `couts_acquisition` existent-elles ?).
3. Écris ton plan en moins de 25 lignes : les migrations, le générateur, les vues, la page. **Stop. Attends mon go.**

## Phase 1 : le schéma (migrations montrées, puis appliquées après mon go)

Fichiers à créer dans `crm/supabase/migrations/`, dans cet ordre :

1. **`<horodatage>_tables_agents.sql`** : reprends `livrables/supabase/12-tables-agents.sql` (`agent_actions`, `support_tickets`, `couts_acquisition`, avec leur RLS et le temps réel), à l'identique.
2. **`<horodatage>_source_donnees.sql`** : ajoute à `companies`, `contacts`, `deals`, `events`, `leads`, `activities`, `agent_actions` et `couts_acquisition` :
   - la colonne `source_donnees text not null default 'saisie' check (source_donnees in ('saisie', 'fictif-2026'))` ;
   - un index sur cette colonne.
3. **`<horodatage>_pilote_agents.sql`** :
   - table `pilote_agents (agent text not null check (agent in ('activation des contrats', 'conquête internationale')), company_id bigint references companies(id), groupe text not null check (groupe in ('traité', 'témoin')), date_debut date not null, primary key (agent, company_id))` ;
   - RLS : l'équipe lit ;
   - commentaire : « Répartition aléatoire du pilote du 1er septembre 2026 ».
4. **`<horodatage>_vues_kpis_agents.sql`** : les vues de la phase 3. Écris-les maintenant, applique-les après la phase 3.

Toutes les vues en `security_invoker = true`. Aucune policy `delete` pour l'équipe : les suppressions de données fictives passent par le script local.

**Stop. Montre-moi les fichiers SQL. Après mon go, applique les trois premiers et vérifie : tables présentes, RLS active, anon refusé.**

## Phase 2 : le générateur de données 2026

Dossier : `crm/scripts/donnees-2026/`.
- `generer.mjs` produit des fichiers SQL dans `crm/supabase/seed/fictif-2026/` : 1 000 lignes au plus par fichier, numérotés dans l'ordre d'insertion.
- `calibrage.mjs` relit les données générées et compare les totaux aux cibles.
- `generer.test.mjs` est lancé par `node --test`.

### Le calage sur Naboo (cibles à tenir à plus ou moins 5 %)

| Grandeur 2026 (1er janvier – 8 décembre) | Cible | Source ou statut |
|---|---|---|
| Chiffre d'affaires | environ 33 millions d'euros sur la période (rythme annuel d'environ 35 millions d'euros) | estimation du groupe (octobre 2026) |
| Volume réservé | environ 220 millions d'euros (chiffre d'affaires ÷ 0,15) | calcul |
| Clients actifs (sociétés avec au moins un événement en 2026) | environ 4 400 | Naboo annonce 4 000 entreprises clientes |
| Groupes sous contrat multinational | 120 groupes, avec 2 à 8 filiales chacun (en moyenne 4) | hypothèse ; un quart du CAC 40 est sous contrat exclusif |
| Budgets sous contrat (volume annuel) | 346 millions d'euros au total, répartis de façon log-normale entre 0,5 et 15 millions d'euros par groupe | fait (presse, fin 2026) |
| Taux de capture moyen sans agent | environ 35 % | hypothèse du groupe |
| Pays couverts par contrat | 2 à 8 (en moyenne 5) ; pays actifs sans agent : en moyenne 2 | hypothèse |
| Contrats sans événement 90 jours après la signature (sans agent) | environ 40 % | hypothèse |
| Part du chiffre d'affaires sous contrat | environ la moitié | calcul : 346 millions d'euros × 35 % × 15 % = environ 18 millions d'euros |
| Chiffre d'affaires hors France | plus de 50 % | annoncé par Naboo |
| Répartition du volume par pays | FR 45 %, GB 12 %, DE 10 %, US 10 %, ES 6 %, IT 5 %, BE 3 %, NL 3 %, CH 2 %, autres pays couverts 4 % | hypothèse cohérente avec les annonces |
| Volume moyen d'un événement | environ 24 000 euros (50 personnes × 1,7 jour × 285 euros) ; jusqu'à 400 000 euros pour un séminaire de groupe | skill (`account-expansion.md`) |
| Nombre d'événements | environ 9 000 | calcul |
| Satisfaction (`events.csat`) | moyenne de 8,2 sur 10, écart type de 1 | hypothèse |
| Revenu moyen d'un client hors contrat | environ 4 000 euros par an | skill : 4 250 euros (2025) |
| Demandes entrantes (leads) | environ 200 par mois | exemple du cours |
| Leads traités après 48 heures (sans agent) | 30 % | exemple du cours |
| Conversion d'un lead traité vite / lentement | 15 % / 5 % | exemple du cours |
| CAC États-Unis (sans agent) | environ 2 000 euros | hypothèse de l'encadrant |
| Revenu annuel d'un client américain | environ 5 000 euros | hypothèse de l'encadrant |
| Saisonnalité | creux en août et fin décembre ; pics en mai-juin et septembre-octobre | hypothèse |

Le générateur produit aussi **septembre à décembre 2025**, avec les mêmes paramètres sans agent, pour la comparaison saisonnière de l'agent 2.

`calibrage.mjs` affiche ce tableau avec la valeur obtenue et l'écart. Il **échoue** (code de sortie 1) si une cible sort de la tolérance.

### Ce que le générateur crée (tables existantes, colonnes existantes)

- **`companies`** : les 120 groupes et leurs filiales.
  - Filiale = `filiale` pointe vers la mère ; `pays` = pays de l'entité ; `statut` « sous contrat » ; `type` CAC 40, S&P 500 ou aucun.
  - Plus environ 4 300 sociétés clientes hors contrat (statut « client »), et 400 prospects.
  - Secteurs pris dans les 16 secteurs de `scoring_rules`.
- **`contacts`** : 1 à 4 par société, dont un décideur par groupe et par filiale de pays (`is_decision_maker`).
- **`deals`** :
  - un deal « gagné » de type multinational par groupe (signé entre janvier 2024 et août 2026), avec `amount` = budget annuel × 0,15 et `countries_covered` = la liste des pays (« FR, DE, US ») ;
  - un deal gagné par nouveau client de 2026 ;
  - environ 300 deals ouverts dans le pipeline, avec des étapes réalistes.
- **`events`** : `event_date`, `venue_country`, `participants`, `amount_booked`, `status` (« livré » avant le 8 décembre, « confirmé » au-delà), `csat`, `deal_id` pour les événements sous contrat.
- **`activities`** : appels, emails, réunions autour des deals et des leads, avec `next_action_at`.
- **`leads`** : environ 2 300 leads entrants de 2026 et 800 de fin 2025.
  - Sources : demande entrante RH, formulaire, événement RH, recommandation, Clay, outbound LinkedIn.
  - Postes pris dans `scoring_rules`, avec 10 % de postes hors persona et 3 % d'emails personnels.
  - `status`, `first_response_at` et `converted_contact_id` cohérents avec la conversion.
  - `lead_score`, `priority` et `score_reason` calculés avec `scoring-leads.js` (règle absolue 6), à la date de création du lead.
- **`couts_acquisition`** : par mois et par pays, en marketing, commercial et outils. Calés pour que le CAC moyen sans agent donne environ 2 000 euros aux États-Unis, et des niveaux cohérents ailleurs (plus bas en France, plus haut au Royaume-Uni et en Allemagne).

### La simulation du pilote, à partir du 1er septembre 2026

Tous les paramètres d'effet sont dans un seul objet `HYPOTHESES_PILOTE`, en tête de `generer.mjs`, commenté. On doit pouvoir les montrer au jury.

**Agent 1 (groupes traités seulement, tirage stratifié dans `pilote_agents`) :**
- Chance qu'un pays couvert encore inactif ait son premier événement dans le mois : 5 % pour les témoins, 15 % pour les traités.
- Chance qu'une équipe dormante (aucune réservation depuis 6 mois) réserve à nouveau dans le mois : 3 % pour les témoins, 8 % pour les traités.
- Contrats signés sans événement : premier événement en 45 jours en moyenne chez les traités, contre 110 jours chez les témoins.
- `agent_actions` : environ 4 propositions par groupe traité et par mois.
  - Actions : premier_evenement, ouvrir_pays_couvert, relancer_equipe, alerter_kam, rien.
  - Statuts : 62 % « validée », 10 % « modifiée puis validée », 18 % « refusée », 5 % « à valider », 5 % « erreur ».
  - `latency_ms` entre 4 000 et 20 000 ; `tokens` entre 1 500 et 4 000.
  - Une proposition validée précède l'événement qu'elle a déclenché de 5 à 30 jours (`company_id` renseigné).
- **Résultat attendu (à vérifier, pas à forcer) :** au 8 décembre, la capture des traités dépasse celle des témoins de 5 à 8 points. La LTV au rythme de la période des traités progresse de 15 à 25 % par rapport à janvier–août, contre moins de 5 % pour les témoins.

**Agent 2 (à partir du 1er septembre 2026, tous les leads entrants) :**
- Délai de première réponse aux P1 : 95 % en moins d'une heure (contre une médiane d'environ 20 heures avant, et 30 % au-delà de 48 heures).
- Conversion lead → rendez-vous des leads traités vite : 15 %. Les leads entrants P1 sont tous traités vite.
- Leads de veille, `source = 'Agent conquête'` :
  - environ 12 par semaine, sur des prospects existants ;
  - 60 à 65 % notés P1 ou P2, avec le vrai scoring ;
  - conversion lead → rendez-vous d'environ 9 %.
- Coûts d'acquisition : identiques à la tendance d'avant le pilote, plus 300 euros par mois pour l'agent (Gemini et n8n), en catégorie « outils ».
- `agent_actions` : une ligne par lead touché par l'agent, au statut « exécutée » pour les réponses automatiques et « validée » pour les approches de veille.
- **Résultat attendu (à vérifier, pas à forcer) :** le CAC moyen baisse de 15 à 25 % entre janvier–août et septembre–décembre, et ne baisse pas sur la même saison de 2025. LTV ÷ CAC monte d'autant.

Le générateur ne pose jamais directement un KPI. Il simule des comportements (événements, réponses, conversions), et les KPIs en découlent. Si un résultat attendu n'est pas atteint, tu me le signales : tu ne retouches pas les données à la main.

### Les tests du générateur (`node --test`)

- Deux lancements donnent des fichiers identiques (même empreinte SHA-256).
- Aucune date après le 8 décembre 2026, sauf les événements au statut « confirmé ».
- Aucun nom d'entreprise du CAC 40 ou du S&P 500 (liste : `.claude/skills/naboo/assets/cibles-indices.csv`) parmi les noms générés.
- Tous les emails en `.example`, tous les téléphones dans les plages de fiction.
- Chaque lead généré a une note, une priorité et une raison, et sa priorité respecte la règle des cases (fit et intent à 60 ou plus pour un P1).
- Le calibrage passe.

**Stop. Montre-moi la sortie de `calibrage.mjs`, les tests, la taille des fichiers SQL et l'objet `HYPOTHESES_PILOTE`.**

## Phase 3 : charger et mesurer

1. Après mon go, charge les fichiers dans Supabase, dans l'ordre (`psql -v ON_ERROR_STOP=1`, ou MCP fichier par fichier). Avant de charger : `delete … where source_donnees = 'fictif-2026'`, dans l'ordre des dépendances, pour que le chargement soit rejouable.
2. Crée et applique les vues (migration `<horodatage>_vues_kpis_agents.sql`). Chaque vue renvoie des lignes par mois, avec la colonne `periode` = « avant » ou « pilote », et `groupe` = « traité », « témoin » ou « tous » quand c'est utile.
   - `v_kpi_activation_mensuel` : mois, groupe, taux de capture annualisé, LTV au rythme du mois, pays couverts actifs moyens, contrats sans événement à 90 jours ;
   - `v_kpi_activation_synthese` : pour « avant » et « pilote », par groupe, les trois KPIs de l'agent 1 et leur écart ;
   - `v_kpi_conquete_mensuel` : mois, pays, coûts, nouveaux clients, CAC, leads, conversion lead → rendez-vous, délai médian de réponse aux P1, part de P1 ou P2 des leads de veille ;
   - `v_kpi_conquete_synthese` : pour « avant », « pilote » et « même saison 2025 », les trois KPIs de l'agent 2 et leur écart ;
   - `v_ltv_cac` : par période et par pays, LTV d'un nouveau client, CAC, ratio.
3. Contrôle en SQL et donne-moi les résultats :
   - les lignes générées par table ;
   - le chiffre d'affaires 2026 ;
   - la capture avant et pendant le pilote, traités contre témoins ;
   - le CAC avant et pendant le pilote, et sur la même saison 2025 ;
   - LTV ÷ CAC ;
   - la répartition des leads P1 à P4.

**Stop. Montre-moi ces chiffres, à côté des résultats attendus de la phase 2.**

## Phase 4 : la page « Impact des agents » dans le front

Route `/impact`, entrée « Impact des agents » dans la navigation, juste après « Cette semaine ». Question en tête de page : « Nos agents font-ils gagner de l'argent à Naboo ? »

### Structure de la page

1. **Bandeau de données fictives**, discret mais toujours visible (texte de la partie « Plan d'expérience »).
2. **Le chiffre central :** LTV ÷ CAC avant et pendant le pilote, avec une phrase-réponse lue dans `v_ltv_cac`. Exemple : « LTV ÷ CAC passe de 6,1 à 7,4 depuis le lancement des agents, le 1er septembre. » Pas de tuile décorative : un grand nombre, sa comparaison, une ligne d'explication.
3. **Deux sections, une par agent**, dans des onglets (`?agent=activation` ou `?agent=conquete`), chacune construite pareil :
   - **Le problème**, en une phrase (texte imposé plus haut), et le responsable de l'agent.
   - **Les trois KPIs**, en ligne. Pour chacun :
     - le nom, la valeur avant et la valeur pendant le pilote ;
     - l'écart, en points pour un taux et en pourcentage pour un montant ;
     - une ligne qui dit ce que mesure le KPI, prise dans la fiche de l'agent.
     - Le KPI de résultat est le plus grand, le levier vient ensuite, la qualité en dernier.
   - **Le graphique principal**, SVG fait main, une ligne par mois de janvier à décembre 2026 :
     - **Agent 1 :** taux de capture des traités et des témoins. Trait vertical au 1er septembre, avec l'étiquette « Lancement de l'agent ». Étiquettes directes au bout des lignes, pas de légende séparée.
     - **Agent 2 :** CAC moyen par mois, avec en pointillé la même saison 2025.
   - **Le détail :**
     - agent 1 : un tableau des groupes traités (capture avant, capture pendant, pays activés, actions acceptées), trié par gain ;
     - agent 2 : un tableau par pays (CAC avant, CAC pendant, nouveaux clients, conversion).
   - **Les hypothèses du pilote :** un bloc repliable qui reprend `HYPOTHESES_PILOTE` en phrases simples. Exemple : « Chez les groupes traités, un pays couvert inactif a 15 % de chances par mois d'avoir son premier événement, contre 5 % chez les témoins. » Le jury doit voir que l'effet est une hypothèse.
4. **La projection 2027**, dans un dernier bloc, présentée comme une projection :
   - formule : chiffre d'affaires sous contrat 2027 = 346 millions d'euros × (capture 2026 + gain mesuré traités − témoins) × 15 % ;
   - avec le gain mesuré, la phrase dit ce que l'agent 1 rapporterait étendu à tous les groupes ;
   - même logique pour l'agent 2 avec le CAC et le nombre de nouveaux clients.

### Règles de design pour cette page (en plus de `crm/DESIGN.md`)

- **Couleurs :**
  - 2026 avant l'agent : sauge (l'historique) ;
  - avec l'agent et groupes traités : lime élan, avec un bord `#4B7A0F` pour le contraste ;
  - témoins et même saison 2025 : texte secondaire ;
  - rouge seulement pour un KPI qui se dégrade.
- **Chiffres :** tabulaires, montants au format « 2 000 € », grands montants en toutes lettres dans les phrases.
- **Graphiques :**
  - pas de camembert, pas de jauge, pas de double axe ;
  - axe des montants qui part de zéro ;
  - au survol ou au focus d'un point : le mois et la valeur exacte.
- **Accessibilité :** chaque graphique a un résumé en texte (`aria-describedby`) et un tableau équivalent accessible au clavier.
- **Aucune** tuile « gros chiffre et petit libellé » répétée, aucun dégradé, aucun emoji, aucune majuscule espacée.

### Ailleurs dans le CRM

- **Accueil :** une ligne sous la phrase-réponse, « LTV ÷ CAC : [valeur], [écart] depuis le lancement des agents », qui mène à `/impact`.
- **Fiche compte d'un groupe sous contrat :** son taux de capture, ses pays couverts actifs et inactifs, s'il est traité ou témoin, et les dernières propositions de l'agent 1 (`agent_actions`).

**Stop. Captures à 1440 px et 1024 px des deux onglets, et du bloc des hypothèses déplié.**

## Phase 5 : vérification finale

- `npm run build`, `npm run lint`, `npx tsc --noEmit` et `node --test` passent.
- Les chiffres affichés sur `/impact` sont identiques à ceux des vues (donne-moi la comparaison ligne par ligne).
- Relancer le générateur et le chargement donne exactement les mêmes chiffres.
- Aucune ligne existante n'a changé :
  - les 105 leads gardent `source_donnees = 'saisie'` et leur `lead_id` ;
  - le nombre de lignes « saisie » de chaque table est le même qu'en phase 0.
- Aucune clé dans le dépôt (`git grep` sur `service_role`, `eyJ`, `postgres://`).
- **`crm/README.md`** : une section « Données fictives 2026 », avec :
  - comment générer, calibrer, charger et supprimer ;
  - où sont les hypothèses ;
  - le rappel que ce ne sont pas des chiffres de Naboo.

## Fait quand

- [ ] Les tables des agents, `source_donnees` et `pilote_agents` sont en place, avec RLS.
- [ ] Le générateur est déterministe, ses tests passent, et le calibrage tient toutes les cibles à plus ou moins 5 %.
- [ ] Les données fictives sont chargées, sans toucher aux données existantes, et on peut les supprimer en une commande.
- [ ] Les vues donnent les trois KPIs de chaque agent, avant et pendant le pilote, traités contre témoins, et la même saison 2025.
- [ ] `/impact` montre pour chaque agent son problème concret, ses trois KPIs qui s'améliorent par rapport à 2026, le graphique de preuve et les hypothèses, avec le bandeau de données fictives.
- [ ] LTV ÷ CAC apparaît sur l'accueil et sur `/impact`.
- [ ] Build, lint, typecheck et tests passent ; aucune clé dans le dépôt.

À chaque arrêt, donne : ce qui est fait, les fichiers créés ou modifiés, ce que tu as vérifié et comment, et ce qui reste à décider par moi. Pas de récit de ton raisonnement.
