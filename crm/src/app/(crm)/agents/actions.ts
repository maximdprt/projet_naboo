"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { Json } from "@/lib/database.types";
import { appelerTestN8n, type ReponseEssai } from "@/lib/agents/n8n";
import { estSlugStudio, validerConfig, type ConfigAgent, type SlugStudio } from "@/lib/agents/config";

export type RetourStudio = { ok: boolean; message: string; cle: number; versionId?: number };
const ok = (message: string, versionId?: number): RetourStudio => ({ ok: true, message, cle: Date.now(), versionId });
const ko = (message: string): RetourStudio => ({ ok: false, message, cle: Date.now() });
const json = (v: unknown) => v as Json;

function chemin(slug: string) {
  revalidatePath(`/agents/${slug}`);
  revalidatePath("/agents");
}

async function modelesAutorises() {
  const supabase = await createClient();
  const { data } = await supabase.from("modeles_autorises").select("modele").eq("actif", true);
  return (data ?? []).map((m) => m.modele);
}

/** Enregistre le brouillon : met à jour le brouillon en cours, ou crée la version suivante. Note obligatoire. */
export async function enregistrerBrouillon(slug: string, config: ConfigAgent, note: string): Promise<RetourStudio> {
  if (!estSlugStudio(slug)) return ko("Agent inconnu.");
  const n = note.trim();
  if (!n) return ko("Écris en une phrase ce qui change dans cette version.");
  const erreurs = validerConfig(slug, config, await modelesAutorises());
  if (erreurs.length) return ko(erreurs[0]);
  const supabase = await createClient();
  const { data: email } = await supabase.rpc("email_membre");
  const { data: brouillon } = await supabase.from("agent_versions").select("version_id, numero").eq("agent_slug", slug).eq("statut", "brouillon").maybeSingle();
  if (brouillon) {
    const { error } = await supabase.from("agent_versions").update({ config: json(config), note: n }).eq("version_id", brouillon.version_id);
    if (error) return ko(`Enregistrement impossible : ${error.message}`);
    chemin(slug);
    return ok(`Brouillon de la version ${brouillon.numero} enregistré. Les tests sont à relancer.`, brouillon.version_id);
  }
  const { data: derniere } = await supabase.from("agent_versions").select("numero").eq("agent_slug", slug).order("numero", { ascending: false }).limit(1).maybeSingle();
  const numero = (derniere?.numero ?? 0) + 1;
  const { data, error } = await supabase
    .from("agent_versions")
    .insert({ agent_slug: slug, numero, config: json(config), note: n, cree_par: email ?? null })
    .select("version_id")
    .single();
  if (error) return ko(`Enregistrement impossible : ${error.message}`);
  chemin(slug);
  return ok(`Brouillon de la version ${numero} créé.`, data.version_id);
}

export type RetourEssai = { ok: true; reponse: ReponseEssai; duree_ms: number } | { ok: false; erreur: string };

/** Essai libre : rien n'est envoyé, rien n'est écrit dans le CRM. L'essai est enregistré dans agent_test_runs. */
export async function essayer(slug: string, config: ConfigAgent, entree: Record<string, unknown>, versionId: number | null): Promise<RetourEssai> {
  if (!estSlugStudio(slug)) return { ok: false, erreur: "Agent inconnu." };
  const supabase = await createClient();
  const { data: email } = await supabase.rpc("email_membre");
  if (!email) return { ok: false, erreur: "Réservé à l'équipe." };
  const r = await appelerTestN8n(slug, { config, entree, attendu: null });
  await supabase.from("agent_test_runs").insert({
    version_id: versionId,
    config_essayee: versionId ? null : json(config),
    mode: "essai libre",
    entree: json(entree),
    sortie: r.ok ? json(r.reponse) : null,
    verification: r.ok ? json(r.reponse.verification) : null,
    latence_ms: r.ok ? r.duree_ms : null,
    jetons: r.ok ? r.reponse.jetons : null,
    erreur: r.ok ? (r.reponse.erreur ?? null) : r.erreur,
    lance_par: email,
  });
  return r.ok ? { ok: true, reponse: r.reponse, duree_ms: r.duree_ms } : { ok: false, erreur: r.erreur };
}

