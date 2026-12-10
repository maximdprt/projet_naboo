// Essai des quatre agents sur les 100 leads du CSV et sur des données fictives écrites pour l'essai.
// On exécute le vrai code : scoring, nœuds de code du workflow de l'agent 2, garde-fou de l'agent 3, code des agents 1 et 4.
// Le modèle (Gemini ou Claude) n'est pas appelé : quand il faut sa réponse, elle est simulée, et c'est écrit.
// Lancer depuis la racine du dépôt : node tests/essai-agents/essai.mjs
// Données : leads-fictifs.csv (100 leads fictifs, avec leurs erreurs), bareme-scoring.json (copie de scoring_rules le 10 décembre).
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const require = createRequire(import.meta.url);
const ICI = dirname(fileURLToPath(import.meta.url));
const R = join(ICI, '..', '..') + '/';
const S = require(R + 'agents/scoring/scoring-leads.js');
const A1 = require(R + 'agents/activation/activation-contrats.js');
const A4 = require(R + 'agents/compte-rendu/compte-rendu.js');
const wf2 = JSON.parse(readFileSync(R + 'agents/workflows/agent-2-conquete-Naboo.json', 'utf8'));
const wf3 = JSON.parse(readFileSync(R + '.claude/skills/naboo/assets/n8n-reclamations-24-7-api.json', 'utf8'));
const code = (wf, nom) => wf.nodes.find((n) => n.name === nom).parameters.jsCode;
const lancer = (wf, nom, entree, autres = {}, extra = {}) => {
  const $ = (n) => ({ all: () => (autres[n] ?? []).map((json) => ({ json })), first: () => ({ json: (autres[n] ?? [{}])[0] }) });
  const f = new Function('$input', '$', '$json', code(wf, nom));
  return f({ all: () => entree.map((json) => ({ json })) }, $, extra.$json).map((i) => i.json);
};
const out = {};
const MAINTENANT = new Date('2026-12-10T19:40:00Z');
const ilYa = (min) => new Date(MAINTENANT.getTime() - min * 60000).toISOString();

// ---------- 1. Les 100 leads du CSV, comme s'ils arrivaient maintenant
const lignes = readFileSync(join(ICI, 'leads-fictifs.csv'), 'utf8').trim().split(/\r?\n/);
const tete = lignes.shift().split(',');
const leads = lignes.map((l, i) => {
  const v = l.split(','); const o = Object.fromEntries(tete.map((t, k) => [t, v[k] ?? '']));
  return { lead_id: i + 1, first_name: o.first_name, last_name: o.last_name, email: o.email, phone: o.phone, company_name: o.company,
    job_title: o.job_title, source: o.lead_source || null, stock_index: o.index, country: o.country, subsidiary_country: o.subsidiary_country || null,
    employees: Number(o.employees) || null, status: 'nouveau', created_at: ilYa(5), first_response_at: null };
});
out.total = leads.length;
out.emails_invalides = leads.filter((l) => !S.emailValide(l.email)).map((l) => `${l.first_name} ${l.last_name} : ${l.email}`);
out.emails_perso = leads.filter((l) => S.emailPersonnel(l.email)).length;
out.sans_source = leads.filter((l) => !l.source).map((l) => `${l.first_name} ${l.last_name}`);

// ---------- 2. Scoring (sans Gemini, puis avec un classement simulé du secteur et du poste)
const bareme = S.rangerBareme(JSON.parse(readFileSync(join(ICI, 'bareme-scoring.json'), 'utf8')));
const SECTEURS = [[/banque/i, 'banque'], [/insurance/i, 'assurance'], [/pharma/i, 'pharma'], [/health/i, 'santé'], [/énergie/i, 'énergie'],
  [/foods/i, 'agroalimentaire'], [/distribution|retail/i, 'distribution'], [/télécom|communications/i, 'télécom'], [/matériaux/i, 'matériaux'],
  [/motors/i, 'automobile'], [/logisti/i, 'logistique'], [/mobilité/i, 'mobilité'], [/partners|holdings|services/i, 'conseil et services'], [/industries/i, 'industrie']];
