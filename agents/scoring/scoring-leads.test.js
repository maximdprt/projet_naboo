// Tests du calcul du score (barème du README). Lancer : node --test livrables/n8n/
const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('./scoring-leads.js');

// Le barème de scoring_rules, tel qu'il est dans Supabase
const BAREME = S.rangerBareme([
  ...[['directeur des ressources humaines', 35], ['vp human resources', 35], ['head of people', 35], ['director of employee experience', 35],
    ['responsable événementiel', 35], ['event manager', 35], ['office manager', 25], ['travel manager', 25], ['corporate travel manager', 25],
    ['workplace experience manager', 25], ['responsable expérience collaborateur', 25], ['responsable services généraux', 25],
    ['responsable rh', 15], ['hr business partner', 15], ['développeur', 0], ['software engineer', 0], ['data analyst', 0],
    ['chef de projet it', 0], ['comptable', 0], ['accountant', 0], ['responsable juridique', 0], ['corporate counsel', 0]]
    .map(([value, points]) => ({ category: 'job_title', value, points })),
  ...[['demande entrante rh', 50], ['formulaire', 50], ['événement rh', 40], ['recommandation', 35], ['clay', 15], ['outbound linkedin', 10]]
    .map(([value, points]) => ({ category: 'source', value, points })),
  ...[['conseil et services', 10], ['banque', 10], ['assurance', 10], ['tech', 10], ['télécom', 8], ['communication', 8], ['pharma', 8],
    ['santé', 8], ['énergie', 6], ['agroalimentaire', 6], ['distribution', 6], ['matériaux', 4], ['industrie', 4], ['automobile', 4],
    ['logistique', 4], ['mobilité', 4]]
    .map(([value, points]) => ({ category: 'industry', value, points })),
]);

const MAINTENANT = new Date('2026-12-08T15:00:00Z');
const ilYA = (heures) => new Date(MAINTENANT.getTime() - heures * 3600000).toISOString();
const gemini = (poste, secteur, source, personnel = false) => ({ poste_reference: poste, secteur, source_reference: source, email_personnel: personnel, analyse: 'Test.' });

function scorer(lead, tous, classification) {
  return S.calculerScore(lead, S.contexteDuLead(lead, tous), classification, BAREME, MAINTENANT);
}

const alice = { lead_id: 1, first_name: 'Alice', last_name: 'Test', email: 'alice@alpha.com', phone: '+33600000001', job_title: 'Head of People',
  company_name: 'Alpha Banque', country: 'US', subsidiary_country: 'FR', stock_index: 'S&P 500', employees: 160000,
  source: 'Demande entrante RH', status: 'nouveau', created_at: ilYA(2) };
const bob = { lead_id: 2, first_name: 'Bob', last_name: 'Test', email: 'bob@alpha.com', phone: '+33600000002', job_title: 'Office Manager',
  company_name: 'Alpha Banque', country: 'US', subsidiary_country: null, stock_index: 'S&P 500', employees: 160000,
  source: 'Formulaire', status: 'nouveau', created_at: ilYA(1) };

test('le barème lu dans scoring_rules a les bons points', () => {
  assert.equal(BAREME.job_title['head of people'].points, 35);
  assert.equal(BAREME.job_title['office manager'].points, 25);
  assert.equal(BAREME.job_title['responsable rh'].points, 15);
  assert.equal(BAREME.source['événement rh'].points, 40);
  assert.equal(BAREME.industry['mobilité'].points, 4);
});

test('décideur, grand groupe, filiale, demande entrante : P1 avec fit 95 et intent 75', () => {
  const r = scorer(alice, [alice], gemini('head of people', 'banque', 'demande entrante rh'));
  // fit = 35 + 25 + 15 + 10 (banque) + 10 (filiale) = 95 ; intent = 50 + 25 = 75 ; note = 85
  assert.equal(r.priority, 'P1');
  assert.equal(r.lead_score, 85);
  assert.match(r.score_reason, /^P1, à appeler cette semaine\. Fit 95\/100 .* Intent 75\/100 /);
});