export type RetourCas = { casId: number; numero: number; reussi: boolean | null; ecarts: string[]; erreur: string | null };

/** Lance un cas de test sur une version enregistrée (la config vient de la base, pas du navigateur). */
export async function lancerCas(slug: string, versionId: number, casId: number): Promise<RetourCas> {
  const supabase = await createClient();
  const [{ data: email }, { data: version }, { data: cas }] = await Promise.all([
    supabase.rpc("email_membre"),
    supabase.from("agent_versions").select("config, agent_slug").eq("version_id", versionId).maybeSingle(),
    supabase.from("agent_test_cases").select("*").eq("cas_id", casId).maybeSingle(),
  ]);
  if (!email || !version || !cas || version.agent_slug !== slug || cas.agent_slug !== slug || !estSlugStudio(slug)) {
    return { casId, numero: cas?.numero ?? 0, reussi: null, ecarts: [], erreur: "Cas ou version introuvable." };
  }
  const entree = { ...(cas.entree as Record<string, unknown>), cas: cas.numero };
  const r = await appelerTestN8n(slug as SlugStudio, { config: version.config, entree, attendu: cas.attendu });
  const reussi = r.ok ? (r.reponse.comparaison?.reussi ?? false) : null;
  const ecarts = r.ok ? (r.reponse.comparaison?.ecarts ?? (r.reponse.erreur ? [r.reponse.erreur] : [])) : [];
  await supabase.from("agent_test_runs").insert({
    version_id: versionId,
    mode: "cas de test",
    cas_id: casId,
    entree: json(entree),
    sortie: r.ok ? json(r.reponse) : null,
    verification: r.ok ? json(r.reponse.verification) : null,
    reussi,
    ecarts: json(ecarts),
    latence_ms: r.ok ? r.duree_ms : null,
    jetons: r.ok ? r.reponse.jetons : null,
    erreur: r.ok ? null : r.erreur,
    lance_par: email,
  });
  return { casId, numero: cas.numero, reussi, ecarts, erreur: r.ok ? null : r.erreur };
}

/** Fin d'un passage des tests : la base calcule le résultat (dernier passage de chaque cas) et l'écrit sur la version. */
export async function terminerTests(slug: string, versionId: number): Promise<RetourStudio> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("enregistrer_resultat_tests", { p_version_id: versionId });
  if (error) return ko(error.message);
  chemin(slug);
  const r = data as { reussis?: number; total?: number } | null;
  return r?.total ? ok(`${r.reussis} sur ${r.total}.`, versionId) : ko("Aucun cas n'a pu être lancé.");
}

export async function publier(slug: string, versionId: number): Promise<RetourStudio> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("publier_version", { p_version_id: versionId });
  if (error) return ko(error.message);
  chemin(slug);
  return ok("Version publiée : n8n l'exécute dès son prochain passage.", versionId);
}

export async function changerStatut(slug: string, statut: "en pause" | "actif"): Promise<RetourStudio> {
  const supabase = await createClient();
  const { data: agent } = await supabase.from("agents").select("version_publiee_id").eq("slug", slug).maybeSingle();
  if (statut === "actif" && !agent?.version_publiee_id) return ko("Publie une version avant de réactiver l'agent.");
  const { data, error } = await supabase.from("agents").update({ statut }).eq("slug", slug).select("slug");
  if (error) return ko(error.message);
  if (!data?.length) return ko("Seul l'owner de l'agent ou un admin peut changer son statut.");
  chemin(slug);
  return ok(statut === "en pause" ? "Agent en pause : il ne fera plus aucune proposition." : "Agent réactivé.");
}

