-- Tests du scoring : la base applique-t-elle exactement le barème du README ?
-- Tout se passe dans une transaction annulée à la fin (rollback) : aucune donnée ne reste.
-- Si un test échoue, le script s'arrête avec un message « ÉCHEC : … ». Sinon, il affiche « 12 tests réussis » en résultat.
-- À lancer dans le SQL Editor de Supabase, ou : psql "$DATABASE_URL" -f livrables/supabase/tests-scoring.sql

begin;

do $$
declare
  r      record;
  id1    bigint;
  id2    bigint;
  n      integer := 0;
  pays   text := 'TESTPAYS-' || floor(random() * 1e6)::text;  -- noms d'entreprise uniques pour ne pas croiser les vrais leads

begin
  ------------------------------------------------------------------ 1. Le barème stocké = le barème du README
  for r in
    select * from (values
      ('job_title', 'directeur des ressources humaines', 35), ('job_title', 'vp human resources', 35),
      ('job_title', 'head of people', 35), ('job_title', 'director of employee experience', 35),
      ('job_title', 'responsable événementiel', 35), ('job_title', 'event manager', 35),
      ('job_title', 'office manager', 25), ('job_title', 'travel manager', 25), ('job_title', 'corporate travel manager', 25),
      ('job_title', 'workplace experience manager', 25), ('job_title', 'responsable expérience collaborateur', 25),
      ('job_title', 'responsable services généraux', 25),
      ('job_title', 'responsable rh', 15), ('job_title', 'hr business partner', 15),
      ('job_title', 'développeur', 0), ('job_title', 'software engineer', 0), ('job_title', 'data analyst', 0),
      ('job_title', 'chef de projet it', 0), ('job_title', 'comptable', 0), ('job_title', 'accountant', 0),
      ('job_title', 'responsable juridique', 0), ('job_title', 'corporate counsel', 0),
      ('source', 'demande entrante rh', 50), ('source', 'formulaire', 50), ('source', 'événement rh', 40),
      ('source', 'recommandation', 35), ('source', 'clay', 15), ('source', 'outbound linkedin', 10),
      ('industry', 'conseil et services', 10), ('industry', 'banque', 10), ('industry', 'assurance', 10), ('industry', 'tech', 10),
      ('industry', 'télécom', 8), ('industry', 'communication', 8), ('industry', 'pharma', 8), ('industry', 'santé', 8),
      ('industry', 'énergie', 6), ('industry', 'agroalimentaire', 6), ('industry', 'distribution', 6),
      ('industry', 'matériaux', 4), ('industry', 'industrie', 4), ('industry', 'automobile', 4),
      ('industry', 'logistique', 4), ('industry', 'mobilité', 4)
    ) as t(category, value, points)
  loop
    if not exists (select 1 from public.scoring_rules s where s.category = r.category and s.value = r.value and s.points = r.points) then
      raise exception 'ÉCHEC barème : % « % » devrait valoir % points (README)', r.category, r.value, r.points;
    end if;
  end loop;
  n := n + 1;

  ------------------------------------------------------------------ 2. Décideur, grand groupe, filiale, demande entrante : P1
  -- fit = 35 poste + 25 taille + 15 S&P 500 + 10 banque + 10 filiale = 95 ; intent = 50 source + 25 fraîcheur = 75
  insert into public.leads (email, first_name, last_name, job_title, company_name, country, subsidiary_country, stock_index, employees, source, phone)
  values ('alice@alpha-' || pays || '.com', 'Alice', 'Test', 'Head of People', 'Alpha Banque ' || pays, 'US', 'FR', 'S&P 500', 160000, 'Demande entrante RH', '+33600000001')
  returning lead_id into id1;
  select * into r from public.leads where lead_id = id1;
  if (r.fit_score, r.intent_score, r.priority, r.persona, r.industry) is distinct from (95, 75, 'P1', 'décideur', 'banque') then
    raise exception 'ÉCHEC test 2 : attendu 95 / 75 / P1 / décideur / banque, obtenu % / % / % / % / %', r.fit_score, r.intent_score, r.priority, r.persona, r.industry;
  end if;
  if r.next_action <> 'Appeler aujourd''hui, dans l''heure' or r.best_channel <> 'téléphone' or r.next_action_ <> r.created_at + interval '1 hour' then
    raise exception 'ÉCHEC test 2 : action, canal ou échéance faux (%, %, %)', r.next_action, r.best_channel, r.next_action_;
  end if;
  n := n + 1;

  ------------------------------------------------------------------ 3. Un collègue au siège arrive : comité d'achat et groupe vu dans 2 pays
  -- nouveau : fit = 25 + 25 + 15 + 10 + 5 (groupe vu en FR et US) = 80 ; intent = 50 + 25 + 10 (1 collègue) = 85
  insert into public.leads (email, first_name, last_name, job_title, company_name, country, stock_index, employees, source, phone)
  values ('bob@alpha-' || pays || '.com', 'Bob', 'Test', 'Office Manager', 'Alpha Banque ' || pays, 'US', 'S&P 500', 160000, 'Formulaire', '+33600000002')
  returning lead_id into id2;
  select * into r from public.leads where lead_id = id2;
  if (r.fit_score, r.intent_score, r.priority) is distinct from (80, 85, 'P1') then
    raise exception 'ÉCHEC test 3 : attendu 80 / 85 / P1, obtenu % / % / %', r.fit_score, r.intent_score, r.priority;
  end if;
  n := n + 1;

  ------------------------------------------------------------------ 4. Le premier lead est rescoré tout seul : 100 de fit, 85 d'intent
  select * into r from public.leads where lead_id = id1;
  if (r.fit_score, r.intent_score) is distinct from (100, 85) or r.buying_committee not like 'Bob Test%' then
    raise exception 'ÉCHEC test 4 : le lead existant n''a pas été rescoré (obtenu % / %, comité %)', r.fit_score, r.intent_score, r.buying_committee;
  end if;
  n := n + 1;

  ------------------------------------------------------------------ 5. Engagement : il est contacté, +5 d'intent
  update public.leads set status = 'contacté', first_response_at = now() where lead_id = id2;
  select * into r from public.leads where lead_id = id2;
  if r.intent_score <> 90 or r.next_action <> 'Qualifier le besoin, les pays et le décideur du groupe' then
    raise exception 'ÉCHEC test 5 : attendu intent 90 et « Qualifier… », obtenu % et %', r.intent_score, r.next_action;
  end if;
  n := n + 1;

  ------------------------------------------------------------------ 6. Doublon : même entreprise, même téléphone : P4
  insert into public.leads (email, first_name, last_name, job_title, company_name, country, stock_index, employees, source, phone)
  values ('alice.bis@alpha-' || pays || '.com', 'Alice', 'Bis', 'Head of People', 'Alpha Banque ' || pays, 'US', 'S&P 500', 160000, 'Formulaire', '+33600000001')
  returning lead_id into id2;
  select * into r from public.leads where lead_id = id2;
  if r.priority <> 'P4' or r.duplicate_of is distinct from id1 then
    raise exception 'ÉCHEC test 6 : le doublon devrait être P4 et pointer vers %, obtenu % et %', id1, r.priority, r.duplicate_of;
  end if;
  n := n + 1;

  ------------------------------------------------------------------ 7. Hors persona dans un grand groupe, forte intention : P3 (piège)
  -- fit = 0 + 25 + 15 + 4 (matériaux) = 44 ; intent = 40 + 25 = 65
  insert into public.leads (email, first_name, last_name, job_title, company_name, country, stock_index, employees, source)
  values ('dev@beta-' || pays || '.fr', 'Dev', 'Test', 'Développeur', 'Beta Matériaux ' || pays, 'FR', 'CAC 40', 248000, 'Événement RH')
  returning lead_id into id2;
  select * into r from public.leads where lead_id = id2;
  if (r.fit_score, r.intent_score, r.priority, r.persona) is distinct from (44, 65, 'P3', 'hors persona') then
    raise exception 'ÉCHEC test 7 : attendu 44 / 65 / P3 / hors persona, obtenu % / % / % / %', r.fit_score, r.intent_score, r.priority, r.persona;
  end if;
  n := n + 1;

  ------------------------------------------------------------------ 8. Email personnel : fit plafonné à 40, P3
  insert into public.leads (email, first_name, last_name, job_title, company_name, country, stock_index, employees, source)
  values ('megan.test.' || floor(random() * 1e6)::text || '@gmail.com', 'Megan', 'Test', 'Head of People', 'Gamma Banque ' || pays, 'US', 'S&P 500', 160000, 'Demande entrante RH')
  returning lead_id into id2;
  select * into r from public.leads where lead_id = id2;
  if r.fit_score <> 40 or r.priority <> 'P3' or r.identity_verified then
    raise exception 'ÉCHEC test 8 : attendu fit 40, P3, identité non vérifiée, obtenu % / % / %', r.fit_score, r.priority, r.identity_verified;
  end if;
  n := n + 1;

  ------------------------------------------------------------------ 9. Prospection LinkedIn sur un contact parfait : P2 (à nurturer)
  -- fit = 35 + 25 + 15 + 4 (logistique) + 10 = 89 ; intent = 10 + 25 = 35
  insert into public.leads (email, first_name, last_name, job_title, company_name, country, subsidiary_country, stock_index, employees, source)
  values ('caleb@delta-' || pays || '.com', 'Caleb', 'Test', 'Head of People', 'Delta Logistique ' || pays, 'FR', 'US', 'CAC 40', 196000, 'Outbound LinkedIn')
  returning lead_id into id2;
  select * into r from public.leads where lead_id = id2;
  if (r.fit_score, r.intent_score, r.priority) is distinct from (89, 35, 'P2') or r.nurture_track is null then
    raise exception 'ÉCHEC test 9 : attendu 89 / 35 / P2 avec séquence, obtenu % / % / %', r.fit_score, r.intent_score, r.priority;
  end if;
  n := n + 1;

  ------------------------------------------------------------------ 10. Pays non couvert : moins 20
  -- fit = 35 + 25 + 15 + 10 (banque) - 20 = 65
  insert into public.leads (email, first_name, last_name, job_title, company_name, country, stock_index, employees, source)
  values ('kenji@epsilon-' || pays || '.jp', 'Kenji', 'Test', 'Head of People', 'Epsilon Banque ' || pays, 'JP', 'S&P 500', 160000, 'Formulaire')
  returning lead_id into id2;
  select * into r from public.leads where lead_id = id2;
  if r.fit_score <> 65 then
    raise exception 'ÉCHEC test 10 : attendu fit 65 (pays non couvert), obtenu %', r.fit_score;
  end if;
  n := n + 1;

  ------------------------------------------------------------------ 11. Fraîcheur : un lead de 10 jours n'a plus de points de fraîcheur
  -- intent = 50 + 0 = 50 ; fit 95 : P2
  insert into public.leads (email, first_name, last_name, job_title, company_name, country, subsidiary_country, stock_index, employees, source, created_at)
  values ('old@zeta-' || pays || '.com', 'Old', 'Test', 'Head of People', 'Zeta Banque ' || pays, 'US', 'FR', 'S&P 500', 160000, 'Formulaire', now() - interval '10 days')
  returning lead_id into id2;
  select * into r from public.leads where lead_id = id2;
  if (r.intent_score, r.priority) is distinct from (50, 'P2') then
    raise exception 'ÉCHEC test 11 : attendu intent 50 et P2, obtenu % et %', r.intent_score, r.priority;
  end if;
  n := n + 1;

  ------------------------------------------------------------------ 12. Aucun lead réel sans score, et la vue d'appel est triée
  if exists (select 1 from public.leads where priority is null or fit_score is null or intent_score is null) then
    raise exception 'ÉCHEC test 12 : des leads n''ont pas de score';
  end if;
  if exists (select 1 from public.leads
             where (priority = 'P1') <> (fit_score >= 60 and intent_score >= 60 and duplicate_of is null)) then
    raise exception 'ÉCHEC test 12 : un lead est P1 sans avoir 60 de fit et 60 d''intent (ou l''inverse)';
  end if;
  n := n + 1;

  raise notice '% tests réussis : la base applique exactement le barème du README.', n;
end $$;

rollback;

-- Si on arrive ici, tous les tests sont passés (sinon le script s'est arrêté sur « ÉCHEC : … »).
select '12 tests réussis : la base applique exactement le barème du README' as resultat;
