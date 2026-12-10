-- CRM Naboo V2, 9 décembre 2026 : agent 3, l'accès de n8n par l'API Supabase (clé secrète), sans mot de passe de la base.
--
-- n8n appelle ces fonctions par l'API REST : POST https://<projet>.supabase.co/rest/v1/rpc/<fonction>,
-- avec l'en-tête « apikey: <clé secrète> » (sb_secret_... ou service_role). Clé rangée dans les credentials n8n, jamais dans le repo.
-- Chaque fonction reprend une requête du workflow .claude/skills/naboo/assets/n8n-reclamations-24-7.json (nœuds Postgres).
-- Seul service_role peut les appeler : ni la clé publique (anon), ni un utilisateur connecté.
-- À lancer après 11-reclamations-24-7.sql. Testé sur Postgres 16.

-- Le client, son événement le plus proche, les sujets des 7 derniers jours et l'astreinte du moment.
create or replace function public.n8n_contexte_client(p_email text)
returns jsonb
language sql
stable
set search_path = public
as $$
  with c as (
    select ct.contact_id, ct.first_name, ct.last_name, co.id as company_id, co.nom as compte, co.pays, co.owner_id as kam
    from contacts ct left join companies co on co.id = ct.company_id
    where lower(ct.email) = lower(p_email) limit 1
  ), e as (
    select e.event_id, e.event_date, e.venue_country, e.participants
    from events e join c on e.company_id = c.company_id
    where e.status <> 'annulé'
      and e.event_date between (now() at time zone 'Europe/Paris')::date - 1 and (now() at time zone 'Europe/Paris')::date + 7
    order by abs(e.event_date - (now() at time zone 'Europe/Paris')::date) limit 1
  ), r as (
    select coalesce(array_agg(distinct t.category) filter (where t.category is not null), '{}') as categories_7j
    from support_tickets t
    where t.received_at > now() - interval '7 days'
      and (t.company_id = (select company_id from c) or lower(t.from_email) = lower(p_email))
  )
  select jsonb_build_object(
    'contact_id', c.contact_id, 'first_name', c.first_name, 'last_name', c.last_name,
    'company_id', c.company_id, 'compte', c.compte, 'pays', c.pays, 'kam', c.kam,
    'event_id', e.event_id, 'event_date', e.event_date, 'venue_country', e.venue_country, 'participants', e.participants,
    'heures_avant_evenement',
      case when e.event_date >= (now() at time zone 'Europe/Paris')::date
           then round(greatest(0, extract(epoch from ((e.event_date::timestamp at time zone 'Europe/Paris') - now())) / 3600.0), 1) end,
    'categories_7j', to_jsonb(r.categories_7j),
    'astreinte_nom', a.full_name, 'astreinte_tel', a.phone, 'astreinte_slack', a.slack_user_id, 'astreinte_email', a.email)
  from (select 1) x
  left join c on true left join e on true left join r on true
  left join lateral public.astreinte_en_cours(public.region_astreinte(c.pays)) a on true;
$$;

-- Enregistre la réclamation ; la base calcule gravité et répétition.
create or replace function public.n8n_enregistrer_reclamation(
  p_received_at timestamptz, p_channel text, p_from_email text, p_from_name text, p_message text, p_language text,
  p_company_id bigint, p_contact_id bigint, p_event_id bigint, p_category text, p_summary text, p_reply_text text,
  p_repondu boolean, p_money_requested boolean)
returns jsonb
language sql
set search_path = public
as $$
  insert into support_tickets (received_at, channel, from_email, from_name, message, language, company_id, contact_id, event_id,
                               category, summary, reply_text, first_response_at, money_requested)
  values (coalesce(p_received_at, now()), p_channel, nullif(p_from_email, ''), nullif(p_from_name, ''), p_message,
          case when p_language in ('fr', 'en') then p_language else 'autre' end,
          p_company_id, p_contact_id, p_event_id, p_category, p_summary, p_reply_text,
          case when p_repondu then now() end, coalesce(p_money_requested, false))
  returning jsonb_build_object('ticket_id', ticket_id, 'severity', severity, 'is_repeat', is_repeat);
$$;

create or replace function public.n8n_noter_escalade(p_ticket_id bigint, p_astreinte text, p_canaux text default 'slack')
returns void
language sql
set search_path = public
as $$
  update support_tickets
     set escalated_at = now(), escalated_to = coalesce(p_astreinte, 'astreinte (planning vide)'), escalation_channels = p_canaux
   where ticket_id = p_ticket_id and escalated_at is null;
