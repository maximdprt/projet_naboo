# Naboo CRM : direction artistique

Version du 10 décembre 2026 : **le bureau en verre**.

**Idée** : le CRM est un bureau en verre posé devant les bureaux de Naboo (`public/fond-naboo.jpg`, assombrie d'un voile encre). Les panneaux sont du verre fumé encre : on devine la scène derrière, le contenu reste lisible. Une seule couleur vive, le lime de Naboo, réservée à ce qui fait avancer le ×10. L'élément signature reste la **bande pays** ; le moment riche de chaque écran est un graphique ou, dans l'onglet **Îles des agents**, la scène des quatre agents.

## Le fond et le verre

- **Fond** : la photo des bureaux de Naboo, fixe, en `cover`, sous un voile encre de 50 à 58 %. Elle porte l'ambiance ; l'interface reste neutre par-dessus.
- **Verre** (`.verre`, dans `globals.css`) : voile encre `rgb(20 21 30 / 0.44)`, flou de 24 px et saturation de 160 % du fond, liseré clair de 1 px à 11 %, reflet de 1 px en haut du bord, un léger reflet en biais, une ombre neutre sous le panneau. Jamais de lueur colorée.
- **Verre dense** (`.verre-dense`) : barre latérale et bulles d'aide, un voile plus épais.
- **Surface pleine** (`surface-pleine`, `#17181F`) : tout ce qui flotte ou reste collé au-dessus d'un contenu qui défile (en-têtes collants, dialogues, bulles). Le verre n'y est pas lisible.
- Sans `backdrop-filter`, le verre devient un fond plein à 92 %.

## Palette : une couleur, un sens

Les jetons gardent leur nom et leur sens ; leurs valeurs sont passées en sombre.

| Jeton | Plein | Texte | Clair (fond teinté) | Sens |
| --- | --- | --- | --- | --- |
| `texte` | | `#F2F2EC` | | texte principal |
| `texte-3` | | `#D2D3CB` | | libellés de 12 px qui doivent rester très lisibles |
| `texte-2` | | `#A8A9A2` | | texte secondaire |
| `filet` | `rgb(255 255 255 / 0.11)` | | | séparateurs, bordures |
| `contrat` | `#ECEDE6` | `sur-contrat` `#0B0C10` | | **contrat signé** : pastille pleine claire, texte encre |
| `elan` | `#A2DE1E` | `#BFEA63` | lime à 14 % | **ce qui fait avancer le ×10** : bouton principal (texte `encre`), leads P1, ce qui est signé dans un graphique |
| `cours` | | `#A98BFF` | violet à 20 % | **en cours** : deal ouvert, pays en négociation, part pondérée d'un deal |
| `ouvrir` | `#F3BC77` | `#F5C88E` | pêche à 14 % | **opportunité** : pays à ouvrir, leads P2 |
| `realise` | `#AABBA5` | `#C6D4C1` | sauge à 14 % | **déjà acquis, historique** |
| `ecarte` | `#96A1BD` | `#B9C1D8` | lavande à 14 % | **écarté** : leads P3, P4 |
| `alerte` | | `#FF8F80` | rouge à 15 % | **fuite seulement** : P1 sans réponse depuis plus d'une heure, deal qui dort, compte qui ne réserve plus |

Règles :

- **Le lime est rare** : un bouton principal par écran, les P1, ce qui est signé. Jamais en texte sur le verre (utiliser `elan-texte`), jamais en grand aplat d'interface.
- Bouton principal : fond lime, texte `encre`. Secondaire : contour `filet`, fond verre.
- Focus : anneau de 2 px clair, décalé de 2 px, sur tout élément interactif.

## Graphiques

- HTML ou SVG écrits à la main (`src/components/graphiques.tsx`), étiquettes directes, survol et focus clavier par défaut.
- Un graphique principal par écran, nettement plus grand que le reste ; les autres sont d'un autre genre (une part empilée, une liste avec barres).
- La couleur suit le sens : lime pour ce qui est signé, violet pour ce qui est en cours, neutres (blanc à 5, 16, 24 %) pour le brut et le fond des barres.
- Marques fines, bouts arrondis de 4 px, 2 px d'écart entre deux segments. Le texte reste dans les encres de texte, jamais dans la couleur de la série.
- Priorités des leads dans un graphique : P1 `#A2DE1E`, P2 `#E8894A`, P3 `#7E8EE0`, P4 `#6B6D76` (vérifiées pour le daltonisme sur le verre, avec étiquettes directes).

## Carte des pays

Fond Natural Earth 1:50m, océan `#F7F5F1`, terres non suivies `#E7E2D9`, frontières blanches, méridiens et parallèles tous les dix degrés. Pas de noir sur la carte. Contrat : un seul vert, de `#B4D5AD` à `#2E6B3D` selon le chiffre d'affaires (échelle logarithmique). Négociation : fond taupe clair, contour en pointillés `#8B735A`. À ouvrir : hachures sable, contour `#A87A45`. Rouge seulement pour le nombre de leads sans réponse. Étiquettes en pastille blanche, en HTML, avec un trait de rappel quand elles sont déplacées ; un pays trop petit à l'écran reçoit une pastille. Zoom par région, 220 ms ease-out, coupé par `prefers-reduced-motion`.

## Bande pays (élément signature)

Une pastille par pays où le groupe est présent (siège et filiales) ou couvert par un deal. Trois états, distingués par la forme **et** la couleur : contrat (pastille pleine claire, texte encre), en négociation (contour en pointillés violet), à ouvrir (fond pêche teinté, contour plein). Ordre : contrat, négociation, à ouvrir. Chaque pastille porte un `aria-label`.

## Typographie

Schibsted Grotesk, servie par le paquet `@fontsource/schibsted-grotesk` (aucun appel réseau au build). Poids 400 et 600. Échelle : 12, 14, 16, 20, 28, 40 px. Chiffres tabulaires (`.nums`) dans les colonnes, pas sur une phrase ni sur un chiffre isolé avec virgule.

## Grille et densité

Barre latérale en verre de 248 px, flottante à 12 px des bords. Contenu jusqu'à 1 560 px, 12 colonnes, gouttière 24 px. Arrondis : 8 px pour les contrôles, 16 px pour les panneaux, 20 px pour la barre latérale.

## Onglets

Vendre : Accueil, Prospection, Pipeline, Relances, Comptes, Pays. Agents : Îles des agents, Studio des agents. Le reste (Objectif 2027, Contacts, Événements, Support, Réglages du scoring) est dans « Plus ».

## Îles des agents

La scène est l'illustration des quatre îles autour de la tour de contrôle, nettoyée de ses textes et de ses personnages (`public/iles-agents-vide.jpg`, 1 344 × 756 ; l'originale reste dans `public/iles-agents.jpg`). Par-dessus, un calque SVG aux mêmes coordonnées écrit tout ce qui vient des données : la bulle d'état de chaque agent (sa queue suit la tête du personnage), son nom, son responsable, les impulsions de données qui montent vers la tour. Chaque agent est un personnage en SVG (`iles/habitants.tsx`) qui suit son état réel : **au travail**, il file à son bureau et tape à fond (bandeau rouge, sueur, étincelles, café qui fume) ; **attend ton oui**, il se lève près du bureau et fait signe, losange violet avec le nombre de décisions ; **en veille**, il vit sa vie sur son île (café, étirements, arrosage, téléphone, lecture, pause au bord de la piscine) et sa veste reste sur la chaise. Le bureau est recopié du fond par-dessus le personnage assis, pour qu'il passe devant lui. Un clic sur un personnage le fait sauter, lui fait dire ce qu'il fait ou un chiffre du jour lu dans la base, et ouvre sa fiche. Le sélecteur « Aperçu » (réel, tous au travail, tous en pause) sert aux démos et ne change rien dans le CRM. Les animations s'arrêtent avec `prefers-reduced-motion` (les personnages restent à leur place).

## Mouvement

En réponse à une action (survol, ouverture, confirmation) : 150 à 200 ms, `ease-out`. Seule exception : les îles et leurs personnages, qui montrent un état vivant. Tout est coupé par `prefers-reduced-motion`.

## Interdits

Lueurs colorées, ombres colorées, dégradés de teinte sur l'interface (le fond et la scène des îles sont les seules images) ; grilles de cartes identiques ; majuscules espacées ; numéros décoratifs ; « → » dans les boutons ; mot coloré ou en italique dans un titre ; emojis ; badges « Nouveau » ; point qui clignote ; animations d'entrée ; camemberts et jauges circulaires.
