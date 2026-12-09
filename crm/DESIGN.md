# Naboo CRM : direction artistique

**Idée** : la tour de contrôle des comptes multinationaux, côté équipe commerciale, aux couleurs de naboo.app. Fond blanc cassé froid, encre presque noire, et une seule couleur vive, le lime, réservée à ce qui fait avancer le ×10. L'interface est calme et dense ; l'élément signature reste la **bande pays**.

## Palette : une couleur, un sens

Chaque couleur de sens a trois tons : plein (formes, barres, pastilles), texte (lisible, AA) et clair (fond teinté).

| Jeton | Plein | Texte | Clair | Sens |
| --- | --- | --- | --- | --- |
| `fond` | `#F7F8F4` | | | fond de page, partout, toujours (barre latérale comprise) |
| `surface` | `#FFFFFF` | | | panneaux, tableaux |
| `filet` | `#E1E2DC` | | | séparateurs, bordures de 1 px |
| `texte` / `contrat` | `#030302` | `#030302` | | texte principal ; **contrat signé** (pastille pleine encre, texte blanc, 20,6:1) |
| `texte-3` | | `#3E3F3C` | | libellés de 12 px et textes secondaires qui doivent rester très lisibles (9,9:1 sur le fond) |
| `texte-2` | | `#71726E` | | texte secondaire, **14 px minimum** (4,5:1 sur le fond) |
| `elan` | `#A2DE1E` | `#4B7A0F` | `#F1F9E0` | **ce qui fait avancer le ×10** : bouton principal, leads P1, progression, confirmation |
| `cours` | `#7F2FFF` | `#7F2FFF` | `#F1EAFF` | **en cours** : deal ouvert, pays en négociation, lead contacté (5,6:1 sur blanc) |
| `ouvrir` | `#F3BC77` | `#8A5410` | `#FCEEDB` | **opportunité** : pays à ouvrir, leads P2 à nurturer. Le pêche pur (1,7:1) n'est jamais seul |
| `realise` | `#AABBA5` | `#4E6148` | `#EEF2EC` | **déjà acquis, historique** : chiffre d'affaires 2025, réalisé |
| `ecarte` | `#96A1BD` | `#5A6585` | `#EEF0F5` | **écarté** : leads P3 « piège », leads P4 |
| `alerte` | `#B42318` | `#B42318` | `#FBEAE8` | **fuite seulement** : P1 sans réponse depuis plus d'une heure, deal sans activité depuis 45 jours, compte qui ne réserve plus |

Contrastes vérifiés (WCAG AA) : encre sur fond 19,3:1 ; encre sur lime 12,8:1 ; `#4B7A0F` sur `#F1F9E0` 4,7:1 ; `#8A5410` sur `#FCEEDB` 5,5:1 ; `#5A6585` sur `#EEF0F5` 5,1:1 ; `#4E6148` sur `#EEF2EC` 5,9:1 ; violet sur `#F1EAFF` 4,8:1 ; `#B42318` sur `#FBEAE8` 5,7:1 ; blanc sur encre 20,6:1 ; `texte-2` sur fond 4,5:1, sur blanc 4,9:1.

Règles :

- **Le lime est rare** : un bouton principal par écran, les P1, la barre de progression. Jamais en fond de grande zone, jamais en texte (1,6:1 sur blanc). Toute forme lime porte un bord de 1 px `#4B7A0F` (3:1, contraste des éléments graphiques). Même règle pour le sauge et le pêche : bord en ton texte.
- Bouton principal : fond lime, texte encre, bord `#4B7A0F`. Secondaire : contour `filet`, texte encre. Pas de bouton destructif (pas de suppression).
- Focus : anneau de 2 px encre, décalé de 2 px, sur tout élément interactif.
- Liens : encre soulignée. Le violet n'est jamais une couleur de lien.

## Bande pays (élément signature)

Une pastille par pays où le groupe est présent (siège et filiales) ou couvert par un deal. Trois états, distingués par la forme **et** la couleur :

| État | Règle | Forme |
| --- | --- | --- |
| Contrat | pays couvert par un deal `gagné` | pastille pleine encre, texte blanc |
| En négociation | pays d'un deal ouvert, non couvert | contour en pointillés violet, texte violet |
| À ouvrir | siège ou filiale présent, ni couvert ni en négociation | fond pêche clair, contour plein et texte `#8A5410` |

Ordre : contrat, négociation, à ouvrir. Chaque pastille porte un `aria-label` (« DE : à ouvrir »). Hauteurs : 18, 22, 28 px.

## Priorités de leads

P1 fond `elan` clair, texte `#4B7A0F` ; P2 pêche clair, `#8A5410` ; P3 lavande clair, `#5A6585` ; P4 texte-2 sans fond.

## Typographie

Schibsted Grotesk (`next/font`), seule police, en attendant les fichiers sous licence de Phonic (à déposer dans `src/fonts/`, chargés par `next/font/local`). Poids 400 et 600. Échelle : 12, 14, 16, 20, 28, 40 px. Interlignage 1,4 pour le texte, 1,15 pour les titres de 28 et 40 px. Chiffres tabulaires (`nums`) partout où il y a des nombres.

## Grille et densité

Barre latérale de 232 px sur le fond, séparée par un filet. Contenu sur 12 colonnes, gouttière 24 px, marges 32 px (24 px sous 1280 px). Lignes de 44 px (52 px pour les leads). Arrondis : 6 px pour les contrôles, 10 px pour les panneaux. Le relief vient des filets de 1 px, jamais d'une ombre.

## Composants

- **Phrase-réponse** : 28 px (40 px au-delà de 1280 px), poids 600. Elle répond avant tout le reste.
- **Panneau** : surface blanche, filet 1 px, arrondi 10 px. Les tableaux vivent dans des panneaux, pas dans des grilles de cartes.
- **Graphiques** : SVG écrit à la main, étiquettes directes, pas de légende séparée quand on peut l'éviter.
- **En direct** : « À jour à 14 h 32 » en texte-3, 12 px, sans pastille animée.

## Mouvement

Seulement en réponse à une action (ouvrir un détail, confirmer, ligne qui change de priorité en temps réel) : 150 à 200 ms, `ease-out`, coupé par `prefers-reduced-motion`.

## Interdits

Fond quasi noir avec accent lime ; dégradés, lueurs, ombres douces, verre dépoli, formes floues ; grilles de cartes identiques, rangées de quatre tuiles « gros chiffre, petit libellé » ; majuscules espacées ; numéros décoratifs ; « → » dans les boutons ; séparateurs « · » ; mot coloré ou en italique dans un titre ; emojis ; badges « Nouveau » ; point qui clignote ; animations d'entrée ; camemberts et jauges circulaires ; Inter, Poppins, police système.
