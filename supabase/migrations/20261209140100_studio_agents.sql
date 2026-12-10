-- Studio des agents : la configuration de chaque agent vit dans Supabase, versionnée.
-- Le studio du CRM écrit des versions brouillon ; n8n lit la version publiée (vue v_config_publiee) à chaque exécution.
-- Une version n'est publiée qu'après ses tests (9 sur 10, aucun échec sur un cas critique), par la fonction publier_version.
-- Rien ne se supprime : on archive un agent, on désactive un cas, on remplace une version par une nouvelle.

-- ─── Les modèles proposés par le studio ───────────────────────────────────────────────────────────────
create table modeles_autorises (
  modele       text primary key,
  fournisseur  text not null check (fournisseur in ('gemini')),
  description  text,
  actif        boolean not null default true
);
comment on table modeles_autorises is 'Modèles que le studio propose. L''équipe ajoute une ligne après avoir vérifié le nom exact dans la documentation de Google.';
comment on column modeles_autorises.modele is 'Nom exact du modèle dans l''API Gemini (il entre dans l''URL de l''appel n8n).';
comment on column modeles_autorises.fournisseur is 'Fournisseur du modèle : seulement gemini en version 1 (Mistral n''est pas branché).';
comment on column modeles_autorises.description is 'Une phrase pour l''owner : à quoi sert ce modèle.';
comment on column modeles_autorises.actif is 'Faux : le modèle n''est plus proposé (on ne supprime pas la ligne).';

insert into modeles_autorises (modele, fournisseur, description)
values ('gemini-3.8-flash', 'gemini', 'Gemini Flash : le modèle utilisé partout dans le projet.');

-- ─── Les agents ───────────────────────────────────────────────────────────────────────────────────────
create table agents (
  slug                text primary key check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  nom                 text not null,
  nom_journal         text not null unique
                      check (nom_journal in ('activation des contrats', 'conquête internationale', 'réclamations', 'compte rendu')),
  famille             text not null check (famille in ('business', 'support')),
  statut              text not null default 'brouillon' check (statut in ('brouillon', 'actif', 'en pause', 'archivé')),
  owner_email         text references team_members(email),
  probleme            text,
  metrique            text,
  donnees_crm         text,
  donnees_externes    text,
  preuve_3_4_mois     text,
  beneficiaires       text[],
  ou_on_le_voit       text,
  kpis                jsonb not null default '[]' check (jsonb_typeof(kpis) = 'array'),
  version_publiee_id  bigint,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);
comment on table agents is 'Un agent IA de Naboo : sa fiche d''une page (format de l''encadrant), ses trois KPIs et sa version publiée.';
comment on column agents.slug is 'Identifiant dans l''URL du studio : activation-des-contrats, conquete-internationale, reclamations, compte-rendu.';
comment on column agents.nom is 'Nom affiché dans le CRM.';
comment on column agents.nom_journal is 'Valeur de agent_actions.agent pour cet agent : relie l''agent à son journal.';
comment on column agents.famille is 'business (fait gagner de l''argent) ou support (protège la relation client ou le pipeline).';
comment on column agents.statut is 'brouillon (jamais publié), actif, en pause (n8n ne fait plus rien), archivé (on ne supprime pas).';
comment on column agents.owner_email is 'Owner de l''agent : seul lui (ou un admin) modifie l''agent et publie ses versions.';
comment on column agents.probleme is 'Fiche, point 1 : le problème auquel l''agent répond.';
comment on column agents.metrique is 'Fiche, point 2 : l''agent et la métrique qu''il améliore.';
comment on column agents.donnees_crm is 'Fiche, point 3 : les données à récupérer dans le CRM.';
comment on column agents.donnees_externes is 'Fiche, point 3 : les données et services externes.';
comment on column agents.preuve_3_4_mois is 'Fiche, point 4 : comment on sait que ça marche dans 3 à 4 mois, et ce qu''on aura généré.';
comment on column agents.beneficiaires is 'Fiche : qui en profite (une ligne par bénéficiaire).';
comment on column agents.ou_on_le_voit is 'Fiche : la page du front et la requête du dashboard.';
comment on column agents.kpis is 'Les trois KPIs : [{ role (résultat, levier, qualité), nom, formule, depart, cible, vue, colonne, unite (euros ou pourcentage) }].';
comment on column agents.version_publiee_id is 'La version que n8n exécute. Mise à jour seulement par publier_version.';
comment on column agents.created_at is 'Date de création de l''agent.';
comment on column agents.updated_at is 'Dernière modification (mise à jour par un trigger).';

