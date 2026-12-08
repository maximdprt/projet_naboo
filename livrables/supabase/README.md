# Notre CRM dans Supabase (modèle V2 du groupe)

C'est le CRM que le groupe a construit mardi 8 décembre : d'abord dessiné sur Miro, puis dans le Google Sheet `CRM_naboo`, puis dans Supabase.
Les noms de colonnes sont les mêmes partout.

Question du pari : quel groupe signer en contrat multinational, dans quels pays, et qui décide ?

## Installer (projet vide)

Dans Supabase : SQL Editor, New query, puis lancer les trois fichiers dans l'ordre.

| Fichier | Contenu |
|---|---|
| `01-tables.sql` | companies, contacts, deals, activities : champs, liens, listes fermées, descriptions, sécurité |
| `02-exemples.sql` | 12 companies, 11 contacts, 7 deals, 8 activités |
| `03-leads-events-requetes.sql` | leads, events (notre objet métier), les deux vues du CEO, 6 leads et 7 events d'exemple |
| `04-import-leads.sql` | 8 colonnes ajoutées à `leads` (prénom, nom, téléphone, poste, indice, pays de la filiale, effectif, problèmes détectés) et import de 99 leads depuis `Naboo-leads-import.csv` |
| `05-tri-leads.sql` | Tri : 16 leads douteux déplacés dans `leads_rejetes` avec leur raison (5 emails inutilisables, 10 emails personnels, 1 doublon) ; 83 leads gardés |
| `06-securite-temps-reel.sql` | Accès réservé aux emails de `team_members` (RLS), aucun accès anonyme, pas de suppression depuis l'application ; temps réel activé sur les 6 tables |

Testé sur Postgres 16 et appliqué au projet Supabase du groupe le 8 décembre 2026.

## Les 6 tables et leurs liens

| Table | Rôle | Liens |
|---|---|---|
| `leads` | La demande qui arrive | devient un contact (`converted_contact_id`) |
| `companies` | Groupes et filiales | une filiale pointe vers son groupe (`filiale`) |
| `contacts` | Les personnes, dont qui décide | vers sa company |
| `deals` | Les contrats en négociation | vers la company et le décideur |
| `activities` | Appels, emails, réunions, prochaine action | vers le contact, la company, le deal |
| `events` | Les événements réservés : 15 % du montant = chiffre d'affaires | vers l'entité qui réserve et le contrat |

## Les deux requêtes du CEO (mardi, 15 h 30)

```sql
select * from v_qui_jappelle_cette_semaine order by echeance;   -- qui j'appelle cette semaine ?
select * from v_combien_on_signe_31_decembre;                  -- combien on signe d'ici le 31 décembre ?
```

Avec les exemples : 9 appels à passer cette semaine, et 338 000 euros pondérés à signer d'ici le 31 décembre
(extension Danone : 120 000 euros à 60 % ; renouvellement Société Générale : 380 000 euros à 70 %).

## Ce qui est vrai, ce qui est fictif

- Vrai : les entreprises, citées publiquement comme clientes de Naboo, leur pays, leur indice et leur statut selon la presse.
- Fictif : les personnes, les emails (en `.example`), les montants, les dates, les activités et les événements.
- Laissés vides : SIRET et effectifs, faute de source.

## Accès

La sécurité par ligne (RLS) est activée sur toutes les tables : la clé publique ne lit rien.
n8n se connecte avec la clé `service_role`, rangée dans ses credentials. Jamais de clé dans ce repo.

`schema.sql` à la racine du repo est le schéma de référence complet du skill (17 tables, données simulées à l'échelle de Naboo).
Ce dossier est le CRM réellement construit par le groupe.
