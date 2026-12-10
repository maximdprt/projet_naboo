-- Données d'exemple du CRM Naboo (V2), 8 décembre 2026.
-- Entreprises réelles, citées publiquement comme clientes de Naboo (sources 2, 3, 10, 12, 13, 32 du skill).
-- Statut tiré des sources : « sous contrat » quand la presse parle de contrat, « client » sinon.
-- Personnes, emails, montants, dates et activités sont FICTIFS : ils servent à tester le CRM, pas à conclure.
-- Effectifs et SIRET laissés vides : à remplir avec une source.

insert into companies (id, nom, pays, secteur, statut, filiale, owner_id, siret_ein, nb_employee, type) values
  (1,  'Danone',                 'FR', 'Agroalimentaire',                 'sous contrat', null, 'KAM France',    null, null, 'CAC 40'),
  (2,  'Danone North America',   'US', 'Agroalimentaire',                 'en cours',     1,    'KAM France',    null, null, 'aucun'),
  (3,  'Capgemini',              'FR', 'Conseil et services numériques',  'sous contrat', null, 'KAM France',    null, null, 'CAC 40'),
  (4,  'Capgemini Deutschland',  'DE', 'Conseil et services numériques',  'prospect',     3,    'KAM France',    null, null, 'aucun'),
  (5,  'Société Générale',       'FR', 'Banque',                          'sous contrat', null, 'KAM France',    null, null, 'CAC 40'),
  (6,  'Alphabet (Google)',      'US', 'Technologie',                     'sous contrat', null, 'KAM États-Unis', null, null, 'S&P 500'),
  (7,  'Google France',          'FR', 'Technologie',                     'client',       6,    'KAM États-Unis', null, null, 'aucun'),
  (8,  'JPMorgan Chase',         'US', 'Banque',                          'client',       null, 'KAM États-Unis', null, null, 'S&P 500'),
  (9,  'Uber',                   'US', 'Mobilité',                        'client',       null, 'KAM États-Unis', null, null, 'S&P 500'),
  (10, 'Allianz',                'DE', 'Assurance',                       'sous contrat', null, 'KAM Allemagne', null, null, 'aucun'),
  (11, 'L''Oréal',               'FR', 'Cosmétique',                      'client',       null, 'KAM France',    null, null, 'CAC 40'),
  (12, 'Thales',                 'FR', 'Défense et aéronautique',         'client',       null, 'KAM France',    null, null, 'CAC 40');

insert into contacts (contact_id, company_id, first_name, last_name, email, job_title, is_decision_maker, lifecycle_stage, source, created_at) values
  (1,  1,  'Claire', 'Fontaine', 'claire.fontaine@danone.example',      'Directrice des achats',            true,  'client',   'appel d''offres', '2025-03-12 09:30+01'),
  (2,  2,  'Megan',  'Brooks',   'megan.brooks@danone-na.example',      'HR Director',                      true,  'qualifié', 'recommandation',  '2026-11-04 15:10+01'),
  (3,  3,  'Julien', 'Morel',    'julien.morel@capgemini.example',      'Head of Procurement',              true,  'client',   'appel d''offres', '2024-09-02 11:00+01'),
  (4,  4,  'Jonas',  'Weber',    'jonas.weber@capgemini-de.example',    'Office Manager',                   false, 'lead',     'formulaire',      '2026-12-07 10:42+01'),
  (5,  5,  'Sophie', 'Lambert',  'sophie.lambert@socgen.example',       'Responsable achats généraux',      true,  'client',   'appel d''offres', '2024-01-15 14:20+01'),
  (6,  6,  'Ryan',   'Carter',   'ryan.carter@google.example',          'Global Events Lead',               true,  'client',   'recommandation',  '2024-06-20 17:00+01'),
  (7,  8,  'Olivia', 'Hayes',    'olivia.hayes@jpmorgan.example',       'VP Procurement',                   true,  'qualifié', 'Clay',            '2026-10-28 16:45+01'),
  (8,  9,  'Daniel', 'Kim',      'daniel.kim@uber.example',             'Team Lead',                        false, 'perdu',    'formulaire',      '2026-09-14 08:05+01'),
  (9,  11, 'Camille','Dubois',   'camille.dubois@loreal.example',       'Directrice communication interne', true,  'qualifié', 'appel d''offres', '2026-11-18 13:30+01'),
  (10, 10, 'Lena',   'Fischer',  'lena.fischer@allianz.example',        'Head of Purchasing',               true,  'client',   'appel d''offres', '2025-05-06 10:00+01'),
  (11, 12, 'Marc',   'Lefèvre',  'marc.lefevre@thales.example',         'Office Manager',                   false, 'lead',     'formulaire',      '2026-12-08 09:12+01');

