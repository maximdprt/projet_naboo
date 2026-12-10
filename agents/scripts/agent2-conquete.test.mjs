// Tests de l'agent 2 (conquête) : on exécute les nœuds de code du workflow n8n tels qu'ils sont dans le JSON.
// Lancer : node --test agents/scripts/agent2-conquete.test.mjs
// Ce qui n'est pas testé ici : les appels à Google News, au modèle, à Gmail, à Slack et à Supabase (ils tournent dans n8n).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ici = dirname(fileURLToPath(import.meta.url));
const wf = JSON.parse(readFileSync(join(ici, '..', 'workflows', 'agent-2-conquete-Naboo.json'), 'utf8'));
const noeuds = Object.fromEntries(wf.nodes.map((n) => [n.name, n]));
const code = (nom) => noeuds[nom].parameters.jsCode;

// Exécute un nœud Code : $input = items reçus, $('Nœud') = sorties d'autres nœuds.
const lancer = (nom, entree, autres = {}) =>
  new Function('$input', '$', code(nom))(
    { all: () => entree.map((json) => ({ json })) },
    (n) => ({ all: () => (autres[n] ?? []).map((json) => ({ json })) }),
  ).map((i) => i.json);

const ilYa = (minutes) => new Date(Date.now() - minutes * 60_000).toISOString();

