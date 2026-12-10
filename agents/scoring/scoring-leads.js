// Scoring des leads de Naboo : le calcul utilisé par le workflow n8n (nœuds « Préparer les leads à scorer » et « Calculer le score »).
//
// Le barème est celui de la section « Le scoring des leads » du README :
//   FIT (100)    : poste 35 + taille du groupe 25 + CAC 40 ou S&P 500 15 + secteur 10 + multinational 15 ; pays non couvert moins 20 ;
//                  email personnel = fit plafonné à 40.
//   INTENT (100) : source 50 + fraîcheur 25 + comité d'achat 15 + engagement 10.
//   Cases (seuil 60) : P1 fit et intent ; P2 fit seul ; P3 intent seul ; P4 aucun, ou doublon.
// Les points des postes, des secteurs et des sources viennent de la table scoring_rules (lue par le workflow).
// Les autres paliers sont ici. Gemini ne compte aucun point : il classe le poste, le secteur et la source dans les listes de scoring_rules.
// Si tu changes un palier, change-le aussi dans le README et dans scoring-leads.test.js.

const SEUIL = 60;
const PLAFOND_EMAIL_PERSONNEL = 40;
const PAYS_COUVERTS = ['FR', 'GB', 'DE', 'ES', 'IT', 'PT', 'BE', 'NL', 'CH', 'IE', 'US', 'CA'];
const DOMAINES_PERSONNELS = ['gmail.com', 'yahoo.fr', 'yahoo.com', 'hotmail.com', 'hotmail.fr', 'outlook.com', 'outlook.fr',
  'icloud.com', 'orange.fr', 'free.fr', 'laposte.net', 'live.fr', 'live.com', 'wanadoo.fr', 'sfr.fr', 'protonmail.com', 'aol.com', 'gmx.fr'];
const CASES = {
  P1: 'À appeler cette semaine',
  P2: 'À nurturer',
  P3: 'Piège : ne pas courir après',
  P4: 'Ne pas contacter',
};

const minuscule = (v) => String(v ?? '').trim().toLowerCase();
const nombre = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

function pointsTaille(employes) {
  if (employes === null || employes === undefined || employes === '') return 0;
  const n = Number(employes);
  if (n >= 150000) return 25;
  if (n >= 75000) return 20;
  if (n >= 30000) return 12;
  return 4;
}

function pointsFraicheur(heures) {
  if (heures < 24) return 25;
  if (heures < 72) return 15;
  if (heures < 168) return 8;
  return 0;
}

function emailValide(email) {
  return /^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/i.test(String(email ?? ''));
}

function emailPersonnel(email) {
  return emailValide(email) && DOMAINES_PERSONNELS.includes(minuscule(String(email).split('@')[1]));
}

// Le barème de scoring_rules, rangé par catégorie : { job_title: { 'head of people': { points, label } }, source: {…}, industry: {…} }
function rangerBareme(lignes) {
  const bareme = { job_title: {}, source: {}, industry: {} };
  for (const l of lignes) {
    if (bareme[l.category]) bareme[l.category][minuscule(l.value)] = { points: Number(l.points), label: l.label ?? '' };
  }
  return bareme;
}

