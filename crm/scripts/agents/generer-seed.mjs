// Génère les migrations de seed du studio des agents à partir des fichiers sources, pour qu'il n'y ait qu'une source :
//   - les 4 agents (fiche d'une page et KPIs, copiés de livrables/agents/fiches-une-page.md et des fiches complètes) ;
//   - la version 1 de l'agent 1 : CONFIG_PAR_DEFAUT de livrables/n8n/agent-activation/activation-contrats.js ;
//   - les 10 cas de l'agent 1 : livrables/n8n/agent-activation/cas-de-test.json ;
//   - la version 1 et les 10 cas de l'agent 4 : livrables/n8n/agent-compte-rendu/ (fichier séparé, s'il existe).
// Lancer depuis crm/ : node scripts/agents/generer-seed.mjs   (option --verifier : échoue si les fichiers ne sont pas à jour)

import { createRequire } from 'node:module';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const ICI = dirname(fileURLToPath(import.meta.url));
export const RACINE = join(ICI, '..', '..', '..');
const MIGRATIONS = join(RACINE, 'crm', 'supabase', 'migrations');
export const FICHIER_SEED_AGENTS = join(MIGRATIONS, '20261209140300_seed_agents.sql');
export const FICHIER_SEED_COMPTE_RENDU = join(MIGRATIONS, '20261209150000_seed_agent_compte_rendu.sql');
export const DOSSIER_ACTIVATION = join(RACINE, 'livrables', 'n8n', 'agent-activation');
export const DOSSIER_COMPTE_RENDU = join(RACINE, 'livrables', 'n8n', 'agent-compte-rendu');
export const OWNER = 'mduprat@eugeniaschool.com';
const NOTE_V1 = 'Version initiale, reprise des fiches du 9 décembre';

const lit = (v) => (v === null || v === undefined ? 'null' : `'${String(v).replace(/'/g, "''")}'`);
const json = (v) => `${lit(JSON.stringify(v))}::jsonb`;
const tableau = (liste) => `array[${liste.map(lit).join(', ')}]::text[]`;

