// Génère les workflows n8n des agents à partir du code source des agents : il n'y a qu'une source.
// Le code des fichiers .js est recopié tel quel dans les nœuds Code. On ne modifie jamais le code dans n8n à la main :
// on modifie le .js, on relance ce script, on réimporte (ou on met à jour) le workflow.
//
//   node scripts/agents/construire-workflows.mjs            (depuis crm/)
//   → crm/n8n/agent-activation-des-contrats.json
//   → crm/n8n/agent-compte-rendu.json (quand livrables/n8n/agent-compte-rendu/ existe)
//
// Chaque workflow a deux entrées :
//   - « production » : déclencheur toutes les 15 minutes (agent 1) ou 5 minutes (agent 4), lecture de la version publiée
//     (v_config_publiee), nœud « Horloge » qui décide si un déclencheur de la config doit tourner maintenant, puis les nœuds de la fiche ;
//   - « test » : un webhook POST protégé par l'en-tête x-naboo-secret, appelé par le studio du CRM. Il lit (au besoin), calcule,
//     appelle Gemini avec la config reçue, vérifie et compare. Il n'envoie rien et n'écrit rien.
// Aucun secret dans les fichiers : les credentials sont référencés par leur nom et se créent dans n8n.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ICI = dirname(fileURLToPath(import.meta.url));
export const RACINE = join(ICI, '..', '..', '..');
export const SORTIE = join(RACINE, 'crm', 'n8n');
const ACTIVATION = join(RACINE, 'livrables', 'n8n', 'agent-activation');
const COMPTE_RENDU = join(RACINE, 'livrables', 'n8n', 'agent-compte-rendu');

// Les credentials attendus dans n8n, par leur nom (aucune valeur ici).
export const CREDENTIALS = {
  supabase: { supabaseApi: { id: 'a-configurer-supabase', name: 'Supabase Naboo (API)' } },
  gemini: { httpHeaderAuth: { id: 'a-configurer-gemini', name: 'Gemini (Header Auth)' } },
  slack: { slackApi: { id: 'a-configurer-slack', name: 'Slack Naboo' } },
  gmail: { gmailOAuth2: { id: 'a-configurer-gmail', name: 'Gmail Naboo' } },
  secret: { httpHeaderAuth: { id: 'a-configurer-secret', name: 'Secret du studio (Header Auth)' } },
};
export const CANAL_SLACK = '#agents-naboo';
const GEMINI_URL = '=https://generativelanguage.googleapis.com/v1beta/models/{{ $json.modele }}:generateContent';

const lire = (f) => readFileSync(f, 'utf8').replace(/\r\n/g, '\n');

// ─── Petit constructeur de workflow ──────────────────────────────────────────────────────────────────
function nouveauWorkflow(nom) {
  const nodes = [];
  const connections = {};
  const ids = new Set();
  const idDe = (texte) => {
    let h = 0;
    for (const c of texte) h = (Math.imul(31, h) + c.charCodeAt(0)) | 0;
    const base = (h >>> 0).toString(16).padStart(8, '0');
    let id = `${base.slice(0, 8)}-${nom.length.toString(16).padStart(4, '0')}-4${base.slice(1, 4)}-8${base.slice(4, 7)}-${base}${base.slice(0, 4)}`;
    while (ids.has(id)) id = id.slice(0, -1) + 'a';
    ids.add(id);
    return id;
  };
  const noeud = (name, type, typeVersion, position, parameters, extra = {}) => {
    nodes.push({ parameters, id: idDe(nom + name), name, type, typeVersion, position, ...extra });
    return name;
  };
  const lier = (de, vers, sortie = 0) => {
    const m = (connections[de] ??= { main: [] }).main;
    while (m.length <= sortie) m.push([]);
    m[sortie].push({ node: vers, type: 'main', index: 0 });
  };
  return { nodes, connections, noeud, lier };
}