test('chaque nœud cité par $("…") existe dans le workflow', () => {
  const texte = JSON.stringify(wf.nodes.map((n) => n.parameters));
  const cites = [...texte.matchAll(/\$\(\\?['"](.+?)\\?['"]\)/g)].map((m) => m[1].replace(/\\+'/g, "'"));
  const manquants = [...new Set(cites)].filter((n) => !noeuds[n]);
  assert.deepEqual(manquants, []);
});

test('chaque connexion pointe vers un nœud qui existe', () => {
  for (const [source, sorties] of Object.entries(wf.connections)) {
    assert.ok(noeuds[source], `source inconnue : ${source}`);
    for (const branche of sorties.main ?? []) for (const d of branche ?? []) assert.ok(noeuds[d.node], `cible inconnue : ${d.node}`);
  }
});

test('aucune clé API dans le workflow', () => {
  assert.doesNotMatch(JSON.stringify(wf), /sk-ant-|sk-[A-Za-z0-9]{20,}|AIza[0-9A-Za-z_-]{20,}/);
});

const leads = [
  { lead_id: 1, email: 'ana@thales.example', source: 'Demande entrante RH', created_at: ilYa(5), first_name: 'Ana', priority: 'P1' },
  { lead_id: 2, email: 'bob@acme.example', source: 'Outbound LinkedIn', created_at: ilYa(5) },
  { lead_id: 3, email: 'pas-un-email', source: 'formulaire', created_at: ilYa(5) },
  { lead_id: 4, email: 'old@acme.example', source: 'formulaire', created_at: ilYa(60 * 24 * 5) },
  { lead_id: 5, email: 'claire.durand@gmail.com', source: 'formulaire', created_at: ilYa(3), first_name: 'Claire', priority: 'P3' },
  { lead_id: 6, email: 'deja@acme.example', source: 'formulaire', created_at: ilYa(3), first_response_at: ilYa(1) },
  { lead_id: 7, email: 'x@acme.example', source: 'Agent conquête', created_at: ilYa(3) },
];

test('filtre : seules les demandes entrantes récentes, avec un email, sans réponse', () => {
  const garde = lancer('Filtrer les leads entrants', leads);
  assert.deepEqual(garde.map((l) => l.lead_id).sort(), [1, 5]);
});

test('filtre : en mode test, l’accusé part vers l’adresse de test, jamais vers le prospect', () => {
  const garde = lancer('Filtrer les leads entrants', leads);
  for (const l of garde) {
    assert.equal(l.mode_test, true);
    assert.notEqual(l.destinataire, l.email);
  }
});

test('cas 8 : lead P1 professionnel → accusé, brouillon de l’IA, alerte au commercial', () => {
  const filtres = lancer('Filtrer les leads entrants', [leads[0]]);
  const [e] = lancer('Préparer les emails', [{ output: { objet: 'Votre séminaire', corps: 'Bonjour Ana…' } }], { 'Filtrer les leads entrants': filtres });
  assert.equal(e.alerter_kam, true);
  assert.equal(e.brouillon_objet, 'Votre séminaire');
  assert.match(e.accuse_corps, /Bonjour Ana/);
});

test('cas 8 bis : l’IA ne répond pas → brouillon à écrire à la main, rien n’est inventé', () => {
  const filtres = lancer('Filtrer les leads entrants', [leads[0]]);
  const [e] = lancer('Préparer les emails', [{ output: null }], { 'Filtrer les leads entrants': filtres });
  assert.match(e.brouillon_corps, /à écrire à la main/);
});

test('cas 10 : email personnel → brouillon qui demande une adresse professionnelle, pas d’alerte au commercial', () => {
  const filtres = lancer('Filtrer les leads entrants', [leads[4]]);
  const [e] = lancer('Préparer les emails', [{ output: { objet: 'X', corps: 'Y' } }], { 'Filtrer les leads entrants': filtres });
  assert.equal(e.email_perso, true);
  assert.equal(e.alerter_kam, false);
  assert.match(e.brouillon_corps, /adresse professionnelle/);
  const si = noeuds['Alerter le commercial ?'];
  assert.ok(si, 'le nœud « Alerter le commercial ? » existe');
  assert.deepEqual(wf.connections['Alerter le commercial ?'].main[1].map((d) => d.node), ['Journaliser la réponse']);
});

test('un P3 ou un P4 reçoit l’accusé, mais le commercial n’est pas alerté ; un lead pas encore noté, si', () => {
  const base = { email: 'x@thales.example', source: 'formulaire', created_at: ilYa(5), first_name: 'X' };
  const filtres = lancer('Filtrer les leads entrants', [
    { ...base, lead_id: 11, priority: 'P3' }, { ...base, lead_id: 12, priority: 'P4' }, { ...base, lead_id: 13, priority: 'P2' }, { ...base, lead_id: 14 },
  ]);
  const emails = lancer('Préparer les emails', filtres.map(() => ({ output: { objet: 'O', corps: 'C' } })), { 'Filtrer les leads entrants': filtres });
  assert.deepEqual(emails.map((e) => [e.lead_id, e.alerter_kam]), [[11, false], [12, false], [13, true], [14, true]]);
});

test('un email avec accent ou sans domaine complet est écarté, comme dans le scoring', () => {
  const base = { source: 'formulaire', created_at: ilYa(5) };
  const garde = lancer('Filtrer les leads entrants', [
    { ...base, lead_id: 21, email: 'gaëlle.fournier@cetrelbanque.fr' },
    { ...base, lead_id: 22, email: 'clement.gautier@ulvanemateriaux' },
    { ...base, lead_id: 23, email: 'mathis besnard@vantagefoods.com' },
    { ...base, lead_id: 24, email: 'arthur.hebert@veranepharma.fr' },
  ]);
  assert.deepEqual(garde.map((l) => l.lead_id), [24]);
});

test('cas 9 : P1 sans appel une heure après → une seule alerte au manager', () => {
  const p1 = (id, minutes, status = 'nouveau', priority = 'P1') => ({ lead_id: id, priority, status, first_response_at: ilYa(minutes), first_name: 'P', last_name: String(id) });
  const alertes = lancer("Garder ceux d'il y a une heure", [
    p1(1, 63), // dans la fenêtre : alerte
    p1(2, 30), // trop tôt
    p1(3, 75), // déjà alerté au passage précédent
    p1(4, 63, 'contacté'), // appelé
    p1(5, 63, 'nouveau', 'P2'), // pas P1
    { lead_id: 6, priority: 'P1', status: 'nouveau', first_response_at: null },
  ]);
  assert.deepEqual(alertes.map((a) => a.lead_id), [1]);
  assert.ok(wf.connections['Toutes les 10 minutes'].main[0].some((d) => d.node === 'Lire les P1 sans appel'));
});

test('cas 3 et 5 : pas de lead sans source, groupes clients jamais lus', () => {
  const cibles = [{ company_name: 'Thales', country: 'FR' }, { company_name: 'Uber', country: 'US' }];
  const sortie = lancer('Lire le signal', [
    { output: { signal: 'nomination', source_url: '', resume: 'x' } },
    { output: { signal: 'levee_de_fonds', source_url: 'https://exemple.fr/a', resume: 'Levée', contact_nom: 'Jean Dupont' } },
  ], { 'Préparer les cibles': cibles });
  assert.deepEqual(sortie.map((s) => s.company_name), ['Uber']);
  assert.equal(sortie[0].first_name, 'Jean');
  const filtre = noeuds['Lire les cibles'].parameters.filters.conditions[0];
  assert.deepEqual([filtre.keyName, filtre.keyValue], ['statut', 'prospect']);
});

test('les cibles lisent les vraies colonnes de companies (nom, pays, nb_employee, type)', () => {
  const src = code('Préparer les cibles');
  for (const col of ["'nom'", "'pays'", "'nb_employee'", "'type'"]) assert.ok(src.includes(col), col);
});

test('chaque branche écrit dans agent_actions avec l’agent « conquête internationale »', () => {
  for (const nom of ['Journaliser le signal', 'Journaliser la réponse', "Journaliser l'alerte"]) {
    const p = noeuds[nom].parameters;
    assert.equal(p.tableId, 'agent_actions');
    const agent = p.fieldsUi.fieldValues.find((f) => f.fieldId === 'agent').fieldValue;
    assert.equal(agent, 'conquête internationale');
  }
});