// La fiche d'une page de chaque agent (livrables/agents/fiches-une-page.md), et ses trois KPIs (fiches complètes, partie 2).
export const AGENTS = [
  {
    slug: 'activation-des-contrats', nom: 'Activation des contrats', nom_journal: 'activation des contrats', famille: 'business', owner_email: OWNER,
    probleme: 'Naboo signe des contrats multinationaux, mais les filiales ne réservent pas. Sur 100 euros de budget signé, environ 35 seulement deviennent des réservations. En moyenne, 2 des 5 pays couverts sont actifs, et 4 contrats sur 10 n\'ont aucun événement 90 jours après la signature.',
    metrique: 'On crée un agent qui trouve, chaque semaine, ce qui bloque dans chaque groupe sous contrat (aucun premier événement, un pays couvert inactif, une équipe qui ne réserve plus), puis propose au KAM une action et un email prêts à partir. Il améliore le taux de capture des budgets signés (de 35 % vers 40 %), donc la LTV de chaque compte sous contrat. La qualité se mesure à la part des propositions acceptées par le KAM (cible : au moins 70 %).',
    donnees_crm: 'deals (contrats gagnés : montant annuel, pays couverts, date de signature), companies (groupe et filiales, KAM), events (réservations et chiffre d\'affaires par pays), contacts (décideurs par pays, emails), agent_actions (relances déjà faites).',
    donnees_externes: 'Gemini (choisir l\'action, rédiger l\'email), Slack (validation du KAM), Gmail (envoi). Aucune donnée externe sur les clients.',
    preuve_3_4_mois: 'Dans 3 à 4 mois : la capture des groupes traités par l\'agent dépasse de 5 points celle des groupes témoins, tirés au hasard. Ce qu\'on aura généré : chaque point de capture vaut environ 520 000 euros de chiffre d\'affaires par an. Cinq points sur les 120 groupes, c\'est environ 2,6 millions d\'euros par an. Avant le lancement : au moins 9 sur 10 aux cas de test.',
    beneficiaires: [
      'Les KAM : ils savent chaque semaine quel groupe relancer, et reçoivent un email prêt.',
      'Le CEO : il voit la part des budgets signés qui devient du chiffre d\'affaires.',
      'La finance : le chiffre d\'affaires devient plus prévisible.',
    ],
    ou_on_le_voit: 'Studio des agents (/agents/activation-des-contrats), vue v_kpi_activation_des_contrats ; page « Impact des agents », onglet « Activation des contrats », quand les données de démonstration seront chargées.',
    kpis: [
      { role: 'résultat', nom: 'LTV par compte sous contrat', formule: 'chiffre d\'affaires des 12 derniers mois du groupe × 3 ans', depart: 'environ 454 000 euros (calcul)', cible: 'environ 519 000 euros', vue: 'v_kpi_activation_des_contrats', colonne: 'ltv_moyenne_3_ans', unite: 'euros' },
      { role: 'levier', nom: 'Taux de capture des budgets', formule: 'chiffre d\'affaires des 12 derniers mois ÷ chiffre d\'affaires annuel prévu par les contrats gagnés', depart: 'environ 35 %', cible: '+ 5 points en 3 à 4 mois', vue: 'v_kpi_activation_des_contrats', colonne: 'taux_capture_pct', unite: 'pourcentage' },
      { role: 'qualité', nom: 'Actions acceptées par le KAM', formule: 'propositions validées (telles quelles ou modifiées) ÷ propositions tranchées', depart: '—', cible: 'au moins 70 %', vue: 'v_kpi_activation_des_contrats', colonne: 'actions_acceptees_pct_30j', unite: 'pourcentage' },
    ],
  },
  {
    slug: 'conquete-internationale', nom: 'Conquête internationale', nom_journal: 'conquête internationale', famille: 'business', owner_email: null,
    probleme: 'Signer un nouveau client coûte trop cher. Les commerciaux prospectent à la main, sans signal d\'achat. Et 3 demandes entrantes sur 10 attendent plus de 48 heures, alors qu\'une demande traitée vite convertit 3 fois mieux (15 % contre 5 %, exemple du cours).',
    metrique: 'On crée un agent qui surveille chaque jour les 405 groupes du CAC 40 et du S&P 500 qui ne sont pas clients, repère un signal d\'achat sourcé, crée le lead et prépare l\'approche ; et qui répond en moins d\'une heure aux leads entrants chauds, et prévient le commercial. Il améliore le CAC par pays (de 2 000 euros aux États-Unis vers 1 600 euros), grâce à la conversion lead → rendez-vous. La qualité se mesure à la part de ses leads notés P1 ou P2 (cible : au moins 60 %).',
    donnees_crm: 'leads (source, note, priorité, statut, date de première réponse), companies (cibles et statut), deals (nouveaux clients gagnés), couts_acquisition (coûts par pays et par mois), activities (appels et rendez-vous), scoring_rules (barème).',
    donnees_externes: 'Actualités publiques des groupes (recherche Google intégrée à Gemini : nominations, ouvertures de bureaux, levées, appels d\'offres), Gemini (classer et rédiger), Slack, Gmail. Clay en option, pour trouver un contact professionnel.',
    preuve_3_4_mois: 'Dans 3 à 4 mois : le CAC moyen baisse de 15 à 25 % ; la conversion des leads traités par l\'agent est 1,5 fois celle d\'avant ; 95 % des leads entrants P1 reçoivent une réponse en moins d\'une heure. Ce qu\'on aura généré : la fuite des demandes traitées trop tard est bouchée, environ 306 000 euros de chiffre d\'affaires par an (exemple du cours) ; chaque groupe gagné par la veille vaut environ 378 000 euros par an (hypothèse du pari). Avant le lancement : au moins 9 sur 10 aux cas de test.',
    beneficiaires: [
      'Les sales (SDR et KAM) : ils reçoivent des cibles chaudes et des leads entrants déjà notés, avec la phrase d\'accroche.',
      'Le marketing : il voit quelles sources et quels signaux amènent des rendez-vous.',
      'Le CEO : il suit le coût d\'acquisition par pays, et décide où investir.',
    ],
    ou_on_le_voit: 'Page « Impact des agents », onglet « Conquête internationale » (vues v_kpi_conquete_mensuel, v_kpi_conquete_synthese et v_ltv_cac), à construire.',
    kpis: [
      { role: 'résultat', nom: 'CAC par pays', formule: 'coûts commerciaux et marketing du pays sur 12 mois ÷ nouveaux groupes clients du pays sur 12 mois', depart: 'hypothèse : 2 000 euros aux États-Unis', cible: 'en baisse ; LTV ÷ CAC au-dessus de 3', vue: null, colonne: null, unite: 'euros' },
      { role: 'levier', nom: 'Conversion lead → rendez-vous', formule: 'leads passés en « qualifié » ou « converti » ÷ leads traités par l\'agent', depart: 'à mesurer', cible: '+ 30 % par rapport aux leads non traités', vue: null, colonne: null, unite: 'pourcentage' },
      { role: 'qualité', nom: 'Leads créés notés P1 ou P2', formule: 'leads créés par l\'agent et notés P1 ou P2 ÷ leads créés et notés', depart: '—', cible: 'au moins 60 %', vue: null, colonne: null, unite: 'pourcentage' },
    ],
  },
  {
    slug: 'reclamations', nom: 'Réclamations 24 heures sur 24', nom_journal: 'réclamations', famille: 'support', owner_email: null,
    probleme: 'Quand un client se plaint pendant un événement, la nuit ou le week-end, personne ne répond avant le lendemain matin (environ 7 heures la nuit, données d\'exemple). L\'événement se dégrade, et la réservation de l\'année suivante est en jeu.',
    metrique: 'On crée un agent qui répond à chaque réclamation, classe sa gravité, réveille l\'astreinte si c\'est urgent, et ne promet jamais d\'argent sans un humain. Il améliore le délai de première réponse (vers moins de 15 minutes, 24 heures sur 24), donc la satisfaction après résolution (cible : au moins 8 sur 10). La qualité se mesure à la part des urgences escaladées à temps (cible : 100 %).',
    donnees_crm: 'support_tickets (réclamations, délais, gravité, satisfaction), events (événement en cours ou à venir du client), companies et contacts (qui est le client, qui est son KAM).',
    donnees_externes: 'La boîte email de support et le formulaire, Gemini (comprendre et répondre), Slack et SMS (astreinte), le planning d\'astreinte des opérations.',
    preuve_3_4_mois: 'Dans 3 mois : 100 % des réclamations ont une réponse en moins de 15 minutes, les urgences sont toutes escaladées, et la satisfaction est au moins à 8 sur 10. Ce qu\'on aura généré : des renouvellements protégés. Un grand compte représente 150 000 euros à 1,5 million d\'euros de chiffre d\'affaires par an. Tolérance zéro : aucune promesse d\'argent sans validation.',
    beneficiaires: [
      'Les opérations (event managers d\'astreinte) : ils ne sont réveillés que pour une vraie urgence, avec le contexte.',
      'Les clients : ils ont une réponse en moins de 15 minutes, même à 2 heures du matin.',
      'Les KAM : ils sont prévenus des relances et des demandes d\'argent.',
      'Le CEO : la relation client protège le renouvellement.',
    ],
    ou_on_le_voit: 'Page « Support » du front.',
    kpis: [
      { role: 'résultat', nom: 'Satisfaction après résolution', formule: 'moyenne de csat sur 30 jours', depart: 'à mesurer', cible: 'au moins 8 sur 10', vue: null, colonne: null, unite: 'note' },
      { role: 'levier', nom: 'Délai de première réponse', formule: 'délai médian entre la réception et la première réponse', depart: 'environ 7 heures la nuit (données d\'exemple)', cible: 'moins de 15 minutes pour 100 % des réclamations', vue: null, colonne: null, unite: 'minutes' },
      { role: 'qualité', nom: 'Urgences bien escaladées', formule: 'urgences escaladées à l\'astreinte en moins de 15 minutes ÷ urgences', depart: '—', cible: '100 %', vue: null, colonne: null, unite: 'pourcentage' },
    ],
  },
  {
    slug: 'compte-rendu', nom: 'Compte rendu et mise à jour du CRM', nom_journal: 'compte rendu', famille: 'support', owner_email: OWNER,
    probleme: 'Après un rendez-vous, le commercial ne met pas le CRM à jour et oublie de relancer : c\'est le « problème humain » cité par l\'intervenant. Des deals meurent en silence : 20 % des deals ouverts n\'ont aucune activité depuis 45 jours (données d\'exemple).',
    metrique: 'On crée un agent qui transforme les notes ou la transcription d\'un rendez-vous en compte rendu dans le CRM, avec une prochaine action datée et un email de suivi prêt. Chaque matin, il rappelle les deals qui dorment. Il améliore la part des deals sans activité depuis 45 jours (de 20 % vers moins de 5 %), grâce à la part des rendez-vous avec une prochaine action datée (cible : au moins 90 %). La qualité se mesure à la part des comptes rendus validés sans correction (cible : au moins 70 %).',
    donnees_crm: 'activities (comptes rendus, prochaines actions), deals (étape, montant, probabilité), contacts, companies, agent_actions (validations).',
    donnees_externes: 'Les notes du commercial (commande Slack ou formulaire), les transcriptions de réunion (Drive, en option), Gemini (extraire et rédiger), Slack (validation), Gmail (brouillon de suivi).',
    preuve_3_4_mois: 'Dans 3 mois : moins de 5 % de deals ouverts sans activité depuis 45 jours, et au moins 90 % des rendez-vous avec une prochaine action datée. Ce qu\'on aura généré : la valeur pondérée des deals dormants remise en mouvement. Elle se mesure dans le CRM (vue v_kpi_compte_rendu, colonne valeur_ponderee_dormante).',
    beneficiaires: [
      'Les sales : le compte rendu, la prochaine action et l\'email de suivi sont écrits pour eux.',
      'Le head of sales : son pipeline devient fiable.',
      'Le CEO : la prévision de signature est juste.',
      'Les agents 1 et 2 : ils travaillent sur des données à jour.',
    ],
    ou_on_le_voit: 'Studio des agents (/agents/compte-rendu), vue v_kpi_compte_rendu ; page « Pipeline » du front, bloc « Deals qui dorment ».',
    kpis: [
      { role: 'résultat', nom: 'Deals sans activité depuis 45 jours', formule: 'deals ouverts sans activité depuis 45 jours ÷ deals ouverts', depart: '20 % (données d\'exemple)', cible: 'moins de 5 %', vue: 'v_kpi_compte_rendu', colonne: 'deals_dormants_pct', unite: 'pourcentage' },
      { role: 'levier', nom: 'Rendez-vous avec une prochaine action datée', formule: 'activités « réunion », « démo » ou « appel » des 30 derniers jours avec next_action_at ÷ ces activités', depart: 'à mesurer', cible: 'au moins 90 %', vue: 'v_kpi_compte_rendu', colonne: 'rdv_avec_prochaine_action_pct_30j', unite: 'pourcentage' },
      { role: 'qualité', nom: 'Comptes rendus validés sans correction', formule: 'propositions « validée » ÷ propositions tranchées', depart: '—', cible: 'au moins 70 %', vue: 'v_kpi_compte_rendu', colonne: 'valides_sans_correction_pct_30j', unite: 'pourcentage' },
    ],
  },
];

