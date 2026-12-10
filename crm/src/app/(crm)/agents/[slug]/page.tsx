import Link from "next/link";
import { notFound } from "next/navigation";
import { Lock } from "lucide-react";
import { createClient, verifier } from "@/lib/supabase/server";
import { Badge } from "@/components/ui";
import { EnDirect } from "@/components/en-direct";
import { estSlugStudio, type ConfigAgent } from "@/lib/agents/config";
import { droits, lireConfig, lireKpis, lireResultat, requetesKpis, seriesHebdo, valeursKpis } from "@/lib/agents/donnees";
import { dateEtHeure, STATUTS_AGENT } from "@/lib/agents/format";
import { TableauKpis } from "./kpis";
import { BoutonStatut } from "./bouton-statut";
import { Construire } from "./construire";
import { OngletTests } from "./tests";
import { OngletJournal } from "./journal";
import { OngletVersions } from "./versions";
import { OngletFiche } from "./fiche";

const ONGLETS = [
  { cle: "construire", libelle: "Construire" },
  { cle: "tests", libelle: "Tests" },
  { cle: "journal", libelle: "Journal" },
  { cle: "versions", libelle: "Versions" },
  { cle: "fiche", libelle: "Fiche" },
] as const;
type Onglet = (typeof ONGLETS)[number]["cle"];

export async function generateMetadata({ params }: PageProps<"/agents/[slug]">) {
  const { slug } = await params;
  const supabase = await createClient();
  const { data } = await supabase.from("agents").select("nom").eq("slug", slug).maybeSingle();
  return { title: `${data?.nom ?? "Agent"} | Studio des agents` };
}