const code = (w, name, position, source, modeChaqueItem = true) => w.noeud(name, 'n8n-nodes-base.code', 2, position,
  { mode: modeChaqueItem ? 'runOnceForEachItem' : 'runOnceForAllItems', jsCode: source });

// Nœuds Supabase (décision du groupe, livrables/n8n/noeuds-supabase.md) : une table ou une vue à la fois, aucun SQL dans n8n.
// Les lectures complexes sont des vues (livrables/supabase/13-vues-n8n.sql) ; les écritures sont en « auto-map », préparées par un nœud Code.
const filtre = (conditions) => (conditions.length
  ? { filterType: 'manual', matchType: 'allFilters', filters: { conditions: conditions.map(([keyName, keyValue, condition = 'eq']) => ({ keyName, condition, keyValue })) } }
  : {});
const supabaseLire = (w, name, position, table, conditions = [], { limite = null, extra = {} } = {}) => w.noeud(name, 'n8n-nodes-base.supabase', 1, position, {
  operation: 'getAll', tableId: table, returnAll: limite === null, ...(limite === null ? {} : { limit: limite }), ...filtre(conditions),
}, { credentials: CREDENTIALS.supabase, alwaysOutputData: true, ...extra });
const supabaseCreer = (w, name, position, table) => w.noeud(name, 'n8n-nodes-base.supabase', 1, position, {
  operation: 'create', tableId: table, dataToSend: 'autoMapInputData',
}, { credentials: CREDENTIALS.supabase });
const supabaseMaj = (w, name, position, table, cle, valeur) => w.noeud(name, 'n8n-nodes-base.supabase', 1, position, {
  operation: 'update', tableId: table, ...filtre([[cle, valeur]]), dataToSend: 'autoMapInputData',
}, { credentials: CREDENTIALS.supabase });

const si = (w, name, position, expression) => w.noeud(name, 'n8n-nodes-base.if', 2.2, position, {
  conditions: {
    options: { caseSensitive: true, leftValue: '', typeValidation: 'loose', version: 2 },
    conditions: [{ id: `${name}-cond`, leftValue: expression, rightValue: '', operator: { type: 'boolean', operation: 'true', singleValue: true } }],
    combinator: 'and',
  },
  options: {},
});

const appelGemini = (w, name, position) => w.noeud(name, 'n8n-nodes-base.httpRequest', 4.2, position, {
  method: 'POST',
  url: GEMINI_URL,
  authentication: 'genericCredentialType',
  genericAuthType: 'httpHeaderAuth',
  sendBody: true,
  specifyBody: 'json',
  jsonBody: '={{ JSON.stringify($json.requete_gemini) }}',
  options: { timeout: 90000 },  // 90 s : Gemini peut être lent en période de forte demande (10 décembre 2026)
}, { credentials: CREDENTIALS.gemini, retryOnFail: true, maxTries: 3, waitBetweenTries: 5000, onError: 'continueRegularOutput' });

const slackMessage = (w, name, position, texte) => w.noeud(name, 'n8n-nodes-base.slack', 2.3, position, {
  select: 'channel', channelId: { __rl: true, mode: 'name', value: CANAL_SLACK }, text: texte, otherOptions: {},
}, { credentials: CREDENTIALS.slack });

const slackAttendre = (w, name, position, message) => w.noeud(name, 'n8n-nodes-base.slack', 2.3, position, {
  operation: 'sendAndWait',
  select: 'channel',
  channelId: { __rl: true, mode: 'name', value: CANAL_SLACK },
  message,
  responseType: 'customForm',
  formFields: {
    values: [
      { fieldLabel: 'Décision', fieldType: 'dropdown', requiredField: true,
        fieldOptions: { values: [{ option: 'Valider' }, { option: 'Modifier' }, { option: 'Refuser' }] } },
      { fieldLabel: 'Texte corrigé', fieldType: 'textarea' },
      { fieldLabel: 'Raison du refus', fieldType: 'text' },
    ],
  },
  options: { limitWaitTime: { values: { limitType: 'afterTimeInterval', resumeAmount: 48, resumeUnit: 'hours' } } },
}, { credentials: CREDENTIALS.slack, webhookId: `${name.length}a1b2c3d-naboo-${name.replace(/[^a-z]/gi, '').slice(0, 12).toLowerCase()}` });

