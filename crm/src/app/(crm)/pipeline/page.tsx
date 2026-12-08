import { createClient, verifier } from "@/lib/supabase/server";
import { bandePays, perimetre } from "@/lib/bande";
import { joursEntre, lirePays } from "@/lib/naboo";
import { EnTete, EtatVide, Panneau } from "@/components/ui";
import { LegendeBande } from "@/components/bande-pays";
import { Tableau, type CarteDeal } from "./tableau";

export const metadata = { title: "Pipeline | Naboo CRM" };

const SEUIL_INACTIVITE = 45;

export default async function PagePipeline() {
  const supabase = await createClient();
  const [rd, rc, ra] = await Promise.all([
    supabase.from("deals").select("*"),
    supabase.from("companies").select("*"),
    supabase.from("activities").select("deal_id, occurred_at").not("deal_id", "is", null),
  ]);
  const deals = verifier(rd, "deals");
  const companies = verifier(rc, "comptes");
  const activites = verifier(ra, "activités");

  const derniere = new Map<number, string>();
  for (const a of activites) {
    if (a.deal_id === null) continue;
    const prev = derniere.get(a.deal_id);
    if (!prev || a.occurred_at > prev) derniere.set(a.deal_id, a.occurred_at);
  }
  const parId = new Map(companies.map((c) => [c.id, c]));

  const cartes: CarteDeal[] = deals.map((d) => {
    const compte = d.company_id !== null ? parId.get(d.company_id) : undefined;
    const groupeId = compte ? (compte.filiale ?? compte.id) : null;
    const membres = groupeId !== null ? perimetre(companies, groupeId) : [];
    const idsMembres = new Set(membres.map((m) => m.id));
    const bande = bandePays(membres, deals.filter((x) => x.company_id !== null && idsMembres.has(x.company_id)));
    const etatPays = new Map(bande.map((p) => [p.pays, p.etat]));
    const der = derniere.get(d.deal_id);
    return {
      id: d.deal_id,
      compteId: compte?.id ?? null,
      compte: compte?.nom ?? "Compte inconnu",
      type: d.type,
      etape: d.stage,
      montant: d.amount ?? 0,
      probabilite: d.probability ?? 0,
      echeance: d.close_date,
      raisonPerte: d.lost_reason,
      pays: lirePays(d.countries_covered).map((p) => ({ pays: p, etat: etatPays.get(p) ?? "nego" })),
      joursSansActivite: der ? joursEntre(der) : null,
      inactif: (d.stage === "découverte" || d.stage === "proposition" || d.stage === "négociation") && (!der || joursEntre(der) > SEUIL_INACTIVITE),
    };
  });

  return (
    <>
      <EnTete
        titre="Pipeline"
        question="Où en est chaque deal, et lesquels n'avancent plus ?"
        actions={<LegendeBande />}
      />
      {cartes.length === 0 ? (
        <Panneau>
          <EtatVide titre="Aucun deal" texte="Ouvrir un pays depuis une fiche compte pour créer le premier deal." />
        </Panneau>
      ) : (
        <Tableau cartes={cartes} />
      )}
    </>
  );
}
