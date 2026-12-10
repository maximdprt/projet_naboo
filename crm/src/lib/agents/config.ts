/**
 * La configuration versionnée des agents (colonne agent_versions.config).
 * Mêmes bornes et mêmes verrous que le code des agents dans n8n :
 *   - agent 1 : livrables/n8n/agent-activation/activation-contrats.js (appliquerConfig) ;
 *   - agent 4 : livrables/n8n/agent-compte-rendu/compte-rendu.js (appliquerConfig).
 * Ici, une valeur hors bornes est REFUSÉE (validerConfig renvoie l'erreur) ; dans n8n, elle est ramenée dans les bornes et signalée.
 */

export type SlugStudio = "activation-des-contrats" | "compte-rendu";
export const SLUGS_STUDIO: SlugStudio[] = ["activation-des-contrats", "compte-rendu"];
export const estSlugStudio = (s: string): s is SlugStudio => (SLUGS_STUDIO as string[]).includes(s);

export type ValeurEnum = { valeur: string; active: boolean; verrouillee: boolean };
export type Connaissance = { cle: string; titre: string; chargee_quand: string; texte: string };
export type Interrupteur = { actif: boolean; verrouille?: boolean };

export type ConfigActivation = {
  modele: string;
  temperature: number;
  prompt_systeme: string;
  actions: ValeurEnum[];
  connaissances: Connaissance[];
  outils: {
    slack_validation: Interrupteur;
    gmail: { mode: "envoi_apres_oui" | "brouillon" };
    ecrire_activites: Interrupteur;
    mcp_supabase_lecture: Interrupteur;
  };
  garde_fous: { delai_relance_jours: number; mots_max_email: number; mots_interdits_ajoutes: string[]; pourcentage_interdit_dans_email: boolean };
  declencheurs: {
    revue_hebdomadaire: { actif: boolean; jour: string; heure: string };
    contrat_gagne: { actif: boolean; intervalle_minutes: number };
    evenement_livre: { actif: boolean };
  };
};

export type ConfigCompteRendu = {
  modele: string;
  temperature: number;
  prompt_systeme: string;
  etapes: ValeurEnum[];
  connaissances: Connaissance[];
  outils: {
    slack_validation: Interrupteur;
    gmail: { mode: "brouillon"; verrouille: true };
    ecrire_activites: Interrupteur;
    mettre_a_jour_etape: Interrupteur;
    transcriptions_drive: Interrupteur;
  };
  garde_fous: { jours_max_prochaine_action: number; mots_max_email: number; mots_interdits_ajoutes: string[]; seuil_deals_dormants_jours: number };
  declencheurs: {
    formulaire: { actif: boolean };
    commande_slack: { actif: boolean };
    transcription_drive: { actif: boolean };
    rappel_quotidien: { actif: boolean; heure: string; jours_ouvres: boolean };
  };
};

export type ConfigAgent = ConfigActivation | ConfigCompteRendu;

/** Bornes communes (studio et n8n). */
export const BORNES = {
  temperature: { min: 0, max: 0.7, pas: 0.1 },
  delai_relance_jours: { min: 7, max: 60 },
  mots_max_email: { min: 60, max: 200 },
  jours_max_prochaine_action: { min: 7, max: 90 },
  seuil_deals_dormants_jours: { min: 14, max: 90 },
  intervalle_minutes: { min: 5, max: 60 },
} as const;
export const PROMPT_MAX_CARACTERES = 12_000;
export const SECTIONS_PROMPT = ["role", "contexte", "donnees", "tache", "regles", "format", "exemple"] as const;
export const SECTIONS_OBLIGATOIRES = ["role", "tache", "regles", "format"] as const;
export const POURQUOI_SECTION: Record<string, string> = {
  role: "l'agent ne sait plus qui il est ni pour qui il travaille",
  contexte: "l'agent perd le contexte de Naboo",
  donnees: "l'agent ne sait plus ce que contient la fiche",
  tache: "l'agent n'a plus de tâche écrite",
  regles: "l'agent n'a plus de garde-fous écrits",
  format: "la sortie structurée n'est plus demandée",
  exemple: "l'agent n'a plus d'exemple de bonne réponse",
};

/** Liste de base des mots interdits : on peut en ajouter, jamais en retirer (même liste que PROMESSES dans le code de l'agent 1). */
export const MOTS_INTERDITS_BASE = ["remise", "rabais", "gratuit", "offert", "discount", "free of charge", "kostenlos", "rabatt", "descuento", "gratis", "sconto"];
export const JOURS_SEMAINE = ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"];

