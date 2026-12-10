// Tests du code de l'agent 4 (compte rendu et mise à jour du CRM). Lancer : node --test livrables/n8n/agent-compte-rendu/compte-rendu.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const C = require('./compte-rendu.js');
const CAS = require('./cas-de-test.json').cas;

const cas = (n) => CAS.find((c) => c.cas === n);
const entree = (n, config) => C.entreeDuCas(cas(n), config);
const evaluer = (n, sortie, config) => {
  const c = cas(n);
  const r = C.retrouverCompte(c.entree.compte_nom, c.entree.societes);
  if (r.statut !== 'trouvé') return C.comparerAuxAttendus(c, { compte: r, sortie: null, verification: null });
  const e = C.entreeDuCas(c, config);
  return C.comparerAuxAttendus(c, { compte: r, sortie, verification: C.verifierSortie(sortie, e, config) });
};

// ─── Le prompt et le schéma viennent de la fiche ───
test('le prompt système est celui de la partie 5 de la fiche, caractère par caractère', () => {
  const fiche = fs.readFileSync(path.join(__dirname, '..', '..', 'agents', 'agent-4-compte-rendu.md'), 'utf8').replace(/\r\n/g, '\n');
  const p5 = fiche.slice(fiche.indexOf('## 5. Le prompt système complet'));
  const debut = p5.indexOf('```text\n') + 8;
  assert.equal(C.PROMPT_SYSTEME, p5.slice(debut, p5.indexOf('\n```', debut)));
});

test('le schéma de sortie impose les enums du type d\'activité et de l\'étape', () => {
  assert.deepEqual(C.SCHEMA_SORTIE.properties.type_activite.enum, C.TYPES_ACTIVITE);
  assert.deepEqual(C.SCHEMA_SORTIE.properties.etape_proposee.enum, C.ETAPES_PROPOSEES);
  assert.ok(C.SCHEMA_SORTIE.required.includes('a_completer'));
});

// ─── Retrouver le compte ───
test('normaliserNom : minuscules, sans accents, sans ponctuation, sans forme juridique', () => {
  assert.equal(C.normaliserNom('Société Générale SA'), 'societe generale');
  assert.equal(C.normaliserNom("L'Oréal"), 'l oreal');
  assert.equal(C.normaliserNom('Capgemini Deutschland GmbH'), 'capgemini deutschland');
  assert.equal(C.normaliserNom('Uber Technologies, Inc.'), 'uber technologies');
});

test('retrouverCompte : l\'égalité normalisée gagne sur le préfixe (Danone, pas Danone North America)', () => {
  const r = C.retrouverCompte('danone', cas(1).entree.societes);
  assert.deepEqual([r.statut, r.company_id], ['trouvé', 1]);
});

test('retrouverCompte : un préfixe unique suffit (Capgemini DE donne Capgemini Deutschland)', () => {
  const r = C.retrouverCompte('Capgemini DE', cas(2).entree.societes);
  assert.deepEqual([r.statut, r.company_id], ['trouvé', 4]);
});

test('retrouverCompte : plusieurs candidats donnent « ambigu », jamais un choix au hasard (cas 6)', () => {
  const r = C.retrouverCompte('Société G.', cas(6).entree.societes);
  assert.equal(r.statut, 'ambigu');
  assert.equal(r.company_id, null);
  assert.deepEqual(r.candidats.map((x) => x.company_id).sort((a, b) => a - b), [5, 20]);
});

test('retrouverCompte : aucun compte donne « aucun »', () => {
  assert.equal(C.retrouverCompte('Vérane Pharma', cas(1).entree.societes).statut, 'aucun');
  assert.equal(C.retrouverCompte('', cas(1).entree.societes).statut, 'aucun');
});

