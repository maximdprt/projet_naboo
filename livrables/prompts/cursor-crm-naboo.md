Tu es un ingénieur full-stack senior et un designer produit. Tu construis le CRM interne de Naboo, branché sur une base Supabase qui existe déjà. Tu travailles en mode Agent, par phases. Tu t'arrêtes à la fin de chaque phase pour me montrer le résultat et attendre mon « go ».

## Contexte (à garder en tête du début à la fin)

- Naboo : plateforme B2B qui organise les séminaires et événements des grandes entreprises. Un seul interlocuteur, une seule facture.
- Modèle économique : Naboo garde 15 % de chaque réservation (10 % payés par le prestataire, 5 % par le client). Chiffre d'affaires = montant réservé × 0,15.
- Notre pari : ×10 sur le chiffre d'affaires en 2027, en signant des **contrats multinationaux** au niveau du groupe. Un contrat signé avec le groupe oblige toutes ses filiales, dans tous les pays, à passer par Naboo, quel que soit le pays du siège.
- La question que le CRM doit trancher en 5 secondes : **quel groupe signer en contrat multinational, dans quels pays, et qui décide ?**
- La question du CEO de cette semaine, qui est l'écran d'accueil : **« Qui j'appelle cette semaine, et combien on signe d'ici le 31 décembre ? »**
- Naboo appelle son propre tableau de bord client la « Control Tower ». Notre CRM est la tour de contrôle côté Naboo : celle de l'équipe commerciale.
- Utilisateurs : des key account managers (KAM) et des commerciaux, sur ordinateur portable, et le CEO qui veut la réponse d'abord.
- Langue de l'interface : français. Boutons et actions à l'infinitif (« Convertir le lead », « Ajouter une activité »), phrases courtes, montants au format français (« 380 000 € »).

## La base Supabase existante (source de vérité : ne la devine pas, lis-la)

Projet Supabase : référence `xyvffpguoavvhbwwubem`, organisation « CRM_naboo ». Le schéma est aussi dans le repo, dans `livrables/supabase/01-tables.sql`, `02-exemples.sql` et `03-leads-events-requetes.sql`. Lis ces trois fichiers avant tout.

Tables (schéma `public`), noms de colonnes à reprendre EXACTEMENT :

