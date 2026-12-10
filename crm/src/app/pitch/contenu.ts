// Tout le texte du deck : un chiffre ne se corrige qu'ici.
// Script oral (touche N) : phrases courtes, environ 130 mots par minute. Sources (touche S) : statut de chaque chiffre.
// Les chiffres viennent du skill naboo (.claude/skills/naboo) et de la base Supabase (10 décembre 2026).

export type Agent = {
  numero: 1 | 2 | 3 | 4;
  nom: string;
  responsable: string;
  question: string;
  probleme: string;
  kpi: { libelle: string; valeur: string; note: string };
  entree: string[];
  action: string[];
  sortie: string[];
  ouiHumain: string;
  /** Capture du workflow dans n8n (crm/public/pitch). « large » : capture très large, posée sur toute la largeur ; « cote » : à côté de la question. */
  workflow: string;
  format: "large" | "cote";
};

export type Slide = {
  id: string;
  type: "couverture" | "naboo" | "modele" | "objectif" | "moteur" | "metrique" | "agent" | "workflow-scoring" | "scoring" | "outil" | "securite" | "demo" | "fin";
  titre: string;
  orateur: string;
  duree: string;
  script: string[];
  sources: string[];
  agent?: Agent;
};

export const EQUIPE = [
  { nom: "Maxim", role: "CRM, agent 1" },
  { nom: "Corentin", role: "agent 2" },
  { nom: "Alexandre", role: "agent 3" },
  { nom: "César", role: "agent 4" },
];

export const AGENTS: Record<1 | 2 | 3 | 4, Agent> = {
  2: {
    numero: 2,
    nom: "Conquérir de nouveaux groupes : récupérer et répondre",
    responsable: "Corentin",
    question: "Un lead arrive. Qui lui répond, et quand ?",
    probleme: "Les demandes attendent, le lead refroidit, un concurrent répond avant nous.",
    kpi: { libelle: "Demandes traitées après 48 heures", valeur: "30 %", note: "306 000 euros perdus par an (exemple du cours)" },
    entree: ["Groupes prospects du CAC 40 et du S&P 500", "Leads sans réponse, avec leur score", "Actualités Google News (flux RSS)"],
    action: ["Repère un signal d'achat : nomination, nouveau bureau, levée de fonds, appel d'offres", "Accuse réception en moins de 10 minutes", "Rédige un brouillon de réponse personnalisé"],
    sortie: ["Lead créé et noté", "Alerte Slack au commercial", "Alerte au manager si un P1 attend depuis une heure"],
    ouiHumain: "L'email personnalisé reste un brouillon : le commercial le relit et l'envoie.",
    workflow: "/pitch/agent-2.jpg",
    format: "large",
  },
  1: {
    numero: 1,
    nom: "Activer les contrats signés",
    responsable: "Maxim",
    question: "Un contrat est signé. Pourquoi les filiales ne réservent-elles pas ?",
    probleme: "Le groupe signe pour plusieurs pays, puis les équipes continuent à réserver ailleurs.",
    kpi: { libelle: "Budget signé qui devient des réservations", valeur: "35 %", note: "un point de plus vaut environ 520 000 euros par an" },
    entree: ["Contrats gagnés et pays couverts", "Entités pays du groupe", "Événements des 18 derniers mois", "Contacts décideurs par pays"],
    action: ["Calcule la capture du budget, pays par pays", "Trouve ce qui bloque : pas de premier événement, un pays muet, une équipe qui ne réserve plus", "Choisit l'action et rédige l'email dans la langue du contact"],
    sortie: ["Proposition au KAM dans Slack", "Email envoyé après son oui", "Journal dans le CRM"],
    ouiHumain: "Le KAM valide, modifie ou refuse. Aucun email ne part sans lui.",
    workflow: "/pitch/agent-1.png",
    format: "large",
  },
  3: {
    numero: 3,
    nom: "Répondre aux réclamations clients",
    responsable: "Alexandre",
    question: "Un client se plaint à 2 heures du matin. Qui répond ?",
    probleme: "Pendant un séminaire, une nuit sans réponse peut coûter le renouvellement de l'année suivante.",
    kpi: { libelle: "Délai de première réponse", valeur: "moins de 15 minutes", note: "moins d'une minute sur nos réclamations de test" },
    entree: ["La réclamation : email ou formulaire", "Le client, son groupe et son KAM", "L'événement en cours", "Le planning d'astreinte"],
    action: ["Comprend la demande et sa gravité", "Répond au client tout de suite", "Réveille l'astreinte si c'est urgent"],
    sortie: ["Réponse au client", "Alerte à l'astreinte et au KAM", "Ticket dans la page Support"],
    ouiHumain: "Remboursement, avoir ou geste commercial : jamais sans un humain.",
    workflow: "/pitch/agent-3.jpg",
    format: "cote",
  },
  4: {
    numero: 4,
    nom: "Rédiger les comptes rendus",
    responsable: "César",
    question: "Un rendez-vous se termine. Qui met le CRM à jour et relance ?",
    probleme: "Les commerciaux ne remplissent pas le CRM. Les deals s'endorment sans que personne ne le voie.",
    kpi: { libelle: "Deals sans activité depuis 45 jours", valeur: "moins de 5 %", note: "notre cible ; 20 % aujourd'hui dans les données d'exemple" },
    entree: ["Les notes du commercial, même en vrac", "Le compte, le contact et le deal", "Les trois dernières activités"],
    action: ["Rédige le compte rendu", "Propose l'étape du deal et la prochaine action datée", "Prépare l'email de suivi"],
    sortie: ["Activité écrite dans le CRM", "Deal mis à jour", "Rappel des deals qui dorment"],
    ouiHumain: "Le commercial valide l'email et l'étape. « Gagné » sans signature est refusé.",
    workflow: "/pitch/agent-4.png",
    format: "large",
  },
};