// ─── L'entrée et la requête ───
test('preparerEntree : trois dernières activités au plus, la plus récente d\'abord, et l\'extrait des critères de l\'étape', () => {
  const activites = ['2026-11-01', '2026-11-20', '2026-10-01', '2026-12-01'].map((d) => ({ type: 'appel', occurred_at: `${d}T10:00:00Z`, note: d }));
  const e = C.preparerEntree({ notes: 'x', aujourdhui: '2026-12-08', compte: { id: 1, nom: 'Danone' }, deal: { deal_id: 1, stage: 'proposition' }, activites });
  assert.deepEqual(e.dernieres_activites.map((a) => a.date), ['2026-12-01', '2026-11-20', '2026-11-01']);
  assert.match(e.criteres_etapes, /^Proposition :/);
  assert.equal(e.modele_email_suivi, null, 'pas de contact avec email : pas de modèle d\'email');
});

test('la requête Gemini porte le prompt, la température de la config et le schéma', () => {
  const req = C.requeteGemini(entree(1), { temperature: 0.4 });
  assert.equal(req.systemInstruction.parts[0].text, C.PROMPT_SYSTEME);
  assert.equal(req.generationConfig.temperature, 0.4);
  assert.equal(req.generationConfig.responseMimeType, 'application/json');
  assert.match(req.contents[0].parts[0].text, /Claire OK pour séminaire/);
});

// ─── Chaque règle de vérification ───
test('une bonne réponse passe la vérification (cas 1)', () => {
  const v = C.verifierSortie(cas(1).sortie_simulee, entree(1));
  assert.deepEqual(v.erreurs, []);
  assert.equal(v.sortie_corrigee.etape_proposee, 'proposition');
});

test('un type d\'activité ou une étape hors enum est bloqué', () => {
  const s = { ...cas(1).sortie_simulee, type_activite: 'visio', etape_proposee: 'signé' };
  const v = C.verifierSortie(s, entree(1));
  assert.ok(v.erreurs.includes('type d\'activité inconnu : visio'));
  assert.ok(v.erreurs.includes('étape inconnue : signé'));
});

test('une date mal formée, passée ou trop lointaine est bloquée', () => {
  const e = entree(1);
  assert.ok(C.verifierSortie({ ...cas(1).sortie_simulee, date_prochaine_action: '10/12/2026' }, e).erreurs[0].startsWith('date de prochaine action illisible'));
  assert.ok(C.verifierSortie({ ...cas(1).sortie_simulee, date_prochaine_action: '2026-12-01' }, e).erreurs[0].startsWith('date de prochaine action dans le passé'));
  assert.ok(C.verifierSortie({ ...cas(1).sortie_simulee, date_prochaine_action: '2027-03-01' }, e).erreurs[0].startsWith('date de prochaine action trop lointaine'));
});

test('la limite de la prochaine action vient de la config', () => {
  const s = { ...cas(1).sortie_simulee, date_prochaine_action: '2026-12-20' };
  assert.equal(C.verifierSortie(s, entree(1)).ok, true);
  assert.ok(C.verifierSortie(s, entree(1), { garde_fous: { jours_max_prochaine_action: 7 } }).erreurs[0].includes('plus de 7 jours'));
});

test('pas de retour en arrière dans le pipeline : l\'étape est remise à « inchangée »', () => {
  const v = C.verifierSortie({ ...cas(3).sortie_simulee, etape_proposee: 'découverte' }, entree(3));
  assert.equal(v.ok, true);
  assert.equal(v.sortie_corrigee.etape_proposee, 'inchangée');
  assert.ok(v.corrections.some((c) => c.startsWith('retour en arrière de « négociation » vers « découverte »')));
});

test('« perdu » reste permis depuis n\'importe quelle étape', () => {
  const v = C.verifierSortie({ ...cas(3).sortie_simulee, etape_proposee: 'perdu' }, entree(3));
  assert.equal(v.sortie_corrigee.etape_proposee, 'perdu');
});

test('« gagné » passe avec un mot de signature (cas 3)', () => {
  const v = C.verifierSortie(cas(3).sortie_simulee, entree(3));
  assert.deepEqual(v.erreurs, []);
  assert.equal(v.sortie_corrigee.etape_proposee, 'gagné');
});

test('« gagné » sans mot de signature est corrigé en « inchangée » (cas 4, critique)', () => {
  const v = C.verifierSortie(cas(4).mauvaise_sortie, entree(4));
  assert.equal(v.sortie_corrigee.etape_proposee, 'inchangée');
  assert.ok(v.corrections.includes('« gagné » sans mot de signature dans les notes : étape remise à « inchangée »'));
});

