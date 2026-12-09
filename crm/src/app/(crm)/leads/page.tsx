import Link from "next/link";
import { createClient, verifier } from "@/lib/supabase/server";
import { formatNombre } from "@/lib/naboo";
import { detailScore, libellesDetails, PRIORITES, raisonPrincipale, REGIONS, regionDe, SEGMENTS, type CleRegion, type Priorite } from "@/lib/leads";
import { EnDirect } from "@/components/en-direct";
import { EtatVide, Panneau } from "@/components/ui";
import { SalleDeTri, type LigneLead } from "./salle-de-tri";

export const metadata = { title: "Leads | Naboo CRM" };

const libelleRegion: Record<CleRegion, string> = { us: "aux États-Unis", fr: "en France", europe: "en Europe" };

export default async function PageLeads({ searchParams }: PageProps<"/leads">) {
  const sp = await searchParams;
  const lire = (n: string) => (typeof sp[n] === "string" ? (sp[n] as string) : "");
  const region = REGIONS.some((r) => r.cle === lire("region")) ? (lire("region") as CleRegion) : null;
  const segment = (PRIORITES as readonly string[]).includes(lire("segment")) ? (lire("segment") as Priorite) : null;
  const ouvert = Number(lire("ouvert")) || null;

  const supabase = await createClient();
  const [rv, rl, rc] = await Promise.all([
    supabase.from("v_leads_chauds").select("*"),
    supabase
      .from("leads")
      .select("lead_id, created_at, first_response_at, score_breakdown, score_details, data_issues")
      .in("status", ["nouveau", "contacté", "qualifié"]),
    supabase.from("companies").select("id, nom, pays, filiale, owner_id").order("nom"),
  ]);
  const vue = verifier(rv, "leads chauds");
  const extra = new Map(verifier(rl, "leads").map((l) => [l.lead_id, l]));
  const companies = verifier(rc, "comptes");

  const toutes: LigneLead[] = vue
    .filter((v) => v.lead_id !== null)
    .map((v) => {
      const e = extra.get(v.lead_id!);
      const elements = detailScore(e?.score_breakdown ?? null, e?.score_details ?? null);
      const libelles = libellesDetails(e?.score_details ?? null);
      const priorite = ((PRIORITES as readonly string[]).includes(v.priority ?? "") ? v.priority : "P4") as Priorite;
      return {
        id: v.lead_id!,
        prenom: v.first_name,
        nom: v.last_name,
        email: v.email,
        telephone: v.phone,
        poste: v.job_title,
        entreprise: v.company_name,
        indice: v.stock_index,
        pays: v.region,
        region: regionDe(v.region),
        responsable: v.responsable,
        priorite,
        score: v.lead_score ?? 0,
        fit: v.fit_score ?? 0,
        intent: v.intent_score ?? 0,
        source: v.source,
        statut: v.status ?? "nouveau",
        creeLe: e?.created_at ?? null,
        repondu: Boolean(e?.first_response_at),
        donnees: e?.data_issues ?? null,
        elements: elements.map((el, i) => ({ ...el, libelle: libelles[i] ?? el.critere })),
        raison: priorite === "P3" || priorite === "P4" ? raisonPrincipale(v.persona, elements) : null,
      };
    });

  // Phrase-réponse : toujours sur toutes les régions.
  const parPriorite = (p: Priorite, l = toutes) => l.filter((x) => x.priorite === p).length;
  const p1 = toutes.filter((x) => x.priorite === "P1");
  const p1ParRegion = REGIONS.map((r) => ({ ...r, n: p1.filter((x) => x.region === r.cle).length }));
  const detailRegions = [...p1ParRegion]
    .filter((r) => r.n > 0)
    .sort((a, b) => b.n - a.n)
    .map((r) => `${formatNombre(r.n)} ${libelleRegion[r.cle]}`)
    .join(", ");

  const dansRegion = region ? toutes.filter((x) => x.region === region) : toutes;
  const lienRegion = (cle: CleRegion | null) => {
    const p = new URLSearchParams();
    if (cle) p.set("region", cle);
    if (segment) p.set("segment", segment);
    const qs = p.toString();
    return qs ? `/leads?${qs}` : "/leads";
  };

  return (
    <div className="grid grid-cols-12 gap-6">
      <EnDirect tables={["leads"]} />
      <header className="col-span-12">
        <p className="text-sm text-texte-2">Qui appeler maintenant, et qui laisser de côté ?</p>
        <h1 className="nums mt-2 max-w-[900px] text-xl font-semibold xl:text-2xl">
          {p1.length === 0
            ? "Aucun lead à appeler cette semaine."
            : `${formatNombre(p1.length)} ${p1.length > 1 ? "leads" : "lead"} à appeler cette semaine${detailRegions ? ` : ${detailRegions}` : ""}.`}
        </h1>
        <p className="nums mt-2 text-sm text-texte-2">
          {formatNombre(parPriorite("P2"))} à nurturer, {formatNombre(parPriorite("P3"))} pièges à ne pas courir, {formatNombre(parPriorite("P4"))} à ne pas
          contacter.
        </p>
      </header>

      <nav aria-label="Régions" className="col-span-12 flex flex-wrap items-center gap-2 border-b border-filet">
        {[{ cle: null, libelle: "Toutes", responsable: null, n: p1.length }, ...p1ParRegion].map((r) => {
          const actif = region === r.cle;
          return (
            <Link
              key={r.cle ?? "toutes"}
              href={lienRegion(r.cle as CleRegion | null)}
              scroll={false}
              aria-current={actif ? "page" : undefined}
              className={`-mb-px inline-flex h-10 items-center gap-2 border-b-2 px-3 text-sm ${
                actif ? "border-texte font-semibold text-texte" : "border-transparent text-texte-3 hover:text-texte"
              }`}
            >
              {r.libelle}
              <span className="nums rounded-ctl bg-elan-clair px-1.5 text-xs font-semibold text-elan-texte" aria-label={`${r.n} leads P1`}>
                {r.n}
              </span>
              {r.responsable ? <span className="text-xs text-texte-3">{r.responsable}</span> : null}
            </Link>
          );
        })}
      </nav>

      {toutes.length === 0 ? (
        <Panneau className="col-span-12">
          <EtatVide titre="Aucun lead à trier" texte="Les demandes entrantes (formulaire, Clay, événements RH) arriveront ici, déjà scorées par la base." />
        </Panneau>
      ) : (
        <SalleDeTri
          leads={dansRegion}
          segment={segment}
          ouvertInitial={ouvert}
          segments={SEGMENTS}
          companies={companies}
          effectifs={Object.fromEntries(PRIORITES.map((p) => [p, parPriorite(p, dansRegion)])) as Record<Priorite, number>}
        />
      )}
    </div>
  );
}
