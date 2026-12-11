import { createClient, verifier } from "@/lib/supabase/server";
import { EnDirect } from "@/components/en-direct";
import { libelleAction } from "@/lib/agents/crm";
import type { Json } from "@/lib/database.types";
import { IlesAgents, type AgentIle, type Evenement, type Fiche } from "./iles";

export const metadata = { title: "Îles des agents | Naboo CRM" };

type Def = Pick<AgentIle, "slug" | "journal" | "numero" | "nom" | "responsable" | "ile"> & { fiche: Omit<Fiche, "aujourdhui">; veille: string; tests: string };

/** Les quatre agents, dans l'ordre du README. Tous sont en service. */
const AGENTS: Def[] = [
  {
    slug: "activation-des-contrats", journal: "activation des contrats", numero: 1, nom: "Activer les contrats signés", responsable: "Maxim", ile: "contrats",
    veille: "Surveille les contrats signés", tests: "10 sur 10 aux tests",
    fiche: {
      mission: "Trouve ce qui bloque dans chaque contrat signé, puis propose au KAM une action et un email prêts à partir.",
      declencheur: "Toutes les 15 minutes, et à chaque contrat gagné",
      moteur: "Gemini, dans n8n",
      lit: "Contrats, entités pays, événements, contacts",
      produit: "Une proposition au KAM dans Slack, puis l'email",
    },
  },
  {
    slug: "conquete-internationale", journal: "conquête internationale", numero: 2, nom: "Conquérir de nouveaux groupes", responsable: "Corentin", ile: "conquete",
    veille: "Guette les signaux d'achat", tests: "9 cas sur 10 couverts",
    fiche: {
      mission: "Repère les signaux d'achat des grands groupes dans l'actualité et répond aux leads entrants en moins de 10 minutes.",
      declencheur: "Chaque jour à 7 h, et toutes les 10 minutes",
      moteur: "Claude, dans n8n, avec le flux Google News",
      lit: "Groupes prospects, leads sans réponse",
      produit: "Un lead, un accusé de réception, un brouillon et une alerte Slack",
    },
  },
  {
    slug: "reclamations", journal: "réclamations", numero: 3, nom: "Répondre aux réclamations clients", responsable: "Alexandre", ile: "reclamations",
    veille: "Écoute la boîte support", tests: "garde-fous : 10 sur 10",
    fiche: {
      mission: "Répond à chaque réclamation en moins de 15 minutes, réveille l'astreinte si c'est urgent et ne promet jamais d'argent sans un humain.",
      declencheur: "Formulaire, boîte support, et un filet toutes les 5 minutes",
      moteur: "Gemini, dans n8n",
      lit: "Réclamations, client, événement, planning d'astreinte",
      produit: "Une réponse au client, une alerte à l'astreinte et au KAM",
    },
  },
  {
    slug: "compte-rendu", journal: "compte rendu", numero: 4, nom: "Rédiger les comptes rendus", responsable: "Maxim", ile: "comptes-rendus",
    veille: "Attend des notes de rendez-vous", tests: "9 sur 10 aux tests",
    fiche: {
      mission: "Transforme les notes d'un rendez-vous en compte rendu, met le CRM à jour et prépare l'email de suivi.",
      declencheur: "Formulaire de notes, et rappel des deals qui dorment",
      moteur: "Gemini, dans n8n",
      lit: "Notes, compte, contact, deal, dernières activités",
      produit: "Une activité, l'étape du deal, un email de suivi à valider",
    },
  },
];

/** Une action compte comme « en train de travailler » pendant 15 minutes. */
const FENETRE_TRAVAIL_MS = 15 * 60_000;

function texteDe(details: Json | null, detail: string | null): string | null {
  if (details && typeof details === "object" && !Array.isArray(details)) {
    const d = details as Record<string, Json | undefined>;
    const sortie = (d.sortie_corrigee ?? d.sortie) as Record<string, Json | undefined> | null | undefined;
    if (sortie && typeof sortie === "object" && !Array.isArray(sortie)) {
      const t = sortie.raison ?? sortie.resume ?? sortie.message_kam ?? null;
      if (typeof t === "string") return t;
    }
  }
  return detail;
}

/** Minuit, heure de Paris, en ISO : le début de « aujourd'hui » pour un commercial de Naboo. */
function minuitParis(maintenant: Date): string {
  const jour = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(maintenant);
  const heureParis = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Paris", hour: "2-digit", hourCycle: "h23" }).format(maintenant));
  const decalage = (heureParis - maintenant.getUTCHours() + 24) % 24; // 1 heure en hiver, 2 en été
  return new Date(new Date(`${jour}T00:00:00Z`).getTime() - decalage * 3_600_000).toISOString();
}