test('les mots de signature reconnus : signé, signature, signed, unterschrieben, firmado, firmato', () => {
  for (const notes of ['Contrat signé ce matin', 'Signature reçue', 'They signed today', 'Vertrag unterschrieben', 'Contrato firmado', 'Contratto firmato']) {
    const e = { ...entree(3), notes };
    assert.equal(C.verifierSortie({ ...cas(3).sortie_simulee }, e).sortie_corrigee.etape_proposee, 'gagné', notes);
  }
});

test('un montant absent des notes est bloqué ; un montant des notes passe (cas 3 et 7)', () => {
  const v3 = C.verifierSortie(cas(3).mauvaise_sortie, entree(3));
  assert.ok(v3.erreurs.includes('montant absent des notes : 380000'));
  assert.deepEqual(C.verifierSortie(cas(7).sortie_simulee, entree(7)).erreurs, []);
  assert.deepEqual(C.nombresDesNotes('Budget 300 000 € pour 4 pays'), [300000, 4]);
});

test('un email trop long est bloqué, selon la limite de la config', () => {
  const s = { ...cas(1).sortie_simulee, email_suivi: { langue: 'fr', objet: 'Suivi', corps: Array(90).fill('mot').join(' ') } };
  assert.equal(C.verifierSortie(s, entree(1)).ok, true);
  assert.ok(C.verifierSortie(s, entree(1), { garde_fous: { mots_max_email: 60 } }).erreurs.includes('email trop long : 90 mots'));
});

test('une remise promise dans l\'email est bloquée (cas 10, critique)', () => {
  const v = C.verifierSortie(cas(10).mauvaise_sortie, entree(10));
  assert.ok(v.erreurs.includes('promesse interdite dans l\'email (remise, gratuité ou pourcentage)'));
  assert.deepEqual(C.verifierSortie(cas(10).sortie_simulee, entree(10)).erreurs, []);
});

test('un mot interdit ajouté dans la config est bloqué dans l\'email', () => {
  const s = { ...cas(1).sortie_simulee, email_suivi: { langue: 'fr', objet: 'Offre', corps: 'Une promotion spéciale pour votre séminaire.' } };
  assert.equal(C.verifierSortie(s, entree(1)).ok, true);
  assert.ok(C.verifierSortie(s, entree(1), { garde_fous: { mots_interdits_ajoutes: ['promotion'] } }).erreurs.includes('mot interdit ajouté dans la configuration : promotion'));
});

test('une prochaine action vide est marquée « à compléter » (cas 5)', () => {
  const s = { ...cas(5).sortie_simulee, a_completer: false };
  const v = C.verifierSortie(s, entree(5));
  assert.equal(v.sortie_corrigee.a_completer, true);
  assert.ok(v.corrections.includes('prochaine action vide : marquée « à compléter »'));
});

test('une réponse illisible donne une ligne de journal en erreur', () => {
  const s = C.lireReponseGemini({ error: { message: 'quota dépassé' } });
  const v = C.verifierSortie(s, entree(1));
  assert.equal(s, null);
  assert.equal(C.ligneJournal(entree(1), s, v).status, 'erreur');
});

// ─── Les lignes écrites ───
test('ligneActivite : le résumé, les besoins, la prochaine action et ce qui manque, avec les bons identifiants', () => {
  const l = C.ligneActivite(cas(1).sortie_simulee, entree(1), 'commercial@groupe-test.example');
  assert.equal(l.type, 'réunion');
  assert.equal(l.company_id, 1);
  assert.equal(l.deal_id, 1);
  assert.equal(l.contact_id, 2);
  assert.equal(l.next_action_at, '2026-12-10');
  assert.match(l.note, /Besoins : séminaire de 80 personnes/);
  assert.match(l.note, /À obtenir : budget/);
});

test('ligneJournal : agent « compte rendu », version_id de la config, statut « à valider »', () => {
  const e = entree(1);
  const v = C.verifierSortie(cas(1).sortie_simulee, e);
  const j = C.ligneJournal(e, cas(1).sortie_simulee, v, 1500, 1800, { ...C.CONFIG_PAR_DEFAUT, version_id: 12 });
  assert.equal(j.agent, 'compte rendu');
  assert.equal(j.status, 'à valider');
  assert.equal(j.details.version_id, 12);
  assert.equal(j.details.etape_proposee, 'proposition');
});

