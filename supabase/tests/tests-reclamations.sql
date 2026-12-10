-- Tests de l'agent réclamations (brief 8) : la base applique-t-elle les règles de gravité et le oui humain ?
-- Tout se passe dans une transaction annulée à la fin (rollback) : aucune donnée ne reste.
-- Si un test échoue, le script s'arrête avec « ÉCHEC : … ». Sinon : « 10 tests réussis ».
-- À lancer après 11-reclamations-24-7.sql, dans le SQL Editor de Supabase, ou : psql "$DATABASE_URL" -f livrables/supabase/tests-reclamations.sql

begin;

do $$
declare
  r      record;
  n      integer := 0;
  cid    bigint;
  ctid   bigint;
  eid    bigint;
  t1     bigint;
  t2     bigint;
  aid    bigint;
  membre text;
  mail   text := 'test-' || floor(random() * 1e6)::text || '@reclamation.example';
  v      record;
begin
  ------------------------------------------------------------------ 1. La règle de gravité = celle de ops_guard.py
  for r in
    select * from (values
      ('urgence sur place', 0::numeric, 'urgent'), ('urgence sur place', null, 'urgent'),
      ('changement', 10, 'urgent'), ('changement', 0, 'urgent'), ('changement', 30, 'important'), ('changement', null, 'important'),
      ('facture', null, 'important'), ('qualité', 2, 'important'),
      ('question', null, 'normal'), ('hors sujet', 0, 'normal')
    ) as t(categorie, heures, attendu)
  loop
    if public.gravite_reclamation(r.categorie, r.heures) <> r.attendu then
      raise exception 'ÉCHEC gravité : % à % heures devrait être « % »', r.categorie, r.heures, r.attendu;
    end if;
  end loop;
  n := n + 1;

  -- Un compte, un contact et un événement de test
  insert into companies (nom, pays, statut) values ('TEST Réclamations SA', 'FR', 'client') returning id into cid;
  insert into contacts (company_id, first_name, last_name, email) values (cid, 'Test', 'Client', mail) returning contact_id into ctid;
  insert into events (company_id, event_date, amount_booked, status)
    values (cid, ((now() at time zone 'Europe/Paris')::date + 1), 50000, 'confirmé') returning event_id into eid;

  ------------------------------------------------------------------ 2. Le client est reconnu par son email, l'événement de demain est trouvé
  insert into support_tickets (from_email, message, category, received_at)
    values (mail, 'Il manque le car demain matin.', 'changement', now()) returning ticket_id into t1;
  select * into v from support_tickets where ticket_id = t1;
  if v.contact_id is distinct from ctid or v.company_id is distinct from cid or v.event_id is distinct from eid then
    raise exception 'ÉCHEC rattachement : contact %, compte %, événement % (attendu %, %, %)', v.contact_id, v.company_id, v.event_id, ctid, cid, eid;
  end if;
  n := n + 1;

  ------------------------------------------------------------------ 3. Un changement à moins de 24 heures de l'événement est urgent
  if v.severity <> 'urgent' then
    raise exception 'ÉCHEC : un changement pour demain devrait être urgent (trouvé « % »)', v.severity;
  end if;
  n := n + 1;

  ------------------------------------------------------------------ 4. Même client, même sujet, moins de 7 jours : répétition
  insert into support_tickets (from_email, message, category, received_at)
    values (mail, 'Toujours pas de réponse pour le car.', 'changement', now() + interval '1 minute') returning ticket_id into t2;
  if not (select is_repeat from support_tickets where ticket_id = t2) then
    raise exception 'ÉCHEC : la relance du même client sur le même sujet devrait être une répétition';
  end if;
  if (select is_repeat from support_tickets where ticket_id = t1) then
    raise exception 'ÉCHEC : le premier ticket ne devrait pas être une répétition';
  end if;
  n := n + 1;

  ------------------------------------------------------------------ 5. Pas de note de satisfaction avant la résolution
  begin
    update support_tickets set csat = 9 where ticket_id = t1;
    raise exception 'ÉCHEC : une note sans résolution a été acceptée';
  exception when check_violation then
    null;
  end;
  update support_tickets set resolved_at = now() + interval '1 hour', csat = 9 where ticket_id = t1;
  if (select csat_at from support_tickets where ticket_id = t1) is null then
    raise exception 'ÉCHEC : la date de la note devrait être remplie';
  end if;
  n := n + 1;

  ------------------------------------------------------------------ 6. Un remboursement demande toujours un oui humain, même si l'agent dit non
  insert into agent_actions (ticket_id, type, detail, amount, requires_human_yes)
    values (t1, 'remboursement', 'rembourser le car', 0, false) returning action_id into aid;
  if not (select requires_human_yes from agent_actions where action_id = aid) then
    raise exception 'ÉCHEC : un remboursement devrait exiger un oui humain';
  end if;
  if (select company_id from agent_actions where action_id = aid) is distinct from cid then
    raise exception 'ÉCHEC : l''action devrait être rattachée au compte du ticket';
  end if;
  n := n + 1;

  ------------------------------------------------------------------ 7. Tout montant au-dessus de 0 demande un oui humain
  insert into agent_actions (ticket_id, type, detail, amount) values (t1, 'information', 'taxi pris en charge', 80) returning action_id into aid;
  if not (select requires_human_yes from agent_actions where action_id = aid) then
    raise exception 'ÉCHEC : un montant de 80 euros devrait exiger un oui humain';
  end if;
  n := n + 1;

  ------------------------------------------------------------------ 8. L'agent ne peut pas se valider lui-même
  begin
    update agent_actions set status = 'envoyée', validated_by = 'agent-reclamations@n8n', validated_at = now() where action_id = aid;
    raise exception 'ÉCHEC : l''agent a pu valider une action d''argent';
  exception when raise_exception then
    if sqlerrm like 'ÉCHEC%' then raise; end if;
  end;
  begin
    update agent_actions set status = 'validée' where action_id = aid;
    raise exception 'ÉCHEC : une action d''argent a été validée sans personne';
  exception when raise_exception then
    if sqlerrm like 'ÉCHEC%' then raise; end if;
  end;
  n := n + 1;

  ------------------------------------------------------------------ 9. Un membre de l'équipe peut valider
  select email into membre from team_members where active limit 1;
  if membre is null then
    raise exception 'ÉCHEC : aucun membre actif dans team_members pour tester la validation';
  end if;
  update agent_actions set status = 'validée', validated_by = membre where action_id = aid;
  if (select validated_at from agent_actions where action_id = aid) is null then
    raise exception 'ÉCHEC : la date de validation devrait être remplie';
  end if;
  n := n + 1;

  ------------------------------------------------------------------ 10. Les KPI comptent juste : 16 minutes, c'est hors délai
  update support_tickets
     set first_response_at = received_at + interval '16 minutes',
         escalated_at      = received_at + interval '16 minutes'
   where ticket_id = t2;
  update support_tickets
     set first_response_at = received_at + interval '14 minutes',
         escalated_at      = received_at + interval '15 minutes'
   where ticket_id = t1;
  if (select repondu_15_min or urgent_escalade_15_min from v_support_tickets where ticket_id = t2) then
    raise exception 'ÉCHEC : 16 minutes ne devrait pas compter comme moins de 15 minutes';
  end if;
  if not (select repondu_15_min and urgent_escalade_15_min from v_support_tickets where ticket_id = t1) then
    raise exception 'ÉCHEC : 14 et 15 minutes devraient compter comme dans les temps';
  end if;
  if (select argent_sans_oui_humain from v_support_kpi where periode = '30 derniers jours') <> 0 then
    raise exception 'ÉCHEC : une action d''argent est partie sans oui humain';
  end if;
  n := n + 1;

  raise notice '% tests réussis', n;
  create temp table resultat_tests on commit drop as select n || ' tests réussis' as resultat;
end;
$$;

select * from resultat_tests;

rollback;
