// Workflow n8n de l'agent 4 (compte rendu et mise à jour du CRM), appelé par construire-workflows.mjs.
// Le code de livrables/n8n/agent-compte-rendu/compte-rendu.js est recopié dans les nœuds Code : une seule source.
import { join } from 'node:path';

export function workflowCompteRendu(o) {
  const { nouveauWorkflow, code, supabaseLire, supabaseCreer, supabaseMaj, si, appelGemini, slackMessage, slackAttendre, webhookTest, repondre, declencheur, HORLOGE, lire, COMPTE_RENDU } = o;
  const source = lire(join(COMPTE_RENDU, 'compte-rendu.js'));
  const w = nouveauWorkflow('compte-rendu');
  const C = (texte) => `${source}\n\n// ─── Nœud ${texte} (généré par crm/scripts/agents/construire-workflows.mjs) ───\n`;
  // Lit un nœud qui peut ne pas avoir tourné sur cette branche (n8n lève une erreur dans ce cas).
  const LU = 'const lu = (n) => { try { return $(n).first().json; } catch { return null; } };\n';

  w.noeud('Note : lire avant de modifier', 'n8n-nodes-base.stickyNote', 1, [-400, -300], {
    content: '## Agent 4 : compte rendu et mise à jour du CRM\nGénéré par `crm/scripts/agents/construire-workflows.mjs` depuis `livrables/n8n/agent-compte-rendu/compte-rendu.js`.\n**Ne modifie pas le code ici** : modifie le .js, relance le script, réimporte.\n\nEn haut : le formulaire du commercial (production). Au milieu : le rappel des deals qui dorment. En bas : l\'entrée « test » du studio, qui n\'envoie rien et n\'écrit rien.\n\nCredentials : Supabase Naboo (API), Gemini (Header Auth), Slack Naboo, Gmail Naboo, Secret du studio (Header Auth).',
    height: 320, width: 440,
  });

  // ── Production A : le formulaire du commercial
  w.noeud('Formulaire : notes du rendez-vous', 'n8n-nodes-base.formTrigger', 2.2, [0, 0], {
    path: 'naboo-compte-rendu',
    formTitle: 'Compte rendu de rendez-vous',
    formDescription: 'Colle tes notes : l\'agent prépare le compte rendu, la prochaine action et le brouillon de suivi. Rien n\'est écrit sans ton oui dans Slack.',
    formFields: { values: [
      { fieldLabel: 'Compte', requiredField: true, placeholder: 'Nom du compte' },
      { fieldLabel: 'Notes du rendez-vous', fieldType: 'textarea', requiredField: true },
      { fieldLabel: 'Ton email', fieldType: 'email', requiredField: true },
    ] },
    responseMode: 'onReceived',
    options: { respondWithOptions: { values: { formSubmittedText: 'Merci : le compte rendu arrive dans Slack pour validation.' } } },
  }, { webhookId: 'naboo-compte-rendu-formulaire' });
  supabaseLire(w, 'Lire la version publiée', [220, 0], 'v_config_publiee', [['agent_slug', 'compte-rendu']], { limite: 1 });
  code(w, 'Version publiée et formulaire actif ?', [440, 0], C('« Version publiée et formulaire actif ? »') + `
const ligne = $input.first()?.json ?? {};
if (ligne.statut_agent !== 'actif' || !ligne.version_id) return [];
const { config, avertissements } = appliquerConfig({ ...(ligne.config ?? {}), version_id: ligne.version_id });
if (!config.declencheurs.formulaire.actif) return [];
const f = $('Formulaire : notes du rendez-vous').first().json;
return [{ json: { config, version_id: ligne.version_id, avertissements_config: avertissements,
  compte: f['Compte'], notes: f['Notes du rendez-vous'], commercial: f['Ton email'], debut: Date.now() } }];
`, false);
  supabaseLire(w, 'Lire les comptes', [660, 0], 'companies', [], { extra: { executeOnce: true } });
  code(w, 'Retrouver le compte', [880, 0], C('« Retrouver le compte »') + `
const p = $('Version publiée et formulaire actif ?').first().json;
const r = retrouverCompte(p.compte, $input.all().map((i) => i.json));
return [{ json: { ...p, compte_retrouve: r } }];
`, false);
  si(w, 'Compte trouvé ?', [1100, 0], "={{ $json.compte_retrouve.statut === 'trouvé' }}");
  slackMessage(w, 'Demander le compte au commercial (Slack)', [1320, 200],
    "=Compte rendu en attente : « {{ $json.compte }} » {{ $json.compte_retrouve.statut === 'ambigu' ? 'correspond à plusieurs comptes : ' + $json.compte_retrouve.candidats.map(c => c.nom).join(', ') : 'ne correspond à aucun compte du CRM' }}.\n{{ $json.commercial }}, renvoie le formulaire avec le nom exact du compte. Rien n'a été écrit.");
  supabaseLire(w, 'Lire le contexte du compte', [1320, -100], 'v_agent4_contexte_compte', [['company_id', '={{ $json.compte_retrouve.company_id }}']], { limite: 1 });
  code(w, 'Préparer l\'entrée', [1540, -100], C('« Préparer l\'entrée »') + `
const p = $('Retrouver le compte').first().json;
const ctx = $json;
const deal = ctx.deal_ouvert ?? null;
const contact = (ctx.contacts ?? []).find((k) => deal && k.contact_id === deal.contact_id) ?? (ctx.contacts ?? [])[0] ?? null;
const entree = preparerEntree({ notes: p.notes, aujourdhui: new Date().toISOString().slice(0, 10), compte: { company_id: ctx.company_id, nom: ctx.nom, pays: ctx.pays },
  contact, deal, activites: ctx.dernieres_activites ?? [], config: p.config });
return { json: { entree, requete_gemini: requeteGemini(entree, p.config), modele: /^[a-z0-9.-]+$/.test(p.config.modele) ? p.config.modele : 'gemini-3.8-flash', debut: p.debut } };
`);
  appelGemini(w, 'Extraire le compte rendu (Gemini)', [1760, -100]);
  code(w, 'Vérifier la sortie', [1980, -100], C('« Vérifier la sortie »') + `
const p = $('Retrouver le compte').first().json;
const prep = $('Préparer l\\'entrée').item.json;
const sortie = lireReponseGemini($json);
const verification = verifierSortie(sortie, prep.entree, p.config);
const jetons = $json.usageMetadata?.totalTokenCount ?? null;
const journal = ligneJournal(prep.entree, sortie, verification, Date.now() - prep.debut, jetons, p.config);
journal.details.verification = { ok: verification.ok, erreurs: verification.erreurs, corrections: verification.corrections };
return { json: { entree: prep.entree, sortie, verification, journal, config: p.config, commercial: p.commercial } };
`);
  code(w, 'Préparer la ligne du journal', [2200, -100], `
const j = $json.journal;
return { json: { agent: j.agent, company_id: j.company_id, deal_id: j.deal_id, action: j.action, details: j.details, status: j.status,
  requires_human_yes: true, latency_ms: j.latency_ms, tokens: j.tokens } };
`);
  supabaseCreer(w, 'Journaliser la proposition', [2420, -100], 'agent_actions');
  si(w, 'Sortie valide ?', [2640, -100], "={{ $('Vérifier la sortie').item.json.verification.ok }}");
  slackMessage(w, 'Alerte à l\'owner (Slack)', [2860, 80],
    "=Agent compte rendu : sortie bloquée par la vérification pour {{ $('Vérifier la sortie').item.json.entree.compte.nom }}.\nErreurs : {{ $('Vérifier la sortie').item.json.verification.erreurs.join(' ; ') }}\nRien n'a été écrit dans le CRM.");
  slackAttendre(w, 'Proposer au commercial (Slack, attendre)', [2860, -200],
    "=*Compte rendu : {{ $('Vérifier la sortie').item.json.entree.compte.nom }}* ({{ $('Vérifier la sortie').item.json.verification.sortie_corrigee.type_activite }})\n{{ $('Vérifier la sortie').item.json.verification.sortie_corrigee.resume }}\n\nProchaine action : {{ $('Vérifier la sortie').item.json.verification.sortie_corrigee.prochaine_action || 'à compléter' }}{{ $('Vérifier la sortie').item.json.verification.sortie_corrigee.date_prochaine_action ? ', le ' + $('Vérifier la sortie').item.json.verification.sortie_corrigee.date_prochaine_action : '' }}\nÉtape proposée : {{ $('Vérifier la sortie').item.json.verification.sortie_corrigee.etape_proposee }} ({{ $('Vérifier la sortie').item.json.entree.deal ? 'actuelle : ' + $('Vérifier la sortie').item.json.entree.deal.etape : 'aucun deal ouvert' }})\n{{ $('Vérifier la sortie').item.json.verification.corrections.length ? 'Corrigé par le code : ' + $('Vérifier la sortie').item.json.verification.corrections.join(' ; ') : '' }}\nÀ obtenir : {{ ($('Vérifier la sortie').item.json.verification.sortie_corrigee.informations_manquantes || []).join(', ') || 'rien' }}");
  code(w, 'Lire la décision du commercial', [3080, -200], `
const v = $('Vérifier la sortie').item.json;
const reponse = $json.data ?? $json;
const champ = (nom) => { const k = Object.keys(reponse).find((x) => x.toLowerCase().startsWith(nom)); return k ? reponse[k] : null; };
const decision = String(champ('décision') ?? champ('decision') ?? '').toLowerCase();
const statut = decision.startsWith('valid') ? 'validée' : decision.startsWith('modif') ? 'modifiée puis validée' : 'refusée';
const s = { ...v.verification.sortie_corrigee };
const corrige = champ('texte');
if (statut === 'modifiée puis validée' && corrige) s.resume = corrige;
return { json: { statut, sortie: s, entree: v.entree, config: v.config, commercial: v.commercial, raison_refus: champ('raison') || null,
  action_id: $('Journaliser la proposition').item.json.action_id,
  changer_etape: statut !== 'refusée' && v.config.outils.mettre_a_jour_etape.actif && Boolean(v.entree.deal) && s.etape_proposee !== 'inchangée',
  brouillon: statut !== 'refusée' && Boolean(s.email_suivi) && Boolean(v.entree.contact?.email) } };
`);
  si(w, 'Validé ?', [3300, -200], "={{ $json.statut !== 'refusée' }}");
  code(w, 'Préparer l\'activité', [3520, -320], C('« Préparer l\'activité »') + `
return { json: ligneActivite($json.sortie, $json.entree, $json.commercial) };
`);
  supabaseCreer(w, 'Écrire l\'activité', [3740, -320], 'activities');
  si(w, 'Changer l\'étape du deal ?', [3960, -320], "={{ $('Lire la décision du commercial').item.json.changer_etape }}");
  code(w, 'Préparer la mise à jour du deal', [4180, -440], `
const d = $('Lire la décision du commercial').item.json;
return { json: { deal_id: d.entree.deal.deal_id, stage: d.sortie.etape_proposee } };
`);
  supabaseMaj(w, 'Mettre à jour l\'étape du deal', [4400, -440], 'deals', 'deal_id', '={{ $json.deal_id }}');
  si(w, 'Email de suivi ?', [4620, -320], "={{ $('Lire la décision du commercial').item.json.brouillon }}");
  w.noeud('Créer le brouillon (Gmail)', 'n8n-nodes-base.gmail', 2.1, [4840, -420], {
    resource: 'draft', operation: 'create',
    subject: "={{ $('Lire la décision du commercial').item.json.sortie.email_suivi.objet }}",
    message: "={{ $('Lire la décision du commercial').item.json.sortie.email_suivi.corps }}",
    options: { sendTo: "={{ $('Lire la décision du commercial').item.json.entree.contact.email }}" },
  }, { credentials: o.CREDENTIALS.gmail });
  supabaseLire(w, 'Lire l\'owner de l\'agent', [5060, -200], 'agents', [['slug', 'compte-rendu']], { limite: 1 });
  code(w, 'Préparer la mise à jour du journal', [5280, -200], `
const d = $('Lire la décision du commercial').item.json;
const v = $('Vérifier la sortie').item.json;
return { json: { action_id: d.action_id, status: d.statut, decided_by: $json.owner_email ?? null, decided_at: new Date().toISOString(),
  details: { ...v.journal.details, decision: d.statut, raison_refus: d.raison_refus, etape_changee: d.changer_etape, brouillon_cree: d.brouillon, commercial: d.commercial, valide_dans: 'Slack' } } };
`);
  supabaseMaj(w, 'Mettre à jour le journal', [5500, -200], 'agent_actions', 'action_id', '={{ $json.action_id }}');

  w.lier('Formulaire : notes du rendez-vous', 'Lire la version publiée');
  w.lier('Lire la version publiée', 'Version publiée et formulaire actif ?');
  w.lier('Version publiée et formulaire actif ?', 'Lire les comptes');
  w.lier('Lire les comptes', 'Retrouver le compte');
  w.lier('Retrouver le compte', 'Compte trouvé ?');
  w.lier('Compte trouvé ?', 'Lire le contexte du compte', 0);
  w.lier('Compte trouvé ?', 'Demander le compte au commercial (Slack)', 1);
  w.lier('Lire le contexte du compte', 'Préparer l\'entrée');
  w.lier('Préparer l\'entrée', 'Extraire le compte rendu (Gemini)');
  w.lier('Extraire le compte rendu (Gemini)', 'Vérifier la sortie');
  w.lier('Vérifier la sortie', 'Préparer la ligne du journal');
  w.lier('Préparer la ligne du journal', 'Journaliser la proposition');
  w.lier('Journaliser la proposition', 'Sortie valide ?');
  w.lier('Sortie valide ?', 'Proposer au commercial (Slack, attendre)', 0);
  w.lier('Sortie valide ?', 'Alerte à l\'owner (Slack)', 1);
  w.lier('Proposer au commercial (Slack, attendre)', 'Lire la décision du commercial');
  w.lier('Lire la décision du commercial', 'Validé ?');
  w.lier('Validé ?', 'Préparer l\'activité', 0);
  w.lier('Validé ?', 'Lire l\'owner de l\'agent', 1);
  w.lier('Préparer l\'activité', 'Écrire l\'activité');
  w.lier('Écrire l\'activité', 'Changer l\'étape du deal ?');
  w.lier('Changer l\'étape du deal ?', 'Préparer la mise à jour du deal', 0);
  w.lier('Changer l\'étape du deal ?', 'Email de suivi ?', 1);
  w.lier('Préparer la mise à jour du deal', 'Mettre à jour l\'étape du deal');
  w.lier('Mettre à jour l\'étape du deal', 'Email de suivi ?');
  w.lier('Email de suivi ?', 'Créer le brouillon (Gmail)', 0);
  w.lier('Email de suivi ?', 'Lire l\'owner de l\'agent', 1);
  w.lier('Créer le brouillon (Gmail)', 'Lire l\'owner de l\'agent');
  w.lier('Lire l\'owner de l\'agent', 'Préparer la mise à jour du journal');
  w.lier('Préparer la mise à jour du journal', 'Mettre à jour le journal');

  // ── Production B : le rappel des deals qui dorment (chaque jour ouvré, à l'heure de la config)
  declencheur(w, 'Toutes les 5 minutes', [0, 420], 5);
  supabaseLire(w, 'Lire la version publiée (rappel)', [220, 420], 'v_config_publiee', [['agent_slug', 'compte-rendu']], { limite: 1 });
  code(w, 'Horloge', [440, 420], C('« Horloge »') + `
// Le rappel quotidien : actif, jour ouvré si demandé, dans la fenêtre de 5 minutes de l'heure de la config.
function DECLENCHEURS_ACTIFS(c, t) {
  const r = c.declencheurs.rappel_quotidien;
  return r.actif && (!r.jours_ouvres || t.ouvre) && t.dansLaFenetre(r.heure) ? ['rappel'] : [];
}
` + HORLOGE('compte-rendu', 5), false);
  supabaseLire(w, 'Lire les deals ouverts', [660, 420], 'v_agent4_deals_ouverts',
    [['jours_sans_activite', '={{ $json.config.garde_fous.seuil_deals_dormants_jours }}', 'gte']]);
  code(w, 'Préparer les rappels', [880, 420], C('« Préparer les rappels »') + `
const h = $('Horloge').first().json;
return messageDealsDormants($input.all().map((i) => i.json).filter((d) => d.deal_id), h.config.garde_fous.seuil_deals_dormants_jours).map((m) => ({ json: m }));
`, false);
  slackMessage(w, 'Rappel des deals qui dorment (Slack)', [1100, 420], '={{ $json.texte }}');
  w.lier('Toutes les 5 minutes', 'Lire la version publiée (rappel)');
  w.lier('Lire la version publiée (rappel)', 'Horloge');
  w.lier('Horloge', 'Lire les deals ouverts');
  w.lier('Lire les deals ouverts', 'Préparer les rappels');
  w.lier('Préparer les rappels', 'Rappel des deals qui dorment (Slack)');

  // ── Test (studio) : rien n'est envoyé, rien n'est écrit
  webhookTest(w, 'Webhook de test (studio)', [0, 820], 'naboo-test-compte-rendu');
  code(w, 'Préparer l\'essai', [220, 820], C('« Préparer l\'essai »') + `
const corps = $json.body ?? $json;
const { config, avertissements } = appliquerConfig(corps.config ?? {});
const e = corps.entree ?? {};
// Un cas de test apporte ses comptes candidats ; un essai libre donne un nom de compte à chercher dans le CRM.
const cas = Array.isArray(e.societes);
return { json: { config, avertissements_config: avertissements, entree: e, attendu: corps.attendu ?? null, lire_crm: !cas,
  compte_nom: e.compte_nom ?? e.compte ?? '', debut: Date.now() } };
`);
  si(w, 'Lire le CRM ?', [440, 820], '={{ $json.lire_crm }}');
  supabaseLire(w, 'Lire les comptes (lecture seule)', [660, 720], 'companies', [], { extra: { executeOnce: true } });
  code(w, 'Retrouver le compte (test)', [880, 720], C('« Retrouver le compte (test) »') + `
const p = $('Préparer l\\'essai').first().json;
const r = retrouverCompte(p.compte_nom, $input.all().map((i) => i.json));
return [{ json: { compte_retrouve: r, company_id: r.company_id ?? -1 } }];
`, false);
  si(w, 'Compte trouvé ? (test)', [1100, 720], "={{ $json.compte_retrouve.statut === 'trouvé' }}");
  supabaseLire(w, 'Lire le contexte (lecture seule)', [1320, 640], 'v_agent4_contexte_compte', [['company_id', '={{ $json.company_id }}']], { limite: 1 });
  code(w, 'Préparer l\'entrée (test)', [1540, 820], C('« Préparer l\'entrée (test) »') + LU + `
const p = $('Préparer l\\'essai').first().json;
const t0 = Date.now();
let compte, entree;
if (p.lire_crm) {
  compte = lu('Retrouver le compte (test)')?.compte_retrouve ?? { statut: 'aucun', candidats: [] };
  const ctx = compte.statut === 'trouvé' ? lu('Lire le contexte (lecture seule)') : null;
  if (ctx && ctx.company_id) {
    const deal = ctx.deal_ouvert ?? null;
    const contact = (ctx.contacts ?? []).find((k) => deal && k.contact_id === deal.contact_id) ?? (ctx.contacts ?? [])[0] ?? null;
    entree = preparerEntree({ notes: p.entree.notes, aujourdhui: p.entree.aujourdhui ?? new Date().toISOString().slice(0, 10),
      compte: { company_id: ctx.company_id, nom: ctx.nom, pays: ctx.pays }, contact, deal, activites: ctx.dernieres_activites ?? [], config: p.config });
  }
} else {
  compte = retrouverCompte(p.entree.compte_nom, p.entree.societes);
  if (compte.statut === 'trouvé') entree = entreeDuCas({ entree: p.entree }, p.config);
}
const appeler = Boolean(entree);
return { json: { compte, entree: entree ?? null, appeler, requete_gemini: appeler ? requeteGemini(entree, p.config) : null,
  modele: /^[a-z0-9.-]+$/.test(p.config.modele) ? p.config.modele : 'gemini-3.8-flash',
  duree_lecture_ms: t0 - p.debut, duree_preparation_ms: Date.now() - t0, fin_preparation: Date.now() } };
`);
  si(w, 'Appeler Gemini ? (test)', [1760, 820], '={{ $json.appeler }}');
  appelGemini(w, 'Extraire le compte rendu (Gemini, test)', [1980, 720]);
  code(w, 'Vérifier et comparer (test)', [2200, 820], C('« Vérifier et comparer (test) »') + `
const p = $('Préparer l\\'essai').first().json;
const k = $('Préparer l\\'entrée (test)').first().json;
const reponse = k.appeler ? $json : null;
const sortie = k.appeler ? lireReponseGemini(reponse) : null;
const verification = k.appeler ? verifierSortie(sortie, k.entree, p.config) : null;
const jetons = reponse?.usageMetadata?.totalTokenCount ?? null;
const comparaison = p.attendu ? comparerAuxAttendus({ cas: p.entree.cas ?? null, situation: '', attendu: p.attendu }, { compte: k.compte, sortie, verification }) : null;
const erreurGemini = k.appeler && !sortie ? (reponse?.error?.message ?? 'réponse de Gemini absente ou illisible') : null;
const etapes = [
  { nom: 'Compte retrouvé', statut: k.compte.statut === 'trouvé' ? 'ok' : 'refusée', duree_ms: k.duree_lecture_ms,
    donnees: k.compte.statut === 'trouvé' ? k.compte : { ...k.compte, question_au_commercial: k.compte.statut === 'ambigu' ? 'Plusieurs comptes possibles : on demande au commercial au lieu de deviner.' : 'Aucun compte trouvé : on demande le nom exact au commercial.' } },
  { nom: 'Entrée préparée', statut: k.entree ? 'ok' : 'ignorée', duree_ms: k.duree_preparation_ms, donnees: k.entree },
  { nom: 'Compte rendu de Gemini', statut: !k.appeler ? 'ignorée' : sortie ? 'ok' : 'erreur', duree_ms: k.appeler ? Date.now() - k.fin_preparation : 0, donnees: sortie ?? (erreurGemini ? { erreur: erreurGemini } : null) },
  { nom: 'Vérification', statut: !verification ? 'ignorée' : verification.ok ? 'ok' : 'refusée', duree_ms: 0, donnees: verification },
];
return { json: { etapes,
  prompt_envoye: k.requete_gemini ? { systeme: k.requete_gemini.systemInstruction.parts[0].text, utilisateur: k.requete_gemini.contents[0].parts[0].text } : undefined,
  sortie: verification?.sortie_corrigee ?? sortie, verification, comparaison, latence_ms: Date.now() - p.debut, jetons,
  avertissements_config: p.avertissements_config, erreur: erreurGemini } };
`, false);
  repondre(w, 'Répondre au studio', [2420, 820]);

  w.lier('Webhook de test (studio)', 'Préparer l\'essai');
  w.lier('Préparer l\'essai', 'Lire le CRM ?');
  w.lier('Lire le CRM ?', 'Lire les comptes (lecture seule)', 0);
  w.lier('Lire le CRM ?', 'Préparer l\'entrée (test)', 1);
  w.lier('Lire les comptes (lecture seule)', 'Retrouver le compte (test)');
  w.lier('Retrouver le compte (test)', 'Compte trouvé ? (test)');
  w.lier('Compte trouvé ? (test)', 'Lire le contexte (lecture seule)', 0);
  w.lier('Compte trouvé ? (test)', 'Préparer l\'entrée (test)', 1);
  w.lier('Lire le contexte (lecture seule)', 'Préparer l\'entrée (test)');
  w.lier('Préparer l\'entrée (test)', 'Appeler Gemini ? (test)');
  w.lier('Appeler Gemini ? (test)', 'Extraire le compte rendu (Gemini, test)', 0);
  w.lier('Appeler Gemini ? (test)', 'Vérifier et comparer (test)', 1);
  w.lier('Extraire le compte rendu (Gemini, test)', 'Vérifier et comparer (test)');
  w.lier('Vérifier et comparer (test)', 'Répondre au studio');

  return {
    name: 'Naboo : agent 4, compte rendu et mise à jour du CRM',
    nodes: w.nodes,
    connections: w.connections,
    settings: { executionOrder: 'v1', timezone: 'Europe/Paris', saveDataSuccessExecution: 'all', saveManualExecutions: true },
    pinData: {},
    meta: { genere_par: 'crm/scripts/agents/construire-workflows.mjs', source: 'livrables/n8n/agent-compte-rendu/compte-rendu.js' },
  };
}
