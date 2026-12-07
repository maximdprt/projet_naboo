-- Schéma du CRM Naboo (Postgres 14+ / Supabase)
-- Conçu pour répondre aux trois questions du CRM : combien rapporte et coûte chaque pays ;
-- combien rapporte chaque compte et combien d'équipes l'utilisent ; où l'argent fuit et qui en est responsable.
-- Noms de tables et de colonnes en anglais (code), valeurs et commentaires en français.
-- Hypothèse de commission : 10 % prestataire + 5 % client = 15 % (modifiable par événement).

-- ---------- Équipe Naboo (les propriétaires) ----------

create table team_members (
  id            bigserial primary key,
  full_name     text not null,
  role          text not null check (role in ('SDR', 'account executive', 'key account manager', 'event manager',
                                              'responsable pays', 'opérations', 'finance', 'direction')),
  region        text not null,                 -- 'France', 'Royaume-Uni', 'Allemagne', 'Europe', 'Amérique du Nord'
  slack_handle  text,
  active        boolean not null default true
);

-- ---------- Clients : groupe → entité (pays) → équipe ----------

create table groups (
  id                  bigserial primary key,
  name                text not null,
  sector              text,
  hq_country          text not null,           -- code ISO : 'FR', 'GB', 'DE', 'US'…
  segment             text not null check (segment in ('CAC 40', 'grand compte', 'ETI', 'PME')),
  status              text not null default 'prospect'
                      check (status in ('prospect', 'client', 'sous contrat', 'perdu')),
  first_signed_at     date,
  acquisition_source  text check (acquisition_source in ('appel d''offres', 'demande de démo', 'inbound', 'rachat',
                                                         'recommandation', 'signal')),
  kam_id              bigint references team_members(id),   -- key account manager : responsable de l'expansion
  created_at          timestamptz not null default now()
);

create table entities (
  id         bigserial primary key,
  group_id   bigint not null references groups(id),
  country    text not null,                     -- pays de la filiale : sert au chiffre d'affaires par pays
  name       text not null,
  opened_at  date,                              -- premier événement de l'entité chez Naboo
  status     text not null default 'à ouvrir' check (status in ('active', 'à ouvrir'))
);

create table teams (
  id                  bigserial primary key,
  entity_id           bigint not null references entities(id),
  department          text not null check (department in ('marketing', 'sales', 'produit', 'tech', 'RH', 'finance',
                                                          'direction', 'autre')),
  headcount           int,
  expected_frequency  text not null default 'annuel' check (expected_frequency in ('trimestriel', 'semestriel', 'annuel')),
  last_event_date     date,
  status              text not null default 'à ouvrir'
                      check (status in ('à ouvrir', 'active', 'récurrente', 'à relancer', 'inactive')),
  owner_id            bigint references team_members(id)
);

create table contacts (
  id               bigserial primary key,
  entity_id        bigint not null references entities(id),
  team_id          bigint references teams(id),
  full_name        text not null,
  email            text,
  phone            text,
  role             text not null check (role in ('achats', 'CFO', 'organisateur', 'chef d''équipe', 'finance', 'autre')),
  seniority        text check (seniority in ('dirigeant', 'head of', 'manager', 'stagiaire', 'autre')),
  first_event_date date,
  last_event_date  date
);

create table framework_contracts (
  id              bigserial primary key,
  group_id        bigint not null references groups(id),
  start_date      date not null,
  end_date        date not null,
  exclusive       boolean not null default true,
  annual_budget   numeric(14, 2) not null,       -- budget événementiel annuel confié à Naboo (euros)
  countries       text[] not null default '{}',  -- périmètre : pays couverts
  renewal_status  text not null default 'en cours'
                  check (renewal_status in ('en cours', 'à renégocier', 'renouvelé', 'perdu')),
  owner_id        bigint references team_members(id)
);

-- ---------- Leads (étapes 1 à 3 de la baignoire) ----------

create table leads (
  id                        bigserial primary key,
  received_at               timestamptz not null,
  channel                   text not null check (channel in ('demande de démo', 'brief', 'formulaire', 'salon', 'signal')),
  source                    text check (source in ('SEO', 'campagne', 'recommandation', 'Clay', 'LinkedIn', 'direct')),
  company_name              text not null,
  group_id                  bigint references groups(id),          -- rempli si l'entreprise est déjà connue
  contact_name              text,
  email                     text,
  job_title                 text,
  seniority                 text check (seniority in ('dirigeant', 'head of', 'manager', 'stagiaire', 'autre')),
  in_persona                boolean,                               -- achats, CFO, organisateur, chef d'équipe
  phone_found               boolean not null default false,
  enrichment_provider       text,                                  -- 'Clay', 'Lusha', 'FullEnrich'…
  score                     int check (score between 0 and 100),
  estimated_annual_revenue  numeric(12, 2),                        -- potentiel affiché dans l'alerte Slack
  country                   text,
  routing_region            text,
  owner_id                  bigint references team_members(id),
  assigned_at               timestamptz,
  first_response_at         timestamptz,
  first_response_mode       text check (first_response_mode in ('email automatique', 'email', 'appel')),
  called_at                 timestamptz,
  status                    text not null default 'nouveau'
                            check (status in ('nouveau', 'contacté', 'qualifié', 'disqualifié', 'converti')),
  converted_group_id        bigint references groups(id)
);

-- ---------- Opportunités : acquisition, expansion, renouvellement ----------