/** Ce qui est verrouillé, et pourquoi (affiché avec un cadenas). */
export const VERROUS = {
  slack: "Aucun email et aucune écriture dans le CRM sans le oui d'un humain dans Slack.",
  verification: "Le code vérifie chaque sortie : chiffres présents dans la fiche, contact connu, pays couvert, ordre des étapes.",
  mots_base: "La liste de base des mots interdits protège contre les promesses de prix : on peut en ajouter, pas en retirer.",
  secours: "C'est une sortie de secours de l'agent : elle reste toujours active.",
  enums: "Le code dépend de ces valeurs : on peut désactiver une valeur, pas en inventer une.",
  schema: "Le schéma de sortie est lu par le code de n8n : il s'affiche en lecture seule.",
  etapes: "Les étapes suivent la contrainte de deals.stage dans la base : elles ne se modifient pas ici.",
  gmail_cr: "L'agent compte rendu n'envoie jamais d'email : il prépare seulement un brouillon.",
  pourcentage: "Un pourcentage dans un email au client sonne comme une remise : l'interdiction reste active.",
} as const;

// ─── Les définitions affichées dans l'éditeur ───────────────────────────────────────────────────────
export const DEFINITIONS_ACTIONS: Record<string, string> = {
  premier_evenement: "Le contrat n'a encore produit aucun événement ; il faut lancer le premier.",
  ouvrir_pays_couvert: "Un pays couvert par le contrat n'a aucun événement ; il faut faire réserver ce pays.",
  relancer_equipe: "Une équipe a réservé une fois et plus rien depuis 6 mois.",
  alerter_kam: "La situation demande le KAM lui-même (statut à risque, aucun contact utilisable, signal de mécontentement).",
  rien: "Rien d'utile à faire cette semaine.",
};
export const DEFINITIONS_ETAPES: Record<string, string> = {
  inchangée: "L'étape du deal ne bouge pas.",
  découverte: "Le besoin est en cours de qualification.",
  proposition: "Une proposition est envoyée ou attendue par le client.",
  négociation: "Le client discute les conditions.",
  gagné: "Le client a signé : seulement si les notes le disent clairement.",
  perdu: "Le client a renoncé.",
};

export type DescriptionOutil = { cle: string; nom: string; role: string; noeud: string; credential: string };
export const OUTILS: Record<SlugStudio, DescriptionOutil[]> = {
  "activation-des-contrats": [
    { cle: "slack_validation", nom: "Validation dans Slack", role: "Envoie la proposition au KAM et attend son oui (Valider, Modifier, Refuser).", noeud: "Proposer au KAM (Slack, attendre)", credential: "Slack Naboo" },
    { cle: "gmail", nom: "Gmail", role: "Envoie l'email au contact après le oui du KAM, ou prépare seulement un brouillon.", noeud: "Envoyer l'email (Gmail) / Créer le brouillon (Gmail)", credential: "Gmail Naboo" },
    { cle: "ecrire_activites", nom: "Écrire les activités", role: "Écrit l'email envoyé dans activities, avec une prochaine action dans 14 jours.", noeud: "Écrire l'activité", credential: "Supabase Naboo (API)" },
    { cle: "mcp_supabase_lecture", nom: "MCP Supabase en lecture seule", role: "Permet de poser des questions libres au CRM (option, désactivée en version 1).", noeud: "(non branché)", credential: "Supabase Naboo (API)" },
  ],
  "compte-rendu": [
    { cle: "slack_validation", nom: "Validation dans Slack", role: "Envoie le compte rendu au commercial et attend son oui avant toute écriture.", noeud: "Proposer au commercial (Slack, attendre)", credential: "Slack Naboo" },
    { cle: "gmail", nom: "Gmail", role: "Prépare le brouillon de l'email de suivi. Ne l'envoie jamais.", noeud: "Créer le brouillon (Gmail)", credential: "Gmail Naboo" },
    { cle: "ecrire_activites", nom: "Écrire l'activité", role: "Écrit le compte rendu dans activities, avec la prochaine action datée.", noeud: "Écrire l'activité", credential: "Supabase Naboo (API)" },
    { cle: "mettre_a_jour_etape", nom: "Mettre à jour l'étape du deal", role: "Change deals.stage si le commercial a gardé l'étape proposée.", noeud: "Mettre à jour l'étape du deal", credential: "Supabase Naboo (API)" },
    { cle: "transcriptions_drive", nom: "Transcriptions Drive", role: "Lit une transcription déposée dans un dossier Drive (option, désactivée en version 1).", noeud: "(non branché)", credential: "Google Drive" },
  ],
};

export const LIBELLES_DECLENCHEURS: Record<string, string> = {
  revue_hebdomadaire: "Revue de tous les groupes sous contrat",
  contrat_gagne: "Un contrat multinational passe en « gagné »",
  evenement_livre: "Un événement passe en « livré » (chaque jour à 8 h)",
  formulaire: "Formulaire n8n : le commercial colle ses notes",
  commande_slack: "Commande Slack /compte-rendu",
  transcription_drive: "Transcription déposée dans Drive",
  rappel_quotidien: "Rappel des deals qui dorment",
};

// ─── Validation (refuse ce qui sort des bornes) ─────────────────────────────────────────────────────
const nombre = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : NaN);
const dansBornes = (v: unknown, b: { min: number; max: number }) => {
  const n = nombre(v);
  return n >= b.min && n <= b.max;
};
export function sectionsDuPrompt(prompt: string): string[] {
  return [...prompt.matchAll(/<([a-z_]+)>[\s\S]*?<\/\1>/g)].map((m) => m[1]);
}