export default async function PageAgent({ params, searchParams }: PageProps<"/agents/[slug]">) {
  const { slug } = await params;
  const sp = await searchParams;
  const supabase = await createClient();
  const { data: agent, error } = await supabase.from("agents").select("*").eq("slug", slug).maybeSingle();
  if (error) throw new Error(`Lecture impossible (agent) : ${error.message}`);
  if (!agent) notFound();

  const studio = estSlugStudio(slug);
  const demande = (typeof sp.onglet === "string" ? sp.onglet : "construire") as Onglet;
  const onglet: Onglet = studio ? (ONGLETS.some((o) => o.cle === demande) ? demande : "construire") : "fiche";

  const kpis = lireKpis(agent.kpis);
  const [{ email, peutModifier }, valeurs, series, requetes, versions, owner] = await Promise.all([
    droits(slug),
    valeursKpis(kpis),
    seriesHebdo(slug),
    requetesKpis([...new Set(kpis.map((k) => k.vue).filter((v): v is string => Boolean(v)))]),
    supabase.from("agent_versions").select("*").eq("agent_slug", slug).order("numero", { ascending: false }).then((r) => verifier(r, "versions")),
    agent.owner_email ? supabase.from("team_members").select("full_name, email").eq("email", agent.owner_email).maybeSingle().then((r) => r.data) : Promise.resolve(null),
  ]);
  const publiee = versions.find((v) => v.version_id === agent.version_publiee_id) ?? null;
  const brouillon = versions.find((v) => v.statut === "brouillon") ?? null;
  const nomPubliant = publiee?.publiee_par
    ? (await supabase.from("team_members").select("full_name").eq("email", publiee.publiee_par).maybeSingle()).data?.full_name ?? publiee.publiee_par
    : null;
  const nomOwner = owner?.full_name ?? agent.owner_email;
  const statut = studio ? STATUTS_AGENT[agent.statut] ?? { libelle: agent.statut, ton: "neutre" as const } : { libelle: "À construire", ton: "ecarte" as const };

  return (
    <>
      <EnDirect tables={["agent_actions"]} />
      <nav aria-label="Fil d'Ariane" className="mb-3 text-sm text-texte-3 print:hidden">
        <Link href="/agents" className="underline underline-offset-2 hover:text-texte">Agents</Link>
        <span aria-hidden> / </span>
        <span>{agent.nom}</span>
      </nav>

      <header className="mb-6 flex flex-wrap items-start justify-between gap-x-8 gap-y-4">
        <div className="min-w-0 max-w-[880px]">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-xl font-semibold">{agent.nom}</h1>
            <Badge ton={statut.ton}>{statut.libelle}</Badge>
          </div>
          {studio ? (
            <p className="mt-3 text-lg font-semibold">
              {publiee
                ? `Version ${publiee.numero} publiée le ${dateEtHeure(publiee.publiee_le)}${nomPubliant ? ` par ${nomPubliant}` : ""}.`
                : "Aucune version publiée : n8n ne fait rien tant qu'une version n'a pas passé ses tests et n'est pas publiée."}
              {brouillon ? <span className="text-cours"> Brouillon de la version {brouillon.numero} en cours.</span> : null}
            </p>
          ) : null}
          <p className="mt-2 text-sm text-texte-3">
            {agent.famille === "business" ? "Agent business" : "Agent support"}. Owner :{" "}
            {agent.owner_email ? (
              <a href={`mailto:${agent.owner_email}`} className="font-semibold text-texte underline underline-offset-2">{nomOwner}</a>
            ) : (
              <span className="text-texte-2">à désigner</span>
            )}
          </p>
        </div>
        {studio && peutModifier && (agent.statut === "actif" || agent.statut === "en pause") ? (
          <BoutonStatut slug={slug} statut={agent.statut} />
        ) : null}
      </header>

      {studio && !peutModifier ? (
        <p role="note" className="mb-6 flex items-start gap-2 rounded-ctl border border-filet bg-surface px-3 py-2 text-sm text-texte-3">
          <Lock aria-hidden size={14} strokeWidth={2} className="mt-[3px] shrink-0" />
          <span>Lecture seule : seul {nomOwner ?? "l'owner"} ou un admin peut modifier cet agent.</span>
        </p>
      ) : null}

      <TableauKpis kpis={kpis} valeurs={valeurs} series={series} requetes={requetes} />

      {studio ? (
        <nav aria-label="Onglets de l'agent" className="mb-6 mt-8 flex flex-wrap gap-1 border-b border-filet print:hidden">
          {ONGLETS.map((o) => {
            const actif = o.cle === onglet;
            return (
              <Link
                key={o.cle}
                href={`/agents/${slug}?onglet=${o.cle}`}
                aria-current={actif ? "page" : undefined}
                className={`-mb-px flex h-11 shrink-0 items-center border-b-2 px-3 text-sm transition-colors duration-150 ease-out ${actif ? "border-texte font-semibold text-texte" : "border-transparent text-texte-3 hover:border-filet hover:text-texte"}`}
              >
                {o.libelle}
              </Link>
            );
          })}
        </nav>
      ) : (
        <div className="mt-8" />
      )}

      {onglet === "construire" && studio ? (
        <Construire
          slug={slug}
          agentNom={agent.nom}
          peutModifier={peutModifier}
          versions={versions.map((v) => ({ version_id: v.version_id, numero: v.numero, statut: v.statut, note: v.note, config: lireConfig(v.config) as ConfigAgent, resultat: lireResultat(v.resultat_tests) }))}
          publieeId={publiee?.version_id ?? null}
          email={email}
        />
      ) : null}
      {onglet === "tests" && studio ? <OngletTests slug={slug} peutModifier={peutModifier} versions={versions} publieeId={publiee?.version_id ?? null} /> : null}
      {onglet === "journal" && studio ? <OngletJournal slug={slug} nomJournal={agent.nom_journal} sp={sp} /> : null}
      {onglet === "versions" && studio ? <OngletVersions slug={slug} versions={versions} peutModifier={peutModifier} sp={sp} /> : null}
      {onglet === "fiche" ? <OngletFiche agent={agent} kpis={kpis} requetes={requetes} peutModifier={peutModifier} nomOwner={nomOwner} /> : null}
    </>
  );
}