test('un collègue au siège : comité d\'achat et groupe vu dans deux pays, pour lui et pour Alice', () => {
  const tous = [alice, bob];
  const rb = scorer(bob, tous, gemini('office manager', 'banque', 'formulaire'));
  // fit = 25 + 25 + 15 + 10 + 5 (groupe vu en FR et US) = 80 ; intent = 50 + 25 + 10 = 85
  assert.equal(rb.priority, 'P1');
  assert.equal(rb.lead_score, Math.round((80 + 85) / 2));
  const ra = scorer(alice, tous, gemini('head of people', 'banque', 'demande entrante rh'));
  // fit = 95 + 5 = 100 ; intent = 75 + 10 = 85
  assert.equal(ra.lead_score, Math.round((100 + 85) / 2));
  assert.match(ra.score_reason, /comité d'achat \(Bob Test \(Office Manager\)\) \+10/);
});

test('engagement : contacté ajoute 5 points d\'intent, qualifié 10', () => {
  const r1 = scorer({ ...bob, status: 'contacté' }, [alice, bob], gemini('office manager', 'banque', 'formulaire'));
  const r2 = scorer({ ...bob, status: 'qualifié' }, [alice, bob], gemini('office manager', 'banque', 'formulaire'));
  assert.match(r1.score_reason, /Intent 90\/100/);
  assert.match(r2.score_reason, /Intent 95\/100/);
});

test('doublon : même entreprise et même téléphone qu\'un lead plus ancien, P4', () => {
  const copie = { ...alice, lead_id: 3, email: 'alice.bis@alpha.com' };
  const r = scorer(copie, [alice, bob, copie], gemini('head of people', 'banque', 'formulaire'));
  assert.equal(r.priority, 'P4');
  assert.match(r.score_reason, /doublon du lead 1 \(Alice Test\)/);
});

test('doublon signalé au tri (Éli Marchand, lead 28) : c\'est lui le doublon, même s\'il est plus ancien qu\'Élise (54)', () => {
  const eli = { lead_id: 28, first_name: 'Éli', last_name: 'Marchand', email: 'eli.marchand@kelysenergie.fr', phone: '+33698527869',
    job_title: 'Office Manager', company_name: 'Kélys Énergie', country: 'FR', stock_index: 'CAC 40', employees: 195000,
    source: 'Demande entrante RH', status: 'nouveau', created_at: ilYA(3), data_issues: 'doublon' };
  const elise = { ...eli, lead_id: 54, first_name: 'Élise', email: 'elise.marchand@kelysenergie.fr', data_issues: null };
  const tous = [eli, elise];
  const rEli = scorer(eli, tous, gemini('office manager', 'énergie', 'demande entrante rh'));
  const rElise = scorer(elise, tous, gemini('office manager', 'énergie', 'demande entrante rh'));
  assert.equal(rEli.priority, 'P4');
  assert.match(rEli.score_reason, /doublon du lead 54 \(Élise Marchand\)/);
  assert.equal(rElise.priority, 'P1');
  assert.doesNotMatch(rElise.score_reason, /comité d'achat/); // le doublon ne compte pas comme collègue
});

test('hors persona dans un grand groupe, forte intention : P3 (piège)', () => {
  const dev = { lead_id: 10, first_name: 'Dev', last_name: 'Test', email: 'dev@beta.fr', job_title: 'Développeur', company_name: 'Beta Matériaux',
    country: 'FR', stock_index: 'CAC 40', employees: 248000, source: 'Événement RH', status: 'nouveau', created_at: ilYA(2) };
  const r = scorer(dev, [dev], gemini('développeur', 'matériaux', 'événement rh'));
  // fit = 0 + 25 + 15 + 4 = 44 ; intent = 40 + 25 = 65
  assert.equal(r.priority, 'P3');
  assert.match(r.score_reason, /Fit 44\/100.*Intent 65\/100/);
});

test('email personnel : fit plafonné à 40, P3, identité à vérifier', () => {
  const megan = { ...alice, lead_id: 11, email: 'megan@gmail.com', company_name: 'Gamma Banque', subsidiary_country: null };
  const r = scorer(megan, [megan], gemini('head of people', 'banque', 'demande entrante rh'));
  assert.equal(r.priority, 'P3');
  assert.match(r.score_reason, /plafonné à 40 \(au lieu de 85\)/);
  assert.match(r.score_reason, /Identité à vérifier/);
});

test('prospection LinkedIn sur un contact parfait : P2 (à nurturer)', () => {
  const caleb = { lead_id: 12, first_name: 'Caleb', last_name: 'Test', email: 'caleb@delta.com', job_title: 'Head of People', company_name: 'Delta Logistique',
    country: 'FR', subsidiary_country: 'US', stock_index: 'CAC 40', employees: 196000, source: 'Outbound LinkedIn', status: 'nouveau', created_at: ilYA(2) };
  const r = scorer(caleb, [caleb], gemini('head of people', 'logistique', 'outbound linkedin'));
  // fit = 35 + 25 + 15 + 4 + 10 = 89 ; intent = 10 + 25 = 35
  assert.equal(r.priority, 'P2');
  assert.equal(r.lead_score, 62);
});

test('pays non couvert : moins 20', () => {
  const kenji = { ...alice, lead_id: 13, email: 'kenji@epsilon.jp', company_name: 'Epsilon Banque', country: 'JP', subsidiary_country: null, source: 'Formulaire' };
  const r = scorer(kenji, [kenji], gemini('head of people', 'banque', 'formulaire'));
  // fit = 35 + 25 + 15 + 10 - 20 = 65
  assert.match(r.score_reason, /Fit 65\/100/);
});

test('fraîcheur : un lead de 10 jours n\'a plus de points, il passe en P2', () => {
  const vieux = { ...alice, lead_id: 14, company_name: 'Zeta Banque', source: 'Formulaire', created_at: ilYA(240) };
  const r = scorer(vieux, [vieux], gemini('head of people', 'banque', 'formulaire'));
  assert.equal(r.priority, 'P2');
  assert.match(r.score_reason, /Intent 50\/100/);
});

test('Gemini classe un poste inconnu du barème (Chief People Officer = head of people)', () => {
  const cpo = { ...alice, lead_id: 15, job_title: 'Chief People Officer', company_name: 'Eta Banque' };
  const r = scorer(cpo, [cpo], gemini('head of people', 'banque', 'demande entrante rh'));
  assert.match(r.score_reason, /poste Chief People Officer \(classé « head of people »\) \+35/);
  assert.equal(r.priority, 'P1');
});

test('sans réponse de Gemini, le score est quand même calculé (correspondances exactes)', () => {
  const r = scorer(alice, [alice], null);
  // secteur inconnu sans Gemini : fit = 35 + 25 + 15 + 0 + 10 = 85
  assert.match(r.score_reason, /Fit 85\/100/);
  assert.match(r.score_reason, /Classement Gemini indisponible/);
});

test('leads à scorer : les leads sans note et leurs collègues ; tous au passage quotidien', () => {
  const tous = [{ ...alice, lead_score: 80 }, { ...bob, lead_score: null }, { lead_id: 9, company_name: 'Autre', lead_score: 50 }];
  assert.deepEqual(S.leadsAScorer(tous, false).map((l) => l.lead_id), [1, 2]);
  assert.equal(S.leadsAScorer(tous, true).length, 3);
});

test('la requête Gemini impose une sortie structurée avec les listes de scoring_rules', () => {
  const req = S.requeteGemini(alice, BAREME);
  const schema = req.generationConfig.responseSchema;
  assert.equal(req.generationConfig.responseMimeType, 'application/json');
  assert.ok(schema.properties.poste_reference.enum.includes('head of people'));
  assert.ok(schema.properties.poste_reference.enum.includes('aucun'));
  assert.ok(schema.properties.secteur.enum.includes('mobilité'));
  assert.equal(S.lireReponseGemini({ candidates: [{ content: { parts: [{ text: '{"secteur":"banque"}' }] } }] }).secteur, 'banque');
  assert.equal(S.lireReponseGemini({ error: { message: 'quota' } }), null);
});
