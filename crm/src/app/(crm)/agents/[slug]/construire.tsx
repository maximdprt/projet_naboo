import { createClient, verifier } from "@/lib/supabase/server";
import type { ConfigAgent, SlugStudio } from "@/lib/agents/config";
import type { ResultatTests } from "@/lib/agents/donnees";
import genere from "@/lib/agents/genere.json";
import { Editeur, type VersionEditeur } from "./editeur";

/** Onglet « Construire » : charge ce que l'éditeur et l'essai affichent, puis passe la main au composant client. */
export async function Construire({
  slug,
  agentNom,
  peutModifier,
  versions,
  publieeId,
  email,
}: {
  slug: SlugStudio;
  agentNom: string;
  peutModifier: boolean;
  versions: { version_id: number; numero: number; statut: string; note: string | null; config: ConfigAgent; resultat: ResultatTests | null }[];
  publieeId: number | null;
  email: string | null;
}) {
  const supabase = await createClient();
  const [modeles, cas] = await Promise.all([
    supabase.from("modeles_autorises").select("modele, description").eq("actif", true).order("modele").then((r) => verifier(r, "modèles")),
    supabase.from("agent_test_cases").select("cas_id, numero, situation, entree, critique, actif").eq("agent_slug", slug).order("numero").then((r) => verifier(r, "cas de test")),
  ]);

  // Agent 1 : les groupes du CRM qui ont un contrat gagné ; agent 4 : les comptes, pour les suggestions.
  let groupes: { id: number; nom: string }[] = [];
  let comptes: string[] = [];
  if (slug === "activation-des-contrats") {
    const deals = verifier(
      await supabase.from("deals").select("company_id, companies(id, nom, filiale)").eq("stage", "gagné").in("type", ["multinational", "renouvellement"]),
      "contrats gagnés",
    );
    const ids = new Set<number>();
    for (const d of deals) {
      const c = d.companies as { id: number; nom: string; filiale: number | null } | null;
      if (c) ids.add(c.filiale ?? c.id);
    }
    if (ids.size) {
      groupes = verifier(await supabase.from("companies").select("id, nom").in("id", [...ids]).order("nom"), "groupes");
    }
  } else {
    comptes = verifier(await supabase.from("companies").select("nom").order("nom").limit(500), "comptes").map((c) => c.nom);
  }

  const g = (genere as Record<string, unknown>)[slug] as { schema: unknown; exemple: { titre: string; donnees: unknown; message: string } } | undefined;

  const parVersion: VersionEditeur[] = versions.map((v) => ({ ...v }));
  return (
    <Editeur
      slug={slug}
      agentNom={agentNom}
      peutModifier={peutModifier}
      versions={parVersion}
      publieeId={publieeId}
      email={email}
      modeles={modeles}
      cas={cas.map((c) => ({ cas_id: c.cas_id, numero: c.numero, situation: c.situation, entree: c.entree as Record<string, unknown>, critique: c.critique, actif: c.actif }))}
      groupes={groupes}
      comptes={comptes}
      schema={g?.schema ?? null}
      exemple={g?.exemple ?? null}
    />
  );
}