const secondes = (s: number) => (s < 90 ? `${Math.round(s)} secondes` : `${Math.round(s / 60)} minutes`);
const pct = (v: number | null | undefined) => (v == null ? "à mesurer" : `${String(Math.round(Number(v) * 10) / 10).replace(".", ",")} %`);

export default async function PageIles({ searchParams }: { searchParams: Promise<{ agent?: string }> }) {
  const { agent: agentDemande } = await searchParams;
  const supabase = await createClient();
  const maintenantDate = new Date();
  const maintenant = maintenantDate.getTime();
  const debutJour = minuitParis(maintenantDate);

  const [resVersions, resActions, resTests, resReponses, resTickets, resSignaux, resP1, resKpi1, resKpi4, resSeries, resGroupes, resDeals, resActivites, resNonNotes] = await Promise.all([
    supabase.from("agent_versions").select("version_id, agent_slug"),
    supabase
      .from("agent_actions")
      .select("action_id, created_at, agent, action, type, detail, status, details, companies(nom)")
      .order("created_at", { ascending: false })
      .limit(60),
    supabase.from("agent_test_runs").select("version_id, lance_le").gte("lance_le", debutJour).limit(500),
    supabase
      .from("leads")
      .select("lead_id, first_name, last_name, company_name, priority, first_response_at")
      .not("first_response_at", "is", null)
      .order("first_response_at", { ascending: false })
      .limit(30),
    supabase
      .from("support_tickets")
      .select("ticket_id, received_at, first_response_at, from_name, from_email, category, severity, summary, escalated_at, kam_notified_at")
      .order("received_at", { ascending: false })
      .limit(30),
    supabase.from("leads").select("lead_id", { count: "exact", head: true }).eq("source", "Agent conquête").gte("created_at", debutJour),
    supabase.from("leads").select("lead_id", { count: "exact", head: true }).eq("priority", "P1").eq("status", "nouveau").not("first_response_at", "is", null),
    supabase.from("v_kpi_activation_des_contrats").select("taux_capture_pct, groupes_sous_contrat").maybeSingle(),
    supabase.from("v_kpi_compte_rendu").select("deals_dormants, rdv_avec_prochaine_action_pct_30j").maybeSingle(),
    supabase.from("agent_test_runs").select("version_id, lance_le, reussi").order("lance_le", { ascending: false }).limit(500),
    supabase.from("v_activation_par_groupe").select("groupe_id, groupe, kam, pays_couverts, ca_annuel_contrat, ca_12_mois, taux_capture_pct"),
    supabase.from("deals").select("deal_id, type, stage, amount, companies(nom)").not("stage", "in", "(gagné,perdu)"),
    supabase.from("activities").select("deal_id, occurred_at").not("deal_id", "is", null).order("occurred_at", { ascending: false }).limit(2000),
    supabase.from("leads").select("lead_id, first_name, last_name, company_name, created_at").is("score_reason", null).limit(20),
  ]);
  const versions = verifier(resVersions, "versions des agents");
  const actions = verifier(resActions, "journal des agents");
  const testsDuJour = verifier(resTests, "tests des agents");
  const reponses = verifier(resReponses, "réponses aux leads");
  const tickets = verifier(resTickets, "réclamations");
  const kpi1 = resKpi1.data;
  const kpi4 = resKpi4.data;

  // Un seul fil d'activité : le journal des agents, plus ce que les agents 2 et 3 écrivent dans leurs propres tables.
  const evenements: Evenement[] = [
    ...actions.map((a) => {
      const def = AGENTS.find((x) => x.journal === a.agent);
      return {
        id: `a${a.action_id}`,
        quand: a.created_at,
        agent: def?.slug ?? a.agent,
        libelle: a.action ? libelleAction(a.action) : a.type ? a.type.charAt(0).toUpperCase() + a.type.slice(1) : "Action",
        statut: a.status,
        compte: (a.companies as { nom: string } | null)?.nom ?? null,
        texte: texteDe(a.details, a.detail),
      };
    }),
    ...reponses.map((l) => ({
      id: `l${l.lead_id}`,
      quand: l.first_response_at as string,
      agent: "conquete-internationale",
      libelle: "Première réponse à un lead",
      statut: `accusé envoyé, brouillon prêt${l.priority ? `, ${l.priority}` : ""}`,
      compte: l.company_name,
      texte: `${l.first_name ?? ""} ${l.last_name ?? ""}`.trim() || null,
    })),
    ...tickets.map((t) => {
      const delai = t.first_response_at ? (new Date(t.first_response_at).getTime() - new Date(t.received_at).getTime()) / 1000 : null;
      return {
        id: `t${t.ticket_id}`,
        quand: t.first_response_at ?? t.received_at,
        agent: "reclamations",
        libelle: t.severity === "urgent" ? "Urgence traitée" : "Réclamation traitée",
        statut: [delai != null ? `répondu en ${secondes(delai)}` : "en attente de réponse", t.escalated_at ? "astreinte prévenue" : null, t.kam_notified_at ? "KAM prévenu" : null]
          .filter(Boolean)
          .join(", "),
        compte: t.from_name ?? t.from_email,
        texte: t.summary ? `${t.category ?? "réclamation"} : ${t.summary.replace(/\s+/g, " ").slice(0, 140)}` : t.category,
      };
    }),
  ].sort((a, b) => b.quand.localeCompare(a.quand));

  // Les séries de tests lancées depuis le studio : du vrai travail des agents, lu dans agent_test_runs.
  const series = new Map<string, { agent: string; quand: string; total: number; reussis: number }>();
  for (const r of resSeries.data ?? []) {
    const slug = versions.find((v) => v.version_id === r.version_id)?.agent_slug;
    if (!slug || !r.lance_le) continue;
    const cle = `${slug}|${r.lance_le}`;
    const s = series.get(cle) ?? { agent: slug, quand: r.lance_le, total: 0, reussis: 0 };
    s.total += 1;
    if (r.reussi) s.reussis += 1;
    series.set(cle, s);
  }
  const evenementsTests: Evenement[] = [...series.entries()].map(([cle, s]) => ({
    id: `s${cle}`,
    quand: s.quand,
    agent: s.agent,
    libelle: "Série de tests dans le studio",
    statut: `${s.reussis} sur ${s.total} réussis`,
    compte: null,
    texte: "Cas de test passés sur la version publiée",
  }));

  // Simulation : ce que chaque agent ferait à son prochain passage, calculé à partir de la base. Rien n'est écrit.
  const euros = (n: number) => `${new Intl.NumberFormat("fr-FR").format(Math.round(n))} euros`;
  const dernieres = new Map<number, string>();
  for (const a of resActivites.data ?? []) if (a.deal_id !== null && !dernieres.has(a.deal_id)) dernieres.set(a.deal_id, a.occurred_at);
  const limiteDormant = maintenant - 45 * 24 * 3600 * 1000;
  const simulations: Evenement[] = [
    ...(resGroupes.data ?? []).map((g) => ({
      id: `sim1-${g.groupe_id}`,
      quand: new Date(maintenant).toISOString(),
      agent: "activation-des-contrats",
      libelle: "Proposerait une action au KAM",
      statut: `simulation, à valider par ${g.kam ?? "le KAM"}`,
      compte: g.groupe,
      texte: `capture de ${String(g.taux_capture_pct ?? 0).replace(".", ",")} % : ${euros(Number(g.ca_12_mois ?? 0))} réservés sur ${euros(Number(g.ca_annuel_contrat ?? 0))} prévus au contrat, pays couverts ${g.pays_couverts ?? "non renseignés"}`,
      simulation: true,
    })),
    ...(resNonNotes.data ?? []).map((l) => ({
      id: `sim2-${l.lead_id}`,
      quand: new Date(maintenant).toISOString(),
      agent: "conquete-internationale",
      libelle: "Noterait et répondrait à ce lead",
      statut: "simulation, lead pas encore noté",
      compte: l.company_name,
      texte: `${l.first_name ?? ""} ${l.last_name ?? ""}`.trim() || null,
      simulation: true,
    })),
    ...(resDeals.data ?? [])
      .filter((d) => {
        const der = dernieres.get(d.deal_id);
        return !der || new Date(der).getTime() < limiteDormant;
      })
      .map((d) => {
        const der = dernieres.get(d.deal_id);
        const jours = der ? Math.floor((maintenant - new Date(der).getTime()) / 86400000) : null;
        return {
          id: `sim4-${d.deal_id}`,
          quand: new Date(maintenant).toISOString(),
          agent: "compte-rendu",
          libelle: "Enverrait un rappel : deal qui dort",
          statut: "simulation, rappel Slack au commercial",
          compte: (d.companies as { nom: string } | null)?.nom ?? null,
          texte: `deal ${d.type ?? ""} à l'étape ${d.stage ?? "?"}${d.amount ? `, ${euros(Number(d.amount))}` : ""}, ${jours === null ? "aucune activité enregistrée" : `sans activité depuis ${jours} jours`}`,
          simulation: true,
        };
      }),
  ];
  const fil: Evenement[] = [...simulations, ...[...evenements, ...evenementsTests].sort((a, b) => b.quand.localeCompare(a.quand))];

  const duJour = (iso: string | null) => Boolean(iso && iso >= debutJour);
  const testsAgent = (slug: string) => {
    const ids = versions.filter((v) => v.agent_slug === slug).map((v) => v.version_id);
    return testsDuJour.filter((t) => t.version_id !== null && ids.includes(t.version_id)).length;
  };
  const actionsDuJour = (journal: string) => actions.filter((a) => a.agent === journal && duJour(a.created_at)).length;
  const ticketsJour = tickets.filter((t) => duJour(t.received_at));
  const delais = ticketsJour.filter((t) => t.first_response_at).map((t) => (new Date(t.first_response_at as string).getTime() - new Date(t.received_at).getTime()) / 1000);

  // Ce que chaque agent a fait aujourd'hui : uniquement des chiffres lus dans la base.
  const aujourdhui: Record<string, Fiche["aujourdhui"]> = {
    "activation-des-contrats": [
      { libelle: "Analyses aujourd'hui", valeur: String(testsAgent("activation-des-contrats") + actionsDuJour("activation des contrats")) },
      { libelle: "Groupes sous contrat suivis", valeur: String(kpi1?.groupes_sous_contrat ?? 0) },
      { libelle: "Capture des budgets signés", valeur: pct(kpi1?.taux_capture_pct) },
    ],
    "conquete-internationale": [
      { libelle: "Leads répondus aujourd'hui", valeur: String(reponses.filter((l) => duJour(l.first_response_at)).length) },
      { libelle: "Signaux d'achat trouvés", valeur: String(resSignaux.count ?? 0) },
      { libelle: "P1 qui attendent un appel", valeur: String(resP1.count ?? 0) },
    ],
    reclamations: [
      { libelle: "Réclamations aujourd'hui", valeur: String(ticketsJour.length) },
      { libelle: "Délai moyen de réponse", valeur: delais.length ? secondes(delais.reduce((s, d) => s + d, 0) / delais.length) : "aucune encore" },
      { libelle: "Urgences escaladées", valeur: String(ticketsJour.filter((t) => t.escalated_at).length) },
    ],
    "compte-rendu": [
      { libelle: "Analyses aujourd'hui", valeur: String(testsAgent("compte-rendu") + actionsDuJour("compte rendu")) },
      { libelle: "Deals qui dorment", valeur: String(kpi4?.deals_dormants ?? 0) },
      { libelle: "Rendez-vous avec une suite", valeur: pct(kpi4?.rdv_avec_prochaine_action_pct_30j) },
    ],
  };

  const ilots: AgentIle[] = AGENTS.map((def) => {
    const siens = evenements.filter((e) => e.agent === def.slug);
    const derniere = siens[0]?.quand ?? null;
    const aValider = siens.filter((e) => e.statut === "à valider").length;
    const recent = derniere && maintenant - new Date(derniere).getTime() < FENETRE_TRAVAIL_MS;
    let etat: AgentIle["etat"] = "veille";
    let bulle = def.veille;
    if (recent) {
      etat = "travaille";
      bulle = siens[0].libelle;
    } else if (aValider > 0) {
      etat = "attend";
      bulle = aValider > 1 ? `${aValider} propositions à valider` : "Une proposition à valider";
    }
    return {
      slug: def.slug, journal: def.journal, numero: def.numero, nom: def.nom, responsable: def.responsable, ile: def.ile,
      etat, bulle, aValider, derniere, tests: def.tests,
      fiche: { ...def.fiche, aujourdhui: aujourdhui[def.slug] },
    };
  });

  const initial = AGENTS.some((a) => a.slug === agentDemande) ? (agentDemande as string) : null;

  return (
    <div className="space-y-6">
      <EnDirect tables={["agent_actions", "leads", "support_tickets"]} />
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-[760px]">
          <h1 className="text-xl font-semibold">Îles des agents</h1>
          <p className="mt-1 text-sm text-texte-2">Les quatre agents sont actifs. Clique sur une île pour voir ce que l&apos;agent fait et ce qu&apos;il a fait aujourd&apos;hui.</p>
        </div>
      </header>
      <IlesAgents agents={ilots} evenements={fil} maintenant={maintenant} initial={initial} />
    </div>
  );
}
