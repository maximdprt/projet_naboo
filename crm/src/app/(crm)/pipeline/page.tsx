import Link from "next/link";
import { createClient, verifier } from "@/lib/supabase/server";
import { bandePays, perimetre } from "@/lib/bande";
import { formatEur, formatNombre, joursEntre, lirePays, TYPES_DEAL } from "@/lib/naboo";
import { BarreFiltres } from "@/components/barre-filtres";
import { EtatVide, Panneau, PhraseReponse } from "@/components/ui";
import { LegendeBande } from "@/components/bande-pays";
import { EnDirect } from "@/components/en-direct";
import { Tableau, type CarteDeal } from "./tableau";

/** « A, B et C ». */
const enListe = (noms: string[]) => (noms.length < 2 ? noms.join("") : `${noms.slice(0, -1).join(", ")} et ${noms[noms.length - 1]}`);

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
  const reponse =
    ouverts.length === 0
      ? "Aucun deal ouvert pour l'instant."
      : `${formatEur(pondereOuvert)} pondérés sur ${formatNombre(ouverts.length)} ${ouverts.length > 1 ? "deals ouverts" : "deal ouvert"}.`;
  const complement =
    inactifs.length === 0
      ? ouverts.length
        ? `Tous les deals ouverts ont eu une activité depuis moins de ${SEUIL_INACTIVITE} jours.`
        : null
      : (
          <>
            {`${inactifs.length > 1 ? `${formatNombre(inactifs.length)} deals n'avancent plus` : "Un deal n'avance plus"}, faute d'activité depuis ${SEUIL_INACTIVITE} jours : ${enListe(inactifs.map((c) => c.compte))}.`}{" "}
            <Link href="/agents/compte-rendu" className="text-texte underline decoration-filet hover:decoration-texte">
              L&apos;agent compte rendu les rappelle chaque jour ouvré à 9 h.
            </Link>
          </>
        );

  const responsables = Array.from(new Set(cartes.map((c) => c.responsable).filter((r): r is string => Boolean(r)))).sort();
  const tousPays = Array.from(new Set(cartes.flatMap((c) => c.pays.map((p) => p.pays)))).sort();

  return (
    <>
      <EnDirect tables={["deals", "activities"]} />
      <PhraseReponse className="mb-6" question="Où en est chaque deal, et lesquels n'avancent plus ?" complement={complement} actions={<LegendeBande />}>
        {reponse}
      </PhraseReponse>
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
