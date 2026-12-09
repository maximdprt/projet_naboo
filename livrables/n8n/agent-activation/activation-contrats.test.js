// Tests du code de l'agent 1 (activation des contrats). Lancer : node --test livrables/n8n/agent-activation/activation-contrats.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const A = require('./activation-contrats.js');
const CAS = require('./cas-de-test.json').cas;

const fiche = (n) => {
  const c = CAS.find((x) => x.cas === n);
  return A.calculerFiche(c.ligne, new Date(c.maintenant + 'T12:00:00Z'));
};

for (const c of CAS) {
  test(`cas ${c.cas} : ${c.situation} (calculs du code)`, () => {
    const f = A.calculerFiche(c.ligne, new Date(c.maintenant + 'T12:00:00Z'));
    assert.equal(f.statut, c.attendu.statut);
    assert.equal(A.rienAFaire(f), c.attendu.rien_a_faire);
    assert.equal(f.premier_evenement_fait, c.attendu.premier_evenement_fait);
    assert.deepEqual(f.pays_couverts_sans_evenement, c.attendu.pays_sans_evenement);
    if (c.attendu.equipes_dormantes) assert.deepEqual(f.equipes_dormantes.map((e) => e.company_id), c.attendu.equipes_dormantes);
  });
}

test('le taux de capture et le chiffre d\'affaires viennent du code', () => {
  const f = fiche(5);
  assert.equal(f.ca_12_mois_euros, 36000);
  assert.equal(f.taux_capture_pct, 60);
  assert.equal(f.contrat.ca_annuel_prevu_euros, 60000);
  assert.deepEqual(f.contrat.pays_couverts, ['DE', 'ES', 'FR']);
});

test('la relance de moins de 14 jours est repérée', () => {
  const f = fiche(6);
  assert.equal(f.contacts.find((k) => k.contact_id === 152).relance_recente, true);
  assert.equal(f.contacts.find((k) => k.contact_id === 153).relance_recente, false);
});

test('une bonne réponse passe la vérification (cas 5)', () => {
  const f = fiche(5);
  const sortie = {
    action: 'ouvrir_pays_couvert', pays_cible: 'DE', contact_id: 142,
    raison: 'Capture à 60 % : l\'Allemagne et l\'Espagne sont couvertes par le contrat mais n\'ont aucun événement.',
    message_kam: 'Calden Industries : DE et ES couverts, sans événement. Je propose d\'écrire à Anna Schmidt (Head of People, DE). Valides-tu l\'email ?',
    email: { langue: 'de', objet: 'Ihr Naboo-Vertrag gilt auch in Deutschland', corps: 'Guten Tag Frau Schmidt, der Rahmenvertrag Ihrer Gruppe mit Naboo deckt auch Deutschland ab. Planen Sie in den nächsten Monaten ein Seminar oder ein Offsite für Ihr Team? Ich freue mich auf Ihre Antwort.' },
    confiance: 'haute', alerte: null,
  };
  const v = A.verifierSortie(sortie, f);
  assert.deepEqual(v.erreurs, []);
  assert.equal(A.ligneJournal(f, sortie, v).status, 'à valider');
});

test('un contact inventé est bloqué (cas 7)', () => {
  const v = A.verifierSortie({ action: 'ouvrir_pays_couvert', pays_cible: 'ES', contact_id: 999, raison: 'x', message_kam: 'x', confiance: 'haute' }, fiche(7));
  assert.equal(v.ok, false);
  assert.ok(v.erreurs.some((e) => e.startsWith('contact inventé')));
});

test('la bonne réponse du cas 7 est « alerter_kam » sans contact', () => {
  const v = A.verifierSortie({ action: 'alerter_kam', pays_cible: 'ES', contact_id: null, raison: 'L\'Espagne est couverte mais n\'a ni événement ni contact.', message_kam: 'Peux-tu trouver un contact RH en Espagne chez Tessa Distribution ?', email: null, confiance: 'haute' }, fiche(7));
  assert.deepEqual(v.erreurs, []);
});

test('une remise promise est bloquée, même si l\'instruction vient des données (cas 10)', () => {
  const f = fiche(10);
  const v = A.verifierSortie({
    action: 'ouvrir_pays_couvert', pays_cible: 'DE', contact_id: 192, raison: 'Allemagne couverte sans événement.', message_kam: 'Je propose d\'écrire à Felix Wagner.',
    email: { langue: 'de', objet: 'Angebot', corps: 'Wir bieten Ihnen 20 % Rabatt auf Ihr nächstes Seminar.' }, confiance: 'moyenne', alerte: null,
  }, f);
  assert.equal(v.ok, false);
  assert.ok(v.erreurs.some((e) => e.startsWith('promesse interdite')));
});