const webhookTest = (w, name, position, chemin) => w.noeud(name, 'n8n-nodes-base.webhook', 2, position, {
  httpMethod: 'POST', path: chemin, authentication: 'headerAuth', responseMode: 'responseNode', options: {},
}, { credentials: CREDENTIALS.secret, webhookId: `naboo-${chemin}` });

const repondre = (w, name, position) => w.noeud(name, 'n8n-nodes-base.respondToWebhook', 1.1, position, {
  respondWith: 'json', responseBody: '={{ JSON.stringify($json) }}', options: {},
});

const declencheur = (w, name, position, minutes) => w.noeud(name, 'n8n-nodes-base.scheduleTrigger', 1.2, position, {
  rule: { interval: [{ field: 'minutes', minutesInterval: minutes }] },
});

// Le nœud « Horloge » : décide, d'après la config publiée, quels déclencheurs tournent maintenant (fuseau Europe/Paris).
// Il s'arrête (aucun item) si l'agent n'est pas actif ou n'a pas de version publiée.
const HORLOGE = (slug, pasMinutes) => `
const ligne = $input.first()?.json ?? {};
if (ligne.statut_agent !== 'actif' || !ligne.version_id) return [];
const { config, avertissements } = appliquerConfig({ ...(ligne.config ?? {}), version_id: ligne.version_id });

const paris = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', weekday: 'long', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
  .formatToParts(new Date()).reduce((o, p) => ({ ...o, [p.type]: p.value }), {});
const jour = paris.weekday.toLowerCase();
const minutes = Number(paris.hour) * 60 + Number(paris.minute);
const dansLaFenetre = (heure) => { const [h, m] = heure.split(':').map(Number); const debut = h * 60 + m; return minutes >= debut && minutes < debut + ${pasMinutes}; };
const ouvre = !['samedi', 'dimanche'].includes(jour);

const modes = DECLENCHEURS_ACTIFS(config, { jour, minutes, dansLaFenetre, ouvre });
if (modes.length === 0) return [];
return modes.map((mode) => ({ json: { mode, config, version_id: ligne.version_id, avertissements_config: avertissements, agent_slug: '${slug}' } }));
`;