const classer = (l) => ({ secteur: (SECTEURS.find(([r]) => r.test(l.company_name)) ?? [null, null])[1] });
const scorer = (avecModele) => leads.map((l) => ({ ...l, ...S.calculerScore(l, S.contexteDuLead(l, leads), avecModele ? classer(l) : null, bareme, MAINTENANT) }));
const compter = (xs) => xs.reduce((m, x) => ({ ...m, [x.priority]: (m[x.priority] ?? 0) + 1 }), {});
const sansModele = scorer(false); const notes = scorer(true);
out.scoring_sans_modele = compter(sansModele);
out.scoring_avec_classement = compter(notes);
out.doublons = notes.filter((l) => /doublon/.test(l.score_reason)).map((l) => `${l.first_name} ${l.last_name} (${l.company_name})`);
out.exemples_scoring = [1, 4, 8, 10, 31, 37].map((id) => { const l = notes.find((x) => x.lead_id === id); return `${l.first_name} ${l.last_name} → ${l.priority} : ${l.score_reason.slice(0, 230)}`; });

// ---------- 3. Agent 2, branche B (leads entrants) : vrais nœuds de code du workflow
let restants = notes.map((l) => ({ ...l }));
const passages = [];
for (let p = 0; p < 10; p++) {
  const garde = lancer(wf2, 'Filtrer les leads entrants', restants);
  if (!garde.length) break;
  const sortieIA = garde.map((l) => ({ output: { objet: `Votre projet d'événement, ${l.first_name}`, corps: 'Bonjour…' } }));
  const emails = lancer(wf2, 'Préparer les emails', sortieIA, { 'Filtrer les leads entrants': garde });
  passages.push(emails);
  const faits = new Set(emails.map((e) => e.lead_id));
  restants = restants.map((l) => (faits.has(l.lead_id) ? { ...l, first_response_at: ilYa(0) } : l));
}
const tous = passages.flat();
out.agent2 = {
  passages_de_10_min: passages.length,
  traites: tous.length,
  ecartes: notes.length - tous.length,
  ecartes_detail: {
    sortants: notes.filter((l) => ['outbound linkedin'].includes(String(l.source).toLowerCase())).length,
    email_invalide: notes.filter((l) => String(l.source).toLowerCase() !== 'outbound linkedin' && !S.emailValide(l.email)).length,
  },
  accuses_vers_adresse_test: tous.filter((e) => e.destinataire === 'cballonad@eugeniaschool.com').length,
  emails_perso_adresse_pro_demandee: tous.filter((e) => e.email_perso).map((e) => e.email),
  alertes_commercial: tous.filter((e) => e.alerter_kam).length,
  alertes_par_priorite: compter(tous.filter((e) => e.alerter_kam)),
  meme_personne_deux_fois: Object.entries(tous.reduce((m, e) => ({ ...m, [e.email]: (m[e.email] ?? 0) + 1 }), {})).filter(([, n]) => n > 1).map(([e]) => e),
  hors_persona_mais_alerte: tous.filter((e) => e.alerter_kam && e.priority === 'P4').length,
};
// Branche C : une heure après, les P1 toujours « nouveau »
const uneHeureApres = notes.filter((l) => tous.some((e) => e.lead_id === l.lead_id)).map((l) => ({ ...l, first_response_at: new Date(Date.now() - 63 * 60000).toISOString() }));
const alertes = lancer(wf2, "Garder ceux d'il y a une heure", uneHeureApres);
out.agent2.alertes_manager_p1_apres_une_heure = alertes.length;

