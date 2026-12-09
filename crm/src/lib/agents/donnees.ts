import { createClient, verifier } from "@/lib/supabase/server";
import type { Json, Tables } from "@/lib/database.types";
import type { ConfigAgent } from "./config";

export type Agent = Tables<"agents">;
export type Version = Tables<"agent_versions">;
export type CasDeTest = Tables<"agent_test_cases">;
export type EssaiEnregistre = Tables<"agent_test_runs">;
export type LigneTableau = Tables<"v_agents_tableau">;
export type ResultatTests = { reussis: number; total: number; critiques_ok: boolean; lance_le: string };

export type Kpi = {
  role: "résultat" | "levier" | "qualité";
  nom: string;
  formule: string;
  depart: string;
  cible: string;
  vue: string | null;
  colonne: string | null;
  unite: "euros" | "pourcentage" | string;
};

export const lireKpis = (kpis: Json): Kpi[] => (Array.isArray(kpis) ? (kpis as unknown as Kpi[]) : []);
export const lireResultat = (r: Json | null): ResultatTests | null =>
  r && typeof r === "object" && !Array.isArray(r) && "total" in r ? (r as unknown as ResultatTests) : null;
export const lireConfig = (c: Json): ConfigAgent => c as unknown as ConfigAgent;

/** Qui est connecté, et peut-il modifier cet agent ? (la base décide : peut_modifier_agent). */
export async function droits(slug: string) {
  const supabase = await createClient();
  const [{ data: email }, { data: peut }] = await Promise.all([
    supabase.rpc("email_membre"),
    supabase.rpc("peut_modifier_agent", { p_slug: slug }),
  ]);
  return { email: email ?? null, peutModifier: peut === true };
}

/** Les valeurs du jour des KPIs d'un agent, lues dans sa vue (une ligne). */
export async function valeursKpis(kpis: Kpi[]): Promise<Record<string, number | null>> {
  const supabase = await createClient();
  const valeurs: Record<string, number | null> = {};
  const vues = [...new Set(kpis.map((k) => k.vue).filter((v): v is string => Boolean(v)))];
  for (const vue of vues) {
    if (vue !== "v_kpi_activation_des_contrats" && vue !== "v_kpi_compte_rendu") continue;
    const { data } = await supabase.from(vue).select("*").maybeSingle();
    for (const k of kpis.filter((x) => x.vue === vue && x.colonne)) {
      const v = (data as Record<string, unknown> | null)?.[k.colonne!];
      valeurs[k.colonne!] = typeof v === "number" ? v : null;
    }
  }
  return valeurs;
}

export async function seriesHebdo(slug: string) {
  const supabase = await createClient();
  const lignes = verifier(await supabase.from("v_kpi_agents_hebdo").select("*").eq("agent_slug", slug).order("semaine"), "tendance des KPIs");
  const series: Record<string, { semaine: string; valeur: number | null }[]> = {};
  for (const l of lignes) (series[l.kpi ?? ""] ??= []).push({ semaine: l.semaine ?? "", valeur: l.valeur });
  return series;
}

export async function requetesKpis(vues: string[]) {
  if (vues.length === 0) return {} as Record<string, string>;
  const supabase = await createClient();
  const lignes = verifier(await supabase.from("v_requetes_kpis").select("vue, requete").in("vue", vues), "requêtes des KPIs");
  return Object.fromEntries(lignes.map((l) => [l.vue ?? "", l.requete ?? ""]));
}