export function validerConfig(slug: SlugStudio, config: ConfigAgent, modelesAutorises?: string[]): string[] {
  const e: string[] = [];
  if (!config.modele?.trim()) e.push("Choisis un modèle.");
  else if (modelesAutorises && !modelesAutorises.includes(config.modele)) e.push(`Le modèle ${config.modele} n'est pas dans la liste des modèles autorisés.`);
  if (!dansBornes(config.temperature, BORNES.temperature)) e.push("La température doit être entre 0 et 0,7.");

  const prompt = config.prompt_systeme ?? "";
  if (prompt.length > PROMPT_MAX_CARACTERES) e.push(`Le prompt fait ${prompt.length} caractères : le maximum est ${PROMPT_MAX_CARACTERES}.`);
  const presentes = sectionsDuPrompt(prompt);
  for (const s of SECTIONS_OBLIGATOIRES) if (!presentes.includes(s)) e.push(`La section <${s}> manque : ${POURQUOI_SECTION[s]}.`);

  for (const k of config.connaissances ?? []) if (!k.texte?.trim()) e.push(`La connaissance « ${k.titre} » est vide.`);
  const ajoutes = config.garde_fous?.mots_interdits_ajoutes ?? [];
  if (ajoutes.some((m) => !m.trim())) e.push("Un mot interdit ajouté est vide.");

  if (slug === "activation-des-contrats") {
    const c = config as ConfigActivation;
    for (const a of c.actions) if (a.verrouillee && !a.active) e.push(`L'action ${a.valeur} est verrouillée : elle doit rester active.`);
    if (!dansBornes(c.garde_fous.delai_relance_jours, BORNES.delai_relance_jours)) e.push("Le délai de relance doit être de 7 à 60 jours.");
    if (!dansBornes(c.garde_fous.mots_max_email, BORNES.mots_max_email)) e.push("La longueur de l'email doit être de 60 à 200 mots.");
    if (!c.garde_fous.pourcentage_interdit_dans_email) e.push("L'interdiction du pourcentage dans l'email est verrouillée.");
    if (!c.outils.slack_validation.actif) e.push("La validation dans Slack est verrouillée : elle reste active.");
    if (!JOURS_SEMAINE.includes(c.declencheurs.revue_hebdomadaire.jour)) e.push("Choisis un jour pour la revue hebdomadaire.");
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(c.declencheurs.revue_hebdomadaire.heure)) e.push("L'heure de la revue doit être au format HH:MM.");
    if (!dansBornes(c.declencheurs.contrat_gagne.intervalle_minutes, BORNES.intervalle_minutes)) e.push("L'intervalle du déclencheur « contrat gagné » doit être de 5 à 60 minutes.");
  } else {
    const c = config as ConfigCompteRendu;
    if (c.etapes.some((x) => !x.active)) e.push("Les étapes du pipeline sont verrouillées.");
    if (!dansBornes(c.garde_fous.jours_max_prochaine_action, BORNES.jours_max_prochaine_action)) e.push("La prochaine action doit être à 7 à 90 jours au plus.");
    if (!dansBornes(c.garde_fous.mots_max_email, BORNES.mots_max_email)) e.push("La longueur de l'email doit être de 60 à 200 mots.");
    if (!dansBornes(c.garde_fous.seuil_deals_dormants_jours, BORNES.seuil_deals_dormants_jours)) e.push("Le seuil des deals dormants doit être de 14 à 90 jours.");
    if (!c.outils.slack_validation.actif) e.push("La validation dans Slack est verrouillée : elle reste active.");
    if (c.outils.gmail.mode !== "brouillon") e.push("Gmail reste en brouillon seulement pour l'agent compte rendu.");
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(c.declencheurs.rappel_quotidien.heure)) e.push("L'heure du rappel doit être au format HH:MM.");
  }
  return e;
}

/** Nombre de réglages qui diffèrent entre deux configs (feuilles de l'arbre JSON). */
export function nombreDeChangements(a: unknown, b: unknown): number {
  if (a === b) return 0;
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.every((x) => typeof x !== "object") && b.every((x) => typeof x !== "object")) return JSON.stringify(a) === JSON.stringify(b) ? 0 : 1;
    let n = Math.abs(a.length - b.length);
    for (let i = 0; i < Math.min(a.length, b.length); i++) n += nombreDeChangements(a[i], b[i]);
    return n;
  }
  if (a && b && typeof a === "object" && typeof b === "object") {
    const cles = new Set([...Object.keys(a), ...Object.keys(b)]);
    let n = 0;
    for (const k of cles) n += nombreDeChangements((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k]);
    return n;
  }
  return 1;
}

export const estimationJetons = (texte: string) => Math.ceil(texte.length / 4);
export const nombreDeMots = (texte: string) => texte.split(/\s+/).filter(Boolean).length;