$$;

create or replace function public.n8n_noter_kam(p_ticket_id bigint)
returns void
language sql
set search_path = public
as $$
  update support_tickets set kam_notified_at = now() where ticket_id = p_ticket_id;
$$;

create or replace function public.n8n_proposer_action(p_ticket_id bigint, p_type text, p_detail text, p_montant numeric)
returns jsonb
language sql
set search_path = public
as $$
  insert into agent_actions (ticket_id, type, detail, amount, requires_human_yes, status)
  values (p_ticket_id,
          case when p_type in ('information', 'remboursement', 'avoir', 'geste commercial', 'annulation', 'engagement prestataire')
               then p_type else 'information' end,
          p_detail, greatest(coalesce(p_montant, 0), 0), true, 'à valider')
  returning jsonb_build_object('action_id', action_id);
$$;

-- Filet : urgences pas encore escaladées après 2 minutes.
create or replace function public.n8n_urgences_non_escaladees()
returns table (ticket_id bigint, summary text, message text, from_email text, compte text,
               astreinte_nom text, astreinte_tel text, astreinte_slack text)
language sql
stable
set search_path = public
as $$
  select t.ticket_id, t.summary, t.message, t.from_email, coalesce(co.nom, 'client inconnu'),
         a.full_name, a.phone, a.slack_user_id
  from support_tickets t
  left join companies co on co.id = t.company_id
  left join lateral public.astreinte_en_cours(public.region_astreinte(co.pays)) a on true
  where t.severity = 'urgent' and t.escalated_at is null and t.resolved_at is null and t.received_at < now() - interval '2 minutes';
$$;

-- Filet : réclamations sans réponse après 5 minutes.
create or replace function public.n8n_sans_reponse()
returns table (ticket_id bigint, from_email text, language text)
language sql
stable
set search_path = public
as $$
  select t.ticket_id, t.from_email, t.language from support_tickets t
  where t.first_response_at is null and t.resolved_at is null and t.from_email is not null and t.received_at < now() - interval '5 minutes';
$$;

create or replace function public.n8n_noter_premiere_reponse(p_ticket_id bigint)
returns void
language sql
set search_path = public
as $$
  update support_tickets set first_response_at = now(), reply_text = coalesce(reply_text, 'Accusé de réception fixe')
   where ticket_id = p_ticket_id and first_response_at is null;
$$;

-- KPI 1 : réclamations résolues dont il faut demander la note.
create or replace function public.n8n_a_noter()
returns table (ticket_id bigint, from_email text, language text, csat_token uuid)
language sql
stable
set search_path = public
as $$
  select t.ticket_id, t.from_email, t.language, t.csat_token from support_tickets t
  where t.resolved_at is not null and t.csat is null and t.csat_asked_at is null and t.from_email is not null
    and t.resolved_at > now() - interval '7 days';
$$;

create or replace function public.n8n_noter_demande_note(p_ticket_id bigint)
returns void
language sql
set search_path = public
as $$
  update support_tickets set csat_asked_at = now() where ticket_id = p_ticket_id;
$$;

-- La note du client (lien signé par csat_token, une seule note par réclamation).
create or replace function public.n8n_enregistrer_note(p_ticket_id bigint, p_token uuid, p_note numeric)
returns jsonb
language sql
set search_path = public
as $$
  with u as (
    update support_tickets set csat = least(10, greatest(0, round(p_note, 1)))
     where ticket_id = p_ticket_id and csat_token = p_token and resolved_at is not null and csat is null
    returning ticket_id
  )
  select jsonb_build_object('enregistre', exists (select 1 from u));
$$;

-- Seul service_role (n8n) appelle ces fonctions.
do $$
declare f text;
begin
  foreach f in array array[
    'n8n_contexte_client(text)',
    'n8n_enregistrer_reclamation(timestamptz, text, text, text, text, text, bigint, bigint, bigint, text, text, text, boolean, boolean)',
    'n8n_noter_escalade(bigint, text, text)', 'n8n_noter_kam(bigint)', 'n8n_proposer_action(bigint, text, text, numeric)',
    'n8n_urgences_non_escaladees()', 'n8n_sans_reponse()', 'n8n_noter_premiere_reponse(bigint)',
    'n8n_a_noter()', 'n8n_noter_demande_note(bigint)', 'n8n_enregistrer_note(bigint, uuid, numeric)']
  loop
    execute format('revoke execute on function public.%s from public, anon, authenticated', f);
    execute format('grant execute on function public.%s to service_role', f);
  end loop;
end $$;
