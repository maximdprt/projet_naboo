# Naboo CRM : direction artistique

**Idée** : la tour de contrôle des comptes multinationaux, côté équipe commerciale. L'interface est calme et dense ; un seul élément se reconnaît au premier coup d'œil : la **bande pays**.

## Bande pays (élément signature)

Une rangée de pastilles de codes pays (FR, US, DE…), une par pays où le groupe est présent (siège et filiales) ou couvert par un deal. Trois états, distingués par la forme **et** la couleur (lisible sans la couleur) :

| État | Règle | Forme |
| --- | --- | --- |
| Contrat | pays dans `countries_covered` d'un deal `gagné` du groupe ou d'une filiale | pastille pleine verte, texte blanc |
| En négociation | pays d'un deal ouvert (découverte, proposition, négociation), non couvert | contour en pointillés bleu, texte bleu |
| À ouvrir | siège ou filiale présent, pays ni couvert ni en négociation | contour plein ambre, texte ambre foncé |

Ordre : contrat, négociation, à ouvrir ; alphabétique dans chaque état. Chaque pastille porte un `aria-label` (« DE : à ouvrir »). Tailles : 22 px de haut (liste, pipeline : 18 px), 28 px sur la fiche compte, avec légende.

## Palette (une couleur, un sens)

| Jeton | Valeur | Sens |
| --- | --- | --- |
| `fond` | `#F5F6F8` | fond de page |
| `surface` | `#FFFFFF` | panneaux, tableaux |
| `filet` | `#E3E6EB` | séparateurs, bordures |
| `texte` | `#141820` | texte principal |
| `texte-2` | `#5B6472` | texte secondaire (5,5:1 sur le fond) |
| `contrat` | `#0E7A5C` | acquis, signé, dans les temps |
| `ouvrir` | `#C77A12` | opportunité, à traiter (contours et barres) |
| `ouvrir-texte` | `#8F560A` | même sens, pour le texte (6:1 sur blanc ; l'ambre pur n'atteint que 3,4:1) |
| `nego` | `#2F5BD3` | en négociation, action principale |
| `alerte` | `#B83A32` | fuite : lead sans réponse plus d'1 h, deal sans activité, compte qui ne réserve plus |

Pas de dégradé, pas d'ombre douce, pas de verre dépoli. Le relief vient des filets de 1 px.

## Typographie

Schibsted Grotesk (via `next/font`), seule police. Poids 400 et 600. Échelle : 12, 14, 16, 20, 28, 40 px. Chiffres tabulaires (`tabular-nums`) dans les tableaux et les montants. Pas de majuscules espacées.

## Grille et densité

- Barre latérale fixe de 232 px ; contenu sur 12 colonnes, gouttière 24 px, marges 32 px (24 px sous 1280 px).
- Lignes de tableau de 44 px. Espacements : 4, 8, 12, 16, 24, 32 px.
- Arrondis : 6 px pour les contrôles (boutons, champs, pastilles), 10 px pour les panneaux. Rien d'autre.

## Composants clés

- **Phrase-réponse** : 28 px, poids 600, les chiffres en `tabular-nums`. Elle répond avant tout le reste.
- **Panneau** : surface blanche, filet 1 px, arrondi 10 px, titre 16 px/600. Les tableaux vivent dans des panneaux, pas des grilles de cartes.
- **Bouton** : principal bleu `nego` plein, secondaire contour `filet`. Libellé à l'infinitif, sans flèche ni icône décorative.
- **Badge d'étape** : texte 12 px sur fond teinté très clair de la couleur de sens ; neutre sinon.
- **Repère d'alerte** : texte rouge 12 px/600 avec une icône lucide fonctionnelle (horloge, alerte).
- **Barre horizontale** : 8 px de haut, arrondi 6 px, pondéré en `nego`, brut en `filet`.
- **Confirmation** : bandeau court en haut du formulaire, apparition 150 ms ; désactivée si `prefers-reduced-motion`.
- **Focus** : anneau de 2 px `nego` décalé de 2 px, sur tout élément interactif.

## Interdits

Dégradés, lueurs, ombres douces, verre dépoli ; fond beige ou quasi noir ; grilles de cartes identiques ; libellés en majuscules espacées ; numéros décoratifs ; « → » dans les boutons ; séparateurs « · » ; mot coloré dans un titre ; emojis ; badges « Nouveau » ; animations d'entrée ; Inter, Poppins, police système.