/** Repartir d'une version : le brouillon (créé ou remplacé) copie sa configuration. Il faut ensuite tester et publier. */
export async function repartirDe(slug: string, versionId: number): Promise<RetourStudio> {
  const supabase = await createClient();
  const { data: source } = await supabase.from("agent_versions").select("config, numero, agent_slug").eq("version_id", versionId).maybeSingle();
  if (!source || source.agent_slug !== slug) return ko("Version introuvable.");
  return enregistrerBrouillon(slug, source.config as unknown as ConfigAgent, `Repart de la version ${source.numero}.`);
}

function lireJson(texte: FormDataEntryValue | null): { ok: true; valeur: Json } | { ok: false } {
  try {
    return { ok: true, valeur: JSON.parse(String(texte ?? "")) as Json };
  } catch {
    return { ok: false };
  }
}

/** Crée ou modifie un cas de test (owner et admin ; la RLS refuse les autres). */
export async function enregistrerCas(slug: string, casId: number | null, _prev: RetourStudio | null, formData: FormData): Promise<RetourStudio> {
  const situation = String(formData.get("situation") ?? "").trim();
  const entree = lireJson(formData.get("entree"));
  const attendu = lireJson(formData.get("attendu"));
  if (!situation) return ko("Décris la situation en une phrase.");
  if (!entree.ok) return ko("L'entrée n'est pas un JSON valide.");
  if (!attendu.ok) return ko("L'attendu n'est pas un JSON valide.");
  const critique = formData.get("critique") === "on";
  const actif = formData.get("actif") !== "off";
  const supabase = await createClient();
  if (casId) {
    const { data, error } = await supabase.from("agent_test_cases").update({ situation, entree: entree.valeur, attendu: attendu.valeur, critique, actif }).eq("cas_id", casId).select("cas_id");
    if (error) return ko(error.message);
    if (!data?.length) return ko("Seul l'owner de l'agent ou un admin peut modifier un cas.");
  } else {
    const { data: dernier } = await supabase.from("agent_test_cases").select("numero").eq("agent_slug", slug).order("numero", { ascending: false }).limit(1).maybeSingle();
    const { error } = await supabase.from("agent_test_cases").insert({ agent_slug: slug, numero: (dernier?.numero ?? 0) + 1, situation, entree: entree.valeur, attendu: attendu.valeur, critique });
    if (error) return ko(error.message.includes("row-level") ? "Seul l'owner de l'agent ou un admin peut ajouter un cas." : error.message);
  }
  chemin(slug);
  return ok(casId ? "Cas enregistré." : "Cas ajouté.");
}

export async function basculerCas(slug: string, casId: number, actif: boolean): Promise<RetourStudio> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("agent_test_cases").update({ actif }).eq("cas_id", casId).select("cas_id");
  if (error) return ko(error.message);
  if (!data?.length) return ko("Seul l'owner de l'agent ou un admin peut désactiver un cas.");
  chemin(slug);
  return ok(actif ? "Cas réactivé." : "Cas désactivé : il ne compte plus dans les tests.");
}

type ChampFiche = "probleme" | "metrique" | "donnees_crm" | "donnees_externes" | "preuve_3_4_mois" | "ou_on_le_voit";

export async function enregistrerFiche(slug: string, _prev: RetourStudio | null, formData: FormData): Promise<RetourStudio> {
  const champ = (c: ChampFiche) => String(formData.get(c) ?? "").trim() || null;
  const maj = {
    probleme: champ("probleme"),
    metrique: champ("metrique"),
    donnees_crm: champ("donnees_crm"),
    donnees_externes: champ("donnees_externes"),
    preuve_3_4_mois: champ("preuve_3_4_mois"),
    ou_on_le_voit: champ("ou_on_le_voit"),
    beneficiaires: String(formData.get("beneficiaires") ?? "").split("\n").map((l) => l.trim()).filter(Boolean),
  };
  const supabase = await createClient();
  const { data, error } = await supabase.from("agents").update(maj).eq("slug", slug).select("slug");
  if (error) return ko(error.message);
  if (!data?.length) return ko("Seul l'owner de l'agent ou un admin peut modifier la fiche.");
  chemin(slug);
  return ok("Fiche enregistrée.");
}
