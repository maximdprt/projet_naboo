import Link from "next/link";
import { Suspense } from "react";
import { AlertTriangle } from "lucide-react";
import { createClient, verifier } from "@/lib/supabase/server";
import { aujourdhui, formatDateCourte, formatEur, formatNombre, formatPourcentFin, type Appel } from "@/lib/naboo";
import { calculerObjectif } from "@/lib/objectif";
import { EnDirect } from "@/components/en-direct";
import { Badge, Chiffre, classeBoutonSecondaire, EtatVide, Panneau, PhraseReponse } from "@/components/ui";
import { FiltreUrl } from "@/components/filtre-url";
import { LienAgent, ListePropositions } from "@/components/agents-crm";
import { BarrePartage, BarresEtapes, type Etape } from "@/components/graphiques";
import { compterAValider, lirePropositions } from "@/lib/agents/crm";
import { formatKpi } from "@/lib/agents/format";

export const metadata = { title: "Cette semaine | Naboo CRM" };

const RAISON_LEAD = "lead chaud (P1) sans réponse";

const ORDRE_RAISONS = [
  RAISON_LEAD,
  "action prévue cette semaine (ou en retard)",
  "deal à signer avant le 31 décembre",
];

const TITRES_RAISONS: Record<string, string> = {
  [RAISON_LEAD]: "Leads chauds sans réponse",
  "action prévue cette semaine (ou en retard)": "Actions prévues cette semaine ou en retard",
  "deal à signer avant le 31 décembre": "Deals à signer avant le 31 décembre",
};