export const SLIDES: Slide[] = [
  {
    id: "couverture",
    type: "couverture",
    titre: "Projet Naboo",
    orateur: "Maxim",
    duree: "20 secondes",
    script: [
      "Bonjour, nous sommes le groupe du projet Naboo.",
      "Maxim, Corentin, Alexandre et César.",
      "En dix minutes : le business de Naboo, notre objectif, nos quatre agents, et notre CRM en direct.",
    ],
    sources: [],
  },
  {
    id: "naboo",
    type: "naboo",
    titre: "Naboo",
    orateur: "Maxim",
    duree: "30 secondes",
    script: [
      "Naboo organise les séminaires et les événements des grands groupes.",
      "Le lieu, l'hébergement, les repas, les activités, le transport.",
      "Pour le client : un seul interlocuteur, un seul devis, une seule facture.",
      "Naboo travaille déjà avec 4 000 entreprises.",
    ],
    sources: ["4 000 entreprises clientes : annoncé par Naboo."],
  },
  {
    id: "modele",
    type: "modele",
    titre: "Comment Naboo gagne de l'argent",
    orateur: "Maxim",
    duree: "30 secondes",
    script: [
      "Naboo prend une commission d'environ 15 % sur chaque réservation.",
      "10 % sont payés par le prestataire, 5 % par le client.",
      "C'est notre hypothèse, fixée avec notre encadrant : les sources donnent entre 13 et 17 %.",
      "Donc le chiffre d'affaires, c'est le volume réservé fois 15 %.",
    ],
    sources: ["Commission de 15 %, répartie 10 % et 5 % : hypothèse du groupe, fixée avec l'encadrant (sources entre 13 et 17 %)."],
  },
  {
    id: "objectif",
    type: "objectif",
    titre: "Notre objectif : ×10",
    orateur: "Maxim",
    duree: "40 secondes",
    script: [
      "En 2025, Naboo a fait 17 millions d'euros de chiffre d'affaires.",
      "Pour 2026, Naboo vise de le tripler : environ 50 millions d'euros.",
      "Nous, on vise 170 millions d'euros en 2027. Dix fois 2025.",
      "Notre métrique, c'est donc la croissance du chiffre d'affaires.",
    ],
    sources: [
      "17 millions d'euros en 2025 et objectif ×3 en 2026 : annoncé par Naboo.",
      "170 millions d'euros en 2027 : pari du groupe (hypothèse).",
    ],
  },
  {
    id: "moteur",
    type: "moteur",
    titre: "Notre moteur : 405 grands groupes",
    orateur: "Maxim",
    duree: "50 secondes",
    script: [
      "Le CAC 40 et le S&P 500, c'est 540 entreprises.",
      "Naboo en a environ un quart. Il en reste 405.",
      "Notre moteur : signer avec ces 405 groupes des contrats multinationaux.",
      "Un contrat oblige le groupe, son siège et ses filiales de tous les pays à passer par Naboo.",
      "Si tout vient de là, chaque groupe gagné rapporte environ 378 000 euros par an.",
    ],
    sources: [
      "540 entreprises : CAC 40 et S&P 500.",
      "Un quart avec Naboo : sourcé pour le CAC 40, hypothèse pour le S&P 500.",
      "378 000 euros par groupe et par an : calcul du groupe (153 millions d'euros à créer ÷ 405 groupes).",
    ],
  },
  {
    id: "metrique",
    type: "metrique",
    titre: "Ce qui freine la croissance",
    orateur: "Maxim",
    duree: "30 secondes",
    script: [
      "Entre un lead et un compte qui réserve partout, le chiffre d'affaires fuit à quatre endroits.",
      "On en a fait quatre questions.",
      "Pour chacune, un agent IA dans n8n. Chaque responsable vous présente le sien.",
    ],
    sources: [],
  },
  {
    id: "agent-2",
    type: "agent",
    titre: "Agent 2",
    orateur: "Corentin",
    duree: "1 minute",
    agent: AGENTS[2],
    script: [
      "Premier problème : un lead arrive, et personne ne lui répond à temps.",
      "Dans l'exemple du cours, 30 % des demandes attendent plus de 48 heures.",
      "Mon agent a deux workflows. Le premier récupère les leads et leur répond, en deux branches.",
      "Chaque matin, il lit l'actualité des groupes cibles dans Google News et repère les signaux d'achat.",
      "Toutes les 10 minutes, il accuse réception des leads entrants et prépare un brouillon de réponse.",
      "Le commercial est prévenu dans Slack. Si un P1 attend depuis une heure, le manager aussi.",
    ],
    sources: ["30 % après 48 heures et 306 000 euros par an : exemple du cours (200 demandes par mois)."],
  },
  {
    id: "scoring-workflow",
    type: "workflow-scoring",
    titre: "Agent 2 : noter les leads",
    orateur: "Corentin",
    duree: "45 secondes",
    script: [
      "Mon deuxième workflow note chaque lead.",
      "Toutes les heures, il prend les nouveaux leads. Chaque matin à 6 heures, il les reprend tous, car un lead refroidit.",
      "Il lit les leads et le barème dans Supabase, et regarde le contexte : les collègues, les doublons, les pays.",
      "Gemini classe le poste, le secteur et la source. Il ne compte aucun point.",
      "Le code calcule le score et la priorité, puis les écrit dans la fiche du lead, avec la raison.",
    ],
    sources: ["Workflow n8n « Scoring des leads Naboo » (agents/workflows/scoring-des-leads.json) ; code identique à agents/scoring/scoring-leads.js, 15 tests."],
  },
  {
    id: "scoring",
    type: "scoring",
    titre: "Le scoring des leads",
    orateur: "Corentin",
    duree: "1 minute",
    script: [
      "Le barème, maintenant. Deux notes sur 100.",
      "Le fit : est-ce la bonne personne, dans la bonne entreprise ? Le poste compte le plus : 35 points.",
      "L'intent : est-ce le bon moment ? La source compte le plus : une demande entrante vaut 50 points.",
      "Au-dessus de 60 sur les deux : P1, on appelle dans l'heure.",
      "Gemini classe le poste et le secteur. Le code compte les points.",
    ],
    sources: ["Barème : README du projet, table scoring_rules.", "Répartition sur 100 leads fictifs : essai du 10 décembre (tests/essai-agents)."],
  },
  {
    id: "agent-1",
    type: "agent",
    titre: "Agent 1",
    orateur: "Maxim",
    duree: "1 minute",
    agent: AGENTS[1],
    script: [
      "Deuxième problème : un contrat est signé, mais les filiales ne réservent pas.",
      "Sur 100 euros de budget signé, environ 35 deviennent des réservations.",
      "Toutes les 15 minutes, mon agent calcule la capture de chaque groupe, pays par pays.",
      "Il trouve ce qui bloque, choisit une action et rédige l'email dans la langue du contact.",
      "Le KAM valide dans Slack. Rien ne part sans lui.",
      "Le code vérifie tout : aucun chiffre inventé, aucune remise, aucun contact inventé.",
    ],
    sources: [
      "35 % de capture : données d'exemple du CRM.",
      "520 000 euros par point de capture : calcul du skill (346 millions d'euros de budgets sous contrat × 15 % × 1 %).",
      "Tests : 10 sur 10.",
    ],
  },
  {
    id: "agent-3",
    type: "agent",
    titre: "Agent 3",
    orateur: "Alexandre",
    duree: "1 minute",
    agent: AGENTS[3],
    script: [
      "Troisième problème : un client se plaint à 2 heures du matin, pendant son séminaire.",
      "Si personne ne répond, c'est le renouvellement de l'année suivante qui est en danger.",
      "Mon agent répond tout de suite, classe la gravité et réveille l'astreinte si c'est urgent.",
      "Il prévient le KAM le matin.",
      "Et il ne promet jamais d'argent : remboursement ou geste commercial passent par un humain.",
    ],
    sources: ["Délai : moins d'une minute sur les réclamations de test du 10 décembre (base Supabase).", "Garde-fous : 10 sur 10."],
  },
  {
    id: "agent-4",
    type: "agent",
    titre: "Agent 4",
    orateur: "César",
    duree: "1 minute",
    agent: AGENTS[4],
    script: [
      "Quatrième problème : les commerciaux ne remplissent pas le CRM, et oublient de relancer.",
      "Le commercial écrit ses notes en vrac, juste après le rendez-vous.",
      "Mon agent en fait un compte rendu, propose l'étape du deal et la prochaine action datée.",
      "Il prépare l'email de suivi. Le commercial valide.",
      "Et il rappelle les deals qui dorment depuis 45 jours.",
    ],
    sources: ["20 % de deals dormants : données d'exemple du CRM.", "Tests : 9 sur 10."],
  },
  {
    id: "outil",
    type: "outil",
    titre: "Notre outil",
    orateur: "Maxim",
    duree: "40 secondes",
    script: [
      "Tout est relié.",
      "Supabase, c'est la base du CRM : leads, comptes, deals, événements, réclamations, et le journal des agents.",
      "n8n fait tourner le scoring et les quatre agents, avec Gemini, Claude et le flux Google News.",
      "Le CRM Next.js lit la base en temps réel.",
    ],
    sources: [],
  },
  {
    id: "securite",
    type: "securite",
    titre: "La sécurité de la base",
    orateur: "Maxim",
    duree: "40 secondes",
    script: [
      "Les 17 tables de la base sont protégées ligne par ligne : 45 règles d'accès.",
      "On entre seulement sur invitation, avec un lien magique, si on est dans l'équipe.",
      "Aucune clé dans le code ni dans le navigateur. Un contrôle automatique le vérifie à chaque push.",
      "Et la base elle-même refuse qu'une action d'argent soit validée sans un humain.",
    ],
    sources: ["17 tables sur 17 avec RLS, 45 règles : base Supabase, 10 décembre 2026."],
  },
  {
    id: "demo",
    type: "demo",
    titre: "Démo",
    orateur: "Maxim",
    duree: "2 minutes",
    script: [
      "Place à la démo.",
      "L'accueil : qui j'appelle cette semaine.",
      "La prospection : les leads notés, P1 en tête.",
      "Les îles des agents : chaque agent sur son île, en direct. Je clique sur une île : ce qu'il fait, ce qu'il a fait aujourd'hui.",
    ],
    sources: [],
  },
  {
    id: "fin",
    type: "fin",
    titre: "Merci",
    orateur: "Maxim",
    duree: "15 secondes",
    script: ["Pour résumer : 405 groupes à signer, quatre agents pour boucher les fuites, un CRM pour piloter.", "Merci. Nous sommes prêts pour vos questions."],
    sources: [],
  },
];
