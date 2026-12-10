-- Les tables communes des agents (livrables/supabase/12-tables-agents.sql), adaptées à la base du 9 décembre 2026.
--
-- Pourquoi ce n'est pas une copie du fichier 12 : le 9 décembre à 14 h, l'agent 3 (livrables/supabase/11-reclamations-24-7.sql)
-- a créé sa propre table agent_actions (colonnes type, detail, amount, validated_by, validated_at) et sa table support_tickets,
-- avec des lignes et des vues (v_support_kpi, v_support_a_traiter). On ne supprime rien : on AJOUTE à agent_actions les colonnes
-- du fichier 12 dont les agents 1, 2 et 4 ont besoin, on élargit la liste des statuts, et on crée couts_acquisition.
-- support_tickets reste celle de l'agent 3.

-- 1. Les colonnes du journal commun (fichier 12) qui manquent à la table de l'agent 3
alter table agent_actions
  add column if not exists lead_id    bigint references leads(lead_id) on delete set null,
  add column if not exists deal_id    bigint references deals(deal_id) on delete set null,
  add column if not exists action     text,
  add column if not exists details    jsonb,
  add column if not exists decided_by text references team_members(email),
  add column if not exists decided_at timestamptz,
  add column if not exists latency_ms integer,
  add column if not exists tokens     integer;

comment on column agent_actions.agent      is 'L''agent : activation des contrats, conquête internationale, réclamations ou compte rendu.';
comment on column agent_actions.lead_id    is 'Le lead concerné (agent 2).';
comment on column agent_actions.deal_id    is 'Le deal concerné (agents 1 et 4).';
comment on column agent_actions.action     is 'La valeur de l''enum « action » choisie par l''agent (agents 1, 2 et 4). L''agent 3 utilise type.';
comment on column agent_actions.details    is 'La sortie structurée complète du modèle, la vérification par le code et version_id (la version de la config exécutée).';
comment on column agent_actions.decided_by is 'Qui a tranché la proposition (copié dans validated_by, utilisé par l''agent 3).';
comment on column agent_actions.decided_at is 'Quand la proposition a été tranchée (copié dans validated_at).';
comment on column agent_actions.latency_ms is 'Du déclencheur à la proposition, en millisecondes.';
comment on column agent_actions.tokens     is 'Jetons consommés par le modèle, pour le coût par cas.';

-- 2. Les valeurs possibles : les quatre agents (les statuts sont élargis par la migration suivante, tables_agents_statuts)
alter table agent_actions add constraint agent_actions_agent_check
  check (agent in ('activation des contrats', 'conquête internationale', 'réclamations', 'compte rendu'));

create index if not exists agent_actions_agent_created_idx on agent_actions (agent, created_at desc);
create index if not exists agent_actions_company_idx on agent_actions (company_id);
create index if not exists agent_actions_lead_idx on agent_actions (lead_id);

-- 3. Un seul « oui » : decided_by (agents 1, 2, 4) et validated_by (agent 3) disent la même chose.
-- Ce trigger passe avant agent_actions_oui_humain (ordre alphabétique) : la règle du oui humain de l'agent 3 s'applique à tous.
create or replace function public.agent_actions_harmonise()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.decided_by is not null and new.validated_by is null then new.validated_by := new.decided_by; end if;
  if new.validated_by is not null and new.decided_by is null then new.decided_by := new.validated_by; end if;
  if new.decided_at is not null and new.validated_at is null then new.validated_at := new.decided_at; end if;
  if new.validated_at is not null and new.decided_at is null then new.decided_at := new.validated_at; end if;
  return new;
end $$;

create or replace trigger agent_actions_harmonise before insert or update on agent_actions
  for each row execute function public.agent_actions_harmonise();

-- 4. Les coûts d'acquisition (agent 2), tels que dans le fichier 12
create table if not exists couts_acquisition (
  mois     date not null,                            -- premier jour du mois
  pays     text not null,                            -- code à deux lettres
  montant  numeric(12, 2) not null check (montant >= 0),
  nature   text not null check (nature in ('marketing', 'commercial', 'outils')),
  primary key (mois, pays, nature)
);
comment on table couts_acquisition is 'Coûts d''acquisition par mois et par pays (CAC = coûts ÷ nouveaux clients). Vide : hypothèse de 2 000 euros par client aux États-Unis.';

alter table couts_acquisition enable row level security;
revoke all on table couts_acquisition from anon;
create policy "equipe lit"     on couts_acquisition for select to authenticated using ((select public.is_team_member()));
create policy "equipe cree"    on couts_acquisition for insert to authenticated with check ((select public.is_team_member()));
create policy "equipe modifie" on couts_acquisition for update to authenticated using ((select public.is_team_member())) with check ((select public.is_team_member()));
