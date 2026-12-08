# Charte visuelle du deck Naboo (version Next.js validée)

## Format

- Canvas 1600 × 900 (16:9), mis à l'échelle de la fenêtre ; navigation flèches gauche/droite ; touche N = script ; touche S = sources ;
  impression en PDF une slide par page (1600 × 900), sans page blanche à la fin.
- Tout le texte et les chiffres dans un seul fichier de contenu (`app/content.ts`), pour corriger un chiffre à un seul endroit.

## Couleurs

| Rôle | Valeur |
|---|---|
| Fond | #f3f5f2 (blanc légèrement vert-gris) |
| Texte | #1b2430 |
| Texte secondaire | #5d6773 |
| Filets | #cfd6cf |
| Couleur principale (parcours, titres d'étapes) | vert pin #2f6b4f, fond doux #dbe7df |
| Accent chiffres et métrique | ambre #e8b13a, fond doux #fbefd2 |
| Fuites | rouge #b8433a |

## Typographie

- Titres et chiffres : **Archivo** (variable, graisse 700-800, largeur 92-112) ; paquet `@fontsource-variable/archivo`.
- Texte : **Hanken Grotesk** 400-600 ; paquet `@fontsource/hanken-grotesk`.
- Polices installées en local (pas de Google Fonts au build).

## Motifs validés

- **Ligne de parcours** : une ligne verte avec un point par étape AARRR, alignée sur les colonnes ; reprise en gris sur les autres slides.
- **Lettres AARRR géantes** (environ 200 px) en tête de la slide AARRR.
- **Bloc KPI** : filet ambre en haut, libellé du KPI, chiffre en très gros (environ 78 px), note courte en dessous.
- **Schéma tuyau** : boîte verte (aha moment) → flèche verte épaisse → boîte ambre (métrique) ; gouttes rouges en pointillés sous la flèche pour les fuites.

## À éviter

Paragraphes, listes de plus de 4 puces, plusieurs chiffres clés dans un même bloc, texte en anglais, abréviations « M€ » ou « Md$ ».