create or replace function public.maj_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end $$;

create trigger agents_updated_at before update on agents
  for each row execute function public.maj_updated_at();

-- ─── Les versions de la configuration ─────────────────────────────────────────────────────────────────
create table agent_versions (
  version_id          bigint generated always as identity primary key,
  agent_slug          text not null references agents(slug),
  numero              integer not null check (numero > 0),
  statut              text not null default 'brouillon' check (statut in ('brouillon', 'publiée', 'remplacée')),
  config              jsonb not null check (config ? 'modele' and config ? 'prompt_systeme' and config ? 'temperature'),
  note                text,
  cree_par            text references team_members(email),
  cree_le             timestamptz not null default now(),
  config_modifiee_le  timestamptz not null default now(),
  publiee_par         text references team_members(email),
  publiee_le          timestamptz,
  resultat_tests      jsonb,
  unique (agent_slug, numero)
);
comment on table agent_versions is 'Chaque version de la configuration d''un agent. Une version publiée ou remplacée ne change plus : on en crée une nouvelle.';
comment on column agent_versions.version_id is 'Identifiant de la version : écrit dans agent_actions.details.version_id à chaque proposition.';
comment on column agent_versions.agent_slug is 'L''agent de cette version.';
comment on column agent_versions.numero is 'Numéro lisible : version 1, 2, 3… par agent (donné par la base si on ne le fournit pas).';
comment on column agent_versions.statut is 'brouillon (modifiable), publiée (celle que n8n exécute, une seule par agent), remplacée (ancienne publiée).';
comment on column agent_versions.config is 'La configuration complète : modèle, température, prompt système, actions, connaissances, outils, garde-fous, déclencheurs (types dans crm/src/lib/agents/config.ts).';
comment on column agent_versions.note is 'Ce qui change dans cette version, en une phrase.';
comment on column agent_versions.cree_par is 'Qui a créé la version.';
comment on column agent_versions.cree_le is 'Date de création de la version.';
comment on column agent_versions.config_modifiee_le is 'Dernière modification de la config (brouillon) : seuls les tests lancés après comptent.';
comment on column agent_versions.publiee_par is 'Qui a publié la version.';
comment on column agent_versions.publiee_le is 'Date de publication.';
comment on column agent_versions.resultat_tests is 'Dernier passage des cas de test sur cette version : { reussis, total, critiques_ok, lance_le }. Calculé par la base.';

create unique index agent_versions_une_publiee on agent_versions (agent_slug) where statut = 'publiée';
create unique index agent_versions_un_brouillon on agent_versions (agent_slug) where statut = 'brouillon';

alter table agents add constraint agents_version_publiee_fk foreign key (version_publiee_id) references agent_versions(version_id);

-- Les règles des versions : config figée hors brouillon, statut et résultat des tests changés seulement par les fonctions de la base.
create or replace function public.agent_versions_regles()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  publication boolean := coalesce(current_setting('naboo.publication', true), '') = 'oui';
  calcul      boolean := coalesce(current_setting('naboo.calcul_tests', true), '') = 'oui';
begin
  if tg_op = 'INSERT' then
    if new.statut <> 'brouillon' then
      raise exception 'Une nouvelle version est toujours un brouillon : elle est publiée ensuite par publier_version.';
    end if;
    if new.numero is null then
      select coalesce(max(v.numero), 0) + 1 into new.numero from public.agent_versions v where v.agent_slug = new.agent_slug;
    end if;
    new.resultat_tests := null;
    new.publiee_par := null;
    new.publiee_le := null;
    new.config_modifiee_le := now();
    return new;
  end if;

  if new.agent_slug is distinct from old.agent_slug or new.numero is distinct from old.numero then
    raise exception 'L''agent et le numéro d''une version ne changent pas.';
  end if;
  if new.config is distinct from old.config then
    if old.statut <> 'brouillon' then
      raise exception 'La version % est « % » : sa configuration ne change plus. Crée une nouvelle version.', old.numero, old.statut;
    end if;
    new.config_modifiee_le := now();
    new.resultat_tests := null;            -- les tests portaient sur l'ancienne config
  elsif new.resultat_tests is distinct from old.resultat_tests and not calcul then
    raise exception 'Le résultat des tests est calculé par la base (fonction enregistrer_resultat_tests).';
  end if;
  if (new.statut is distinct from old.statut or new.publiee_par is distinct from old.publiee_par
      or new.publiee_le is distinct from old.publiee_le) and not publication then
    raise exception 'Une version se publie seulement par la fonction publier_version, après ses tests.';
  end if;
  return new;
