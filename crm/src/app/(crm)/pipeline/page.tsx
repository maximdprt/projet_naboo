import Link from "next/link";
import { createClient, verifier } from "@/lib/supabase/server";
import { bandePays, perimetre } from "@/lib/bande";
import { formatEur, formatNombre, joursEntre, lirePays, TYPES_DEAL } from "@/lib/naboo";
import { BarreFiltres } from "@/components/barre-filtres";
import { EtatVide, Panneau, EnTetePage } from "@/components/ui";
import { LegendeBande } from "@/components/bande-pays";
import { EnDirect } from "@/components/en-direct";
import { Tableau, type CarteDeal } from "./tableau";

/** « A, B et C ». */

export const metadata = { title: "Pipeline | Naboo CRM" };

const SEUIL_INACTIVITE = 45;

export default async function PagePipeline({ searchParams }: PageProps<"/pipeline">) {
  const sp = await searchParams;
  const lire = (n: string) => (typeof sp[n] === "string" ? (sp[n] as string) : "");
  const [fResp, fType, fPays, q] = [lire("responsable"), lire("type"), lire("pays"), lire("q").trim().toLowerCase()];
  const seulementInactifs = lire("inactif") === "1";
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
      responsable: compte?.owner_id ?? null,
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

  const filtrees = cartes
    .filter((c) => !fResp || c.responsable === fResp)
    .filter((c) => !fType || c.type === fType)
    .filter((c) => !fPays || c.pays.some((p) => p.pays === fPays))
    .filter((c) => !seulementInactifs || c.inactif)
    .filter((c) => !q || c.compte.toLowerCase().includes(q));
  // Phrase-réponse : sur tout le pipeline, quels que soient les filtres.
  const ouverts = cartes.filter((c) => c.etape === "découverte" || c.etape === "proposition" || c.etape === "négociation");
  const pondereOuvert = ouverts.reduce((s, c) => s + c.montant * c.probabilite, 0);
  const inactifs = cartes.filter((c) => c.inactif);
  const responsables = Array.from(new Set(cartes.map((c) => c.responsable).filter((r): r is string => Boolean(r)))).sort();
  const tousPays = Array.from(new Set(cartes.flatMap((c) => c.pays.map((p) => p.pays)))).sort();

  return (
    <>
      <EnDirect tables={["deals", "activities"]} />
      <EnTetePage
        className="mb-6"
        titre="Pipeline"
        description="Où en est chaque deal, étape par étape."
        actions={<LegendeBande />}
        chiffres={[
          { libelle: "Deals ouverts", valeur: formatNombre(ouverts.length) },
          { libelle: "Montant pondéré", valeur: formatEur(pondereOuvert), detail: "montant × probabilité de signer" },
          {
            libelle: "Deals qui n'avancent plus",
            valeur: formatNombre(inactifs.length),
            detail: `sans activité depuis ${SEUIL_INACTIVITE} jours`,
            alerte: inactifs.length > 0,
            href: inactifs.length > 0 ? "/pipeline?inactif=1" : undefined,
          },
        ]}
      />
      <BarreFiltres
        recherche={{ libelle: "Rechercher", placeholder: "Nom du compte" }}
        filtres={[
          { nom: "responsable", libelle: "Responsable", options: responsables.map((r) => ({ valeur: r, libelle: r })), largeur: "w-40" },
          { nom: "type", libelle: "Type de deal", options: TYPES_DEAL.map((t) => ({ valeur: t, libelle: t })), largeur: "w-40" },
          { nom: "pays", libelle: "Pays couvert", options: tousPays.map((p) => ({ valeur: p, libelle: p })), largeur: "w-28" },
        ]}
        cases={[{ nom: "inactif", libelle: "Sans activité depuis 45 jours" }]}
      />
      {cartes.length === 0 ? (
        <Panneau>
          <EtatVide
            titre="Aucun deal"
            texte="Ouvrir un pays depuis une fiche compte pour créer le premier deal."
            action={
              <Link href="/comptes" className="text-sm font-semibold underline">
                Ouvrir les comptes
              </Link>
            }
          />
        </Panneau>
      ) : (
        <Tableau cartes={filtrees} />
      )}
    </>
  );
}
