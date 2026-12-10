import { createClient, verifier } from "@/lib/supabase/server";
import type { Version } from "@/lib/agents/donnees";
import { lireResultat } from "@/lib/agents/donnees";
import { TableauTests, type LigneCas } from "./tableau-tests";

/** Onglet « Tests » : le dernier passage de chaque cas, sur le brouillon et sur la version publiée. */
export async function OngletTests({ slug, peutModifier, versions, publieeId }: { slug: string; peutModifier: boolean; versions: Version[]; publieeId: number | null }) {
  const supabase = await createClient();
  const brouillon = versions.find((v) => v.statut === "brouillon") ?? null;
  const publiee = versions.find((v) => v.version_id === publieeId) ?? null;
  const ids = [brouillon?.version_id, publiee?.version_id].filter((x): x is number => Boolean(x));
  const [cas, runs] = await Promise.all([
    supabase.from("agent_test_cases").select("*").eq("agent_slug", slug).order("numero").then((r) => verifier(r, "cas de test")),
    ids.length
      ? supabase.from("agent_test_runs").select("run_id, version_id, cas_id, reussi, ecarts, sortie, erreur, lance_le").eq("mode", "cas de test").in("version_id", ids).order("lance_le", { ascending: false }).limit(400).then((r) => verifier(r, "passages"))
      : Promise.resolve([]),
  ]);

  // La version de référence de la page : le brouillon s'il existe, sinon la version publiée.
  const reference = brouillon ?? publiee;
  const lignes: LigneCas[] = cas.map((c) => {
    const dernier = runs.find((r) => r.cas_id === c.cas_id && r.version_id === reference?.version_id && (reference?.config_modifiee_le ? r.lance_le >= reference.config_modifiee_le : true));
    const numeroVersion = versions.find((v) => v.version_id === dernier?.version_id)?.numero ?? null;
    return {
      cas_id: c.cas_id,
      numero: c.numero,
      situation: c.situation,
      critique: c.critique,
      actif: c.actif,
      entree: c.entree,
      attendu: c.attendu,
      dernier: dernier
        ? { reussi: dernier.reussi, ecarts: (dernier.ecarts as string[] | null) ?? [], sortie: dernier.sortie, erreur: dernier.erreur, version: numeroVersion, lance_le: dernier.lance_le }
        : null,
    };
  });
  const r = lireResultat(reference?.resultat_tests ?? null);
  const critiques = cas.filter((c) => c.critique && c.actif).map((c) => c.numero);
  const phrase = r && reference
    ? `${r.reussis} sur ${r.total} sur ${reference.statut === "brouillon" ? `le brouillon de la version ${reference.numero}` : `la version ${reference.numero} publiée`}.`
    : reference
      ? `Aucun passage complet sur ${reference.statut === "brouillon" ? `le brouillon de la version ${reference.numero}` : `la version ${reference.numero}`}.`
      : "Aucune version.";

  return (
    <TableauTests
      slug={slug}
      phrase={`${phrase} Seuil : 9 sur ${cas.filter((c) => c.actif).length} et aucun échec sur les cas critiques ${critiques.join(", ")}.`}
      lignes={lignes}
      peutModifier={peutModifier}
      brouillon={brouillon ? { id: brouillon.version_id, numero: brouillon.numero } : null}
      publiee={publiee ? { id: publiee.version_id, numero: publiee.numero } : null}
      resultatOk={Boolean(r && r.reussis >= 9 && r.critiques_ok)}
    />
  );
}
