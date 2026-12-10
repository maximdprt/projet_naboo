-- Tests de la base pour le scoring par n8n : la base est-elle prête pour le workflow, et trie-t-elle bien ?
-- Tout se passe dans une transaction annulée à la fin (rollback) : aucune donnée ne reste.
-- Si un test échoue, le script s'arrête avec un message « ÉCHEC : … ». Sinon, il affiche « 7 tests réussis » en résultat.
-- À lancer dans le SQL Editor de Supabase, ou : psql -v ON_ERROR_STOP=1 "$DATABASE_URL" -f livrables/supabase/tests-scoring.sql
-- Le calcul du score lui-même est testé à part : node --test livrables/n8n/scoring-leads.test.js (15 tests).

begin;

do $$
declare
  manquantes text;
  restantes  text;
  r          record;
  ids        bigint[];
  pays       text := 'TESTPAYS-' || floor(random() * 1e6)::text;
begin
  -- 1. Les colonnes lues et écrites par n8n existent
  select string_agg(c, ', ') into manquantes
  from unnest(array['lead_id','first_name','last_name','email','phone','job_title','company_name','country','subsidiary_country',
                    'stock_index','employees','source','status','data_issues','created_at','lead_score','priority','score_reason']) c
  where not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'leads' and column_name = c);
  if manquantes is not null then raise exception 'ÉCHEC test 1 : colonnes absentes de leads : %', manquantes; end if;

  -- 2. Les anciennes colonnes calculées par la base ont disparu
  select string_agg(column_name, ', ') into restantes from information_schema.columns
  where table_schema = 'public' and table_name = 'leads'
    and column_name in ('fit_score', 'intent_score', 'segment', 'score_details', 'persona', 'next_action', 'call_opener', 'description_leads');
  if restantes is not null then raise exception 'ÉCHEC test 2 : colonnes encore présentes : %', restantes; end if;

  -- 3. Plus aucun calcul de score dans la base (sinon il écraserait la note posée par n8n)
  if exists (select 1 from pg_trigger where tgrelid = 'public.leads'::regclass and tgname in ('leads_score_before', 'leads_rescore_company')) then
    raise exception 'ÉCHEC test 3 : un trigger de scoring de la base est encore actif';
  end if;

  -- 4. Le barème lu par n8n est complet : 22 postes, 6 sources, 16 secteurs
  if (select count(*) from public.scoring_rules where category = 'job_title') <> 22
     or (select count(*) from public.scoring_rules where category = 'source') <> 6
     or (select count(*) from public.scoring_rules where category = 'industry') <> 16 then
    raise exception 'ÉCHEC test 4 : scoring_rules ne contient pas 22 postes, 6 sources et 16 secteurs';
  end if;

  -- 5. n8n peut écrire une note, et elle reste (pas de remise à zéro quand seule la note change)
  insert into public.leads (email, first_name, job_title, company_name, country, source)
  values ('a@' || pays || '.com', 'A', 'Head of People', 'Alpha ' || pays, 'FR', 'Formulaire'),
         ('b@' || pays || '.com', 'B', 'Office Manager', 'Alpha ' || pays, 'FR', 'Formulaire'),
         ('c@' || pays || '.com', 'C', 'Développeur', 'Alpha ' || pays, 'FR', 'Formulaire'),
         ('d@' || pays || '.com', 'D', 'Comptable', 'Alpha ' || pays, 'FR', 'Formulaire');
  select array_agg(lead_id order by lead_id) into ids from public.leads where company_name = 'Alpha ' || pays;
  update public.leads set lead_score = 70, priority = 'P1', score_reason = 'test' where lead_id = ids[1];
  update public.leads set lead_score = 90, priority = 'P1', score_reason = 'test' where lead_id = ids[2];
  update public.leads set lead_score = 95, priority = 'P2', score_reason = 'test' where lead_id = ids[3];
  select * into r from public.leads where lead_id = ids[1];
  if r.lead_score is distinct from 70 or r.priority is distinct from 'P1' then
    raise exception 'ÉCHEC test 5 : la note écrite par n8n n''est pas restée (obtenu %, %)', r.lead_score, r.priority;
  end if;

  -- 6. Le tri : P1 avant P2, note décroissante dans une même priorité, leads sans note à la fin
  if (select array_agg(lead_id order by rang) from public.v_leads_tries where lead_id = any (ids))
     is distinct from array[ids[2], ids[1], ids[3], ids[4]] then
    raise exception 'ÉCHEC test 6 : v_leads_tries ne classe pas P1 (90), P1 (70), P2 (95), puis le lead sans note';
  end if;

  -- 7. Si une donnée qui compte change, la note est vidée pour que n8n la recalcule
  update public.leads set job_title = 'Responsable RH' where lead_id = ids[1];
  select * into r from public.leads where lead_id = ids[1];
  if r.lead_score is not null or r.priority is not null or r.score_reason is not null then
    raise exception 'ÉCHEC test 7 : la note n''a pas été vidée après un changement de poste';
  end if;
end $$;

rollback;

-- Si on arrive ici, tous les tests sont passés (sinon le script s'est arrêté sur « ÉCHEC : … »).
select '7 tests réussis : la base est prête pour le scoring par n8n et trie bien les leads' as resultat;