// Le contexte d'un lead, calculé sur tous les leads : collègues de la même entreprise, pays du groupe, doublon.
function contexteDuLead(lead, tousLesLeads) {
  const entreprise = minuscule(lead.company_name);
  const memeEntreprise = tousLesLeads.filter((o) => entreprise && minuscule(o.company_name) === entreprise);
  // Un lead marqué « doublon » dans data_issues (au tri) est toujours le doublon ; sinon, le plus ancien est l'original.
  const marque = (l) => minuscule(l.data_issues).startsWith('doublon');
  const memeContact = (a, b) => (a.phone && b.phone === a.phone) || (a.email && minuscule(b.email) === minuscule(a.email));
  const estDoublonDe = (l) => memeEntreprise
    .filter((o) => Number(o.lead_id) !== Number(l.lead_id) && !marque(o) && memeContact(l, o)
      && (marque(l) || Number(o.lead_id) < Number(l.lead_id)))
    .sort((a, b) => Number(a.lead_id) - Number(b.lead_id))[0] ?? null;
  const original = estDoublonDe(lead);
  const nonDoublons = memeEntreprise.filter((o) => !marque(o) && !estDoublonDe(o));
  const collegues = nonDoublons.filter((o) => Number(o.lead_id) !== Number(lead.lead_id)
    && o.status !== 'perdu'
    && !(original && Number(o.lead_id) === Number(original.lead_id))
    && !(lead.phone && o.phone === lead.phone));
  const pays = new Set(nonDoublons.map((o) => o.subsidiary_country || o.country).filter(Boolean));
  const region = lead.subsidiary_country || lead.country;
  if (region) pays.add(region);
  return {
    est_doublon: Boolean(original) || marque(lead),
    doublon_de: original ? Number(original.lead_id) : null,
    doublon_nom: original ? `${original.first_name ?? ''} ${original.last_name ?? ''}`.trim() : null,
    collegues: collegues.map((o) => `${o.first_name ?? ''} ${o.last_name ?? ''}`.trim() + (o.job_title ? ` (${o.job_title})` : '')),
    pays_du_groupe: [...pays].sort(),
  };
}

// Quels leads scorer : ceux sans note, plus leurs collègues (le comité d'achat a changé) ; ou tous (passage quotidien).
function leadsAScorer(tousLesLeads, tout) {
  if (tout) return tousLesLeads;
  const aScorer = tousLesLeads.filter((l) => l.lead_score === null || l.lead_score === undefined);
  const entreprises = new Set(aScorer.map((l) => minuscule(l.company_name)).filter(Boolean));
  return tousLesLeads.filter((l) => aScorer.includes(l) || entreprises.has(minuscule(l.company_name)));
}

// La requête envoyée à Gemini : il classe, il ne compte pas. Sortie structurée avec des listes fermées.
function requeteGemini(lead, bareme) {
  const postes = Object.keys(bareme.job_title);
  const secteurs = Object.keys(bareme.industry);
  const sources = Object.keys(bareme.source);
  const consigne = [
    'Tu qualifies un lead pour Naboo, plateforme qui organise les séminaires et événements des grands groupes.',
    'Tu ne calcules aucun score. Tu classes seulement ce lead dans les listes fournies.',
    '1. poste_reference : le poste de la liste qui correspond le mieux au rôle réel de la personne dans l\'organisation des séminaires (même sens, même niveau, quelle que soit la langue). « aucun » si aucun poste ne correspond ou si le poste est inconnu.',
    '2. secteur : le secteur de l\'entreprise, d\'après son nom et ce que tu sais d\'elle. « inconnu » si tu n\'es pas sûr.',
    '3. source_reference : la source de la liste qui correspond à la source indiquée. « inconnue » si elle est vide ou ne correspond à rien.',
    '4. email_personnel : vrai si l\'email est une adresse personnelle (messagerie grand public) et non celle de l\'entreprise.',
    '5. analyse : une phrase en français, factuelle, sur ce qui rend ce lead intéressant ou non pour un contrat multinational. N\'invente aucun chiffre.',
  ].join('\n');
  const fiche = {
    poste: lead.job_title ?? null,
    entreprise: lead.company_name ?? null,
    email: lead.email ?? null,
    source: lead.source ?? null,
    pays_du_siege: lead.country ?? null,
    pays_de_la_filiale: lead.subsidiary_country ?? null,
    effectif: lead.employees ?? null,
    indice: lead.stock_index ?? null,
  };
  return {
    systemInstruction: { parts: [{ text: consigne }] },
    contents: [{ role: 'user', parts: [{ text: 'Lead à classer :\n' + JSON.stringify(fiche, null, 2) }] }],
    generationConfig: {
      temperature: 0,
      responseMimeType: 'application/json',
      responseSchema: {
        type: 'OBJECT',
        properties: {
          poste_reference: { type: 'STRING', enum: [...postes, 'aucun'] },
          secteur: { type: 'STRING', enum: [...secteurs, 'inconnu'] },
          source_reference: { type: 'STRING', enum: [...sources, 'inconnue'] },
          email_personnel: { type: 'BOOLEAN' },
          analyse: { type: 'STRING' },
        },
        required: ['poste_reference', 'secteur', 'source_reference', 'email_personnel', 'analyse'],
        propertyOrdering: ['poste_reference', 'secteur', 'source_reference', 'email_personnel', 'analyse'],
      },
    },
  };
}

