# Architecture commune des agents

## Les briques

| Brique | Rôle | Outils possibles |
|---|---|---|
| **Déclencheur** | Planifié (lundi 8 heures, chaque trimestre) ou sur événement (nouveau lead, événement livré, contrat signé, litige ouvert) | Planning de n8n, webhook, trigger de base de données |
| **Orchestration** | Enchaîne les étapes entre les applications | n8n (probablement l'outil cité par l'intervenant), Make, Zapier |
| **Lecture du CRM** | Requêtes en lecture sur les tables de `references/crm/` ; les KPIs viennent de `references/crm/kpi-queries.md` | Postgres / Supabase, API Salesforce ou HubSpot |
| **Enrichissement** | Poste, niveau, taille, téléphone, signaux d'achat | Clay (enrichissement en cascade : Lusha, FullEnrich…) |
| **Raisonnement et rédaction** | Un modèle de langage avec un prompt système qui contient le contexte Naboo (`references/business/`), la direction (`references/growth/`) et la fiche de l'agent | API d'un modèle de langage |
| **Actions** | Créer une tâche ou une opportunité, rédiger un brouillon, calculer (script `scripts/projection.py`) | CRM, email, Slack |
| **Notification** | Prévenir le bon humain au bon moment | Slack (canal par région, messages directs, escalade) |
| **Validation humaine** | File de validation : brouillons et propositions attendent l'accord d'un humain avant tout envoi ou toute écriture sensible | `agent_actions` + Slack |
| **Journal** | Chaque proposition, validation et résultat | `agent_actions` |

## La table de journal

Déjà incluse dans `assets/schema.sql` :

```sql
create table agent_actions (
  id                bigserial primary key,
  agent             text not null,              -- 'speed to lead', 'expansion', 'relance', 'capture', 'onboarding'…
  created_at        timestamptz not null default now(),
  group_id          bigint references groups(id),
  team_id           bigint references teams(id),
  lead_id           bigint references leads(id),
  action            text not null,
  status            text not null default 'à valider' check (status in ('à valider', 'validée', 'refusée', 'envoyée')),
  validated_by      bigint references team_members(id),
  outcome_event_id  bigint references events(id),
  outcome_revenue   numeric(12, 2)              -- chiffre d'affaires obtenu, pour mesurer l'effet de l'agent
);
```

## Mesurer l'effet d'un agent

- **Avant et après** : compare le KPI visé sur les 3 mois avant et les 3 mois après la mise en route (exemple : délai de première réponse).
- **Traités contre non traités** : compare les comptes traités par l'agent à des comptes comparables non traités (exemple : NRR, équipes actives).
- **Chiffre d'affaires attribué** : additionne `outcome_revenue` des actions validées.
- **Taux d'acceptation** : part des propositions validées par les humains. Un agent dont les propositions sont souvent refusées doit être revu.
- **Règle** : un agent qui ne fait pas bouger son KPI en 3 mois est revu ou arrêté.

## Le prompt système commun (à compléter par la fiche de l'agent)

```
Tu es un agent de Naboo, la plateforme qui organise les séminaires et événements des entreprises.
Naboo gagne 15 % de chaque réservation (10 % payés par le prestataire, 5 % par le client).
La métrique de l'entreprise est la croissance du chiffre d'affaires : expansion dans les comptes signés et ouverture de nouveaux pays.
Ton rôle : [rôle de l'agent]. Le KPI que tu dois faire bouger : [KPI].
Règles : tu prépares, un humain valide avant tout envoi. Chaque chiffre cite sa source (table, date) ou est marqué « hypothèse ».
Tu écris les montants en toutes lettres (« 150 000 euros », « 1,2 million d'euros »). Tu n'inventes aucun chiffre.
```
