Tu es un ingénieur full-stack senior et un designer produit exigeant. Tu fais évoluer le CRM interne de Naboo qui existe déjà dans `crm/` (commit « CRM V1 » sur `main`). Tu travailles en mode Agent, par phases. Tu t'arrêtes à la fin de chaque phase pour me montrer le résultat et attendre mon « go ».

Cette version a trois buts :
1. habiller le CRM aux vraies couleurs de Naboo ;
2. en faire l'outil du pari : ×10 sur le chiffre d'affaires en 2027 grâce aux contrats multinationaux ;
3. brancher le scoring des leads (fit × intent) déjà calculé dans Supabase, en temps réel, avec la meilleure ergonomie possible.

## Contexte (à garder en tête du début à la fin)

- Naboo : plateforme B2B qui organise les séminaires et événements des grandes entreprises. Un seul interlocuteur, une seule facture.
- Modèle économique : Naboo garde 15 % de chaque réservation (10 % payés par le prestataire, 5 % par le client). Chiffre d'affaires = montant réservé × 0,15. La constante `COMMISSION = 0.15` existe déjà dans `crm/src/lib/naboo.ts`.
- Le pari du groupe : passer de 17 millions d'euros de chiffre d'affaires (2025, seul chiffre public) à 170 millions d'euros en 2027, en signant des **contrats multinationaux** au niveau du groupe. Un contrat signé avec le groupe oblige toutes ses filiales, dans tous les pays, à réserver via Naboo, quel que soit le pays du siège.
- Le plan chiffré du pari (source : `.claude/skills/naboo/references/growth/pari.md`) :
  - 405 groupes cibles (CAC 40 et S&P 500) ;
  - en gagner un quart (101 groupes) à environ 2,5 millions d'euros de volume par an chacun : environ 38 millions d'euros de chiffre d'affaires ;
  - le reste, environ 115 millions d'euros, vient de l'expansion des comptes déjà clients : nouveaux pays, nouvelles équipes, budgets sous contrat enfin réservés.
  - Conclusion à faire sentir dans l'interface : le ×10 repose autant sur l'expansion des comptes signés que sur la conquête.
- La question que le CRM doit trancher en 5 secondes : **quel groupe signer en contrat multinational, dans quels pays, et qui décide ?**
- La question du CEO, qui reste l'écran d'accueil : **« Qui j'appelle cette semaine, et combien on signe d'ici le 31 décembre ? »**
- Naboo appelle son tableau de bord client la « Control Tower ». Notre CRM est la tour de contrôle côté équipe commerciale.
- Utilisateurs : des key account managers (KAM France, KAM États-Unis, KAM Europe), des commerciaux, sur ordinateur portable (1024 à 1680 px), et le CEO qui veut la réponse d'abord.
- Langue : français. Boutons à l'infinitif (« Marquer comme contacté »), phrases courtes, montants au format français (« 380 000 € »), grands montants en toutes lettres dans les phrases (« 170 millions d'euros »).

## Point de départ : ce qui existe déjà (lis-le, ne le devine pas)

### Le code dans `crm/`

Next.js 16.5 (App Router, `proxy.ts` à la place du middleware), React 19.3, TypeScript, Tailwind 4.3 (jetons dans `@theme` de `src/app/globals.css`), `@supabase/ssr`, `lucide-react`. Lis `crm/AGENTS.md` : cette version de Next.js diffère de ce que tu connais, consulte `node_modules/next/dist/docs/` avant d'écrire.

Pages : `/` Cette semaine, `/comptes`, `/comptes/[id]`, `/pipeline`, `/leads`, `/evenements`, `/connexion`. Composants : `bande-pays.tsx`, `ui.tsx` (Panneau, Badge, EtatVide, EnTete…), `navigation.tsx`, `filtre-url.tsx`, `recherche.tsx`, `formulaire.tsx`. Logique : `lib/naboo.ts`, `lib/bande.ts`, `lib/comptes.ts`. Direction artistique actuelle : `crm/DESIGN.md` (palette froide verte, ambre, bleue, rouge ; Schibsted Grotesk). Mode dev : connexion automatique par `CRM_DEV_EMAIL` et `CRM_DEV_PASSWORD`.