// Lit la réponse de Gemini ; renvoie null si elle est absente ou illisible (le score est alors calculé sans elle).
function lireReponseGemini(reponse) {
  try {
    const texte = reponse?.candidates?.[0]?.content?.parts?.[0]?.text;
    return texte ? JSON.parse(texte) : null;
  } catch {
    return null;
  }
}

// Le calcul : renvoie ce que le workflow écrit dans leads (lead_score, priority, score_reason).
function calculerScore(lead, contexte, classification, bareme, maintenant = new Date()) {
  const c = classification ?? {};
  const detailFit = [];
  const detailIntent = [];
  let fit = 0;
  let intent = 0;

  // Poste (35) : correspondance exacte dans scoring_rules, sinon le poste de référence choisi par Gemini
  const posteExact = bareme.job_title[minuscule(lead.job_title)];
  const posteGemini = bareme.job_title[minuscule(c.poste_reference)];
  const poste = posteExact ?? posteGemini ?? null;
  const ptsPoste = poste ? poste.points : 0;
  fit += ptsPoste;
  detailFit.push(`poste ${lead.job_title ?? 'inconnu'}${!posteExact && posteGemini ? ` (classé « ${c.poste_reference} »)` : ''} +${ptsPoste}`);

  // Taille du groupe (25)
  const ptsTaille = pointsTaille(lead.employees);
  fit += ptsTaille;
  detailFit.push(`taille ${lead.employees ? nombre(lead.employees) + ' salariés' : 'inconnue'} +${ptsTaille}`);

  // CAC 40 ou S&P 500 (15)
  if (['CAC 40', 'S&P 500'].includes(lead.stock_index)) {
    fit += 15;
    detailFit.push(`${lead.stock_index} +15`);
  }

  // Secteur (10) : classé par Gemini parmi les secteurs de scoring_rules
  const secteur = bareme.industry[minuscule(c.secteur)] ?? null;
  const ptsSecteur = secteur ? secteur.points : 0;
  fit += ptsSecteur;
  detailFit.push(`secteur ${secteur ? c.secteur : 'inconnu'} +${ptsSecteur}`);

  // Multinational (15) : contact en filiale 10, groupe vu dans plusieurs pays 5
  let ptsMulti = lead.subsidiary_country ? 10 : 0;
  if (contexte.pays_du_groupe.length > 1) ptsMulti += 5;
  fit += ptsMulti;
  if (ptsMulti > 0) {
    const morceaux = [];
    if (lead.subsidiary_country) morceaux.push(`filiale ${lead.subsidiary_country}`);
    if (contexte.pays_du_groupe.length > 1) morceaux.push(`groupe vu en ${contexte.pays_du_groupe.join(', ')}`);
    detailFit.push(`multinational (${morceaux.join(', ')}) +${ptsMulti}`);
  }

  // Pays non couvert (moins 20)
  const region = lead.subsidiary_country || lead.country;
  if (region && !PAYS_COUVERTS.includes(String(region).toUpperCase())) {
    fit -= 20;
    detailFit.push(`pays ${region} non couvert -20`);
  }

  fit = Math.max(0, Math.min(fit, 100));

  // Email personnel : fit plafonné à 40
  const personnel = emailPersonnel(lead.email) || c.email_personnel === true;
  if (personnel && fit > PLAFOND_EMAIL_PERSONNEL) {
    detailFit.push(`email personnel : plafonné à ${PLAFOND_EMAIL_PERSONNEL} (au lieu de ${fit})`);
    fit = PLAFOND_EMAIL_PERSONNEL;
  }

  // Source (50) : correspondance exacte dans scoring_rules, sinon la source de référence choisie par Gemini
  const sourceExacte = bareme.source[minuscule(lead.source)];
  const sourceGemini = bareme.source[minuscule(c.source_reference)];
  const source = sourceExacte ?? sourceGemini ?? null;
  const ptsSource = source ? source.points : 0;
  intent += ptsSource;
  detailIntent.push(`source ${lead.source || 'manquante'} +${ptsSource}`);

  // Fraîcheur (25)
  const heures = (new Date(maintenant).getTime() - new Date(lead.created_at).getTime()) / 3600000;
  const ptsFraicheur = pointsFraicheur(heures);
  const jours = Math.floor(heures / 24);
  intent += ptsFraicheur;
  detailIntent.push(`reçu ${jours <= 0 ? 'aujourd\'hui' : jours === 1 ? 'hier' : `il y a ${jours} jours`} +${ptsFraicheur}`);

  // Comité d'achat (15) : une autre personne 10, deux ou plus 15
  const nbCollegues = contexte.collegues.length;
  const ptsComite = nbCollegues >= 2 ? 15 : nbCollegues === 1 ? 10 : 0;
  intent += ptsComite;
  if (ptsComite > 0) detailIntent.push(`comité d'achat (${contexte.collegues.join(', ')}) +${ptsComite}`);

  // Engagement (10) : contacté 5, qualifié 10
  const ptsEngagement = lead.status === 'qualifié' ? 10 : lead.status === 'contacté' ? 5 : 0;
  intent += ptsEngagement;
  if (ptsEngagement > 0) detailIntent.push(`${lead.status} +${ptsEngagement}`);

  intent = Math.max(0, Math.min(intent, 100));

  // Case
  let priority;
  if (contexte.est_doublon) priority = 'P4';
  else if (fit >= SEUIL && intent >= SEUIL) priority = 'P1';
  else if (fit >= SEUIL) priority = 'P2';
  else if (intent >= SEUIL) priority = 'P3';
  else priority = 'P4';

  const leadScore = Math.round((fit + intent) / 2);

  let raison;
  if (contexte.est_doublon) {
    raison = `${priority}, ${CASES[priority].toLowerCase()} : doublon`
      + (contexte.doublon_de ? ` du lead ${contexte.doublon_de}${contexte.doublon_nom ? ` (${contexte.doublon_nom})` : ''}, même entreprise et même téléphone ou email` : ' signalé au tri')
      + '. Traiter la fiche d\'origine.';
  } else {
    raison = `${priority}, ${CASES[priority].toLowerCase()}. Fit ${fit}/100 : ${detailFit.join(' ; ')}. Intent ${intent}/100 : ${detailIntent.join(' ; ')}.`;
    if (priority === 'P3' && personnel) raison += ' Identité à vérifier : demander une adresse professionnelle.';
    if (c.analyse) raison += ` Analyse : ${String(c.analyse).trim().slice(0, 240)}`;
    if (!classification) raison += ' (Classement Gemini indisponible : poste, secteur et source comptés sur correspondance exacte seulement.)';
  }

  return { lead_id: Number(lead.lead_id), lead_score: leadScore, priority, score_reason: raison };
}

if (typeof module !== 'undefined') {
  module.exports = {
    SEUIL, PLAFOND_EMAIL_PERSONNEL, PAYS_COUVERTS, DOMAINES_PERSONNELS, CASES,
    pointsTaille, pointsFraicheur, emailValide, emailPersonnel, rangerBareme, contexteDuLead, leadsAScorer,
    requeteGemini, lireReponseGemini, calculerScore,
  };
}