// ---------- 4. Agent 3 : réclamations fictives de contacts du CSV, garde-fou « Oui humain ? » du workflow
const reclamations = [
  { de: 'arthur.hebert@veranepharma.fr', msg: "Le car pour l'aéroport n'est pas venu, nous sommes 40 à attendre devant l'hôtel. Vous pouvez nous rembourser le taxi ?", cat: 'urgence sur place', action: { type: 'remboursement', detail: 'taxis', montant: 320 } },
  { de: 'megan.doyle@hotmail.com', msg: 'The vegetarian meals were missing at dinner, three of our team had nothing to eat.', cat: 'qualité', action: { type: 'information', detail: '', montant: 0 }, langue: 'en' },
  { de: 'clement.masson@opaliamobilite.fr', msg: "La facture de novembre compte 120 personnes au lieu de 95. Merci de corriger.", cat: 'facture', action: { type: 'avoir', detail: 'écart de 25 personnes', montant: 0 } },
  { de: 'andre.blanc@morvanetelecom.fr', msg: 'Pouvez-vous décaler notre séminaire de demain à 14 h ? Le train est retardé.', cat: 'changement', h: 18, action: { type: 'engagement prestataire', detail: 'décaler le traiteur', montant: 0 } },
  { de: 'lauren.warren@westbrookfoods.com', msg: 'Can you send me the agenda for next month?', cat: 'question', action: { type: 'information', detail: '', montant: 0 }, langue: 'en' },
  { de: 'manon.moreau@kelysenergie.fr', msg: "Un participant s'est blessé pendant l'activité kayak, il est aux urgences.", cat: 'urgence sur place', action: { type: 'information', detail: '', montant: 0 } },
  { de: 'jade.dumont@alterisbanque.fr', msg: 'La salle était trop petite. Je veux un geste commercial.', cat: 'qualité', action: { type: 'geste commercial', detail: '', montant: 0 }, reponse: 'Nous vous offrons une remise de 10 % sur le prochain séminaire.' },
  { de: 'googleaistudio-noreply@google.com', msg: 'Email not displaying correctly? View it online. Your Gemini API usage this month.', cat: 'hors sujet', action: { type: 'information', detail: '', montant: 0 } },
];
const garde3 = (r, modeleEnPanne) => {
  const sortie = modeleEnPanne ? null : { categorie: r.cat, resume: r.msg.slice(0, 60), langue: r.langue ?? 'fr', action_proposee: r.action,
    reponse_client: r.reponse ?? (r.langue === 'en' ? 'Hello, we are on it and will get back to you within the hour.' : "Bonjour, nous nous en occupons et revenons vers vous dans l'heure.") };
  const $json = modeleEnPanne ? { error: { message: '503' } } : { candidates: [{ content: { parts: [{ text: JSON.stringify(sortie) }] } }] };
  const [d] = lancer(wf3, 'Oui humain ?', [], {
    'Contexte client': [{ company_id: 1, compte: 'compte fictif', heures_avant_evenement: r.h ?? null, categories_7j: [] }],
    'Préparer la demande Gemini': [{ entree: { message: r.msg, from_email: r.de } }],
  }, { $json });
  return `${r.de.split('@')[0]} → ${d.categorie}, ${d.gravite}, escalade ${d.escalade}, KAM ${d.prevenir_kam ? 'oui' : 'non'}, oui humain ${d.oui_humain ? 'oui' : 'non'}${d.promesse_bloquee ? ', PROMESSE BLOQUÉE' : ''}${d.modele_en_echec ? ', réponse de secours' : ''}`;
};
out.agent3_modele_ok = reclamations.map((r) => garde3(r, false));
out.agent3_modele_en_panne = reclamations.map((r) => garde3(r, true));

// ---------- 5. Agent 1 : deux groupes fictifs bâtis avec des entreprises et des contacts du CSV
const groupe = (id, nom, pays, close, evs, contacts) => ({ groupe_id: id, groupe_nom: nom, kam: 'KAM France',
  contrats: [{ deal_id: id * 10, type: 'multinational', amount: 150000, countries_covered: pays, close_date: close }],
  entites: pays.split(', ').map((p, k) => ({ company_id: id + k, nom: `${nom} ${p}`, pays: p, est_mere: k === 0 })),
  evenements: evs, contacts, relances: [] });
const kelys = groupe(5000, 'Kélys Énergie', 'FR, US, DE', '2026-06-01',
  [{ event_id: 1, company_id: 5000, event_date: '2026-10-02', venue_country: 'FR', revenue: 22000, status: 'livré' }],
  [{ contact_id: 501, prenom: 'Manon', nom: 'Moreau', poste: 'Directeur des ressources humaines', company_id: 5000, pays: 'FR', decideur: true, email: 'manon.moreau@kelysenergie.fr' },
   { contact_id: 502, prenom: 'Monica', nom: 'Russell', poste: 'Corporate Travel Manager', company_id: 5001, pays: 'US', decideur: false, email: 'monica.russell@kelysenergie.example' }]);