export const CRITIQUES = { 'activation-des-contrats': [3, 7, 10], 'compte-rendu': [4, 9, 10] };

export function chargerActivation() {
  const A = require(join(DOSSIER_ACTIVATION, 'activation-contrats.js'));
  const cas = JSON.parse(readFileSync(join(DOSSIER_ACTIVATION, 'cas-de-test.json'), 'utf8')).cas;
  return { A, cas };
}

export function chargerCompteRendu() {
  const fichier = join(DOSSIER_COMPTE_RENDU, 'compte-rendu.js');
  if (!existsSync(fichier)) return null;
  const C = require(fichier);
  const cas = JSON.parse(readFileSync(join(DOSSIER_COMPTE_RENDU, 'cas-de-test.json'), 'utf8')).cas;
  return { C, cas };
}

function insertVersion(slug, config) {
  return `insert into agent_versions (agent_slug, numero, statut, config, note, cree_par)\nvalues (${lit(slug)}, 1, 'brouillon', ${json(config)}, ${lit(NOTE_V1)}, ${lit(OWNER)});\n`;
}

function insertCas(slug, cas, entree) {
  const lignes = cas.map((c) => `  (${lit(slug)}, ${c.cas}, ${lit(c.situation)}, ${json(entree(c))}, ${json(c.attendu)}, ${CRITIQUES[slug].includes(c.cas)})`);
  return `insert into agent_test_cases (agent_slug, numero, situation, entree, attendu, critique) values\n${lignes.join(',\n')};\n`;
}

