import { Suspense } from "react";
import { createClient, verifier } from "@/lib/supabase/server";
import { construireComptes } from "@/lib/comptes";
import { INDICES, STATUTS_COMPANY } from "@/lib/naboo";
import { EnTete, EtatVide, Panneau } from "@/components/ui";
import { LegendeBande } from "@/components/bande-pays";
import { FiltreUrl } from "@/components/filtre-url";
import { Recherche } from "@/components/recherche";
import { CaseUrl } from "@/components/case-url";
import { TableauComptes } from "./tableau-comptes";

export const metadata = { title: "Comptes | Naboo CRM" };

export default async function PageComptes({ searchParams }: PageProps<"/comptes">) {
  const sp = await searchParams;
  const indice = typeof sp.indice === "string" ? sp.indice : "";
  const statut = typeof sp.statut === "string" ? sp.statut : "";
  const q = typeof sp.q === "string" ? sp.q.trim().toLowerCase() : "";
  const aOuvrirSeul = sp.ouvrir === "1";

  const supabase = await createClient();
  const [rc, rd, re] = await Promise.all([
    supabase.from("companies").select("*").order("nom"),
    supabase.from("deals").select("*"),
    supabase.from("events").select("*"),
  ]);
  const toutes = construireComptes(verifier(rc, "comptes"), verifier(rd, "deals"), verifier(re, "événements"));

  const lignes = toutes
    .filter((l) => !indice || l.groupe.type === indice)
    .filter((l) => !statut || l.groupe.statut === statut)
    .filter((l) => !aOuvrirSeul || l.aOuvrir.length > 0)
    .filter((l) => !q || l.groupe.nom.toLowerCase().includes(q) || l.filiales.some((f) => f.nom.toLowerCase().includes(q)))
    // Liste de travail du pari : le plus de pays à ouvrir d'abord.
    .sort((a, b) => b.aOuvrir.length - a.aOuvrir.length || b.pipelinePondere - a.pipelinePondere || a.groupe.nom.localeCompare(b.groupe.nom, "fr"));

  const totalAOuvrir = toutes.reduce((s, l) => s + l.aOuvrir.length, 0);

  return (
    <>
      <EnTete
        titre="Comptes"
        question={`Quel groupe signer en contrat multinational, et dans quels pays ? ${totalAOuvrir} pays à ouvrir sur ${toutes.length} groupes.`}
      />
      <Suspense>
        <div className="mb-4 flex flex-wrap items-end gap-3">
          <Recherche />
          <FiltreUrl nom="indice" libelle="Indice" options={INDICES.filter((i) => i !== "aucun").map((i) => ({ valeur: i, libelle: i }))} largeur="w-40" />
          <FiltreUrl nom="statut" libelle="Statut" options={STATUTS_COMPANY.map((s) => ({ valeur: s, libelle: s }))} largeur="w-40" />
          <CaseUrl nom="ouvrir" libelle="Avec des pays à ouvrir" />
          <div className="ml-auto pb-2">
            <LegendeBande />
          </div>
        </div>
      </Suspense>
      <Panneau sansMarge>
        {lignes.length === 0 ? (
          <EtatVide titre="Aucun groupe ne correspond" texte="Retirer un filtre ou modifier la recherche." />
        ) : (
          <TableauComptes lignes={lignes} />
        )}
      </Panneau>
    </>
  );
}