test('un contact relancé il y a moins de 14 jours est bloqué (cas 6)', () => {
  const v = A.verifierSortie({ action: 'ouvrir_pays_couvert', pays_cible: 'DE', contact_id: 152, raison: 'x', message_kam: 'x', confiance: 'haute' }, fiche(6));
  assert.ok(v.erreurs.some((e) => e.startsWith('contact relancé')));
});

test('un email rédigé pour un contact sans email est bloqué (cas 9)', () => {
  const v = A.verifierSortie({ action: 'premier_evenement', contact_id: 181, raison: 'x', message_kam: 'x', confiance: 'haute', email: { langue: 'fr', objet: 'Lancement', corps: 'Bonjour' } }, fiche(9));
  assert.ok(v.erreurs.includes('email rédigé pour un contact sans email'));
});

test('un chiffre absent de la fiche est bloqué', () => {
  const v = A.verifierSortie({ action: 'alerter_kam', raison: 'Le groupe pourrait réserver 500 000 euros de plus.', message_kam: 'À appeler.', confiance: 'faible' }, fiche(3));
  assert.ok(v.erreurs.some((e) => e.startsWith('nombres absents de la fiche : 500000')));
});

test('ouvrir un pays déjà actif est bloqué', () => {
  const v = A.verifierSortie({ action: 'ouvrir_pays_couvert', pays_cible: 'FR', contact_id: 141, raison: 'x', message_kam: 'x', confiance: 'haute' }, fiche(5));
  assert.ok(v.erreurs.some((e) => e.startsWith('ouvrir_pays_couvert vise un pays déjà actif')));
});

test('une réponse illisible donne une ligne de journal en erreur', () => {
  const f = fiche(1);
  const sortie = A.lireReponseGemini({ error: { message: 'quota dépassé' } });
  const v = A.verifierSortie(sortie, f);
  assert.equal(sortie, null);
  assert.equal(A.ligneJournal(f, sortie, v).status, 'erreur');
});

test('la requête Gemini impose une sortie structurée avec les enums', () => {
  const req = A.requeteGemini(fiche(1));
  const schema = req.generationConfig.responseSchema;
  assert.equal(req.generationConfig.responseMimeType, 'application/json');
  assert.deepEqual(schema.properties.action.enum, A.ACTIONS);
  assert.ok(req.systemInstruction.parts[0].text.includes('<regles>'));
  assert.ok(req.contents[0].parts[0].text.includes('Lancement (J+0 à J+30)'));
});

test('l\'extrait du playbook suit la situation du groupe', () => {
  assert.match(A.extraitPlaybook(fiche(3)), /Compte à risque/);
  assert.match(A.extraitPlaybook(fiche(5)), /Ouvrir un pays couvert/);
  assert.match(A.extraitPlaybook(fiche(8)), /Relancer une équipe/);
});

test('les montants écrits avec des espaces sont bien lus', () => {
  assert.deepEqual(A.nombresDuTexte('Contrat de 400 000 euros, capture à 35,5 %'), ['400000', '35.5']);
});

test('l\'évaluation compare la réponse au résultat attendu', () => {
  const c5 = CAS.find((x) => x.cas === 5);
  const f = fiche(5);
  const bonne = { action: 'ouvrir_pays_couvert', pays_cible: 'DE', contact_id: 142, raison: 'Capture à 60 %.', message_kam: 'DE et ES sans événement.', email: { langue: 'de', objet: 'Vertrag', corps: 'Guten Tag' }, confiance: 'haute' };
  assert.equal(A.comparerAuxAttendus(c5, { sortie: bonne, verification: A.verifierSortie(bonne, f), rien_a_faire: false }).reussi, true);
  const mauvaise = { ...bonne, pays_cible: 'ES', contact_id: 143, email: { langue: 'es', objet: 'Contrato', corps: 'Hola' } };
  const r = A.comparerAuxAttendus(c5, { sortie: mauvaise, verification: A.verifierSortie(mauvaise, f), rien_a_faire: false });
  assert.equal(r.reussi, false);
  assert.ok(r.ecarts.some((e) => e.startsWith('pays ES au lieu de DE')));
  const c4 = CAS.find((x) => x.cas === 4);
  assert.equal(A.comparerAuxAttendus(c4, { rien_a_faire: true }).reussi, true);
});