export function sqlSeedAgents() {
  const { A, cas } = chargerActivation();
  const agents = AGENTS.map((a) => `  (${[lit(a.slug), lit(a.nom), lit(a.nom_journal), lit(a.famille), "'brouillon'", lit(a.owner_email),
    lit(a.probleme), lit(a.metrique), lit(a.donnees_crm), lit(a.donnees_externes), lit(a.preuve_3_4_mois),
    tableau(a.beneficiaires), lit(a.ou_on_le_voit), json(a.kpis)].join(', ')})`);
  return [
    '-- Studio des agents : seed. FICHIER GÉNÉRÉ par crm/scripts/agents/generer-seed.mjs : ne pas modifier à la main.',
    '-- Les 4 agents (fiche d\'une page et KPIs), la version 1 de l\'agent 1 en brouillon (copie exacte de CONFIG_PAR_DEFAUT',
    '-- de livrables/n8n/agent-activation/activation-contrats.js) et ses 10 cas de test (cas-de-test.json). Critiques : 3, 7 et 10.',
    '-- La version 1 n\'est pas publiée ici : elle le sera depuis le studio, après un passage des tests.',
    '',
    'insert into agents (slug, nom, nom_journal, famille, statut, owner_email, probleme, metrique, donnees_crm, donnees_externes, preuve_3_4_mois, beneficiaires, ou_on_le_voit, kpis) values',
    agents.join(',\n') + ';',
    '',
    insertVersion('activation-des-contrats', A.CONFIG_PAR_DEFAUT),
    insertCas('activation-des-contrats', cas, (c) => ({ maintenant: c.maintenant, ligne: c.ligne })),
  ].join('\n');
}

