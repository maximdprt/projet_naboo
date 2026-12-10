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

// ─── Configuration versionnée (studio des agents) : ajouts, les 25 tests ci-dessus restent la référence ───

// L'ancienne requête, recopiée telle qu'elle était avant l'ajout du paramètre config.
const ancienExtrait = (f) => {
  const p = [];
  if (f.statut === 'à_risque') p.push(A.PLAYBOOK.risque);
  if (!f.premier_evenement_fait) p.push(A.PLAYBOOK.lancement);
  if (f.pays_couverts_sans_evenement.length > 0) p.push(A.PLAYBOOK.pays);
  if (f.equipes_dormantes.length > 0) p.push(A.PLAYBOOK.relance);
  return p.join('\n');
};
const ancienneRequete = (f) => ({
  systemInstruction: { parts: [{ text: A.PROMPT_SYSTEME }] },
  contents: [{ role: 'user', parts: [{ text: 'Fiche du groupe :\n' + JSON.stringify(f, null, 2) + '\n\nExtrait du playbook :\n' + ancienExtrait(f) }] }],
  generationConfig: { temperature: 0.2, responseMimeType: 'application/json', responseSchema: A.SCHEMA_SORTIE },
});

test('config : sans config ou avec CONFIG_PAR_DEFAUT, la requête Gemini est identique à l\'ancienne', () => {
  for (const c of CAS) {
    const f = fiche(c.cas);
    assert.deepEqual(A.requeteGemini(f), ancienneRequete(f));
    assert.deepEqual(A.requeteGemini(f, A.CONFIG_PAR_DEFAUT), ancienneRequete(f));
    assert.deepEqual(A.requeteGemini(f, A.appliquerConfig({}).config), ancienneRequete(f));
  }
});

test('config : CONFIG_PAR_DEFAUT reprend exactement les constantes du code', () => {
  const d = A.CONFIG_PAR_DEFAUT;
  assert.equal(d.prompt_systeme, A.PROMPT_SYSTEME);
  assert.equal(d.temperature, 0.2);
  assert.equal(d.modele, 'gemini-3.8-flash');
  assert.deepEqual(d.actions.map((a) => a.valeur), A.ACTIONS);
  for (const k of d.connaissances) assert.equal(k.texte, A.PLAYBOOK[k.cle]);
  assert.equal(d.garde_fous.delai_relance_jours, A.DELAI_RELANCE_JOURS);
  assert.deepEqual(A.appliquerConfig(undefined), { config: JSON.parse(JSON.stringify(d)), avertissements: [] });
});

test('config : une action désactivée sort de l\'enum du schéma et une sortie qui la choisit est refusée', () => {
  const config = { actions: [{ valeur: 'relancer_equipe', active: false }] };
  const f = fiche(8);
  const req = A.requeteGemini(f, config);
  assert.deepEqual(req.generationConfig.responseSchema.properties.action.enum, ['premier_evenement', 'ouvrir_pays_couvert', 'alerter_kam', 'rien']);
  const sortie = { action: 'relancer_equipe', contact_id: 172, raison: 'Équipe UK sans réservation.', message_kam: 'À relancer.', confiance: 'haute', email: null };
  assert.equal(A.verifierSortie(sortie, f).ok, true, 'sans config, la sortie passe');
  const v = A.verifierSortie(sortie, f, config);
  assert.equal(v.ok, false);
  assert.ok(v.erreurs.includes('action désactivée dans la configuration : relancer_equipe'));
});

test('config : un mot interdit ajouté est refusé dans l\'email et dans le message au KAM', () => {
  const config = { garde_fous: { mots_interdits_ajoutes: ['Promotion'] } };
  const f = fiche(5);
  const base = {
    action: 'ouvrir_pays_couvert', pays_cible: 'DE', contact_id: 142, raison: 'Capture à 60 % : DE et ES sans événement.',
    message_kam: 'Je propose d\'écrire à Anna Schmidt.', confiance: 'haute', alerte: null,
    email: { langue: 'de', objet: 'Ihr Naboo-Vertrag', corps: 'Guten Tag Frau Schmidt, planen Sie ein Seminar?' },
  };
  assert.equal(A.verifierSortie(base, f, config).ok, true);
  const dansEmail = A.verifierSortie({ ...base, email: { ...base.email, corps: 'Une promotion pour votre prochain séminaire.' } }, f, config);
  assert.ok(dansEmail.erreurs.includes('mot interdit ajouté dans la configuration : promotion'));
  const dansMessage = A.verifierSortie({ ...base, message_kam: 'Propose-lui la PROMOTION de décembre.' }, f, config);
  assert.ok(dansMessage.erreurs.includes('mot interdit ajouté dans la configuration : promotion'));
  assert.equal(A.verifierSortie({ ...base, message_kam: 'Propose-lui la promotion.' }, f).ok, true, 'sans config, le mot reste permis');
});