export default async function PageCetteSemaine({ searchParams }: PageProps<"/">) {
  const sp = await searchParams;
  const responsable = typeof sp.responsable === "string" ? sp.responsable : "";
  const raison = typeof sp.raison === "string" ? sp.raison : "";

  const supabase = await createClient();
  const [resAppels, resPipeline, resLeads, resCompanies, resDeals, resEvents, resKpi1, resKpi4, aValider, propositions, resPriorites] = await Promise.all([
    supabase.from("v_qui_jappelle_cette_semaine").select("*"),
    supabase.from("v_combien_on_signe_31_decembre").select("*"),
    supabase
      .from("leads")
      .select("lead_id, first_name, last_name, email, company_name, created_at")
      .eq("priority", "P1")
      .eq("status", "nouveau")
      .is("first_response_at", null),
    supabase.from("companies").select("*"),
    supabase.from("deals").select("*"),
    supabase.from("events").select("*"),
    supabase.from("v_kpi_activation_des_contrats").select("taux_capture_pct, ltv_moyenne_3_ans").maybeSingle(),
    supabase.from("v_kpi_compte_rendu").select("deals_dormants, deals_dormants_pct").maybeSingle(),
    compterAValider(),
    lirePropositions({ statut: "à valider", limite: 4 }),
    supabase.from("leads").select("priority, status"),
  ]);
  const kpi1 = resKpi1.data;
  const kpi4 = resKpi4.data;
  const tousAppels = verifier(resAppels, "appels de la semaine");
  const pipeline = verifier(resPipeline, "pipeline au 31 décembre");
  const leads = verifier(resLeads, "leads");
  const companies = verifier(resCompanies, "comptes");
  const deals = verifier(resDeals, "deals");
  const objectif = calculerObjectif(companies, deals, verifier(resEvents, "événements"));
  const priorites = verifier(resPriorites, "priorités des leads");

  // Le pipeline par étape (deals perdus exclus) : brut, et pondéré par la probabilité.
  const etapes: Etape[] = ["découverte", "proposition", "négociation", "gagné"].map((etape) => {
    const lot = deals.filter((d) => d.stage === etape);
    const brut = lot.reduce((s, d) => s + (d.amount ?? 0), 0);
    const pondere = etape === "gagné" ? brut : lot.reduce((s, d) => s + (d.amount ?? 0) * (d.probability ?? 0), 0);
    return { etape, brut, pondere, deals: lot.length, sens: etape === "gagné" ? "signe" : "cours", href: "/pipeline" };
  });
  const compteP = (p: string) => priorites.filter((l) => (l.priority ?? "P4") === p).length;
  const segmentsPriorite = [
    { cle: "P1", libelle: "P1, à appeler cette semaine", valeur: compteP("P1"), couleur: "#A2DE1E", href: "/leads?priorite=P1" },
    { cle: "P2", libelle: "P2, à nurturer", valeur: compteP("P2"), couleur: "#E8894A", href: "/leads?priorite=P2" },
    { cle: "P3", libelle: "P3, piège", valeur: compteP("P3"), couleur: "#7E8EE0", href: "/leads?priorite=P3" },
    { cle: "P4", libelle: "P4, ne pas contacter", valeur: compteP("P4"), couleur: "#6B6D76", href: "/leads?priorite=P4" },
  ];

  const idParNom = new Map(companies.map((c) => [c.nom, c.id]));
  // La vue nomme le contact « Prénom Nom », sinon l'email : on retrouve le lead par entreprise et contact.
  const cleLead = (compte: string | null, contact: string | null) => `${compte ?? ""}|${contact ?? ""}`;
  const leadParCle = new Map(
    leads.map((l) => [cleLead(l.company_name, l.first_name && l.last_name ? `${l.first_name} ${l.last_name}` : l.email), l]),
  );
  const responsables = Array.from(new Set(tousAppels.map((a) => a.responsable).filter((r): r is string => Boolean(r)))).sort();

  const maintenant = new Date().getTime();
  const appels = tousAppels
    .filter((a) => !responsable || (responsable === "aucun" ? !a.responsable : a.responsable === responsable))
    .filter((a) => !raison || a.raison === raison);
  const total = pipeline.find((l) => l.type_de_deal === "Total");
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
      <EnDirect tables={["leads", "activities", "deals", "agent_actions"]} />
      <PhraseReponse
        className="col-span-12"
        question="Qui j'appelle cette semaine, et combien on signe d'ici le 31 décembre ?"
        complement={
          <>
            <Link href="/objectif" className="text-texte underline decoration-filet hover:decoration-texte">
              Objectif 2027 : {formatPourcentFin(objectif.part)} du chemin suivi dans le CRM
            </Link>
            {responsable || raison ? <p className="mt-1 text-texte-2">Liste filtrée. Le montant à signer couvre toute l&apos;équipe.</p> : null}
          </>
        }
        actions={
          <Suspense fallback={<div className="h-[57px] w-[440px]" aria-hidden />}>
            <FiltreUrl
              nom="raison"
              libelle="Raison"
              tous="Toutes"
              options={ORDRE_RAISONS.map((r) => ({ valeur: r, libelle: TITRES_RAISONS[r] }))}
              largeur="w-56"
            />
            <FiltreUrl
              nom="responsable"
              libelle="Responsable"
              tous="Toute l'équipe"
              options={[{ valeur: "aucun", libelle: "Sans responsable" }, ...responsables.map((r) => ({ valeur: r, libelle: r }))]}
            />
          </Suspense>
        }
      >
        Cette semaine : {formatNombre(appels.length)} {appels.length > 1 ? "appels" : "appel"}. D&apos;ici le 31 décembre :{" "}
        <span className="whitespace-nowrap">{formatEur(pondere)}</span> pondérés à signer.
      </PhraseReponse>

      <section aria-label="Les chiffres de la semaine" className="col-span-12 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Chiffre libelle="Appels cette semaine" valeur={formatNombre(appels.length)} detail={`${formatNombre(groupes.find((g) => g.raison === RAISON_LEAD)?.lignes.length ?? 0)} sur des leads chauds`} />
        <Chiffre libelle="À signer d'ici le 31 décembre" valeur={formatEur(pondere)} detail={`pondérés, sur ${formatEur(total?.montant_brut)} bruts`} />
        <Chiffre
          libelle="Leads P1 sans réponse"
          valeur={formatNombre(leads.length)}
          detail={leads.length > 0 ? "à rappeler dans l'heure" : "tous les leads chauds ont une réponse"}
          alerte={leads.length > 0}
          href="/leads?priorite=P1"
        />
        <Chiffre
          libelle="Capture des budgets signés"
          valeur={formatKpi(kpi1?.taux_capture_pct, "pourcentage")}
          detail="agent 1, cible : 5 points de plus en 3 mois"
          href="/agents/activation-des-contrats"
        />
      </section>

      <div className="col-span-12 grid content-start gap-6 xl:col-span-8">
      <Panneau titre="Pipeline par étape" action={<Link href="/pipeline" className="text-xs text-texte-2 underline decoration-filet hover:text-texte hover:decoration-texte">Ouvrir le pipeline</Link>}>
        <BarresEtapes etapes={etapes} />
      </Panneau>


      <Panneau titre="Qui j'appelle" sansMarge>
        {appels.length === 0 ? (
          <EtatVide
            titre="Aucun appel prévu cette semaine"
            texte={
              responsable || raison
                ? "Les filtres masquent peut-être des appels d'autres responsables ou d'autres raisons."
                : "Ajouter une prochaine action sur une fiche compte pour la voir ici."
            }
            action={
              responsable || raison ? (
                <Link href="/" className={classeBoutonSecondaire}>
                  Voir toute l&apos;équipe
                </Link>
              ) : (
                <Link href="/comptes" className={classeBoutonSecondaire}>
                  Ouvrir les comptes
                </Link>
              )
            }
          />
        ) : (
          <div className="divide-y divide-filet">
            {groupes
              .filter((g) => g.lignes.length > 0)
              .map((g) => (
                <section key={g.raison} aria-labelledby={`raison-${g.raison}`}>
                  <h3
                    id={`raison-${g.raison}`}
                    className="flex h-8 items-center justify-between gap-2 border-b border-filet bg-fond px-4 text-xs font-semibold text-texte-3"
                  >
                    {TITRES_RAISONS[g.raison] ?? "Autres"}
                    <span className="nums font-normal">
                      {g.lignes.length} {g.lignes.length > 1 ? "appels" : "appel"}
                    </span>
                  </h3>
                  <ul className="divide-y divide-filet">
                    {g.lignes.map((a, i) => (
                      <LigneAppel
                        key={`${g.raison}-${i}`}
                        appel={a}
                        idCompte={idParNom.get(a.compte ?? "")}
                        lead={a.raison === RAISON_LEAD ? leadParCle.get(cleLead(a.compte, a.contact)) : undefined}
                        maintenant={maintenant}
                      />
                    ))}
                  </ul>
                </section>
              ))}
          </div>
        )}
      </Panneau>

      </div>

      <div className="col-span-12 grid content-start gap-6 xl:col-span-4">
      <Panneau titre="Leads par priorité" action={<Link href="/leads" className="text-xs text-texte-2 underline decoration-filet hover:text-texte hover:decoration-texte">Prospection</Link>}>
        <BarrePartage segments={segmentsPriorite} unite={["lead", "leads"]} />
      </Panneau>
      <Panneau titre="Agents" action={<LienAgent href="/iles">Voir les îles</LienAgent>}>
        <p className="text-sm font-semibold">
          {aValider === 0
            ? "Aucune proposition n'attend ta décision."
            : `${aValider > 1 ? `Propositions à valider : ${formatNombre(aValider)}` : "Une proposition attend ta décision"}.`}
        </p>
        <div className="mt-3">
          <ListePropositions propositions={propositions} vide="Les agents écrivent ici dès qu'ils proposent une action." />
        </div>
        <dl className="mt-5 grid gap-3 border-t border-filet pt-4 text-sm">
          <div className="flex items-baseline justify-between gap-3">
            <dt>
              <Link href="/agents/activation-des-contrats" className="hover:underline">Capture des budgets signés</Link>
              <p className="text-xs text-texte-3">Agent 1. Cible : 5 points de plus en 3 à 4 mois.</p>
            </dt>
            <dd className={kpi1?.taux_capture_pct == null ? "text-texte-2" : "nums font-semibold"}>{formatKpi(kpi1?.taux_capture_pct, "pourcentage")}</dd>
          </div>
          <div className="flex items-baseline justify-between gap-3">
            <dt>
              <Link href="/agents/compte-rendu" className="hover:underline">Deals qui dorment</Link>
              <p className="text-xs text-texte-3">Agent 4. Sans activité depuis 45 jours. Cible : moins de 5 %.</p>
            </dt>
            <dd className={kpi4?.deals_dormants_pct == null ? "text-texte-2" : "nums font-semibold"}>{formatKpi(kpi4?.deals_dormants_pct, "pourcentage")}</dd>
          </div>
        </dl>
      </Panneau>
      </div>
    </div>
  );
}