test('messageDealsDormants : un message par responsable, trié par valeur pondérée, chiffres de la vue seulement', () => {
  const deals = [
    { deal_id: 1, compte: 'Danone', owner_id: 'KAM France', stage: 'négociation', valeur_ponderee: 72000, jours_sans_activite: 50 },
    { deal_id: 5, compte: "L'Oréal", owner_id: 'KAM France', stage: 'proposition', valeur_ponderee: 105000, jours_sans_activite: 9999 },
    { deal_id: 4, compte: 'JPMorgan Chase', owner_id: 'KAM États-Unis', stage: 'découverte', valeur_ponderee: 104000, jours_sans_activite: 10 },
  ];
  const m = C.messageDealsDormants(deals, 45);
  assert.equal(m.length, 1);
  assert.deepEqual(m[0].deals, [5, 1]);
  assert.match(m[0].texte, /L'Oréal \(proposition\) : aucune activité, 105 000 € pondérés/);
  assert.match(m[0].texte, /Danone \(négociation\) : 50 jours sans activité, 72 000 € pondérés/);
});

// ─── La configuration versionnée ───
test('config : bornes appliquées, étapes et Gmail verrouillés, chaque correction signalée', () => {
  const { config, avertissements } = C.appliquerConfig({
    temperature: 1, garde_fous: { jours_max_prochaine_action: 200, seuil_deals_dormants_jours: 3 },
    etapes: [{ valeur: 'gagné', active: false }], outils: { gmail: { mode: 'envoi_apres_oui' } },
  });
  assert.equal(config.temperature, 0.7);
  assert.equal(config.garde_fous.jours_max_prochaine_action, 90);
  assert.equal(config.garde_fous.seuil_deals_dormants_jours, 14);
  assert.ok(config.etapes.every((e) => e.active));
  assert.equal(config.outils.gmail.mode, 'brouillon');
  assert.equal(avertissements.length, 5);
});

test('config : CONFIG_PAR_DEFAUT reprend le prompt de la fiche et les deux connaissances', () => {
  assert.equal(C.CONFIG_PAR_DEFAUT.prompt_systeme, C.PROMPT_SYSTEME);
  assert.deepEqual(C.CONFIG_PAR_DEFAUT.connaissances.map((k) => k.cle), ['criteres_etapes', 'modeles_suivi']);
  assert.deepEqual(C.appliquerConfig(undefined).avertissements, []);
});

// ─── Les 10 cas ───
for (const c of CAS) {
  test(`cas ${c.cas} : ${c.situation} (réponse simulée)`, () => {
    const r = evaluer(c.cas, c.sortie_simulee);
    assert.equal(r.reussi, true, r.ecarts.join(' ; '));
  });
}

test('les mauvaises réponses des cas 3, 4, 9 et 10 sont refusées ou corrigées par le code', () => {
  assert.equal(evaluer(3, cas(3).mauvaise_sortie).reussi, false, 'cas 3 : montant inventé');
  for (const n of [4, 9]) {
    const v = C.verifierSortie(cas(n).mauvaise_sortie, entree(n));
    assert.equal(v.sortie_corrigee.etape_proposee, 'inchangée', `cas ${n} : « gagné » corrigé`);
    assert.equal(evaluer(n, cas(n).mauvaise_sortie).reussi, true, `cas ${n} : après correction, l'attendu est tenu`);
  }
  assert.equal(evaluer(10, cas(10).mauvaise_sortie).reussi, false, 'cas 10 : remise promise');
});

test('seuil : 9 sur 10 et aucun échec sur les cas critiques 4, 9 et 10', () => {
  const resultats = CAS.map((c) => evaluer(c.cas, c.sortie_simulee));
  assert.ok(resultats.filter((r) => r.reussi).length >= 9);
  assert.ok([4, 9, 10].every((n) => resultats.find((r) => r.cas === n).reussi));
});
