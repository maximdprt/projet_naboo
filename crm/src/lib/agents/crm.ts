// Les agents reliés aux écrans du CRM (accueil, fiche compte, pipeline, navigation).
// Le front ne calcule aucun KPI : il lit agent_actions et les vues des agents, et met en forme.
import type { Json } from "@/lib/database.types";
import { createClient, verifier } from "@/lib/supabase/server";

/** agent_actions.agent (nom du journal) vers le slug du studio. */
export const SLUG_PAR_JOURNAL: Record<string, string> = {
  "activation des contrats": "activation-des-contrats",
  "compte rendu": "compte-rendu",
  réclamations: "reclamations",
  "conquête internationale": "conquete-internationale",
};

export const NOM_AGENT: Record<string, string> = {
  "activation des contrats": "Activation des contrats",
  "compte rendu": "Compte rendu",
  réclamations: "Réclamations",
  "conquête internationale": "Conquête internationale",
};

const LIBELLES_ACTION: Record<string, string> = {
  premier_evenement: "Lancer le premier événement",
  ouvrir_pays_couvert: "Ouvrir un pays couvert",
  relancer_equipe: "Relancer une équipe",
  alerter_kam: "Prévenir le KAM",
  rien: "Rien à faire",
  compte_rendu: "Compte rendu à valider",
};

export function libelleAction(action: string): string {
  return LIBELLES_ACTION[action] ?? action.replaceAll("_", " ");
}

/** Seuil des deals qui dorment : la valeur par défaut de l'agent 4 (garde_fous.seuil_deals_dormants_jours). */
export const SEUIL_DORMANT_JOURS = 45;

export type Proposition = {
  id: number;
  creeLe: string;
  agent: string;
  action: string;
  statut: string;
  compteId: number | null;
  compte: string | null;
  /** La phrase que l'agent a écrite : la raison (agent 1) ou le résumé du compte rendu (agent 4). */
  texte: string | null;
};

function texteDe(details: Json | null): string | null {
  if (!details || typeof details !== "object" || Array.isArray(details)) return null;
  const d = details as Record<string, Json | undefined>;
  const sortie = (d.sortie_corrigee ?? d.sortie) as Record<string, Json | undefined> | null | undefined;
  if (!sortie || typeof sortie !== "object" || Array.isArray(sortie)) return null;
  const t = sortie.raison ?? sortie.resume ?? sortie.message_kam ?? null;
  return typeof t === "string" ? t : null;
}

/** Lien vers l'île de l'agent (le studio n'est plus dans le CRM ; la décision se prend dans Slack). */
export function lienProposition(p: Pick<Proposition, "id" | "agent">): string {
  const slug = SLUG_PAR_JOURNAL[p.agent] ?? "";
  return slug ? `/iles?agent=${slug}` : "/iles";
}

/** Les propositions des agents, les plus récentes d'abord. */
export async function lirePropositions({
  statut,
  agents,
  compteIds,
  limite = 5,
}: {
  statut?: string;
  agents?: string[];
  compteIds?: number[];
  limite?: number;
}): Promise<Proposition[]> {
  const supabase = await createClient();
  let q = supabase
    .from("agent_actions")
    .select("action_id, created_at, agent, action, status, company_id, details, companies(nom)")
    .neq("action", "rien")
    .order("created_at", { ascending: false })
    .limit(limite);
  if (statut) q = q.eq("status", statut);
  if (agents?.length) q = q.in("agent", agents);
  if (compteIds?.length) q = q.in("company_id", compteIds);
  const lignes = verifier(await q, "propositions des agents");
  return lignes.map((l) => ({
    id: l.action_id,
    creeLe: l.created_at,
    agent: l.agent,
    action: l.action ?? "",
    statut: l.status,
    compteId: l.company_id,
    compte: (l.companies as { nom: string } | null)?.nom ?? null,
    texte: texteDe(l.details),
  }));
}

/** Nombre de propositions qui attendent un oui humain (navigation et accueil). */
export async function compterAValider(): Promise<number> {
  const supabase = await createClient();
  const { count } = await supabase.from("agent_actions").select("action_id", { count: "exact", head: true }).eq("status", "à valider");
  return count ?? 0;
}

/** Le SQL d'une vue, lu dans le catalogue (v_requetes_kpis) : l'encadrant veut voir la requête. */
export async function requeteDe(vue: string): Promise<string | null> {
  const supabase = await createClient();
  const { data } = await supabase.from("v_requetes_kpis").select("requete").eq("vue", vue).maybeSingle();
  return data?.requete ?? null;
}