end $$;

create trigger agent_versions_regles before insert or update on agent_versions
  for each row execute function public.agent_versions_regles();

-- ─── Les cas de test ──────────────────────────────────────────────────────────────────────────────────
create table agent_test_cases (
  cas_id      bigint generated always as identity primary key,
  agent_slug  text not null references agents(slug),
  numero      integer not null check (numero > 0),
  situation   text not null,
  entree      jsonb not null,
  attendu     jsonb not null,
  critique    boolean not null default false,
  actif       boolean not null default true,
  unique (agent_slug, numero)
);
comment on table agent_test_cases is 'Les cas de test de chaque agent, écrits avant la construction. Seuil de publication : 9 sur 10, aucun échec critique.';
comment on column agent_test_cases.cas_id is 'Identifiant du cas.';
comment on column agent_test_cases.agent_slug is 'L''agent testé.';
comment on column agent_test_cases.numero is 'Numéro du cas dans la fiche de l''agent (1 à 10).';
comment on column agent_test_cases.situation is 'La situation en une phrase, telle qu''écrite dans la fiche.';
comment on column agent_test_cases.entree is 'Ce que reçoit l''agent (agent 1 : { maintenant, ligne } ; agent 4 : notes, comptes candidats, deal, activités, date du jour).';
comment on column agent_test_cases.attendu is 'Le résultat attendu, comparé par comparerAuxAttendus() dans le code de l''agent.';
comment on column agent_test_cases.critique is 'Vrai : un échec sur ce cas bloque la publication, quel que soit le score.';
comment on column agent_test_cases.actif is 'Faux : le cas n''est plus lancé (on ne supprime pas).';

-- ─── Les essais et les tests lancés depuis le studio ──────────────────────────────────────────────────
create table agent_test_runs (
  run_id          bigint generated always as identity primary key,
  version_id      bigint references agent_versions(version_id),
  config_essayee  jsonb,
  mode            text not null check (mode in ('cas de test', 'essai libre')),
  cas_id          bigint references agent_test_cases(cas_id),
  entree          jsonb,
  sortie          jsonb,
  verification    jsonb,
  reussi          boolean,
  ecarts          jsonb,
  latence_ms      integer,
  jetons          integer,
  erreur          text,
  lance_par       text references team_members(email),
  lance_le        timestamptz not null default now(),
  check (mode = 'essai libre' or cas_id is not null),
  check (version_id is not null or config_essayee is not null)
);
comment on table agent_test_runs is 'Chaque essai et chaque test lancé depuis le studio (via le webhook de test de n8n : rien n''est envoyé, rien n''est écrit dans le CRM).';
comment on column agent_test_runs.run_id is 'Identifiant de l''essai.';
comment on column agent_test_runs.version_id is 'La version testée (vide si l''essai porte sur un brouillon non enregistré).';
comment on column agent_test_runs.config_essayee is 'La config envoyée à n8n quand elle n''est pas une version enregistrée.';
comment on column agent_test_runs.mode is 'cas de test (compte pour la publication) ou essai libre.';
comment on column agent_test_runs.cas_id is 'Le cas de test lancé (mode cas de test).';
comment on column agent_test_runs.entree is 'Ce qui a été envoyé à l''agent.';
comment on column agent_test_runs.sortie is 'La réponse complète de n8n : étapes, prompt envoyé, sortie de Gemini.';
comment on column agent_test_runs.verification is 'Le résultat de la vérification par le code.';
comment on column agent_test_runs.reussi is 'Le cas est réussi (vide pour un essai libre).';
comment on column agent_test_runs.ecarts is 'Les écarts avec l''attendu, en phrases.';
comment on column agent_test_runs.latence_ms is 'Durée de l''appel, en millisecondes.';
comment on column agent_test_runs.jetons is 'Jetons consommés par Gemini.';
comment on column agent_test_runs.erreur is 'Erreur technique (n8n injoignable, Gemini en erreur).';
comment on column agent_test_runs.lance_par is 'Qui a lancé l''essai.';
comment on column agent_test_runs.lance_le is 'Quand.';