- `companies` : `id`, `nom`, `pays`, `secteur`, `statut` (prospect, en cours, client, sous contrat, perdu), `filiale` (id du groupe parent ; vide pour un groupe), `owner_id` (texte : le responsable de la relation), `siret_ein`, `nb_employee`, `type` (CAC 40, S&P 500, aucun).
- `contacts` : `contact_id`, `company_id`, `first_name`, `last_name`, `email` (unique), `job_title`, `is_decision_maker`, `lifecycle_stage` (lead, qualifié, client, perdu), `source`, `created_at`.
- `deals` : `deal_id`, `company_id`, `contact_id`, `type` (multinational, pays, extension, renouvellement), `amount` (chiffre d'affaires annuel attendu, euros), `countries_covered` (texte, codes pays séparés par des virgules, ex. « FR, US, DE »), `stage` (découverte, proposition, négociation, gagné, perdu), `probability` (0 à 1), `close_date`, `lost_reason`.
- `activities` : `activity_id`, `type` (appel, email, réunion, démo, note), `occurred_at`, `note`, `done_by`, `contact_id`, `company_id`, `deal_id`, `next_action_at`.
- `leads` : `lead_id`, `email`, `company_name`, `country`, `source`, `status` (nouveau, contacté, qualifié, converti, perdu), `owner_id`, `created_at`, `first_response_at`, `converted_contact_id`.
- `events` : `event_id`, `company_id`, `deal_id`, `event_date`, `venue_country`, `participants`, `amount_booked`, `status` (devis, confirmé, livré, annulé), `csat` (sur 10), `revenue` (colonne calculée par la base : `amount_booked × 0,15`, en lecture seule).

Vues :
- `v_qui_jappelle_cette_semaine` : `raison`, `compte`, `responsable`, `contact`, `valeur_ponderee`, `echeance`.
- `v_combien_on_signe_31_decembre` : `type_de_deal`, `deals`, `montant_brut`, `montant_pondere` (une ligne « Total »).

Sécurité : RLS activée sur les 6 tables, **aucune policy** pour l'instant. La clé publique ne lit donc rien. Les données d'exemple sont réelles pour les noms d'entreprises (clients cités publiquement) et fictives pour les personnes, emails et montants.

## Règles absolues

1. Tu ne modifies JAMAIS une table, une colonne, une contrainte ou une vue existante sans me montrer le SQL et attendre mon accord écrit. Toute modification de la base passe par un fichier de migration versionné dans `crm/supabase/migrations/`.
2. Tu ne supprimes aucune donnée. Aucun `drop`, aucun `delete` sur la base.
3. Aucune clé, aucun token, aucune URL de connexion avec mot de passe dans le code, les commits, les captures ou ta réponse. Variables d'environnement uniquement : `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` dans `crm/.env.local` (ajouté au `.gitignore`), et un fichier `crm/.env.example` sans valeurs. La clé `service_role` ne va JAMAIS dans le navigateur ni dans le repo.
4. Tu travailles UNIQUEMENT dans un nouveau dossier `crm/` à la racine du repo. Tu ne touches pas à `.claude/`, `livrables/`, `tools/`, `tests/`, `schema.sql`, `README.md`, `CLAUDE.md`, `CHANGELOG.md`, `.github/`.
5. Tu livres ce qui est demandé ici, rien de plus : pas de mode sombre, pas de multi-langue, pas de notifications, pas de tableau de bord générique « analytics ».
6. Stop et demande-moi avant : d'ajouter une dépendance non listée ci-dessous, de modifier la base, de créer un compte ou un projet, de lancer une commande qui écrit en dehors de `crm/`.

## Stack (imposée)

- Next.js, dernière version stable, App Router, TypeScript strict, Server Components par défaut, Server Actions pour les écritures.
- `@supabase/supabase-js` et `@supabase/ssr` (client serveur avec cookies, middleware de session).
- Tailwind CSS. Pas de bibliothèque de composants complète (pas de shadcn par défaut, pas de MUI). Tu écris des composants simples et propres. `lucide-react` autorisé pour quelques icônes fonctionnelles.
- Types TypeScript générés depuis la vraie base (outil `generate_typescript_types` du MCP Supabase, ou `supabase gen types`), rangés dans `crm/src/lib/database.types.ts`. Aucun type écrit à la main pour les tables.
- Formatage : `Intl.NumberFormat('fr-FR')` pour les montants (« 380 000 € ») et `Intl.DateTimeFormat('fr-FR')` pour les dates. Une seule constante `COMMISSION = 0.15` dans `crm/src/lib/naboo.ts`.

## Phase 0 : lire avant d'écrire (lecture seule)

1. Lis les trois fichiers SQL de `livrables/supabase/` et `livrables/supabase/README.md`.
2. Via le MCP Supabase (mode lecture seule), liste les tables, colonnes, contraintes, vues et le nombre de lignes de chaque table. Compare avec les fichiers.
3. Lis aussi `.claude/skills/naboo/references/crm/views.md` et `.claude/skills/naboo/references/growth/pari.md` pour comprendre les vues attendues et le pari.

Livrable de la phase 0, en moins de 25 lignes : l'état réel de la base (tables, lignes, vues), les écarts avec les fichiers s'il y en a, et le plan des pages ci-dessous adapté à ce que tu as trouvé. **Stop. Attends mon go.**

## Phase 1 : accès sécurisé (modifie la base : accord obligatoire)

1. Propose une migration `crm/supabase/migrations/<horodatage>_policies_authenticated.sql` qui ajoute, pour les 6 tables, des policies `select`, `insert`, `update` réservées au rôle `authenticated` (pas de `delete`, pas d'accès `anon`). Les vues sont déjà en `security_invoker`, elles suivront ces règles.
2. Montre-moi le SQL. **Stop. Attends mon accord.** Puis applique-le et vérifie avec les advisors de sécurité Supabase qu'aucune alerte nouvelle n'apparaît.
3. Authentification : page `/connexion` avec lien magique par email (Supabase Auth). Middleware : toute page sauf `/connexion` exige une session.

Livrable : la migration appliquée, le résultat des advisors, la connexion qui marche. **Stop.**

## Phase 2 : direction artistique (avant toute page)

Écris d'abord `crm/DESIGN.md` (une page) avec la palette, la typographie, la grille et les composants clés. Applique-la ensuite en tokens Tailwind (`tailwind.config` ou variables CSS). Montre-moi `DESIGN.md` et un écran test avant de continuer.

**L'idée de design : une tour de contrôle des comptes multinationaux.** L'élément signature, que l'on reconnaît au premier coup d'œil, est la **bande pays** : pour chaque groupe, une rangée de pastilles de codes pays (FR, US, DE, GB, ES…), une par filiale ou par pays couvert.
- Pays couvert par un contrat signé (deal `gagné`, pays dans `countries_covered`) : pastille pleine, couleur « contrat ».
- Filiale présente mais pays non couvert : pastille contour, couleur « à ouvrir ». C'est l'opportunité du pari, elle doit sauter aux yeux.
- Pays d'un deal en cours : pastille hachurée ou en pointillés, couleur « en négociation ».
La bande pays apparaît dans la liste des comptes, sur la fiche compte et dans le pipeline. Le reste de l'interface est calme et dense, au service de cet élément.

Palette (base froide, précise, pas de beige) :
- fond `#F5F6F8`, surfaces `#FFFFFF`, filets `#E3E6EB`, texte `#141820`, texte secondaire `#5B6472` ;
- contrat signé : vert profond `#0E7A5C` ;
- à ouvrir (opportunité) : ambre `#C77A12` ;
- en négociation : bleu `#2F5BD3` ;
- alerte et fuite (lead sans réponse depuis plus d'une heure, deal sans activité, compte qui ne réserve plus) : rouge `#B83A32`.
Chaque couleur a un sens, et un seul. Contraste texte AA partout.

Typographie : « Schibsted Grotesk » (Google Fonts, via `next/font`) pour toute l'interface, chiffres tabulaires (`font-variant-numeric: tabular-nums`) dans les tableaux et montants. Échelle : 12, 14, 16, 20, 28, 40 px. Poids 400 et 600 seulement. Pas de deuxième police, pas de police monospace pour les libellés.

Mise en page : barre latérale fixe de 232 px (navigation), contenu sur une grille à 12 colonnes, densité « outil de travail » : lignes de tableau de 44 px, espacements de 4, 8, 12, 16, 24, 32 px. Coins arrondis : 6 px pour les contrôles, 10 px pour les panneaux, rien d'autre.

**Interdit (ce qui fait « généré par une IA ») :**
- dégradés, lueurs, ombres portées douces sous chaque carte, verre dépoli ;
- fond crème ou beige avec un accent terracotta ; fond quasi noir avec un vert acide ;
- tout découper en cartes identiques au même arrondi ; grilles de trois cartes « features » ;
- libellés en majuscules espacées au-dessus de chaque titre ; numéros décoratifs 01 / 02 / 03 ; flèches « → » ajoutées aux boutons ; séparateurs « · » entre métadonnées ;
- un mot du titre mis en couleur ou en italique ; emojis ; badges « Nouveau ✨ » ; animations d'entrée sur chaque bloc ;
- Inter, Poppins ou la police système par défaut.
Le mouvement est réservé aux réponses à une action (ouverture d'un panneau, confirmation d'enregistrement), 150 à 200 ms, désactivé si `prefers-reduced-motion`.

**Stop. Montre-moi DESIGN.md et l'écran test.**

## Phase 3 : les pages (dans cet ordre, une checkpoint par groupe de deux pages)

Chaque page a ses états vide, chargement (squelettes discrets) et erreur (message qui dit quoi faire). Chaque écriture passe par une Server Action, revalide la page et affiche une confirmation courte.

**1. `/` Cette semaine (accueil, la réponse au CEO d'abord)**
- En haut, une phrase-réponse en grand, construite depuis les vues : « Cette semaine : 9 appels. D'ici le 31 décembre : 338 000 € pondérés à signer. » (valeurs réelles, pas codées en dur).
- À gauche (8 colonnes) : la liste d'appels de `v_qui_jappelle_cette_semaine`, triée par échéance, groupée par `raison`, avec le responsable et le contact. Une ligne « lead sans réponse » est en rouge si le lead attend depuis plus d'une heure.
- À droite (4 colonnes) : le pipeline pondéré de `v_combien_on_signe_31_decembre` (montant pondéré en grand, montant brut en petit, une barre horizontale par type de deal, pas de camembert).
- Filtre par responsable (`owner_id`) en haut à droite, mémorisé dans l'URL.

**2. `/comptes` Comptes (groupes et filiales)**
- Tableau des **groupes** (`filiale` vide), une ligne par groupe : nom, indice (`type`), statut, responsable, **bande pays**, chiffre d'affaires des 12 derniers mois (somme de `events.revenue` du groupe et de ses filiales), pipeline pondéré ouvert.
- Les filiales s'affichent repliées sous leur groupe (déplier au clic), avec leur pays.
- Filtres : indice (CAC 40, S&P 500), statut, « pays à ouvrir » (groupes qui ont au moins une filiale non couverte). Recherche par nom.
- Tri par défaut : groupes avec le plus de pays à ouvrir en premier. C'est la liste de travail du pari.

**3. `/comptes/[id]` Fiche compte**
- En-tête : nom, indice, statut, responsable, bande pays en grand avec légende.
- Bloc « Qui décide » : contacts du groupe et de ses filiales, décideurs (`is_decision_maker`) en premier, pays de chaque contact. Un groupe sans décideur identifié affiche une alerte « Aucun décideur connu ».
- Bloc « Contrats et deals » : deals du groupe, type, pays couverts, étape, probabilité, montant, échéance.
- Bloc « Événements » : événements réservés (date, pays du lieu, participants, montant, chiffre d'affaires, note). Indicateur de fuite : si le compte avait un événement il y a plus de 10 mois et aucun depuis, afficher « Pas de nouvelle réservation depuis [date] » en rouge. C'est la piste du cours : « réservent-ils à nouveau l'an prochain ? ».
- Bloc « Activités » : chronologie, et un formulaire court pour ajouter une activité (type, note, prochaine action).
- Action « Ouvrir un pays » : crée un deal de type `extension` prérempli avec le pays choisi.

**4. `/pipeline` Pipeline**
- Colonnes par étape (`découverte` → `proposition` → `négociation` → `gagné` / `perdu`), cartes compactes : compte, type (les deals `multinational` ont un repère visible), pays couverts en mini-pastilles, montant, probabilité, échéance.
- En tête de colonne : nombre de deals, montant brut, montant pondéré.
- Changer d'étape par glisser-déposer OU par un menu sur la carte (les deux au clavier aussi). Passer en `perdu` exige `lost_reason`.
- Un deal sans activité depuis 45 jours porte un repère rouge (« sans activité depuis X jours »).

**5. `/leads` Leads (speed to lead)**
- Boîte de réception triée par ancienneté, avec un chronomètre depuis `created_at` pour les leads `nouveau` sans `first_response_at` : vert sous 30 minutes, ambre de 30 à 60 minutes, rouge au-delà d'une heure.
- Actions : « Marquer comme contacté » (renseigne `first_response_at`), « Convertir » (crée le contact, le rattache à une company existante ou en crée une, renseigne `converted_contact_id` et passe le lead en `converti`), « Perdu ».
- En haut : délai médian de première réponse sur 30 jours et part des leads répondus en moins d'une heure.

**6. `/evenements` Événements**
- Liste filtrable par statut, pays du lieu et compte. Totaux en haut : montant réservé et chiffre d'affaires (colonne `revenue`), sur l'année en cours.
- Formulaire « Ajouter un événement » rattaché à une company et, si besoin, à un deal.

Après les pages 1-2, puis 3-4, puis 5-6 : **Stop et montre-moi des captures à 1440 px et 1024 px.**

## Phase 4 : vérification finale

- `npm run build`, `npm run lint` et `tsc --noEmit` passent sans erreur.
- Toutes les requêtes passent par le client Supabase serveur authentifié ; aucune requête n'utilise la clé `service_role`.
- Navigation complète au clavier, focus visible, contrastes AA, `prefers-reduced-motion` respecté.
- Les valeurs de l'accueil correspondent à un `select * from v_combien_on_signe_31_decembre;` lancé dans Supabase.
- Un `crm/README.md` court : installation, variables d'environnement (noms seulement), lancement, et la liste des pages avec la question à laquelle chacune répond.

## Fait quand

- [ ] La phase 0 a produit l'état réel de la base, et le plan a été validé.
- [ ] Les policies `authenticated` sont appliquées par migration, sans alerte nouvelle des advisors ; la connexion par lien magique fonctionne.
- [ ] `DESIGN.md` existe et l'interface le respecte ; aucun élément de la liste « Interdit ».
- [ ] Les 6 pages fonctionnent sur les vraies données, avec états vide, chargement et erreur.
- [ ] La bande pays est présente sur les comptes, la fiche compte et le pipeline, et distingue contrat, à ouvrir et en négociation.
- [ ] L'accueil répond en une phrase à « Qui j'appelle cette semaine, et combien on signe d'ici le 31 décembre ? ».
- [ ] Build, lint et typecheck passent ; aucune clé dans le repo.

À chaque arrêt, donne : ce qui est fait, les fichiers créés ou modifiés, ce que tu as vérifié et comment, et ce qui reste à décider par moi. Pas de récit de ton raisonnement.
