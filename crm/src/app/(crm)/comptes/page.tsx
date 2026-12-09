import { createClient, verifier } from "@/lib/supabase/server";
import { construireComptes } from "@/lib/comptes";
import { INDICES, STATUTS_COMPANY } from "@/lib/naboo";
import { EnTete, EtatVide, Panneau } from "@/components/ui";
import { LegendeBande } from "@/components/bande-pays";
import { BarreFiltres } from "@/components/barre-filtres";
import Link from "next/link";
import { formatNombre } from "@/lib/naboo";
import { TableauComptes } from "./tableau-comptes";
import { CartePays } from "./carte-pays";

export const metadata = { title: "Comptes | Naboo CRM" };

export default async function PageComptes({ searchParams }: PageProps<"/comptes">) {
  const sp = await searchParams;
  const indice = typeof sp.indice === "string" ? sp.indice : "";
  const statut = typeof sp.statut === "string" ? sp.statut : "";
  const q = typeof sp.q === "string" ? sp.q.trim().toLowerCase() : "";
  const aOuvrirSeul = sp.ouvrir === "1";
  const responsable = typeof sp.responsable === "string" ? sp.responsable : "";
  const pays = typeof sp.pays === "string" ? sp.pays.toUpperCase() : "";
  const carte = sp.vue === "carte";
  const triPotentiel = sp.tri === "potentiel";

  const supabase = await createClient();
  const [rc, rd, re, rct] = await Promise.all([
    supabase.from("companies").select("*").order("nom"),
    supabase.from("deals").select("*"),
    supabase.from("events").select("*"),
    supabase.from("contacts").select("*").eq("is_decision_maker", true),
  ]);
  const toutes = construireComptes(verifier(rc, "comptes"), verifier(rd, "deals"), verifier(re, "événements"), verifier(rct, "contacts"));

  const lignes = toutes
    .filter((l) => !indice || l.groupe.type === indice)
    .filter((l) => !statut || l.groupe.statut === statut)
    .filter((l) => !aOuvrirSeul || l.aOuvrir.length > 0)
    .filter((l) => !responsable || l.groupe.owner_id === responsable)
    .filter((l) => !pays || l.bande.some((p) => p.pays === pays))
    .filter((l) => !q || l.groupe.nom.toLowerCase().includes(q) || l.filiales.some((f) => f.nom.toLowerCase().includes(q)))
    // Liste de travail du pari : le plus de pays à ouvrir d'abord (ou le plus de potentiel multinational).
    .sort(
      (a, b) =>
        (triPotentiel ? b.potentiel - a.potentiel : 0) ||
        b.aOuvrir.length - a.aOuvrir.length ||
        b.pipelinePondere - a.pipelinePondere ||
        a.groupe.nom.localeCompare(b.groupe.nom, "fr"),
    );

  const responsables = Array.from(new Set(toutes.map((l) => l.groupe.owner_id).filter((r): r is string => Boolean(r)))).sort();
  const tousPays = Array.from(new Set(toutes.flatMap((l) => l.bande.map((p) => p.pays)))).sort();
  const totalAOuvrir = toutes.reduce((s, l) => s + l.aOuvrir.length, 0);
  const aOuvrirVisibles = lignes.reduce((s, l) => s + l.aOuvrir.length, 0);
  const groupesAOuvrir = lignes.filter((l) => l.aOuvrir.length > 0).length;
  const lienVue = (vue: "liste" | "carte") => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries(sp)) if (typeof v === "string" && k !== "vue") p.set(k, v);
    if (vue === "carte") p.set("vue", "carte");
    const qs = p.toString();
    return qs ? `/comptes?${qs}` : "/comptes";
  };

  return (
    <>
      <EnTete
        titre="Comptes"
        question={`Quel groupe signer en contrat multinational, et dans quels pays ? ${totalAOuvrir} pays à ouvrir sur ${toutes.length} groupes.`}
      />
      <BarreFiltres
        recherche={{ libelle: "Rechercher un compte", placeholder: "Nom du groupe ou d'une filiale" }}
        filtres={[
          { nom: "indice", libelle: "Indice", options: INDICES.filter((i) => i !== "aucun").map((i) => ({ valeur: i, libelle: i })), largeur: "w-36" },
          { nom: "statut", libelle: "Statut", options: STATUTS_COMPANY.map((s) => ({ valeur: s, libelle: s })), largeur: "w-36" },
          { nom: "responsable", libelle: "Responsable", options: responsables.map((r) => ({ valeur: r, libelle: r })), largeur: "w-40" },
          { nom: "pays", libelle: "Pays", options: tousPays.map((p) => ({ valeur: p, libelle: p })), largeur: "w-28" },
          ...(carte ? [] : [{ nom: "tri", libelle: "Trier par", tous: "Pays à ouvrir", options: [{ valeur: "potentiel", libelle: "Potentiel multinational" }], largeur: "w-52" }]),
        ]}
        cases={[{ nom: "ouvrir", libelle: "Avec des pays à ouvrir" }]}
        droite={<LegendeBande />}
      />
      <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
        <nav aria-label="Vue" className="inline-flex rounded-ctl border border-filet bg-surface p-0.5">
          {(["liste", "carte"] as const).map((v) => {
            const actif = (v === "carte") === carte;
            return (
              <Link
                key={v}
                href={lienVue(v)}
                scroll={false}
                aria-current={actif ? "page" : undefined}
                className={`inline-flex h-8 items-center rounded-[5px] px-3 text-sm ${actif ? "bg-texte font-semibold text-white" : "text-texte-3 hover:text-texte"}`}
              >
                {v === "liste" ? "Liste" : "Carte des pays"}
              </Link>
            );
          })}
        </nav>
        {carte ? (
          <p className="nums text-base font-semibold">
            {formatNombre(aOuvrirVisibles)} pays à ouvrir chez {formatNombre(groupesAOuvrir)} groupes. C&apos;est le réservoir de l&apos;expansion.
          </p>
        ) : null}
      </div>
      <Panneau sansMarge>
        {lignes.length === 0 ? (
          <EtatVide titre="Aucun groupe ne correspond" texte="Retirer un filtre ou modifier la recherche." />
        ) : carte ? (
          <CartePays lignes={lignes} />
        ) : (
          <TableauComptes lignes={lignes} />
        )}
      </Panneau>
    </>
  );
}