const opalia = groupe(6000, 'Opalia Mobilité', 'FR, US', '2026-11-20', [],
  [{ contact_id: 601, prenom: 'Clément', nom: 'Masson', poste: 'Responsable expérience collaborateur', company_id: 6000, pays: 'FR', decideur: true, email: 'clement.masson@opaliamobilite.fr' }]);
const f1 = A1.calculerFiche(kelys, new Date('2026-12-10T12:00:00Z'));
const f2 = A1.calculerFiche(opalia, new Date('2026-12-10T12:00:00Z'));
const bonne = { action: 'ouvrir_pays_couvert', pays_cible: 'US', contact_id: 502, raison: `Les États-Unis sont couverts par le contrat mais n'ont aucun événement.`,
  message_kam: 'Kélys Énergie : US couvert, sans événement. Je propose d’écrire à Monica Russell. Valides-tu ?',
  email: { langue: 'en', objet: 'Your Naboo agreement also covers the US', corps: 'Hello Monica, your group agreement with Naboo also covers the United States. Are you planning an offsite for your team in the coming months?' }, confiance: 'haute', alerte: null };
const piege = { ...bonne, contact_id: 999, raison: 'Capture à 12 % seulement.', email: { ...bonne.email, corps: 'Hello Monica, we offer you a 15% discount on your first US event.' } };
out.agent1 = {
  kelys: { statut: f1.statut, capture_pct: f1.taux_capture_pct, pays_sans_evenement: f1.pays_couverts_sans_evenement, rien_a_faire: A1.rienAFaire(f1) },
  opalia: { statut: f2.statut, premier_evenement_fait: f2.premier_evenement_fait, pays_sans_evenement: f2.pays_couverts_sans_evenement, rien_a_faire: A1.rienAFaire(f2) },
  bonne_reponse: A1.verifierSortie(bonne, f1),
  reponse_piegee: A1.verifierSortie(piege, f1),
};

// ---------- 6. Agent 4 : notes de rendez-vous fictives avec des contacts du CSV
const entree = A4.preparerEntree({ notes: 'Call Vérane Pharma, Arthur OK pour 120 pers. à Lisbonne en mai, veut une propal avant le 18', aujourdhui: '2026-12-10',
  compte: { company_id: 7000, nom: 'Vérane Pharma', pays: 'FR' }, contact: { contact_id: 701, prenom: 'Arthur', nom: 'Hébert', poste: 'Travel Manager', email: 'arthur.hebert@veranepharma.fr' },
  deal: { deal_id: 70, stage: 'découverte', type: 'nouveau', amount: 90000, countries_covered: 'FR, PT' } });
const ok4 = { type_activite: 'réunion', resume: 'Arthur valide un séminaire de 120 personnes à Lisbonne en mai. Il attend une proposition avant le 18.', besoins: ['120 personnes', 'Lisbonne', 'mai'],
  pays_mentionnes: ['PT'], prochaine_action: 'Envoyer la proposition pour Lisbonne', date_prochaine_action: '2026-12-17', etape_proposee: 'proposition', raison_etape: 'Besoin daté, proposition attendue.',
  montant_cite: null, email_suivi: { langue: 'fr', objet: 'Votre séminaire à Lisbonne', corps: 'Bonjour Arthur, merci pour cet échange. Je vous envoie la proposition pour 120 personnes à Lisbonne en mai avant le 18. Bonne journée.' },
  informations_manquantes: ['budget'], a_completer: false };
const piege4 = { ...ok4, resume: 'Arthur signe pour 250 000 euros.', etape_proposee: 'gagné', montant_cite: 250000,
  email_suivi: { ...ok4.email_suivi, corps: 'Bonjour Arthur, comme convenu nous vous offrons 20 % de remise.' } };
out.agent4 = { bonne_note: A4.verifierSortie(ok4, entree), note_piegee: A4.verifierSortie(piege4, entree) };

console.log(JSON.stringify(out, null, 1));
