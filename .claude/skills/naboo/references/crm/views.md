# Les vues du CRM

Chaque tuile affiche sa date de mise à jour. Tant que les données sont fictives, la vue porte la mention « données d'exemple ».
Le numéro entre parenthèses renvoie à la requête de `references/crm/kpi-queries.md`.

## Vue CEO : « que regardez-vous en premier le lundi ? »

| Tuile | KPI | Comparaison |
|---|---|---|
| **Qui j'appelle cette semaine** | Les 20 appels les plus utiles, avec le responsable et qui décide chez le client (13) | Liste triée par valeur |
| **Combien on signe d'ici le 31 décembre** | Pipeline pondéré : montant × probabilité, total en un chiffre (14) | Montant brut à côté |
| Croissance | Chiffre d'affaires cumulé de l'année et projection de fin d'année (1) | Objectif d'environ 50 millions d'euros en 2026 ; année précédente à date égale |
| Pays | Chiffre d'affaires, croissance et clients par pays (2) | Barres par pays |
| Expansion | NRR glissante sur 12 mois (3) | Cible au-dessus de 100 % |
| Acquisition | Nouveaux comptes et CAC par pays (6) | Mois précédent |
| Capture | Volume réservé ÷ budgets sous contrat, et les 5 groupes les plus faibles (10) | Trimestre précédent |
| Vitesse de réponse | Délai moyen, part en moins d'une heure, part après 48 heures, leads sans propriétaire (7) | Cible : moins d'une heure, 0 lead sans propriétaire |
| Revenu perdu | Chiffre d'affaires perdu par les réponses tardives (8) | Mois précédent |
| Déploiement | Contrats sans premier événement à 60 jours (9) | Liste |
| Renouvellements | Contrats à échéance dans 6 mois (11) ; % contactés 60 jours avant l'échéance (19) | Liste |
| Pipeline | % de deals sans activité depuis 45 jours, par responsable (18) | Cible : moins de 10 % |
| Le pari | Groupes cibles du CAC 40 et du S&P 500, par pays, avec ou sans décideur identifié (15) | 405 cibles au total dans la liste réelle |

## Vue key account manager : un groupe client

- Chiffre d'affaires et volume par mois, année en cours par rapport à l'année précédente, NRR du groupe.
- Carte du groupe : entités par pays (actives ou à ouvrir), équipes par entité (à ouvrir, active, récurrente, à relancer, inactive).
- Prochains événements attendus par équipe, et équipes à relancer (5).
- Budget confié par rapport au volume réservé, et chiffre d'affaires restant à capter (10).
- Opportunités d'expansion ouvertes (équipes, pays) avec leur montant potentiel.
- Litiges ouverts et date de renouvellement du contrat-cadre (11).
- Propositions des agents en attente de validation (`agent_actions`).

## Vue commercial (SDR) : mes leads

- Leads attribués aujourd'hui, avec le **potentiel en euros** et le score en premier.
- Leads non rappelés, triés par ancienneté, avec un compteur en minutes depuis la réception.
- Mon délai moyen de rappel cette semaine, comparé à l'équipe (7, par propriétaire).

Le cours l'a dit : l'automatisation marche, c'est le rappel humain qui casse. Cette vue rend la valeur de chaque lead visible.

## Vue pays (responsables pays)

- Chiffre d'affaires, croissance, nombre de clients, revenu moyen par client (2).
- Pipeline d'appels d'offres et de nouveaux comptes, avec le montant potentiel.
- CAC, LTV ÷ CAC et délai de remboursement du CAC (6).
- Groupes signés ailleurs qui ont une entité dans ce pays mais pas encore active.
- Classement des commerciaux du pays par délai de rappel.

## Vue opérations

- Briefs reçus, délai jusqu'au premier devis, conversion brief → réservation.
- Événements modifiés pour 100, litiges pour 100 événements, paiements prestataires en retard (12), satisfaction.
