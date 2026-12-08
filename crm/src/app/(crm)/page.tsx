import Link from "next/link";
import { Suspense } from "react";
import { AlertTriangle } from "lucide-react";
import { createClient, verifier } from "@/lib/supabase/server";
import { aujourdhui, formatDateCourte, formatEur, formatNombre, type Appel } from "@/lib/naboo";
import { Badge, EtatVide, Panneau } from "@/components/ui";
import { FiltreUrl } from "@/components/filtre-url";

export const metadata = { title: "Cette semaine | Naboo CRM" };

const ORDRE_RAISONS = [
  "lead sans réponse",
  "action prévue cette semaine (ou en retard)",
  "deal à signer avant le 31 décembre",
];

const TITRES_RAISONS: Record<string, string> = {
  "lead sans réponse": "Leads sans réponse",
  "action prévue cette semaine (ou en retard)": "Actions prévues cette semaine ou en retard",
  "deal à signer avant le 31 décembre": "Deals à signer avant le 31 décembre",
};

export default async function PageCetteSemaine({ searchParams }: PageProps<"/">) {
  const sp = await searchParams;
  const responsable = typeof sp.responsable === "string" ? sp.responsable : "";

  const supabase = await createClient();
  const [resAppels, resPipeline, resLeads, resCompanies] = await Promise.all([
    supabase.from("v_qui_jappelle_cette_semaine").select("*"),
    supabase.from("v_combien_on_signe_31_decembre").select("*"),
    supabase.from("leads").select("email, created_at").eq("status", "nouveau").is("first_response_at", null),
    supabase.from("companies").select("id, nom"),
  ]);
  const tousAppels = verifier(resAppels, "appels de la semaine");
  const pipeline = verifier(resPipeline, "pipeline au 31 décembre");
  const leads = verifier(resLeads, "leads");
  const companies = verifier(resCompanies, "comptes");

  const idParNom = new Map(companies.map((c) => [c.nom, c.id]));
  const arriveeLead = new Map(leads.map((l) => [l.email, l.created_at]));
  const responsables = Array.from(new Set(tousAppels.map((a) => a.responsable).filter((r): r is string => Boolean(r)))).sort();

  const maintenant = new Date().getTime();
  const appels = responsable ? tousAppels.filter((a) => a.responsable === responsable) : tousAppels;
  const total = pipeline.find((l) => l.type_de_deal === "Total");
  const lignesTypes = pipeline.filter((l) => l.type_de_deal !== "Total");
  const pondere = total?.montant_pondere ?? 0;

  const groupes = ORDRE_RAISONS.map((raison) => ({
    raison,
    lignes: appels
      .filter((a) => a.raison === raison)
      .sort((a, b) => (a.echeance ?? "").localeCompare(b.echeance ?? "")),
  }));
  // Raisons inattendues (si la vue évolue) : affichées à la fin.
  const autres = appels.filter((a) => !ORDRE_RAISONS.includes(a.raison ?? ""));
  if (autres.length) groupes.push({ raison: "autre", lignes: autres });

  return (
    <div className="grid grid-cols-12 gap-6">
      <header className="col-span-12 flex flex-wrap items-start justify-between gap-6">
        <div className="max-w-[760px]">
          <p className="text-sm text-texte-2">Qui j&apos;appelle cette semaine, et combien on signe d&apos;ici le 31 décembre ?</p>
          <h1 className="nums mt-2 text-xl font-semibold xl:text-2xl">
            Cette semaine : {formatNombre(appels.length)} {appels.length > 1 ? "appels" : "appel"}. D&apos;ici le 31
            décembre : {formatEur(pondere)} pondérés à signer.
          </h1>
          {responsable ? (
            <p className="mt-2 text-sm text-texte-2">
              Appels de {responsable}. Le montant à signer couvre toute l&apos;équipe.
            </p>
          ) : null}
        </div>
        <Suspense>
          <FiltreUrl
            nom="responsable"
            libelle="Responsable"
            tous="Toute l'équipe"
            options={responsables.map((r) => ({ valeur: r, libelle: r }))}
          />
        </Suspense>
      </header>

      <Panneau titre="Qui j'appelle" className="col-span-12 lg:col-span-8" sansMarge>
        {appels.length === 0 ? (
          <EtatVide
            titre="Aucun appel prévu cette semaine"
            texte={responsable ? "Choisir « Toute l'équipe » pour voir les autres responsables." : "Ajouter une prochaine action sur une fiche compte."}
          />
        ) : (
          <div className="divide-y divide-filet">
            {groupes
              .filter((g) => g.lignes.length > 0)
              .map((g) => (
                <section key={g.raison} aria-labelledby={`raison-${g.raison}`}>
                  <h3 id={`raison-${g.raison}`} className="flex items-center gap-2 bg-fond/60 px-4 py-2 text-xs font-semibold text-texte-2">
                    {TITRES_RAISONS[g.raison] ?? "Autres"}
                    <span className="nums">({g.lignes.length})</span>
                  </h3>
                  <ul className="divide-y divide-filet">
                    {g.lignes.map((a, i) => (
                      <LigneAppel key={`${g.raison}-${i}`} appel={a} idCompte={idParNom.get(a.compte ?? "")} arrivee={arriveeLead.get(a.contact)} maintenant={maintenant} />
                    ))}
                  </ul>
                </section>
              ))}
          </div>
        )}
      </Panneau>

      <Panneau titre="À signer d'ici le 31 décembre" className="col-span-12 lg:col-span-4">
        <p className="nums text-xl font-semibold">{formatEur(pondere)}</p>
        <p className="nums text-xs text-texte-2">
          pondérés, sur {formatEur(total?.montant_brut)} bruts ({formatNombre(total?.deals)} {(total?.deals ?? 0) > 1 ? "deals" : "deal"})
        </p>
        {lignesTypes.length === 0 ? (
          <p className="mt-6 text-sm text-texte-2">Aucun deal ouvert ne se signe avant le 31 décembre.</p>
        ) : (
          <ul className="mt-6 space-y-4">
            {lignesTypes.map((l) => {
              const max = Math.max(...lignesTypes.map((x) => x.montant_brut ?? 0), 1);
              return (
                <li key={l.type_de_deal}>
                  <div className="flex items-baseline justify-between gap-2 text-sm">
                    <span className="font-semibold capitalize">{l.type_de_deal}</span>
                    <span className="nums font-semibold">{formatEur(l.montant_pondere)}</span>
                  </div>
                  <div className="relative mt-1.5 h-2 rounded-ctl bg-fond" aria-hidden>
                    <div className="absolute inset-y-0 left-0 rounded-ctl bg-filet" style={{ width: `${((l.montant_brut ?? 0) / max) * 100}%` }} />
                    <div className="absolute inset-y-0 left-0 rounded-ctl bg-nego" style={{ width: `${((l.montant_pondere ?? 0) / max) * 100}%` }} />
                  </div>
                  <p className="nums mt-1 text-xs text-texte-2">
                    {formatEur(l.montant_brut)} bruts, {formatNombre(l.deals)} {(l.deals ?? 0) > 1 ? "deals" : "deal"}
                  </p>
                </li>
              );
            })}
          </ul>
        )}
        <p className="mt-6 border-t border-filet pt-3 text-xs text-texte-2">
          Bleu : montant pondéré par la probabilité. Gris : montant brut.
        </p>
      </Panneau>
    </div>
  );
}

