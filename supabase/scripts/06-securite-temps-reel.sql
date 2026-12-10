-- CRM Naboo V2, 8 décembre 2026 (14 h 15) : qui a le droit de lire et d'écrire (RLS), et le temps réel.
--
-- Principe :
--   - anon (clé publique, n'importe qui sur Internet) : rien, nulle part.
--   - authenticated (utilisateur connecté) : lit et écrit SEULEMENT s'il est dans la liste team_members.
--     Ainsi, même si quelqu'un crée un compte sur le projet, il ne voit aucune donnée.
--   - service_role (n8n, scripts côté serveur) : contourne la RLS. Sa clé ne sort jamais du serveur.
--   - Personne ne supprime depuis l'application : pas de policy delete. On archive (ex. leads_rejetes).
-- Temps réel : les 6 tables du CRM sont publiées dans supabase_realtime. L'application reçoit chaque
-- insertion et modification en direct, filtrée par la RLS de l'utilisateur connecté.

-- 1. L'équipe autorisée
create table team_members (
  email      text primary key,
  full_name  text,
  role       text not null default 'commercial'
             check (role in ('admin', 'KAM', 'commercial', 'opérations', 'direction')),
  active     boolean not null default true,
  created_at timestamptz not null default now()
);
comment on table team_members is 'Emails autorisés à lire et écrire dans le CRM. Ajouter un membre : insert into team_members (email, full_name, role) values (...).';
alter table team_members enable row level security;

insert into team_members (email, full_name, role) values
  ('mduprat@eugeniaschool.com', 'Maxim Duprat', 'admin');

-- 2. La fonction qui dit si l'utilisateur connecté fait partie de l'équipe
create or replace function public.is_team_member()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.team_members t
    where t.active
      and lower(t.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;
revoke execute on function public.is_team_member() from public, anon;
grant execute on function public.is_team_member() to authenticated;

-- 3. Fermer complètement l'accès anonyme (en plus de la RLS)
revoke all on table companies, contacts, deals, activities, leads, events, leads_rejetes, team_members from anon;
revoke all on table v_qui_jappelle_cette_semaine, v_combien_on_signe_31_decembre from anon;

-- 4. Les policies : lire, créer, modifier, pour les membres de l'équipe uniquement
--    (select public.is_team_member()) est évalué une fois par requête, pas une fois par ligne.
create policy "equipe lit"      on companies  for select to authenticated using ((select public.is_team_member()));
create policy "equipe cree"     on companies  for insert to authenticated with check ((select public.is_team_member()));
create policy "equipe modifie"  on companies  for update to authenticated using ((select public.is_team_member())) with check ((select public.is_team_member()));

create policy "equipe lit"      on contacts   for select to authenticated using ((select public.is_team_member()));
create policy "equipe cree"     on contacts   for insert to authenticated with check ((select public.is_team_member()));
create policy "equipe modifie"  on contacts   for update to authenticated using ((select public.is_team_member())) with check ((select public.is_team_member()));

create policy "equipe lit"      on deals      for select to authenticated using ((select public.is_team_member()));
create policy "equipe cree"     on deals      for insert to authenticated with check ((select public.is_team_member()));
create policy "equipe modifie"  on deals      for update to authenticated using ((select public.is_team_member())) with check ((select public.is_team_member()));

create policy "equipe lit"      on activities for select to authenticated using ((select public.is_team_member()));
create policy "equipe cree"     on activities for insert to authenticated with check ((select public.is_team_member()));
create policy "equipe modifie"  on activities for update to authenticated using ((select public.is_team_member())) with check ((select public.is_team_member()));

create policy "equipe lit"      on leads      for select to authenticated using ((select public.is_team_member()));
create policy "equipe cree"     on leads      for insert to authenticated with check ((select public.is_team_member()));
create policy "equipe modifie"  on leads      for update to authenticated using ((select public.is_team_member())) with check ((select public.is_team_member()));

create policy "equipe lit"      on events     for select to authenticated using ((select public.is_team_member()));
create policy "equipe cree"     on events     for insert to authenticated with check ((select public.is_team_member()));
create policy "equipe modifie"  on events     for update to authenticated using ((select public.is_team_member())) with check ((select public.is_team_member()));

-- Les leads rejetés et la liste de l'équipe : lecture seule depuis l'application
create policy "equipe lit"      on leads_rejetes for select to authenticated using ((select public.is_team_member()));
create policy "equipe lit"      on team_members  for select to authenticated using ((select public.is_team_member()));

-- 5. Le temps réel
alter publication supabase_realtime add table companies, contacts, deals, activities, leads, events;

-- Recevoir aussi les anciennes valeurs lors d'une modification (ex. un deal qui change d'étape)
alter table companies  replica identity full;
alter table contacts   replica identity full;
alter table deals      replica identity full;
alter table activities replica identity full;
alter table leads      replica identity full;
alter table events     replica identity full;