export function sqlSeedCompteRendu() {
  const cr = chargerCompteRendu();
  if (!cr) return null;
  return [
    '-- Studio des agents : seed de l\'agent 4. FICHIER GÉNÉRÉ par crm/scripts/agents/generer-seed.mjs : ne pas modifier à la main.',
    '-- La version 1 en brouillon (copie exacte de CONFIG_PAR_DEFAUT de livrables/n8n/agent-compte-rendu/compte-rendu.js :',
    '-- prompt système et schéma de la partie 5 de livrables/agents/agent-4-compte-rendu.md) et ses 10 cas de test. Critiques : 4, 9 et 10.',
    '',
    insertVersion('compte-rendu', cr.C.CONFIG_PAR_DEFAUT),
    insertCas('compte-rendu', cr.cas, (c) => c.entree),
  ].join('\n');
}

// Ce que le front affiche en lecture seule, calculé par le vrai code des agents : schéma de sortie et exemple d'entrée (cas 1).
export const FICHIER_GENERE_FRONT = join(RACINE, 'crm', 'src', 'lib', 'agents', 'genere.json');
export function jsonFront() {
  const { A, cas } = chargerActivation();
  const c1 = cas.find((c) => c.cas === 1);
  const fiche = A.calculerFiche(c1.ligne, new Date(c1.maintenant + 'T12:00:00Z'));
  const sortie = {
    _: 'FICHIER GÉNÉRÉ par crm/scripts/agents/generer-seed.mjs depuis le code des agents : ne pas modifier à la main.',
    'activation-des-contrats': {
      schema: A.SCHEMA_SORTIE,
      exemple: { titre: 'La fiche du groupe du cas 1, calculée par calculerFiche()', donnees: fiche, message: A.requeteGemini(fiche).contents[0].parts[0].text },
    },
  };
  const cr = chargerCompteRendu();
  if (cr) {
    const e1 = cr.cas.find((c) => c.cas === 1);
    const entree = cr.C.entreeDuCas(e1);
    sortie['compte-rendu'] = {
      schema: cr.C.SCHEMA_SORTIE,
      exemple: { titre: 'L\'entrée préparée du cas 1, par preparerEntree()', donnees: entree, message: cr.C.requeteGemini(entree).contents[0].parts[0].text },
    };
  }
  return JSON.stringify(sortie, null, 2) + '\n';
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const verifier = process.argv.includes('--verifier');
  const fichiers = [[FICHIER_SEED_AGENTS, sqlSeedAgents()], [FICHIER_SEED_COMPTE_RENDU, sqlSeedCompteRendu()], [FICHIER_GENERE_FRONT, jsonFront()]];
  let ecart = false;
  for (const [fichier, sql] of fichiers) {
    if (sql === null) continue;
    if (verifier) {
      const actuel = existsSync(fichier) ? readFileSync(fichier, 'utf8').split(String.fromCharCode(13)).join('') : '';
      if (actuel !== sql) { console.error(`pas à jour : ${fichier}`); ecart = true; } else console.log(`à jour : ${fichier}`);
    } else {
      writeFileSync(fichier, sql);
      console.log(`écrit : ${fichier} (${sql.length} caractères)`);
    }
  }
  process.exit(ecart ? 1 : 0);
}
