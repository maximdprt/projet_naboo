# Naboo : slides et pitch

Le pitch raconte une seule histoire : **comment Naboo fait croître son chiffre d'affaires** en développant ses comptes signés,
en ouvrant de nouveaux pays, et en bouchant les fuites. Les chiffres viennent de `references/business/` et `references/growth/` :
ne recalcule rien à la main, reprends leurs valeurs (et le script `projection.py` pour les projections).

## La trame demandée par l'encadrant

Dans cet ordre, chaque point en une ou deux phrases :

1. **Qui est Naboo** : la plateforme qui organise les séminaires et événements des entreprises, de la PME au CAC 40.
2. **Comment Naboo gagne de l'argent** : 15 % en moyenne sur chaque réservation, 10 % payés par le prestataire et 5 % par le client.
3. **Où en est Naboo** : 17 millions d'euros de chiffre d'affaires en 2025, 4 000 clients, un quart du CAC 40 sous contrat exclusif,
   plus de la moitié du chiffre d'affaires hors de France.
4. **Comment un compte grandit** : un compte signé fait des séminaires pour plusieurs équipes, plusieurs fois par an
   (exemple « Apple » : 26 fois plus de chiffre d'affaires une fois développé).
5. **Où Naboo veut croître** : les États-Unis. Environ 340 clients pour environ 1,7 million d'euros de chiffre d'affaires ;
   un client coûte 2 000 euros à acquérir et rapporte 5 000 euros par an.
6. **Ce que l'on peut espérer l'an prochain** : la projection du script, avec ses hypothèses.
7. **La métrique et ce qui la freine** : la croissance ; les fuites de la baignoire, et ce que le CRM et les agents vont boucher.
8. **Notre pari** : 405 groupes du CAC 40 et du S&P 500 à aller chercher, ×10 sur le chiffre d'affaires (`references/growth/pari.md`).

## Le format de vendredi (récap du lundi)

- **15 minutes en groupe**, 40 points sur 100 : notre pari, notre CRM, deux agents en direct, leurs chiffres.
- Le déroulé minute par minute est dans `references/pitch/deck-outline.md`.
- La trame ci-dessus reste le pitch court de 2 à 3 minutes.

Les valeurs américaines sont des hypothèses de travail (exemple de l'encadrant) : dis-le une fois, clairement.

## Les chiffres du pitch (à reprendre tels quels)

| Chiffre | Valeur | Statut |
|---|---|---|
| Commission | 15 % = 10 % prestataire + 5 % client | Hypothèse fixée avec l'encadrant |
| Chiffre d'affaires 2025 | 17 millions d'euros | Annoncé par Naboo |
| Clients | 4 000 ; un quart du CAC 40 sous contrat exclusif | Annoncé par Naboo |
| Le pari | 540 grands groupes (CAC 40 + S&P 500), 135 déjà clients, **405 cibles** ; objectif 170 millions d'euros ; environ 378 000 euros par groupe gagné | Hypothèse du groupe |
| Revenu moyen par client | environ 4 250 euros par an | Calcul |
| Compte « Apple » | d'environ 3 600 à environ 94 000 euros par an : x26 | Calcul |
| États-Unis | environ 340 clients, environ 1,7 million d'euros, CAC 2 000 euros, 5 000 euros par an, remboursé en environ 5 mois | Hypothèses et calculs |
| Projection États-Unis 2026 | environ 3,5 millions d'euros avec 600 nouveaux clients | Calcul (commande `pays`) |
| Projection totale 2026 (scénario de base) | environ 26,9 millions d'euros, contre un objectif d'environ 50 millions d'euros | Calcul (commande `pays`) |
| Budgets sous contrat | environ 346 millions d'euros ; chaque point de capture vaut environ 520 000 euros | Fait et calcul |
| Fuite des demandes de démo | 306 000 euros par an si 30 % des demandes attendent plus de 48 heures | Calcul (exemple du cours) |

## Règles de style (apprises avec l'utilisateur)

- **Très peu de texte** : des mots clés et des chiffres, pas de phrases sur les slides. Les phrases sont dans le script oral.
- **Un schéma ou un tableau plutôt qu'un paragraphe.** Exemples validés : l'AARRR en grandes lettres avec, sous chaque lettre,
  Qui, Canaux et un KPI avec un seul chiffre ; le flux « aha moment → flèche → métrique » avec les fuites en gouttes rouges sous la flèche.
- **Tout en français**, montants en toutes lettres (« 17 millions d'euros », « 1 milliard de dollars »).
- **Un seul chiffre clé par bloc**, très gros ; le libellé au-dessus, l'explication courte en dessous.
- Retire tout ce qui ne sert pas le message. Une ligne « pourquoi pas les autres métriques » a été jugée de trop sur la slide : garde-la à l'oral.
- Avant de livrer, regarde le rendu : rien ne doit déborder ni se couper au mauvais endroit.

## Fichiers de référence

| Besoin | Fichier |
|---|---|
| Plan des 6 slides et contenu de chacune | `references/pitch/deck-outline.md` |
| Script oral chronométré (environ 2 minutes 30) et version courte de 2 minutes | `references/pitch/script.md` |
| Questions probables du jury et réponses courtes | `references/pitch/qa.md` |
| Charte visuelle du deck existant (Next.js) | `references/pitch/design.md` |

## Format des livrables

- **Slides** : par défaut le type Slides de l'app s'il est disponible. Si l'utilisateur demande Next.js, reprends la charte de `references/pitch/design.md`
  (format 16:9, navigation au clavier, script sur la touche N, sources sur la touche S, export PDF à une slide par page).
- **Script** : phrases courtes, une idée par phrase, environ 130 mots par minute.