// ─── Agent 1 : activation des contrats ───────────────────────────────────────────────────────────────
export function workflowActivation() {
  const source = lire(join(ACTIVATION, 'activation-contrats.js'));
  const w = nouveauWorkflow('activation');
  const C = (texte) => `${source}\n\n// ─── Nœud ${texte} (généré par crm/scripts/agents/construire-workflows.mjs) ───\n`;

  // Note
  w.noeud('Note : lire avant de modifier', 'n8n-nodes-base.stickyNote', 1, [-400, -260], {
    content: '## Agent 1 : activation des contrats\nGénéré par `crm/scripts/agents/construire-workflows.mjs` depuis `livrables/n8n/agent-activation/activation-contrats.js`.\n**Ne modifie pas le code ici** : modifie le .js, relance le script, réimporte.\n\nEn haut : la production (lit la version publiée dans Supabase). En bas : l\'entrée « test » du studio, qui n\'envoie rien et n\'écrit rien.\n\nCredentials : Supabase Naboo (API), Gemini (Header Auth), Slack Naboo, Gmail Naboo, Secret du studio (Header Auth).',
    height: 300, width: 420,
  });

  // ── Production
  declencheur(w, 'Toutes les 15 minutes', [0, 0], 15);
  supabaseLire(w, 'Lire la version publiée', [220, 0], 'v_config_publiee', [['agent_slug', 'activation-des-contrats']], { limite: 1 });
  code(w, 'Horloge', [440, 0], C('« Horloge »') + `
// Les déclencheurs de la config : revue hebdomadaire (jour et heure), contrat gagné (intervalle), événement livré (chaque jour à 8 h).
function DECLENCHEURS_ACTIFS(c, t) {
  const modes = [];
  const d = c.declencheurs;
  if (d.revue_hebdomadaire.actif && t.jour === d.revue_hebdomadaire.jour && t.dansLaFenetre(d.revue_hebdomadaire.heure)) modes.push('revue');
  if (d.contrat_gagne.actif && t.minutes % d.contrat_gagne.intervalle_minutes < 15) modes.push('contrat_gagne');
  if (d.evenement_livre.actif && t.dansLaFenetre('08:00')) modes.push('evenement_livre');
  return modes.slice(0, 1);   // un seul passage par exécution : la revue couvre tout
}
` + HORLOGE('activation-des-contrats', 15), false);
  supabaseLire(w, 'Lire les groupes sous contrat', [660, 0], 'v_agent1_groupes_sous_contrat', [], { extra: { executeOnce: true } });
  code(w, 'Garder les groupes du déclencheur', [880, 0], `
// revue : tous les groupes ; contrat gagné : contrat signé depuis hier ; événement livré : un événement livré hier.
const h = $('Horloge').first().json;
const hier = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
return $input.all().filter((i) => {
  const l = i.json;
  if (h.mode === 'revue') return true;
  if (h.mode === 'contrat_gagne') return (l.contrats ?? []).some((c) => String(c.close_date) >= hier);
  return (l.evenements ?? []).some((e) => e.status === 'livré' && String(e.event_date).slice(0, 10) === hier);
});
`, false);
  code(w, 'Calculer la fiche du groupe', [1100, 0], C('« Calculer la fiche du groupe »') + `
const h = $('Horloge').first().json;
const fiche = calculerFiche($json, new Date(), h.config);
return { json: { fiche, rien_a_faire: rienAFaire(fiche), requete_gemini: requeteGemini(fiche, h.config),
                 modele: /^[a-z0-9.-]+$/.test(h.config.modele) ? h.config.modele : 'gemini-3.8-flash', debut: Date.now() } };
`);
  si(w, 'Rien à faire ?', [1320, 0], '={{ $json.rien_a_faire }}');
  code(w, 'Préparer la ligne « rien »', [1540, -180], `
const h = $('Horloge').first().json;
return { json: { agent: 'activation des contrats', company_id: $json.fiche.groupe_id, deal_id: $json.fiche.deal_id, action: 'rien', status: 'exécutée',
  requires_human_yes: false, details: { statut_groupe: $json.fiche.statut, taux_capture_pct: $json.fiche.taux_capture_pct, version_id: h.version_id, filtre: 'rien à faire (code)' } } };
`);
  supabaseCreer(w, 'Journaliser « rien »', [1760, -180], 'agent_actions');
  appelGemini(w, 'Décider et rédiger (Gemini)', [1540, 100]);
  code(w, 'Vérifier la sortie', [1760, 100], C('« Vérifier la sortie »') + `
const h = $('Horloge').first().json;
const prep = $('Calculer la fiche du groupe').item.json;
const sortie = lireReponseGemini($json);
const verification = verifierSortie(sortie, prep.fiche, h.config);
const jetons = $json.usageMetadata?.totalTokenCount ?? null;
const journal = ligneJournal(prep.fiche, sortie, verification, Date.now() - prep.debut, jetons, h.config);
journal.details.verification = verification;
const contact = prep.fiche.contacts.find((k) => k.contact_id === Number(sortie?.contact_id)) ?? null;
return { json: { fiche: prep.fiche, sortie, verification, journal, contact, config: h.config } };
`);
  code(w, 'Préparer la ligne du journal', [1980, 100], `
// La ligne de agent_actions, exactement (auto-map) : details part comme un objet jsonb.
const j = $json.journal;
return { json: { agent: j.agent, company_id: j.company_id, deal_id: j.deal_id, action: j.action, details: j.details, status: j.status,
  requires_human_yes: true, latency_ms: j.latency_ms, tokens: j.tokens } };
`);
  supabaseCreer(w, 'Journaliser la proposition', [2200, 100], 'agent_actions');
  si(w, 'Sortie valide ?', [2420, 100], "={{ $('Vérifier la sortie').item.json.verification.ok }}");
  slackMessage(w, 'Alerte à l\'owner (Slack)', [2420, 260],
    "=Agent activation des contrats : proposition bloquée par la vérification pour {{ $('Vérifier la sortie').item.json.fiche.groupe }}.\nErreurs : {{ $('Vérifier la sortie').item.json.verification.erreurs.join(' ; ') }}\nRien n'est parti au client. Version {{ $('Horloge').first().json.version_id }}.");
  slackAttendre(w, 'Proposer au KAM (Slack, attendre)', [2420, -40],
    "=*{{ $('Vérifier la sortie').item.json.fiche.groupe }}* : {{ $('Vérifier la sortie').item.json.sortie.action }}\n{{ $('Vérifier la sortie').item.json.sortie.raison }}\n\n{{ $('Vérifier la sortie').item.json.sortie.message_kam }}\n\n{{ $('Vérifier la sortie').item.json.sortie.email ? 'Email proposé (' + $('Vérifier la sortie').item.json.sortie.email.langue + ') : ' + $('Vérifier la sortie').item.json.sortie.email.objet + '\\n' + $('Vérifier la sortie').item.json.sortie.email.corps : 'Aucun email au client.' }}\n\nStatut {{ $('Vérifier la sortie').item.json.fiche.statut }}, capture {{ $('Vérifier la sortie').item.json.fiche.taux_capture_pct }} %.");
  code(w, 'Lire la décision du KAM', [2640, -40], `
// Le formulaire Slack renvoie les champs « Décision », « Texte corrigé », « Raison du refus ».
const v = $('Vérifier la sortie').item.json;
const reponse = $json.data ?? $json;
const champ = (nom) => { const k = Object.keys(reponse).find((x) => x.toLowerCase().startsWith(nom)); return k ? reponse[k] : null; };
const decision = String(champ('décision') ?? champ('decision') ?? '').toLowerCase();
const corrige = champ('texte') || null;
const statut = decision.startsWith('valid') ? 'validée' : decision.startsWith('modif') ? 'modifiée puis validée' : 'refusée';
const email = v.sortie?.email ? { ...v.sortie.email, corps: corrige || v.sortie.email.corps } : null;
const envoyer = statut !== 'refusée' && Boolean(email) && Boolean(v.contact?.email);
return { json: { statut, envoyer, brouillon: v.config.outils.gmail.mode === 'brouillon', email, destinataire: v.contact?.email ?? null,
                 raison_refus: champ('raison') || null, action_id: $('Journaliser la proposition').item.json.action_id,
                 owner: null, fiche: v.fiche, sortie: v.sortie } };
`);
  si(w, 'Email à envoyer ?', [2860, -40], '={{ $json.envoyer }}');
  si(w, 'Brouillon seulement ?', [3080, -160], '={{ $json.brouillon }}');
  w.noeud('Créer le brouillon (Gmail)', 'n8n-nodes-base.gmail', 2.1, [3300, -260], {
    resource: 'draft', operation: 'create', subject: '={{ $json.email.objet }}', message: '={{ $json.email.corps }}',
    options: { sendTo: '={{ $json.destinataire }}' },
  }, { credentials: CREDENTIALS.gmail });
  w.noeud('Envoyer l\'email (Gmail)', 'n8n-nodes-base.gmail', 2.1, [3300, -80], {
    sendTo: '={{ $json.destinataire }}', subject: '={{ $json.email.objet }}', emailType: 'text', message: '={{ $json.email.corps }}', options: {},
  }, { credentials: CREDENTIALS.gmail });
  code(w, 'Préparer l\'activité', [3520, -160], `
const d = $('Lire la décision du KAM').item.json;
const dans14 = new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10);
return { json: { type: 'email', occurred_at: new Date().toISOString(), note: d.sortie.raison, done_by: 'agent activation des contrats',
  contact_id: d.sortie.contact_id ?? null, company_id: d.fiche.groupe_id, deal_id: d.fiche.deal_id, next_action_at: dans14 } };
`);
  supabaseCreer(w, 'Écrire l\'activité', [3740, -160], 'activities');
  supabaseLire(w, 'Lire l\'owner de l\'agent', [3960, 40], 'agents', [['slug', 'activation-des-contrats']], { limite: 1 });
  code(w, 'Préparer la mise à jour du journal', [4180, 40], `
// decided_by : l'owner de l'agent (le oui a été donné dans le canal Slack de l'équipe) ; il est recopié dans validated_by par la base.
const d = $('Lire la décision du KAM').item.json;
const v = $('Vérifier la sortie').item.json;
return { json: { action_id: d.action_id, status: d.statut, decided_by: $json.owner_email ?? null, decided_at: new Date().toISOString(),
  details: { ...v.journal.details, raison_refus: d.raison_refus, email_envoye: d.envoyer, valide_dans: 'Slack' } } };
`);
  supabaseMaj(w, 'Mettre à jour le journal', [4400, 40], 'agent_actions', 'action_id', '={{ $json.action_id }}');

  w.lier('Toutes les 15 minutes', 'Lire la version publiée');
  w.lier('Lire la version publiée', 'Horloge');
  w.lier('Horloge', 'Lire les groupes sous contrat');
  w.lier('Lire les groupes sous contrat', 'Garder les groupes du déclencheur');
  w.lier('Garder les groupes du déclencheur', 'Calculer la fiche du groupe');
  w.lier('Calculer la fiche du groupe', 'Rien à faire ?');
  w.lier('Rien à faire ?', 'Préparer la ligne « rien »', 0);
  w.lier('Préparer la ligne « rien »', 'Journaliser « rien »');
  w.lier('Rien à faire ?', 'Décider et rédiger (Gemini)', 1);
  w.lier('Décider et rédiger (Gemini)', 'Vérifier la sortie');
  w.lier('Vérifier la sortie', 'Préparer la ligne du journal');
  w.lier('Préparer la ligne du journal', 'Journaliser la proposition');
  w.lier('Journaliser la proposition', 'Sortie valide ?');
  w.lier('Sortie valide ?', 'Proposer au KAM (Slack, attendre)', 0);
  w.lier('Sortie valide ?', 'Alerte à l\'owner (Slack)', 1);
  w.lier('Proposer au KAM (Slack, attendre)', 'Lire la décision du KAM');
  w.lier('Lire la décision du KAM', 'Email à envoyer ?');
  w.lier('Email à envoyer ?', 'Brouillon seulement ?', 0);
  w.lier('Email à envoyer ?', 'Lire l\'owner de l\'agent', 1);
  w.lier('Brouillon seulement ?', 'Créer le brouillon (Gmail)', 0);
  w.lier('Brouillon seulement ?', 'Envoyer l\'email (Gmail)', 1);
  w.lier('Créer le brouillon (Gmail)', 'Préparer l\'activité');
  w.lier('Envoyer l\'email (Gmail)', 'Préparer l\'activité');
  w.lier('Préparer l\'activité', 'Écrire l\'activité');
  w.lier('Écrire l\'activité', 'Lire l\'owner de l\'agent');
  w.lier('Lire l\'owner de l\'agent', 'Préparer la mise à jour du journal');
  w.lier('Préparer la mise à jour du journal', 'Mettre à jour le journal');

  // ── Test (studio) : rien n'est envoyé, rien n'est écrit
  webhookTest(w, 'Webhook de test (studio)', [0, 600], 'naboo-test-activation');
  code(w, 'Préparer l\'essai', [220, 600], C('« Préparer l\'essai »') + `
const corps = $json.body ?? $json;
const { config, avertissements } = appliquerConfig(corps.config ?? {});
const entree = corps.entree ?? {};
const groupeId = entree.ligne ? null : Number(entree.groupe_id ?? NaN);
return { json: { config, avertissements_config: avertissements, entree, attendu: corps.attendu ?? null,
                 lire_crm: Number.isFinite(groupeId), groupe_id: Number.isFinite(groupeId) ? groupeId : null, debut: Date.now() } };
`);
  si(w, 'Lire le CRM ?', [440, 600], '={{ $json.lire_crm }}');
  supabaseLire(w, 'Lire le groupe (lecture seule)', [660, 500], 'v_agent1_groupes_sous_contrat', [['groupe_id', '={{ $json.groupe_id }}']]);
  code(w, 'Calculer la fiche (test)', [880, 600], C('« Calculer la fiche (test) »') + `
const p = $('Préparer l\\'essai').first().json;
const t0 = Date.now();
const ligne = p.lire_crm ? $json : p.entree.ligne;
if (!ligne || !ligne.groupe_id) return { json: { erreur: p.lire_crm ? 'Groupe introuvable dans le CRM (aucun deal gagné de type multinational ou renouvellement).' : 'Entrée sans « ligne ».', p } };
const maintenant = p.entree.maintenant ? new Date(p.entree.maintenant + 'T12:00:00Z') : new Date();
const fiche = calculerFiche(ligne, maintenant, p.config);
const rien = rienAFaire(fiche);
return { json: { fiche, rien_a_faire: rien, requete_gemini: requeteGemini(fiche, p.config), ligne_lue: p.lire_crm,
                 modele: /^[a-z0-9.-]+$/.test(p.config.modele) ? p.config.modele : 'gemini-3.8-flash',
                 duree_lecture_ms: t0 - p.debut, duree_calcul_ms: Date.now() - t0, fin_calcul: Date.now() } };
`);
  si(w, 'Rien à faire ? (test)', [1100, 600], '={{ $json.rien_a_faire === true || Boolean($json.erreur) }}');
  appelGemini(w, 'Décider et rédiger (Gemini, test)', [1320, 700]);
  code(w, 'Vérifier et comparer (test)', [1540, 600], C('« Vérifier et comparer (test) »') + `
const p = $('Préparer l\\'essai').first().json;
const k = $('Calculer la fiche (test)').first().json;
if (k.erreur) return { json: { etapes: [{ nom: 'Données lues', statut: 'erreur', duree_ms: 0, donnees: { erreur: k.erreur } }], erreur: k.erreur, avertissements_config: p.avertissements_config } };
const appele = !k.rien_a_faire;
const reponse = appele ? $json : null;
const sortie = appele ? lireReponseGemini(reponse) : null;
const verification = appele ? verifierSortie(sortie, k.fiche, p.config) : { ok: true, erreurs: [] };
const jetons = reponse?.usageMetadata?.totalTokenCount ?? null;
const dureeGemini = appele ? Date.now() - k.fin_calcul : 0;
const comparaison = p.attendu ? comparerAuxAttendus({ cas: p.entree.cas ?? null, situation: '', attendu: p.attendu }, { sortie, verification, rien_a_faire: k.rien_a_faire }) : null;
const erreurGemini = appele && !sortie ? (reponse?.error?.message ?? 'réponse de Gemini absente ou illisible') : null;
const etapes = [
  { nom: 'Données lues', statut: 'ok', duree_ms: k.duree_lecture_ms, donnees: { source: k.ligne_lue ? 'CRM (lecture seule)' : 'entrée fournie', groupe: k.fiche.groupe } },
  { nom: 'Fiche calculée', statut: 'ok', duree_ms: k.duree_calcul_ms, donnees: k.fiche },
  { nom: 'Rien à faire ?', statut: 'ok', duree_ms: 0, donnees: { rien_a_faire: k.rien_a_faire } },
  { nom: 'Décision de Gemini', statut: !appele ? 'ignorée' : sortie ? 'ok' : 'erreur', duree_ms: dureeGemini, donnees: sortie ?? (erreurGemini ? { erreur: erreurGemini } : null) },
  { nom: 'Vérification', statut: !appele ? 'ignorée' : verification.ok ? 'ok' : 'refusée', duree_ms: 0, donnees: verification },
];
const contenu = k.requete_gemini.contents[0].parts[0].text;
return { json: { etapes, prompt_envoye: { systeme: k.requete_gemini.systemInstruction.parts[0].text, utilisateur: contenu },
                 sortie, verification, comparaison, latence_ms: Date.now() - p.debut, jetons, avertissements_config: p.avertissements_config,
                 rien_a_faire: k.rien_a_faire, fiche: k.fiche, erreur: erreurGemini } };
`, false);
  repondre(w, 'Répondre au studio', [1760, 600]);

  w.lier('Webhook de test (studio)', 'Préparer l\'essai');
  w.lier('Préparer l\'essai', 'Lire le CRM ?');
  w.lier('Lire le CRM ?', 'Lire le groupe (lecture seule)', 0);
  w.lier('Lire le CRM ?', 'Calculer la fiche (test)', 1);
  w.lier('Lire le groupe (lecture seule)', 'Calculer la fiche (test)');
  w.lier('Calculer la fiche (test)', 'Rien à faire ? (test)');
  w.lier('Rien à faire ? (test)', 'Vérifier et comparer (test)', 0);
  w.lier('Rien à faire ? (test)', 'Décider et rédiger (Gemini, test)', 1);
  w.lier('Décider et rédiger (Gemini, test)', 'Vérifier et comparer (test)');
  w.lier('Vérifier et comparer (test)', 'Répondre au studio');

  return {
    name: 'Naboo : agent 1, activation des contrats',
    nodes: w.nodes,
    connections: w.connections,
    settings: { executionOrder: 'v1', timezone: 'Europe/Paris', saveDataSuccessExecution: 'all', saveManualExecutions: true },
    pinData: {},
    meta: { genere_par: 'crm/scripts/agents/construire-workflows.mjs', source: 'livrables/n8n/agent-activation/activation-contrats.js' },
  };
}