function LigneAppel({ appel, idCompte, arrivee, maintenant }: { appel: Appel; idCompte?: number; arrivee?: string; maintenant: number }) {
  const today = aujourdhui();
  const enRetard = appel.raison !== "lead sans réponse" && appel.echeance !== null && appel.echeance < today;
  // Lead en attente depuis plus d'une heure : ligne en rouge.
  const minutes = arrivee ? Math.floor((maintenant - new Date(arrivee).getTime()) / 60_000) : null;
  const fuite = appel.raison === "lead sans réponse" && minutes !== null && minutes > 60;

  return (
    <li className={`grid min-h-11 grid-cols-12 items-center gap-3 px-4 py-2 text-sm ${fuite ? "bg-alerte-clair" : ""}`}>
      <div className="col-span-5 min-w-0">
        {idCompte ? (
          <Link href={`/comptes/${idCompte}`} className={`font-semibold hover:underline ${fuite ? "text-alerte" : ""}`}>
            {appel.compte}
          </Link>
        ) : (
          <span className={`font-semibold ${fuite ? "text-alerte" : ""}`}>{appel.compte ?? "Compte inconnu"}</span>
        )}
        <p className="truncate text-xs text-texte-2">{appel.contact ?? "Contact non renseigné"}</p>
      </div>
      <div className="col-span-3 truncate text-xs text-texte-2">{appel.responsable ?? "Sans responsable"}</div>
      <div className="nums col-span-2 text-right">{appel.valeur_ponderee ? formatEur(appel.valeur_ponderee) : ""}</div>
      <div className="col-span-2 flex justify-end">
        {fuite ? (
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-alerte">
            <AlertTriangle aria-hidden size={14} />
            {minutes! >= 120 ? `${Math.floor(minutes! / 60)} h` : `${minutes} min`} sans réponse
          </span>
        ) : enRetard ? (
          <Badge ton="alerte">En retard, {formatDateCourte(appel.echeance)}</Badge>
        ) : (
          <span className="nums text-xs text-texte-2">{formatDateCourte(appel.echeance)}</span>
        )}
      </div>
    </li>
  );
}