insert into deals (deal_id, company_id, contact_id, type, amount, countries_covered, stage, probability, close_date, lost_reason) values
  (1, 1,  2,  'extension',      120000, 'US',                 'négociation', 0.60, '2026-12-18', null),
  (2, 3,  3,  'multinational',  450000, 'FR, DE, ES, GB, US', 'proposition', 0.40, '2027-02-26', null),
  (3, 5,  5,  'renouvellement', 380000, 'FR, GB',             'négociation', 0.70, '2026-12-31', null),
  (4, 8,  7,  'multinational',  520000, 'US, GB, FR',         'découverte',  0.20, '2027-03-31', null),
  (5, 11, 9,  'multinational',  300000, 'FR, US',             'proposition', 0.35, '2027-01-29', null),
  (6, 6,  6,  'multinational',  900000, 'US, FR, GB, DE, IE', 'gagné',       1.00, '2026-10-15', null),
  (7, 9,  8,  'pays',            40000, 'US',                 'perdu',       0.00, '2026-11-20', 'Budget événementiel gelé jusqu''en 2027');

insert into activities (activity_id, type, occurred_at, note, done_by, contact_id, company_id, deal_id, next_action_at) values
  (1, 'appel',   '2026-12-02 10:00+01', 'Point sur l''extension du contrat aux États-Unis',          'KAM France',     2,  2,  1,    '2026-12-09'),
  (2, 'email',   '2026-12-03 16:20+01', 'Proposition de contrat multinational envoyée (5 pays)',     'KAM France',     3,  3,  2,    '2026-12-10'),
  (3, 'réunion', '2026-12-04 11:00+01', 'Bilan annuel avant le renouvellement',                      'KAM France',     5,  5,  3,    '2026-12-08'),
  (4, 'email',   '2026-12-07 10:43+01', 'Premier email automatique après la demande de démo',        'agent revenue',  4,  4,  null, '2026-12-08'),
  (5, 'démo',    '2026-12-01 15:00+01', 'Démo de la plateforme à l''équipe achats',                  'KAM États-Unis', 7,  8,  4,    '2026-12-11'),
  (6, 'appel',   '2026-11-20 18:00+01', 'Budget gelé : relancer au printemps',                       'KAM États-Unis', 8,  9,  7,    '2027-03-01'),
  (7, 'note',    '2026-10-15 12:00+01', 'Contrat signé pour 5 pays',                                 'KAM États-Unis', 6,  6,  6,    null),
  (8, 'email',   '2026-12-08 09:13+01', 'Premier email automatique après la demande de démo',        'agent revenue',  11, 12, null, '2026-12-08');

-- Recaler les compteurs d'id après des id fournis à la main
select setval(pg_get_serial_sequence('companies', 'id'),          (select max(id) from companies));
select setval(pg_get_serial_sequence('contacts', 'contact_id'),   (select max(contact_id) from contacts));
select setval(pg_get_serial_sequence('deals', 'deal_id'),         (select max(deal_id) from deals));
select setval(pg_get_serial_sequence('activities', 'activity_id'),(select max(activity_id) from activities));