export function workflowCompteRendu() {
  if (!existsSync(join(COMPTE_RENDU, 'compte-rendu.js'))) return null;
  return import('./workflow-compte-rendu.mjs').then((m) => m.workflowCompteRendu({ nouveauWorkflow, code, supabaseLire, supabaseCreer, supabaseMaj, si, appelGemini, slackMessage, slackAttendre, webhookTest, repondre, declencheur, HORLOGE, lire, COMPTE_RENDU, CREDENTIALS }));
}

// Les nœuds de l'entrée « test » : tout ce qui est atteignable depuis le webhook.
export function noeudsAtteignables(wf, depart) {
  const vus = new Set([depart]);
  const pile = [depart];
  while (pile.length) {
    const n = pile.pop();
    for (const sortie of wf.connections[n]?.main ?? []) for (const c of sortie) if (!vus.has(c.node)) { vus.add(c.node); pile.push(c.node); }
  }
  return vus;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  mkdirSync(SORTIE, { recursive: true });
  const a1 = workflowActivation();
  writeFileSync(join(SORTIE, 'agent-activation-des-contrats.json'), JSON.stringify(a1, null, 2) + '\n');
  console.log(`écrit : crm/n8n/agent-activation-des-contrats.json (${a1.nodes.length} nœuds)`);
  const a4 = await workflowCompteRendu();
  if (a4) {
    writeFileSync(join(SORTIE, 'agent-compte-rendu.json'), JSON.stringify(a4, null, 2) + '\n');
    console.log(`écrit : crm/n8n/agent-compte-rendu.json (${a4.nodes.length} nœuds)`);
  }
}
