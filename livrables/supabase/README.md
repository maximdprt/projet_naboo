# Notre CRM dans Supabase (modèle V2 du groupe)

C'est le CRM que le groupe a construit mardi 8 décembre : d'abord dessiné sur Miro, puis dans le Google Sheet `CRM_naboo`, puis dans Supabase.
Les noms de colonnes sont les mêmes partout.

Question du pari : quel groupe signer en contrat multinational, dans quels pays, et qui décide ?

## Installer (projet vide)

Dans Supabase : SQL Editor, New query, puis lancer les fichiers dans l'ordre.

| Fichier | Contenu |
|---|---|
| `01-tables.sql` | companies, contacts, deals, activities : champs, liens, listes fermées, descriptions, sécurité |
| `02-exemples.sql` | 12 companies, 11 contacts, 7 deals, 8 activités |
| `03-leads-events-requetes.sql` | leads, events (notre objet métier), les deux vues du CEO, 6 leads et 7 events d'exemple |
| `04-import-leads.sql` | 8 colonnes ajoutées à `leads` (prénom, nom, téléphone, poste, indice, pays de la filiale, effectif, problèmes détectés) et import de 99 leads depuis `Naboo-leads-import.csv` |
| `05-tri-leads.sql` | Tri : 16 leads douteux déplacés dans `leads_rejetes` avec leur raison (5 emails inutilisables, 10 emails personnels, 1 doublon) ; 83 leads gardés |
| `06-securite-temps-reel.sql` | Accès réservé aux emails de `team_members` (RLS), aucun accès anonyme, pas de suppression depuis l'application ; temps réel activé sur les 6 tables |
| `07-scoring-leads.sql` | Scoring fit × intent (cours de mardi) : tables `scoring_rules` (points modifiables) et `lead_scores`, calcul automatique à chaque lead (trigger), routage par région (KAM France, KAM États-Unis, KAM Europe), vue `v_leads_chauds`, « Qui j'appelle » limité aux leads P1 ; suppression des policies « tout utilisateur connecté » créées par Cursor |
| `08-table-leads-unique.sql` | Une seule table de leads : les 16 leads écartés reviennent, `lead_scores` et `leads_rejetes` sont supprimées après contrôle. 16 champs ajoutés à `leads` : scores, priorité, raison du score, rôle, qualité de la donnée, doublon, canal, prochaine action, échéance, angle d'approche |
| `09-scoring-detaille.sql` | Scoring détaillé : fit sur cinq critères (poste, taille, ICP, secteur, multinational), intent sur quatre (source, fraîcheur, comité d'achat, engagement). 13 champs ajoutés : secteur, compte connu, détail JSON, fiabilité, ce qui manque pour passer P1, comité d'achat, valeur potentielle, accroche, questions, séquence de nurture. Suit les noms choisis par le groupe (`description_leads`, `next_action_`) |
| `10-tri-automatique.sql` | Tâche pg_cron de recalcul horaire. Retirée par le fichier 11 |
| `11-scoring-par-n8n.sql` | Le scoring passe à n8n (Gemini) : calcul de la base retiré, colonnes calculées supprimées sauf `lead_score`, `priority`, `score_reason`, notes vidées, remise à zéro quand une donnée change, vues triées `v_leads_tries` et `v_leads_chauds` |
| `11-reclamations-24-7.sql` | **Appliqué par le groupe le 9 décembre.** Sa table `agent_actions` a reçu ensuite les colonnes du fichier 12 (migration `crm/supabase/migrations/20261209140000_tables_agents.sql`). Agent 3, réclamations 24 heures sur 24 : tables `support_tickets` (délais, gravité urgent, important ou normal, satisfaction `csat`), `astreinte` (planning, Slack et SMS), `agent_actions` (oui humain) ; gravité et répétition calculées par la base ; aucun argent validé sans un humain ; vues des 3 KPI `v_support_kpi`, `v_support_tickets`, `v_support_a_traiter` ; 14 réclamations d'exemple (`is_sample`) |
| `12-reclamations-api-n8n.sql` | Agent 3 sans mot de passe de la base : 11 fonctions appelées par n8n via l'API (`/rest/v1/rpc/...`) avec la clé secrète, réservées à `service_role`. Workflow correspondant : `n8n-reclamations-24-7-api.json` |
| `tests-reclamations.sql` | 10 tests dans une transaction annulée : gravité, rattachement au client, répétition, note après résolution, oui humain forcé, validation par un humain seulement, KPI. Résultat attendu : « 10 tests réussis » |
| `tests-scoring.sql` | 7 tests dans une transaction annulée : colonnes, absence d'ancien calcul, barème, écriture d'une note, tri, remise à zéro. Résultat attendu : « 7 tests réussis » |

Testé sur Postgres 16 et appliqué au projet Supabase du groupe le 8 décembre 2026.

## Les tables et leurs liens

| Table | Rôle | Liens |
|---|---|---|
| `leads` | Tous les leads, avec leur score fit × intent, la raison du score et la prochaine action | devient un contact (`converted_contact_id`) ; un doublon pointe vers son original (`duplicate_of`) |
| `scoring_rules` | Le barème du scoring : points par poste et par source | lu par le calcul du score |
| `team_members` | Les emails autorisés à utiliser le CRM | lu par la sécurité (RLS) |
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

## Le scoring des leads (fit × intent)

- Le workflow n8n note chaque lead : Gemini classe le poste, le secteur et la source, le code applique le barème du README racine.
- Il écrit trois colonnes : `lead_score` (sur 100), `priority` (P1 à P4) et `score_reason` (pourquoi).
- La base trie : P1, P2, P3, P4, puis la note de la plus haute à la plus basse.
- Le barème modifiable est dans `scoring_rules` (postes, sources, secteurs).

```sql
select * from v_leads_tries;                                                     -- tous les leads, dans l'ordre
select * from v_leads_chauds where priority = 'P1' order by region, rang_region; -- qui appeler, par région
```

Le guide du workflow : `livrables/n8n/README.md`.

## L'agent réclamations (agent 3) : les 3 KPI

```sql
select * from v_support_kpi;            -- satisfaction, délai médian, part sous 15 minutes, urgences escaladées : 30 derniers jours et 30 jours précédents
select * from v_support_a_traiter;      -- réclamations ouvertes, urgentes d'abord
```

Avec les exemples : délai médian de 2 minutes (contre 7 heures avant l'agent), 100 % sous 15 minutes, 2 urgences sur 3 escaladées à temps, satisfaction de 8 sur 10.
Workflow n8n : `.claude/skills/naboo/assets/n8n-reclamations-24-7.json`. Prompt : `livrables/prompts/agent-ops.md`. Page « Support » du CRM.

## Ce qui est vrai, ce qui est fictif

- Vrai : les entreprises, citées publiquement comme clientes de Naboo, leur pays, leur indice et leur statut selon la presse.
- Fictif : les personnes, les emails (en `.example`), les montants, les dates, les activités et les événements.
- Laissés vides : SIRET et effectifs, faute de source.

## Accès

La sécurité par ligne (RLS) est activée sur toutes les tables : la clé publique ne lit rien.
n8n se connecte avec la clé `service_role`, rangée dans ses credentials. Jamais de clé dans ce repo.

`schema.sql` à la racine du repo est le schéma réel de notre base Supabase, extrait le 10 décembre 2026. Le schéma de référence du skill (données simulées à l'échelle de Naboo) est dans `.claude/skills/naboo/assets/schema.sql`.
Ce dossier est le CRM réellement construit par le groupe.