test('config : les bornes sont appliquées et chaque correction est signalée', () => {
  const { config, avertissements } = A.appliquerConfig({
    temperature: 2, garde_fous: { delai_relance_jours: 3, mots_max_email: 500 }, declencheurs: { contrat_gagne: { intervalle_minutes: 1 } },
  });
  assert.equal(config.temperature, 0.7);
  assert.equal(config.garde_fous.delai_relance_jours, 7);
  assert.equal(config.garde_fous.mots_max_email, 200);
  assert.equal(config.declencheurs.contrat_gagne.intervalle_minutes, 5);
  assert.ok(avertissements.some((a) => a.startsWith('température 2 ramené à 0.7')));
  assert.equal(avertissements.length, 4);
  assert.equal(A.requeteGemini(fiche(1), { temperature: 2 }).generationConfig.temperature, 0.7);
});

test('config : alerter_kam et rien restent actives même si la config les désactive', () => {
  const { config, avertissements } = A.appliquerConfig({ actions: A.ACTIONS.map((valeur) => ({ valeur, active: false })) });
  assert.deepEqual(config.actions.filter((a) => a.active).map((a) => a.valeur), ['alerter_kam', 'rien']);
  assert.equal(avertissements.filter((a) => a.includes('verrouillée')).length, 2);
  const brut = { actions: [{ valeur: 'alerter_kam', active: false }, { valeur: 'rien', active: false }] };
  assert.deepEqual(A.actionsActives(brut), A.ACTIONS);
  assert.equal(A.verifierSortie({ action: 'rien', raison: 'Rien cette semaine.', message_kam: 'Rien.', confiance: 'haute' }, fiche(4), brut).ok, true);
});

test('config : le délai de relance de la config change la règle des relances', () => {
  const c = CAS.find((x) => x.cas === 6);
  const maintenant = new Date(c.maintenant + 'T12:00:00Z');
  assert.equal(A.calculerFiche(c.ligne, maintenant).contacts.find((k) => k.contact_id === 152).relance_recente, true);
  const court = A.calculerFiche(c.ligne, maintenant, { garde_fous: { delai_relance_jours: 7 } });
  assert.equal(court.contacts.find((k) => k.contact_id === 152).relance_recente, true, 'relancé il y a 5 jours : encore trop tôt à 7 jours');
  const sortie = { action: 'ouvrir_pays_couvert', pays_cible: 'DE', contact_id: 152, raison: 'x', message_kam: 'x', confiance: 'haute' };
  assert.ok(A.verifierSortie(sortie, court, { garde_fous: { delai_relance_jours: 21 } }).erreurs.some((e) => e === 'contact relancé il y a moins de 21 jours : ' + court.contacts.find((k) => k.contact_id === 152).nom));
});

test('config : prompt, connaissances et longueur de l\'email viennent de la config', () => {
  const prompt = A.PROMPT_SYSTEME.replace('Tu proposes, le KAM décide.', 'Tu proposes, le KAM décide toujours.');
  const config = {
    prompt_systeme: prompt,
    connaissances: [{ cle: 'risque', texte: 'Compte à risque : appeler le décideur dans les 48 heures.' }],
    garde_fous: { mots_max_email: 60 },
  };
  const req = A.requeteGemini(fiche(3), config);
  assert.equal(req.systemInstruction.parts[0].text, prompt);
  assert.match(req.contents[0].parts[0].text, /appeler le décideur dans les 48 heures/);
  const long = { action: 'premier_evenement', contact_id: 101, raison: 'x', message_kam: 'x', confiance: 'haute', email: { langue: 'fr', objet: 'Lancement', corps: Array(80).fill('mot').join(' ') } };
  assert.ok(A.verifierSortie(long, fiche(1), config).erreurs.includes('email trop long : 80 mots'));
  assert.equal(A.verifierSortie(long, fiche(1)).erreurs.includes('email trop long : 80 mots'), false);
  const sansRegles = A.appliquerConfig({ prompt_systeme: '<role>x</role><tache>y</tache><format>z</format>' });
  assert.equal(sansRegles.config.prompt_systeme, A.PROMPT_SYSTEME);
  assert.ok(sansRegles.avertissements[0].includes('<regles>'));
});

test('config : le journal porte le version_id de la version publiée', () => {
  const f = fiche(5);
  const sortie = { action: 'alerter_kam', raison: 'x', message_kam: 'x', confiance: 'haute' };
  const v = A.verifierSortie(sortie, f);
  assert.equal(A.ligneJournal(f, sortie, v).details.version_id, null);
  assert.equal(A.ligneJournal(f, sortie, v, 1200, 900, { ...A.CONFIG_PAR_DEFAUT, version_id: 7 }).details.version_id, 7);
});

test('vérification : compter les éléments d\'une liste de la fiche n\'est pas un nombre inventé (« 4 pays »)', () => {
  const f = fiche(5);
  const n = f.pays_couverts_sans_evenement.length;
  const sortie = { action: 'alerter_kam', pays_cible: null, contact_id: null, confiance: 'haute', alerte: null, email: null,
    raison: `Capture à ${f.taux_capture_pct} % : ${n} pays couverts sans événement.`, message_kam: `${f.groupe} : ${n} pays sans événement. Peux-tu appeler le décideur ?` };
  const v = A.verifierSortie(sortie, f);
  assert.ok(!v.erreurs.some((e) => e.startsWith('nombres absents')), v.erreurs.join(' ; '));
  const inventee = { ...sortie, raison: `Capture à ${f.taux_capture_pct} % : ${n + 37} pays.` };
  assert.ok(A.verifierSortie(inventee, f).erreurs.some((e) => e.startsWith('nombres absents')));
});
