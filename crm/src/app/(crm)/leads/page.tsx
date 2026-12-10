import Link from "next/link";
import { createClient, verifier } from "@/lib/supabase/server";
import { formatNombre } from "@/lib/naboo";
import { detailScore, libellesDetails, PRIORITES, raisonPrincipale, REGIONS, regionDe, SEGMENTS, type CleRegion, type Priorite } from "@/lib/leads";
import { EnDirect } from "@/components/en-direct";
import { EtatVide, Panneau, PhraseReponse } from "@/components/ui";
import { SalleDeTri, type LigneLead } from "./salle-de-tri";

export const metadata = { title: "Leads | Naboo CRM" };

/** « Fit 75/100 » dans la raison écrite par n8n ; 0 si le lead n'est pas encore scoré. */
function noteDeRaison(raison: string | null, axe: "Fit" | "Intent"): number {
  const m = raison?.match(axe === "Fit" ? /Fit (\d+)\/100/ : /Intent (\d+)\/100/);
  return m ? Number(m[1]) : 0;
}
/** Un lead est noté quand n8n a écrit « Fit …/100 » et « Intent …/100 » dans score_reason. */
function estNote(raison: string | null): boolean {
  return Boolean(raison && /Fit \d+\/100/.test(raison) && /Intent \d+\/100/.test(raison));
}
/** Le détail des points (« poste Head of People +35 ; taille … +25 »), pour les libellés de la salle de tri. */
function detailsDeRaison(raison: string | null): string | null {
  if (!raison) return null;
  const parties = [...raison.matchAll(/(?:Fit|Intent) \d+\/100 : ([^.]*)\./g)].map((m) => m[1]);
  return parties.length ? parties.join(" ; ") : null;
}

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
      .select("lead_id, created_at, first_response_at, score_reason, data_issues")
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
      // n8n écrit le détail dans score_reason (« Fit 75/100 : poste … +35 ; … Intent 65/100 : … »).
      const details = detailsDeRaison(v.score_reason);
      const elements = detailScore(null, details);
      const libelles = libellesDetails(details);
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
        fit: noteDeRaison(v.score_reason, "Fit"),
        intent: noteDeRaison(v.score_reason, "Intent"),
        note: estNote(v.score_reason),
        source: v.source,
        statut: v.status ?? "nouveau",
        creeLe: e?.created_at ?? null,
        repondu: Boolean(e?.first_response_at),
        donnees: e?.data_issues ?? null,
        elements: elements.map((el, i) => ({ ...el, libelle: libelles[i] ?? el.critere })),
        raison: priorite === "P3" || priorite === "P4" ? (v.score_reason ? v.score_reason.split(".")[0] : raisonPrincipale(null, elements)) : null,
      };
    });

  // Phrase-réponse : toujours sur toutes les régions. Les leads pas encore notés par n8n ne comptent dans aucune priorité.
  const notes = toutes.filter((x) => x.note);
  const enAttente = toutes.length - notes.length;
  const parPriorite = (p: Priorite, l = toutes) => l.filter((x) => x.note && x.priorite === p).length;
  const p1 = notes.filter((x) => x.priorite === "P1");
  const p1ParRegion = REGIONS.map((r) => ({ ...r, n: p1.filter((x) => x.region === r.cle).length }));
  const detailRegions = [...p1ParRegion]
    .filter((r) => r.n > 0)
    .sort((a, b) => b.n - a.n)
    .map((r) => `${formatNombre(r.n)} ${libelleRegion[r.cle]}`)
    .join(", ");
  const pluriel = (n: number, un: string, plusieurs: string) => `${formatNombre(n)} ${n > 1 ? plusieurs : un}`;

  let reponse: string;
  if (toutes.length > 0 && notes.length === 0) reponse = `${pluriel(enAttente, "lead attend", "leads attendent")} leur note : n8n ne les a pas encore scorés.`;
  else if (p1.length === 0) reponse = "Aucun lead à appeler cette semaine.";
  else reponse = `${pluriel(p1.length, "lead", "leads")} à appeler cette semaine${detailRegions ? ` : ${detailRegions}` : ""}.`;

  const complement =
    notes.length === 0
      ? enAttente > 0
        ? "Dès que n8n écrit le fit et l'intent d'un lead, il se range de P1 à P4. D'ici là, aucun lead n'est écarté."
        : null
      : `${formatNombre(parPriorite("P2"))} à nurturer, ${pluriel(parPriorite("P3"), "piège", "pièges")} à ne pas courir, ${formatNombre(parPriorite("P4"))} à ne pas contacter${
          enAttente > 0 ? `, ${pluriel(enAttente, "pas encore scoré", "pas encore scorés")}` : ""
        }.`;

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
      <PhraseReponse className="col-span-12" question="Qui appeler maintenant, et qui laisser de côté ?" complement={complement}>
        {reponse}
      </PhraseReponse>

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
              <span
                className={`nums inline-flex h-5 min-w-5 items-center justify-center rounded-ctl px-1.5 text-xs font-semibold ${
                  r.n > 0 ? "bg-elan-clair text-elan-texte" : "text-texte-2"
                }`}
                aria-label={`${r.n} ${r.n > 1 ? "leads" : "lead"} P1`}
              >
                {r.n}
              </span>
              {r.responsable ? <span className="text-xs text-texte-3">{r.responsable}</span> : null}
            </Link>
          );
        })}
      </nav>

      {toutes.length === 0 ? (
        <Panneau className="col-span-12">
          <EtatVide titre="Aucun lead à trier" texte="Les demandes entrantes (formulaire, Clay, événements RH) arriveront ici. n8n les note dès leur arrivée." />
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
