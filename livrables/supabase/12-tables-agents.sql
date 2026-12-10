-- CRM Naboo V2 : les tables dont les quatre agents ont besoin.
-- PROPOSITION du 9 décembre 2026, à valider par le groupe. PAS ENCORE APPLIQUÉ dans Supabase.
-- Testé dans une copie locale de la base (fichiers 01 à 11), avec les requêtes des KPIs de livrables/agents/.
--
--   agent_actions      : le journal commun des quatre agents (ce qu'ils proposent, qui valide, latence, coût).
--                        Il sert au KPI de qualité de chaque agent et à l'évaluation de vendredi.
--   support_tickets    : les réclamations clients (agent 3). Reprend les champs de livrables/tests/agent-ops.md.
--   couts_acquisition  : les coûts commerciaux et marketing par mois et par pays, pour calculer le CAC (agent 2).

begin;

create table agent_actions (
  action_id          bigint generated always as identity primary key,
  agent              text not null check (agent in ('activation des contrats', 'conquête internationale', 'réclamations', 'compte rendu')),
  created_at         timestamptz not null default now(),
  company_id         bigint references companies(id) on delete set null,
  lead_id            bigint references leads(lead_id) on delete set null,
  deal_id            bigint references deals(deal_id) on delete set null,
  ticket_id          bigint,
  action             text not null,                 -- la valeur de l'enum « action » choisie par l'agent
  details            jsonb,                          -- la sortie structurée complète du modèle
  status             text not null default 'à valider'
                     check (status in ('à valider', 'validée', 'modifiée puis validée', 'refusée', 'exécutée', 'erreur')),
  requires_human_yes boolean not null default true,
  decided_by         text references team_members(email),
  decided_at         timestamptz,
  latency_ms         integer,                        -- du déclencheur à la proposition
  tokens             integer                         -- jetons consommés, pour le coût par cas
);
comment on table agent_actions is 'Journal des quatre agents : chaque proposition, sa validation humaine, sa latence et son coût.';
create index on agent_actions (agent, created_at desc);
create index on agent_actions (company_id);
create index on agent_actions (lead_id);

create table support_tickets (
  ticket_id          bigint generated always as identity primary key,
  company_id         bigint references companies(id) on delete set null,
  event_id           bigint references events(event_id) on delete set null,
  contact_email      text,
  received_at        timestamptz not null default now(),
  channel            text not null check (channel in ('email', 'formulaire', 'chat', 'téléphone')),
  message            text not null,
  category           text check (category in ('urgence sur place', 'qualité', 'facture', 'changement', 'question', 'hors sujet')),
  severity           text check (severity in ('urgent', 'normal', 'faible')),
  escalation         text check (escalation in ('astreinte', 'responsable du compte', 'non')),
  summary            text,
  first_response_at  timestamptz,                    -- cible : moins de 15 minutes, 24 heures sur 24
  escalated_at       timestamptz,
  resolved_at        timestamptz,
  csat               numeric(3, 1) check (csat between 0 and 10),
  is_repeat          boolean not null default false  -- même client, même sujet, moins de 7 jours après
);
comment on table support_tickets is 'Réclamations clients traitées par l''agent 3.';
create index on support_tickets (received_at desc);
alter table agent_actions add foreign key (ticket_id) references support_tickets(ticket_id) on delete set null;

create table couts_acquisition (
  mois     date not null,                            -- premier jour du mois
  pays     text not null,                            -- code à deux lettres
  montant  numeric(12, 2) not null check (montant >= 0),
  nature   text not null check (nature in ('marketing', 'commercial', 'outils')),
  primary key (mois, pays, nature)
);
comment on table couts_acquisition is 'Coûts d''acquisition par mois et par pays (CAC = coûts ÷ nouveaux clients). Vide : hypothèse de 2 000 euros par client aux États-Unis.';

-- Sécurité : mêmes règles que les autres tables (équipe seulement, pas de suppression)
alter table agent_actions     enable row level security;
alter table support_tickets   enable row level security;
alter table couts_acquisition enable row level security;
revoke all on table agent_actions, support_tickets, couts_acquisition from anon;
create policy "equipe lit"     on agent_actions     for select to authenticated using ((select public.is_team_member()));
create policy "equipe modifie" on agent_actions     for update to authenticated using ((select public.is_team_member())) with check ((select public.is_team_member()));
create policy "equipe lit"     on support_tickets   for select to authenticated using ((select public.is_team_member()));
create policy "equipe cree"    on support_tickets   for insert to authenticated with check ((select public.is_team_member()));
create policy "equipe modifie" on support_tickets   for update to authenticated using ((select public.is_team_member())) with check ((select public.is_team_member()));
create policy "equipe lit"     on couts_acquisition for select to authenticated using ((select public.is_team_member()));
create policy "equipe cree"    on couts_acquisition for insert to authenticated with check ((select public.is_team_member()));
create policy "equipe modifie" on couts_acquisition for update to authenticated using ((select public.is_team_member())) with check ((select public.is_team_member()));

-- Temps réel : le CRM voit les propositions et les tickets arriver
alter publication supabase_realtime add table agent_actions, support_tickets;
alter table agent_actions replica identity full;
alter table support_tickets replica identity full;

commit;