### La base Supabase (projet `xyvffpguoavvhbwwubem`) a changé depuis la V1

Fichiers de référence, à lire avant tout : `livrables/supabase/README.md`, puis `01` à `09` dans `livrables/supabase/`, et `livrables/scoring-leads.md` (le système de scoring expliqué). Les fichiers `06` à `09` sont **déjà appliqués**.

1. **Sécurité (06 à 09).** L'accès n'est plus « tout utilisateur connecté » : seuls les emails de la table `team_members` (`email`, `full_name`, `role` parmi admin, KAM, commercial, opérations, direction, `active`) lisent et écrivent, via la fonction `public.is_team_member()`. Les policies `*_authenticated` de ta migration `crm/supabase/migrations/20261208120000_policies_authenticated.sql` ont été **supprimées** : ne la rejoue jamais. Aucun accès `anon`, aucune policy `delete`.
2. **Temps réel.** Publication `supabase_realtime` active sur `companies`, `contacts`, `deals`, `activities`, `leads`, `events`, avec `replica identity full`.
3. **Colonnes ajoutées à `leads` (04)** : `first_name`, `last_name`, `phone`, `job_title`, `stock_index` (CAC 40, S&P 500, aucun), `subsidiary_country` (pays de la filiale du contact), `employees` (effectif du groupe), `data_issues` (problèmes de qualité détectés). `country` = pays du siège. `owner_id` est rempli automatiquement par région (KAM France, KAM États-Unis, KAM Europe) par le trigger `leads_route`.
4. **Une seule table de leads (08).** Les tables `lead_scores` et `leads_rejetes` n'existent plus. Tous les leads, y compris les 16 écartés au tri, sont dans `leads`, avec leur score et les informations pour le commercial. Ne cherche aucune autre table de leads.
5. **Scoring (07 à 09)**, calculé par la base à chaque écriture (trigger), jamais par le front. Colonnes de `leads` en lecture seule pour l'application :
   - `fit_score`, `intent_score` (0 à 100), `lead_score` (leur moyenne), `priority` (P1 à P4), `segment` (« À appeler cette semaine », « À nurturer », « Piège : ne pas courir après », « Ne pas contacter ») ;
   - `score_reason` : pourquoi ce score, en une phrase ; `score_details` : le détail des points, séparés par « ; » (ex. « poste Head of People (décide du budget séminaires) : +40 ; taille 160000 salariés : +30 ; ICP S&P 500 : +20 ; … ») ;
   - `persona` (décideur, organisateur, influenceur, hors persona, à qualifier) ;
   - qualité : `email_valid`, `identity_verified` (faux pour un email personnel : fit plafonné à 40), `duplicate_of` (lead d'origine d'un doublon, toujours P4), `data_issues` ;
   - pour le commercial : `best_channel` (téléphone, email, LinkedIn, aucun), `next_action`, `next_action_` (l'échéance : une heure après l'arrivée pour un P1 sans réponse), `description_leads` (l'angle d'approche : comment parler du contrat multinational à cette personne), `call_opener` (la première phrase à dire), `qualification_questions` (les trois questions du premier échange), `nurture_track` (la séquence d'un P2), `buying_committee` (les autres personnes de la même entreprise), `gap_to_p1` (ce qui manque pour passer P1) ;
   - contexte : `industry` (secteur, déduit du nom), `company_id` (compte déjà dans `companies`), `score_breakdown` (JSON : un objet par critère avec `axe`, `critere`, `valeur`, `points`, `max`), `score_confidence` et `data_completeness` (fiabilité du score), `potential_tier`, `potential_volume`, `potential_revenue` (valeur potentielle du compte, hypothèse du projet).
   - Noms choisis par le groupe dans le Table Editor, à respecter tels quels : `description_leads` et `next_action_`. La colonne `scored_at` n'existe plus.
   - Règle des quadrants : fit ≥ 60 et intent ≥ 60 → P1 ; fit ≥ 60 seul → P2 ; intent ≥ 60 seul → P3 (piège) ; sinon P4. Le seuil 60 vient de la base : ne l'écris qu'une fois, dans une constante `SEUIL_SCORE = 60` de `lib/naboo.ts`, uniquement pour dessiner les lignes du graphique.
   - Fit = poste (35) + taille du groupe (25) + ICP CAC 40 ou S&P 500 (15) + secteur (10) + dimension multinationale (15). Intent = source (50) + fraîcheur (25) + comité d'achat (15) + engagement (10). Garde-fous : email personnel = fit plafonné à 40 ; doublon = P4.
   - `scoring_rules` : `rule_id`, `category` (job_title, source ou industry), `value` (en minuscules), `points` (0 à 60), `label`, `persona` (pour les postes). L'équipe peut lire, créer et modifier (pas supprimer).
   - Fonction `rescore_leads()` (RPC, renvoie le nombre de leads recalculés). Les triggers rescorent seuls à chaque insertion ou modification d'un lead.
   - Vue `v_leads_chauds` : `lead_id`, `region` (pays de la filiale, sinon du siège), `responsable`, `priority`, `segment`, `lead_score`, `fit_score`, `intent_score`, `first_name`, `last_name`, `rang` et `rang_region` (ordre d'appel : priorité, valeur potentielle, score, ancienneté), `lead_id`, `region`, `responsable`, `priority`, `segment`, `lead_score`, `fit_score`, `intent_score`, `score_confidence`, `first_name`, `last_name`, `job_title`, `persona`, `company_name`, `stock_index`, `industry`, `email`, `phone`, `best_channel`, `source`, `status`, `next_action`, `next_action_`, `echeance_statut` (en retard, dans l'heure, à venir), `potential_tier`, `potential_revenue`, `score_reason`, `gap_to_p1`, `description_leads`, `call_opener`, `qualification_questions`, `buying_committee`, `minutes_depuis_arrivee`. Elle ne garde que les leads nouveau, contacté ou qualifié, sans les doublons.
   - Vue `v_qui_jappelle_cette_semaine` : la raison « lead sans réponse » est devenue **« lead chaud (P1) sans réponse »** (seuls les P1 sans réponse). L'accueil doit suivre.
6. État actuel : 105 leads scorés, dont 48 P1 (29 aux États-Unis, 19 en France), 19 P2, 29 P3, 9 P4 (dont 1 doublon).

## Règles absolues

1. **Aucune modification de la base dans cette version.** Pas de migration, pas de `create`, `alter`, `drop`, `delete`. Tout ce qu'il faut existe. Si une donnée te manque, arrête-toi et demande-moi.
2. Aucune clé, aucun token, aucun mot de passe dans le code, les commits, les captures ou tes réponses. Seulement `NEXT_PUBLIC_SUPABASE_URL` et `NEXT_PUBLIC_SUPABASE_ANON_KEY` (clé publique) dans `crm/.env.local`. La clé `service_role` ne va jamais dans le navigateur ni dans le repo.
3. Tu travailles uniquement dans `crm/`. Tu ne touches pas à `.claude/`, `livrables/`, `tools/`, `tests/`, `schema.sql`, `README.md`, `CLAUDE.md`, `CHANGELOG.md`, `.github/`.
4. Dépendances : aucune nouvelle. Les graphiques sont en SVG écrit à la main. Si tu penses qu'une dépendance est indispensable, demande avant.
5. Tu livres ce qui est demandé ici, rien de plus : pas de mode sombre, pas de multi-langue, pas de notifications navigateur, pas de page « analytics » générique.
6. Tu conserves ce qui marche : noms de colonnes, Server Actions, filtres dans l'URL, états vide, chargement et erreur.

## Phase 0 : lire avant d'écrire (lecture seule)

1. Lis `crm/` en entier, `crm/DESIGN.md`, `livrables/supabase/README.md`, les fichiers `01` à `09`, `livrables/scoring-leads.md`, `.claude/skills/naboo/references/growth/pari.md`.
2. Régénère les types depuis la vraie base (`generate_typescript_types` du MCP Supabase ou `supabase gen types`) dans `crm/src/lib/database.types.ts`. Vérifie la présence de `scoring_rules`, `team_members`, `v_leads_chauds` et des colonnes de scoring de `leads`, et l'absence de `lead_scores` et `leads_rejetes`.
3. Ajoute en tête de `crm/supabase/migrations/20261208120000_policies_authenticated.sql` un commentaire : « REMPLACÉE par livrables/supabase/06 à 09 (déjà appliqués). Ne pas rejouer. » Ne supprime pas le fichier.
4. Vérifie que le compte de dev (`CRM_DEV_EMAIL`) figure dans `team_members` : `select email, role, active from team_members;` en lecture. S'il n'y est pas, toutes les pages seront vides : arrête-toi et dis-le-moi, je l'ajouterai moi-même.

Livrable, en moins de 25 lignes : ce que tu as lu, les types régénérés, les écarts entre le code V1 et la base actuelle (ex. la raison renommée sur l'accueil), et ton plan. **Stop. Attends mon go.**

## Phase 1 : la palette et la typographie de Naboo

Réécris `crm/DESIGN.md` (une page) puis les jetons `@theme` de `globals.css`. Garde les noms de jetons quand le sens ne change pas, pour limiter les modifications dans les composants. Montre-moi un écran test (l'accueil) avant d'aller plus loin.

### Les couleurs mesurées sur naboo.app, et le sens qu'on leur donne

Une couleur, un sens. Chaque couleur de sens a trois tons : plein (formes, barres, pastilles), texte (lisible, AA) et clair (fond teinté).

| Jeton | Valeur | Sens dans le CRM |
|---|---|---|
| `fond` | `#F7F8F4` | fond de page (le blanc cassé froid de Naboo) |
| `surface` | `#FFFFFF` | panneaux, tableaux |
| `filet` | `#E1E2DC` | séparateurs, bordures de 1 px |
| `texte` (encre) | `#030302` | texte principal ; **contrat signé** (pastille pleine encre, texte blanc, 20,6:1) |
| `texte-2` | `#71726E` | texte secondaire, 14 px minimum (4,5:1 sur le fond) |
| `texte-3` | `#3E3F3C` | libellés secondaires qui doivent rester très lisibles |
| `elan` (lime) | `#A2DE1E` ; texte `#4B7A0F` ; clair `#F1F9E0` | **ce qui fait avancer le ×10** : bouton principal (fond lime, texte encre, 12,8:1), leads P1 « à appeler », progression vers l'objectif |
| `cours` (violet) | `#7F2FFF` ; clair `#F1EAFF` | **en cours** : deal ouvert, pays en négociation (pastille en pointillés violets), lead contacté. Texte violet sur blanc : 5,6:1 |
| `ouvrir` (pêche) | `#F3BC77` ; texte et contour `#8A5410` ; clair `#FCEEDB` | **opportunité** : pays à ouvrir, leads P2 à nurturer. Le pêche pur (1,7:1) ne sert jamais seul : toujours avec le contour ou le texte `#8A5410` |
| `realise` (sauge) | `#AABBA5` ; texte `#4E6148` ; clair `#EEF2EC` | **déjà acquis, historique** : chiffre d'affaires 2025, réalisé sur l'année |
| `ecarte` (lavande) | `#96A1BD` ; texte `#5A6585` ; clair `#EEF0F5` | **écarté** : leads P3 « piège », leads rejetés |
| `alerte` | `#B42318` ; clair `#FBEAE8` | **fuite seulement** : lead P1 sans réponse depuis plus d'une heure, deal sans activité depuis 45 jours, compte qui ne réserve plus |

Règles :
- Le lime est rare : un bouton principal par écran, les P1, la barre de progression. Jamais en fond de grande zone, jamais en texte (1,6:1 sur blanc). Une barre ou une forme lime porte un bord de 1 px `#4B7A0F` pour atteindre 3:1 (contraste des éléments graphiques).
- Bouton secondaire : contour `filet`, texte encre. Bouton destructif : n'existe pas (pas de suppression).
- Anneau de focus : 2 px encre, décalé de 2 px, sur tout élément interactif.
- La bande pays garde ses trois états, distingués par la forme **et** la couleur : contrat = pastille pleine encre ; en négociation = contour en pointillés violet ; à ouvrir = fond pêche clair, contour plein et texte `#8A5410`. Mets à jour `bande-pays.tsx` et sa légende.
- Badges de priorité : P1 fond `elan` clair + texte `#4B7A0F` ; P2 pêche clair + `#8A5410` ; P3 lavande clair + `#5A6585` ; P4 texte-2 sans fond.

### Typographie

Naboo utilise des polices sous licence (Phonic pour le texte, Saans SemiMono, Wagram pour les titres). Ne les télécharge pas depuis un site tiers.
- Si l'équipe dépose les fichiers de licence dans `crm/src/fonts/`, charge Phonic avec `next/font/local`.
- Sinon, garde **Schibsted Grotesk** (déjà en place), seule police. Pas de police monospace pour les libellés.
- Poids 400 et 600. Échelle : 12, 14, 16, 20, 28, 40 px. Chiffres tabulaires partout où il y a des nombres. Interlignage 1,4 pour le texte, 1,15 pour les titres de 28 et 40 px.

### Ce qui fait « généré par une IA » : interdit

- Fond quasi noir avec un accent lime : c'est le cliché numéro un, et notre palette y mène tout droit. Le fond reste `#F7F8F4`, partout, toujours.
- Dégradés, lueurs, ombres douces sous chaque carte, verre dépoli, formes floues décoratives.
- Tout découper en cartes identiques ; grilles de trois cartes ; une grosse statistique et un petit libellé répétés en rangée de quatre tuiles.
- Libellés en majuscules espacées ; numéros décoratifs 01 / 02 / 03 ; « → » dans les boutons ; séparateurs « · » entre métadonnées ; un mot du titre en couleur ou en italique.
- Emojis ; badges « Nouveau ✨ » ; point vert qui clignote pour dire « en direct » ; animations d'entrée sur chaque bloc ; camemberts et jauges circulaires.
- Inter, Poppins, la police système par défaut.

Le mouvement répond à une action seulement (ouvrir un détail, confirmer un enregistrement, une ligne qui change de priorité en temps réel) : 150 à 200 ms, `ease-out`, désactivé avec `prefers-reduced-motion`.

**Stop. Montre-moi DESIGN.md et l'accueil à 1440 px et 1024 px.**

## Phase 2 : accès réservé à l'équipe et temps réel

1. **Écran « Accès en attente ».** Dans `src/app/(crm)/layout.tsx`, lis la ligne de l'utilisateur dans `team_members` (`.eq('email', email)`). La RLS ne montre cette table qu'aux membres : aucune ligne = pas membre. Dans ce cas, n'interroge aucune autre table et affiche un écran calme : « Ton compte [email] n'est pas encore dans l'équipe Naboo. Demande à un admin d'ajouter ton email. » avec le bouton « Se déconnecter ». Affiche le nom et le rôle du membre en bas de la barre latérale.
2. **Client navigateur.** Crée `src/lib/supabase/browser.ts` avec `createBrowserClient` de `@supabase/ssr` (clé publique, session lue dans les cookies). Il sert uniquement au temps réel.
3. **Hook de temps réel.** Crée un composant client `<EnDirect tables={[...]}/>` qui s'abonne aux `postgres_changes` des tables demandées et appelle `router.refresh()` avec un délai de regroupement de 600 ms. Il affiche, discrètement en haut à droite, « À jour à 14 h 32 » (texte-2, 12 px, sans pastille animée), et « Connexion perdue : les données peuvent dater » en alerte si le canal tombe. Il se désabonne au démontage.
4. Branche-le sur : l'accueil (`leads`, `activities`, `deals`), `/leads` (`leads`, `scoring_rules`), `/pipeline` (`deals`, `activities`), `/comptes/[id]` (`deals`, `activities`, `events`, `contacts`).
5. Test : ouvre deux onglets, passe un lead en « contacté » dans l'un, vérifie que l'autre se met à jour sans recharger.

**Stop. Montre-moi l'écran d'accès en attente (avec un compte hors équipe si possible) et le test des deux onglets.**

## Phase 3 : la page Leads devient la salle de tri (fit × intent)

Route `/leads`. Question en tête de page : « Qui appeler maintenant, et qui laisser de côté ? »

1. **Phrase-réponse**, calculée en direct depuis `v_leads_chauds` : « 48 leads à appeler cette semaine : 29 aux États-Unis, 19 en France. » Dessous, en texte-2 : « 19 à nurturer, 29 pièges à ne pas courir, 9 à ne pas contacter. »
2. **Onglets de région** (filtre `?region=` dans l'URL) : Toutes, États-Unis, France, Europe, avec le nombre de P1 de chacune. Le responsable de la région s'affiche à côté (« KAM États-Unis »).
3. **Le quadrant**, à gauche (4 colonnes), en SVG fait main de 320 × 320 px :
   - axe horizontal : fit (0 à 100), axe vertical : intent (0 à 100), une ligne fine à 60 sur chaque axe ;
   - les quatre zones portent leur nom en clair, directement dans le graphique, avec leur effectif : « À appeler cette semaine (48) » en haut à droite, « Piège : ne pas courir après (29) » en haut à gauche, « À nurturer (19) » en bas à droite, « Ne pas contacter (9) » en bas à gauche ;
   - un point par lead, de 6 px, à la couleur de sa priorité ; les points superposés sont légèrement décalés (jitter déterministe à partir de `lead_id`) ;
   - au survol ou au focus clavier d'un point : nom, entreprise, fit et intent ; au clic : la ligne correspondante s'ouvre dans la liste ;
   - un clic sur une zone filtre la liste (`?segment=`), un second clic retire le filtre.
4. **La liste**, à droite (8 colonnes), groupée par priorité, P1 d'abord, puis dans l'ordre de `rang` (valeur potentielle, score, ancienneté) :
   - une ligne de 52 px : nom et poste ; entreprise et indice (CAC 40, S&P 500) ; région ; deux mini-barres de 48 px (fit et intent) avec leur valeur ; source ; chronomètre depuis l'arrivée (rouge au-delà d'une heure pour un P1 sans réponse) ;
   - au clic, la ligne se déplie sur « Pourquoi ce score » : chaque élément de `details`, une ligne par élément, avec les points alignés à droite en chiffres tabulaires (« Poste Head of People, décide du budget séminaires » à gauche, « +40 » à droite) ; total fit et total intent en bas ;
   - actions sur la ligne : « Marquer comme contacté », « Convertir », « Perdu » (Server Actions existantes) ; « Appeler » ouvre `tel:` et « Écrire » ouvre `mailto:` si le téléphone ou l'email existent ;
   - les P3 « piège » sont repliés par défaut, en lavande, avec la raison principale lisible tirée de `details` (« Poste hors persona ») ;
   - sous le nom, la phrase `score_reason` en texte-2 ; à droite, la valeur potentielle (`potential_revenue`, « 378 000 € par an possibles ») et la fiabilité si elle n'est pas haute ;
   - la ligne dépliée a trois parties :
     - « Pourquoi ce score » : `score_breakdown` en barres fines, une par critère (points sur maximum), fit puis intent, et `gap_to_p1` en dessous ;
     - « Comment l'aborder » : `next_action` avec `echeance_statut` (rouge si en retard), `best_channel`, `call_opener` (bouton « Copier »), `qualification_questions` en liste, `description_leads` ;
     - « Dans l'entreprise » : `buying_committee`, chaque nom cliquable vers sa ligne, et le lien vers le compte si `company_id` existe ;
   - pour un P2, `nurture_track` remplace l'accroche ;
   - un lead dont `email_valid` ou `identity_verified` est faux, ou dont `data_issues` est rempli, porte un repère « Données à vérifier » avec le texte au survol ;
   - un doublon (`duplicate_of` rempli) n'apparaît pas dans la liste principale ; sa fiche d'origine affiche « 1 doublon » avec un lien.
5. **Leads douteux** : un filtre « Données à vérifier » (`?qualite=a-verifier`) montre les leads à email personnel, email mal formé ou doublon, avec la raison. Il n'y a plus de page séparée.
6. **Réglages du scoring** : page `/reglages/scoring`, accessible depuis la barre latérale (section basse, à côté du compte).
   - Deux tableaux éditables, Postes (fit, 40 maximum) et Sources (intent, 60 maximum) : valeur, points, libellé. Modification en ligne, validation 0 à 60, enregistrement par Server Action.
   - « Ajouter un poste » et « Ajouter une source » (valeur enregistrée en minuscules).
   - Bouton principal « Recalculer les scores » : appelle `rpc('rescore_leads')`, puis confirme « 105 leads recalculés ».
   - Une phrase rappelle la règle : « Fit et intent à 60 ou plus : à appeler cette semaine. »

**Stop. Captures à 1440 px et 1024 px, plus une capture d'une ligne dépliée.**

## Phase 4 : l'outil du ×10 en 2027

### 4.1 Page `/objectif` « Objectif 2027 » (nouvelle entrée de navigation, en deuxième position)

Question en tête : « Où en est-on du ×10, et d'où viendra la suite ? »

Constantes dans `lib/naboo.ts`, avec leur source en commentaire : `CA_2025 = 17_000_000` (fait public), `OBJECTIF_CA = 170_000_000`, `ANNEE_OBJECTIF = 2027`, `GROUPES_CIBLES = 405`, `GROUPES_A_GAGNER = 101`.

1. **Phrase-réponse** : « Objectif 2027 : 170 millions d'euros de chiffre d'affaires. Le CRM suit aujourd'hui [X] € de chiffre d'affaires annuel signé et [Y] € pondérés en négociation. »
2. **La barre du ×10** : une barre horizontale pleine largeur, de 0 à 170 millions d'euros, avec un repère à 17 millions d'euros (2025, sauge) et les segments du CRM (signé en encre, pondéré en violet). Étiquettes directes au bout de chaque segment, pas de légende séparée. Si les montants du CRM sont trop petits pour être visibles à cette échelle, dis-le en clair sous la barre (« Le CRM ne contient pour l'instant qu'une douzaine de comptes : ils représentent [P] % de l'objectif. ») plutôt que de tricher sur l'échelle.
3. **D'où viendra la suite : trois leviers**, en tableau (pas en cartes) :
   | Levier | Ce que dit le plan | Ce que montre le CRM |
   |---|---|---|
   | Conquête : contrats multinationaux | 101 groupes à environ 2,5 millions d'euros de volume, soit environ 38 millions d'euros | groupes CAC 40 et S&P 500 signés en `multinational` (deal gagné) sur 101 ; deals multinationaux ouverts et leur montant pondéré |
   | Ouverture de pays | une part des 115 millions d'euros d'expansion | pays à ouvrir chez les groupes signés (bande pays) ; deals `extension` et `pays` ouverts |
   | Rétention et récurrence | l'autre part des 115 millions d'euros | deals `renouvellement` ; comptes sans nouvelle réservation depuis 10 mois (alerte) |
   Calcule chaque colonne « CRM » depuis `deals`, `companies` et `events`. `deals.amount` est le chiffre d'affaires annuel attendu.
4. **Le rythme** : « Pour gagner 101 groupes d'ici fin 2027, il faut signer environ [R] groupes par mois. Signés depuis le 1er janvier : [N]. » (R = groupes restants ÷ mois restants jusqu'au 31 décembre 2027, calculés à partir de la date du jour : environ 8 par mois en décembre 2026.)
5. Lien vers la carte des pays à ouvrir (4.2).

### 4.2 Carte des pays à ouvrir, sur `/comptes` (vue `?vue=carte`)

Un commutateur « Liste » / « Carte des pays » en haut de `/comptes`.
- Une ligne par groupe, une colonne par pays présent dans au moins un groupe (codes pays), triées par nombre de groupes où le pays est « à ouvrir ».
- Chaque case reprend l'état de la bande pays (contrat, en négociation, à ouvrir) ou reste vide. Cases de 28 px, en-têtes de colonnes figés.
- À droite de chaque ligne : nombre de pays à ouvrir et décideur connu (oui ou « Aucun décideur connu » en alerte).
- Clic sur une case « à ouvrir » : ouvre la fiche compte avec l'action « Ouvrir un pays » préremplie sur ce pays.
- Au-dessus, une phrase : « [N] pays à ouvrir chez [M] groupes. C'est le réservoir de l'expansion. »

### 4.3 Retouches des pages existantes

- **Accueil** : remplace « lead sans réponse » par « lead chaud (P1) sans réponse » dans `ORDRE_RAISONS` et `TITRES_RAISONS` (titre : « Leads chauds sans réponse »). Chaque ligne de lead mène à `/leads` avec la ligne ouverte. Ajoute sous la phrase-réponse une ligne courte : « Objectif 2027 : [Z] % du chemin suivi dans le CRM » qui mène à `/objectif`.
- **Comptes (liste)** : ajoute une colonne « Potentiel multinational » = nombre de pays à ouvrir × présence d'un décideur, et propose ce tri en plus du tri actuel.
- **Fiche compte** : un bloc « Plan multinational » en tête, qui dit en une phrase où en est le groupe : « Contrat signé dans 2 pays sur 5. À ouvrir : DE, ES, IT. Décideur : [nom], [poste]. » et le bouton principal « Ouvrir un pays ». Les leads de la même entreprise (par `company_name`), avec leur priorité, apparaissent dans le bloc « Qui décide ».
- **Pipeline** : les deals `multinational` portent un repère lisible (texte « Multinational », pas seulement une couleur) ; en tête de colonne, le pondéré multinational à part.

**Stop. Captures de `/objectif`, de la carte des pays et de la fiche compte, à 1440 px et 1024 px.**

## Phase 5 : vérification finale

- `npm run build`, `npm run lint` et `npx tsc --noEmit` passent sans erreur.
- Toutes les lectures passent par le client serveur authentifié ; le client navigateur ne sert qu'au temps réel ; aucune trace de la clé `service_role`.
- Les chiffres de la page Leads correspondent à `select priority, count(*) from leads group by 1;` et ceux de l'accueil à `select * from v_combien_on_signe_31_decembre;`.
- Le temps réel fonctionne sur deux onglets ; l'écran « Accès en attente » s'affiche pour un compte hors équipe.
- Navigation complète au clavier (y compris les points du quadrant et les cases de la carte), focus visible, contrastes AA vérifiés pour chaque couple de couleurs de `DESIGN.md`, `prefers-reduced-motion` respecté.
- Relis chaque écran avec la liste « interdit » de la phase 1 et corrige ce qui y ressemble. Puis enlève un élément décoratif par écran.
- Mets à jour `crm/README.md` : pages et question à laquelle chacune répond, variables d'environnement (noms seulement), et « pour ajouter un membre : `insert into team_members (email, full_name, role) values (...)` dans Supabase ».

## Fait quand

- [ ] Les types sont régénérés et la migration V1 est marquée comme remplacée.
- [ ] Le CRM porte la palette Naboo : fond `#F7F8F4`, encre `#030302`, lime `#A2DE1E` réservé à l'élan, violet `#7F2FFF` pour ce qui est en cours ; aucune couleur sans sens.
- [ ] Un compte hors `team_members` voit « Accès en attente » et aucune donnée.
- [ ] Les pages se mettent à jour en temps réel, sans pastille clignotante.
- [ ] `/leads` montre le quadrant fit × intent, les P1 par région, le détail du score de chaque lead, et les réglages du scoring permettent de modifier les points et de recalculer.
- [ ] `/objectif` dit en une phrase où en est le ×10 en 2027 et d'où viendra la suite, avec des chiffres calculés depuis la base.
- [ ] La carte des pays à ouvrir existe sur `/comptes` et mène à l'action « Ouvrir un pays ».
- [ ] L'accueil suit la nouvelle raison « lead chaud (P1) sans réponse ».
- [ ] Build, lint et typecheck passent ; aucune modification de la base ; aucune clé dans le repo.

À chaque arrêt, donne : ce qui est fait, les fichiers créés ou modifiés, ce que tu as vérifié et comment, et ce qui reste à décider par moi. Pas de récit de ton raisonnement.