create index on agent_test_runs (version_id, cas_id, lance_le desc);
create index on agent_test_runs (lance_le desc);

-- ─── Les fonctions ────────────────────────────────────────────────────────────────────────────────────
-- Email de la session, tel qu'il est écrit dans team_members (null hors de l'équipe).
create or replace function public.email_membre()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select t.email from team_members t
  where t.active and lower(t.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
$$;

create or replace function public.est_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from team_members t
                 where t.active and t.role = 'admin' and lower(t.email) = lower(coalesce(auth.jwt() ->> 'email', '')))
$$;

-- Vrai si la session est un membre actif, admin ou owner de l'agent.
create or replace function public.peut_modifier_agent(p_slug text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from team_members t
    where t.active
      and lower(t.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
      and (t.role = 'admin'
           or exists (select 1 from agents a where a.slug = p_slug and lower(a.owner_email) = lower(t.email)))
  )
$$;

-- Le résultat des tests d'une version : le dernier passage de chaque cas actif, lancé après la dernière modification de la config.
-- Un cas jamais lancé compte comme échoué. Écrit dans agent_versions.resultat_tests et renvoyé.
create or replace function public.enregistrer_resultat_tests(p_version_id bigint)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v agent_versions;
  r jsonb;
begin
  if not public.is_team_member() then
    raise exception 'Réservé à l''équipe.' using errcode = '42501';
  end if;
  select * into v from agent_versions where version_id = p_version_id;
  if not found then
    raise exception 'Version % introuvable.', p_version_id;
  end if;

  with derniers as (
    select distinct on (c.cas_id) c.cas_id, c.critique, t.reussi, t.lance_le
    from agent_test_cases c
    left join agent_test_runs t
      on t.cas_id = c.cas_id and t.version_id = p_version_id and t.mode = 'cas de test'
     and t.reussi is not null and t.lance_le >= v.config_modifiee_le
    where c.agent_slug = v.agent_slug and c.actif
    order by c.cas_id, t.lance_le desc nulls last
  )
  select case when count(lance_le) = 0 then null else jsonb_build_object(
           'reussis', count(*) filter (where reussi),
           'total', count(*),
           'critiques_ok', coalesce(bool_and(reussi is true) filter (where critique), true),
           'lance_le', max(lance_le)) end
    into r
  from derniers;

  perform set_config('naboo.calcul_tests', 'oui', true);
  update agent_versions set resultat_tests = r where version_id = p_version_id;
  perform set_config('naboo.calcul_tests', '', true);
  return r;
end $$;

-- Publie une version : refuse sans droits, sans tests, sous 9 sur 10 ou avec un échec critique.
create or replace function public.publier_version(p_version_id bigint)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v agent_versions;
  r jsonb;
begin
  select * into v from agent_versions where version_id = p_version_id for update;
  if not found then
    raise exception 'Version % introuvable.', p_version_id;
  end if;
  if not public.peut_modifier_agent(v.agent_slug) then
    raise exception 'Seul l''owner de l''agent ou un admin peut publier une version.' using errcode = '42501';
  end if;
  if v.statut <> 'brouillon' then
    raise exception 'La version % est déjà « % » : seule une version brouillon se publie.', v.numero, v.statut;
  end if;

  r := public.enregistrer_resultat_tests(p_version_id);
  if r is null then
    raise exception 'Lance les tests avant de publier : la version % n''a aucun résultat de test.', v.numero;
  end if;
  if (r ->> 'reussis')::int < 9 then
    raise exception 'La version % a % sur % aux tests : il en faut 9 pour publier.', v.numero, r ->> 'reussis', r ->> 'total';
  end if;
  if not (r ->> 'critiques_ok')::boolean then
    raise exception 'Un cas critique a échoué sur la version % : corrige-le avant de publier.', v.numero;
  end if;

  perform set_config('naboo.publication', 'oui', true);
  update agent_versions set statut = 'remplacée' where agent_slug = v.agent_slug and statut = 'publiée';
  update agent_versions set statut = 'publiée', publiee_par = public.email_membre(), publiee_le = now() where version_id = p_version_id;
  perform set_config('naboo.publication', '', true);
  update agents
     set version_publiee_id = p_version_id,
         statut = case when statut = 'brouillon' then 'actif' else statut end
   where slug = v.agent_slug;
end $$;

-- La version publiée de agents ne change que par publier_version.
create or replace function public.agents_regles()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.version_publiee_id is distinct from old.version_publiee_id
     and coalesce(current_setting('naboo.publication', true), '') <> 'oui'
     and not exists (select 1 from public.agent_versions v where v.version_id = new.version_publiee_id and v.statut = 'publiée' and v.agent_slug = new.slug) then
    raise exception 'La version publiée d''un agent change seulement par publier_version.';
  end if;
  if new.slug is distinct from old.slug or new.nom_journal is distinct from old.nom_journal then
    raise exception 'Le slug et le nom du journal d''un agent ne changent pas : le journal et n8n en dépendent.';
  end if;
  return new;
end $$;

create trigger agents_regles before update on agents
  for each row execute function public.agents_regles();

revoke all on function public.email_membre(), public.est_admin(), public.peut_modifier_agent(text),
                       public.enregistrer_resultat_tests(bigint), public.publier_version(bigint) from public, anon;
grant execute on function public.email_membre(), public.est_admin(), public.peut_modifier_agent(text),
                          public.enregistrer_resultat_tests(bigint), public.publier_version(bigint) to authenticated;

-- ─── Sécurité : l'équipe lit tout ; l'owner et les admins modifient ; aucune suppression, aucun accès anonyme ───
alter table modeles_autorises enable row level security;
alter table agents            enable row level security;
alter table agent_versions    enable row level security;
alter table agent_test_cases  enable row level security;
alter table agent_test_runs   enable row level security;
revoke all on table modeles_autorises, agents, agent_versions, agent_test_cases, agent_test_runs from anon;

create policy "equipe lit" on modeles_autorises for select to authenticated using ((select public.is_team_member()));

create policy "equipe lit"            on agents for select to authenticated using ((select public.is_team_member()));
create policy "admin cree"            on agents for insert to authenticated with check ((select public.est_admin()));
create policy "owner ou admin modifie" on agents for update to authenticated
  using (public.peut_modifier_agent(slug)) with check (public.peut_modifier_agent(slug));

create policy "equipe lit"             on agent_versions for select to authenticated using ((select public.is_team_member()));
create policy "owner ou admin cree"    on agent_versions for insert to authenticated
  with check (public.peut_modifier_agent(agent_slug) and statut = 'brouillon' and cree_par = (select public.email_membre()));
create policy "owner ou admin modifie le brouillon" on agent_versions for update to authenticated
  using (public.peut_modifier_agent(agent_slug) and statut = 'brouillon')
  with check (public.peut_modifier_agent(agent_slug) and statut = 'brouillon');

create policy "equipe lit"             on agent_test_cases for select to authenticated using ((select public.is_team_member()));
create policy "owner ou admin cree"    on agent_test_cases for insert to authenticated with check (public.peut_modifier_agent(agent_slug));
create policy "owner ou admin modifie" on agent_test_cases for update to authenticated
  using (public.peut_modifier_agent(agent_slug)) with check (public.peut_modifier_agent(agent_slug));

create policy "equipe lit"             on agent_test_runs for select to authenticated using ((select public.is_team_member()));
create policy "membre cree pour lui"   on agent_test_runs for insert to authenticated
  with check ((select public.is_team_member()) and lance_par = (select public.email_membre()));

-- ─── Temps réel : le studio voit les versions et les essais arriver (agent_actions : déjà fait par tables_agents) ───
alter publication supabase_realtime add table agent_versions, agent_test_runs;
alter table agent_versions replica identity full;
alter table agent_test_runs replica identity full;