create table opportunities (
  id                   bigserial primary key,
  group_id             bigint not null references groups(id),
  lead_id              bigint references leads(id),
  type                 text not null check (type in ('appel d''offres', 'nouveau compte', 'expansion équipe',
                                                     'expansion pays', 'renouvellement')),
  country              text,
  entity_id            bigint references entities(id),
  team_id              bigint references teams(id),
  annual_amount        numeric(14, 2),            -- chiffre d'affaires annuel potentiel (euros)
  stage                text not null,
  expected_close_date  date,
  closed_at            date,
  outcome              text check (outcome in ('gagnée', 'perdue')),
  loss_reason          text,
  competitor           text,
  owner_id             bigint references team_members(id)
);

-- ---------- Briefs, devis, événements ----------

create table briefs (
  id              bigserial primary key,
  team_id         bigint references teams(id),
  contact_id      bigint references contacts(id),
  received_at     timestamptz not null,
  participants    int,
  days            numeric(3, 1),
  city            text,
  country         text,
  budget          numeric(12, 2),
  channel         text,
  first_quote_at  timestamptz                     -- délai brief → devis = first_quote_at − received_at
);

create table quotes (
  id            bigserial primary key,
  brief_id      bigint not null references briefs(id),
  amount        numeric(12, 2) not null,
  version       int not null default 1,
  ai_generated  boolean not null default true,
  status        text not null default 'envoyé' check (status in ('envoyé', 'accepté', 'refusé')),
  sent_at       timestamptz
);

create table events (
  id                   bigserial primary key,
  group_id             bigint not null references groups(id),
  entity_id            bigint not null references entities(id),
  team_id              bigint references teams(id),
  brief_id             bigint references briefs(id),
  country              text not null,             -- pays de l'entité cliente (chiffre d'affaires par pays)
  venue_country        text,                      -- pays où a lieu l'événement
  event_date           date not null,
  participants         int,
  days                 numeric(3, 1),
  type                 text not null default 'séminaire d''équipe'
                       check (type in ('séminaire d''équipe', 'séminaire annuel', 'offsite direction', 'kick-off', 'autre')),
  volume               numeric(14, 2) not null,   -- montant réservé (GMV), euros
  supplier_rate        numeric(5, 4) not null default 0.10,
  client_rate          numeric(5, 4) not null default 0.05,
  supplier_commission  numeric(14, 2) generated always as (volume * supplier_rate) stored,
  client_fee           numeric(14, 2) generated always as (volume * client_rate) stored,
  revenue              numeric(14, 2) generated always as (volume * (supplier_rate + client_rate)) stored,
  status               text not null default 'confirmé' check (status in ('devis', 'confirmé', 'livré', 'annulé')),
  changes_count        int not null default 0,
  csat                 numeric(3, 1)
);

-- ---------- Prestataires, lignes de réservation, litiges ----------

create table suppliers (
  id               bigserial primary key,
  name             text not null,
  type             text not null check (type in ('hébergement', 'salle', 'restauration', 'activité', 'transport')),
  country          text not null,
  city             text,
  status           text not null default 'actif' check (status in ('actif', 'inactif')),
  negotiated_rate  numeric(5, 4) default 0.10,
  quality_score    numeric(3, 1)
);

create table booking_lines (
  id               bigserial primary key,
  event_id         bigint not null references events(id),
  supplier_id      bigint not null references suppliers(id),
  type             text not null,
  amount           numeric(12, 2) not null,
  commission_rate  numeric(5, 4) not null default 0.10,
  due_at           date,
  paid_at          date
);

create table disputes (
  id           bigserial primary key,
  event_id     bigint not null references events(id),
  origin       text not null check (origin in ('client', 'prestataire')),
  reason       text,
  amount       numeric(12, 2),
  opened_at    date not null,
  resolved_at  date
);

-- ---------- Coûts d'acquisition et dépenses hors contrat ----------

create table acquisition_costs (
  id              bigserial primary key,
  country         text not null,
  month           date not null,                -- premier jour du mois
  sales_cost      numeric(12, 2) not null default 0,
  marketing_cost  numeric(12, 2) not null default 0,
  new_clients     int not null default 0,
  unique (country, month)
);

create table off_platform_spend (
  id            bigserial primary key,
  group_id      bigint not null references groups(id),
  entity_id     bigint references entities(id),
  period_start  date not null,
  period_end    date not null,
  amount        numeric(12, 2) not null,
  category      text,
  source        text                            -- export du client, estimation du key account manager…
);

-- ---------- Journal des agents IA ----------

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

-- ---------- Index utiles ----------

create index on events (event_date);
create index on events (group_id);
create index on events (country);
create index on leads (received_at);
create index on leads (owner_id);
create index on teams (entity_id);
create index on entities (group_id);

-- ---------- Vues ----------

-- Prochain événement attendu par équipe, selon sa fréquence.
create view v_team_next_event as
select t.*,
       t.last_event_date + case t.expected_frequency
                             when 'trimestriel' then interval '3 months'
                             when 'semestriel'  then interval '6 months'
                             else interval '12 months' end as next_expected_date
from teams t;

-- Délai de première réponse de chaque lead, en heures.
create view v_lead_speed as
select l.*,
       extract(epoch from (l.first_response_at - l.received_at)) / 3600.0 as response_hours,
       (l.first_response_at is not null and l.first_response_at - l.received_at <= interval '1 hour') as answered_within_1h,
       (l.first_response_at is null or l.first_response_at - l.received_at > interval '48 hours') as late_48h
from leads l;
