// Tout le texte du deck : un chiffre ne se corrige qu'ici.
// Présentation de 6 minutes, 7 slides : introduction, un agent par slide, le scoring, la démo.
// Script oral (touche N) : phrases courtes, environ 130 mots par minute. Sources (touche S) : statut de chaque chiffre.
// Les chiffres viennent du skill naboo (.claude/skills/naboo) et de la base Supabase (10 décembre 2026).

export type Agent = {
  numero: 1 | 2 | 3 | 4;
  nom: string;
  responsable: string;
  question: string;
  /** Capture du workflow dans n8n (crm/public/presentation). */
  workflow: string;
  /** Le résultat mesuré, affiché sous la question (voir EVALUATION.md). */
  chiffre: string;
};

export type Slide = {
  id: string;
  type: "intro" | "agent" | "scoring" | "demo";
  orateur: string;
  duree: string;
  script: string[];
  sources: string[];
  agent?: Agent;
};

const AGENTS: Agent[] = [
  { numero: 1, nom: "Activer les contrats signés", responsable: "Maxim", question: "Un grand groupe a signé avec Naboo. Comment faire pour que toutes ses équipes réservent chez Naboo, et pas ailleurs ?", workflow: "/presentation/agent-1.png", chiffre: "10 sur 10 aux tests" },
  { numero: 2, nom: "Conquérir de nouveaux groupes", responsable: "Corentin", question: "Un lead arrive. Qui lui répond, et quand ?", workflow: "/presentation/agent-2.jpg", chiffre: "9 cas sur 10 couverts, 9 leads répondus" },
  { numero: 3, nom: "Répondre aux réclamations clients", responsable: "Alexandre", question: "Un client se plaint à 2 heures du matin. Qui répond ?", workflow: "/presentation/agent-3.jpg", chiffre: "Garde-fous 10 sur 10, réponse en moins d'une minute" },
  { numero: 4, nom: "Rédiger les comptes rendus", responsable: "Maxim", question: "Un rendez-vous se termine. Qui met le CRM à jour et relance ?", workflow: "/presentation/agent-4.png", chiffre: "9 sur 10 aux tests" },
];

export const SLIDES: Slide[] = [
  {
    id: "intro",
    type: "intro",
    orateur: "Maxim",
    duree: "1 minute",
    script: [
      "Bonjour, nous sommes le groupe du projet Naboo : un CRM et des agents IA pour la croissance.",
      "Naboo organise les séminaires des grands groupes, avec un seul interlocuteur et une seule facture.",
      "Elle prend environ 15 % du volume réservé : 10 % payés par le prestataire, 5 % par le client. C'est notre hypothèse.",
      "Notre pari : passer de 17 à 170 millions d'euros de chiffre d'affaires.",
      "Le moteur : signer des contrats multinationaux avec les 405 grands groupes du CAC 40 et du S&P 500 pas encore clients, puis faire réserver chaque pays et chaque équipe.",
      "Notre métrique, c'est la croissance du chiffre d'affaires. Elle fuit à quatre endroits, et on a construit un agent pour chacun.",
      "Le tout tourne sur un CRM Supabase avec une interface Next.js, un scoring automatique et quatre agents dans n8n.",
    ],
    sources: [
      "Commission de 15 % (10 % et 5 %) : hypothèse du groupe, fixée avec l'encadrant.",
      "17 millions d'euros en 2025 : annoncé par Naboo. 170 millions d'euros en 2027 : pari du groupe.",
      "405 cibles : 540 entreprises du CAC 40 et du S&P 500, moins un quart déjà avec Naboo (hypothèse pour le S&P 500).",
    ],
  },
  {
    id: "agent-1",
    type: "agent",
    agent: AGENTS[0],
    orateur: "Maxim",
    duree: "50 secondes",
    script: [
      "Agent 1 : un contrat est signé, mais les filiales ne réservent pas.",
      "Toutes les 15 minutes, il calcule la part du budget signé qui devient des réservations, pays par pays.",
      "Il trouve ce qui bloque, choisit une action et rédige l'email dans la langue du contact.",
      "Le KAM valide dans Slack. Le code vérifie : aucun chiffre inventé, aucune remise.",
    ],
    sources: ["Tests : 10 sur 10."],
  },
  {
    id: "agent-2",
    type: "agent",
    agent: AGENTS[1],
    orateur: "Corentin",
    duree: "50 secondes",
    script: [
      "Agent 2 : un lead arrive, et personne ne lui répond à temps.",
      "Chaque matin, il lit l'actualité des groupes cibles dans Google News et repère les signaux d'achat.",
      "Toutes les 10 minutes, il accuse réception des leads entrants et prépare un brouillon de réponse.",
      "Le commercial est prévenu dans Slack. Si un P1 attend depuis une heure, le manager aussi.",
    ],
    sources: [],
  },
  {
    id: "agent-3",
    type: "agent",
    agent: AGENTS[2],
    orateur: "Alexandre",
    duree: "50 secondes",
    script: [
      "Agent 3 : un client se plaint à 2 heures du matin, pendant son séminaire.",
      "Il répond tout de suite, classe la gravité, et réveille l'astreinte si c'est urgent.",
      "Il prévient le KAM. Et il ne promet jamais d'argent sans un humain.",
    ],
    sources: ["Réponse en moins d'une minute sur les réclamations de test du 10 décembre. Garde-fous : 10 sur 10."],
  },
  {
    id: "agent-4",
    type: "agent",
    agent: AGENTS[3],
    orateur: "Maxim",
    duree: "50 secondes",
    script: [
      "Agent 4 : les commerciaux ne remplissent pas le CRM et oublient de relancer.",
      "Le commercial écrit ses notes en vrac après le rendez-vous.",
      "L'agent en fait un compte rendu, propose l'étape du deal et la prochaine action, et prépare l'email de suivi.",
      "Il rappelle aussi les deals qui dorment depuis 45 jours.",
    ],
    sources: ["Tests : 9 sur 10."],
  },
  {
    id: "scoring",
    type: "scoring",
    orateur: "Corentin",
    duree: "45 secondes",
    script: [
      "Chaque lead est noté automatiquement, toutes les heures, par un workflow n8n.",
      "Deux notes sur 100. Le fit : la bonne personne, dans la bonne entreprise. L'intent : le bon moment.",
      "Gemini classe le poste et le secteur. Le code compte les points.",
      "Au-dessus de 60 sur les deux, c'est un P1 : on appelle dans l'heure.",
    ],
    sources: ["Barème : README du projet, table scoring_rules. Code du workflow identique à agents/scoring/scoring-leads.js (15 tests)."],
  },
  {
    id: "demo",
    type: "demo",
    orateur: "Maxim",
    duree: "1 minute 30",
    script: ["Place à la démo, dans notre CRM.", "Qui j'appelle cette semaine, les leads notés, et les îles des agents en direct."],
    sources: [],
  },
];