function LigneAppel({
  appel,
  idCompte,
  lead,
  maintenant,
}: {
  appel: Appel;
  idCompte?: number;
  lead?: { lead_id: number; created_at: string };
  maintenant: number;
}) {
  const today = aujourdhui();
  const estLead = appel.raison === RAISON_LEAD;
  const enRetard = !estLead && appel.echeance !== null && appel.echeance < today;
  // Lead chaud en attente depuis plus d'une heure : ligne en rouge.
  const minutes = lead ? Math.floor((maintenant - new Date(lead.created_at).getTime()) / 60_000) : null;
  const fuite = estLead && minutes !== null && minutes > 60;
  const lien = estLead && lead ? `/leads?ouvert=${lead.lead_id}#lead-${lead.lead_id}` : idCompte ? `/comptes/${idCompte}` : null;

  return (
    <li className={`grid min-h-11 grid-cols-12 items-center gap-3 px-4 py-2 text-sm ${fuite ? "bg-alerte-clair" : ""}`}>
      <div className="col-span-5 min-w-0">
        {lien ? (
          <Link href={lien} className={`block truncate font-semibold hover:underline ${fuite ? "text-alerte" : ""}`}>
            {appel.compte}
          </Link>
        ) : (
          <span className={`block truncate font-semibold ${fuite ? "text-alerte" : ""}`}>{appel.compte ?? "Compte inconnu"}</span>
        )}
        <p className="truncate text-xs text-texte-3">{appel.contact ?? "Contact non renseigné"}</p>
      </div>
      <div className="col-span-3 truncate text-xs text-texte-3">
        {appel.responsable ?? "Sans responsable"}
      </div>
      <div className="nums col-span-2 text-right font-semibold">{appel.valeur_ponderee ? formatEur(appel.valeur_ponderee) : ""}</div>
      <div className="col-span-2 flex justify-end text-right">
        {fuite ? (
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-alerte">
            <AlertTriangle aria-hidden size={14} />
            {minutes! >= 120 ? `${Math.floor(minutes! / 60)} h` : `${minutes} min`} sans réponse
          </span>
        ) : enRetard ? (
          <Badge ton="alerte">En retard, {formatDateCourte(appel.echeance)}</Badge>
        ) : (
          <span className="text-xs text-texte-3">{formatDateCourte(appel.echeance)}</span>
        )}
      </div>
    </li>
  );
}
