import { createClient, verifier } from "@/lib/supabase/server";
import { EnDirect } from "@/components/en-direct";
import { libelleAction } from "@/lib/agents/crm";
import type { Json } from "@/lib/database.types";
import { IlesAgents, type AgentIle, type Evenement } from "./iles";

export const metadata = { title: "Îles des agents | Naboo CRM" };

/** Les quatre agents, dans l'ordre du README : nom court, responsable et île. */
const AGENTS: Omit<AgentIle, "statut" | "etat" | "aValider" | "derniere" | "version" | "tests" | "bulle">[] = [
  { slug: "activation-des-contrats", journal: "activation des contrats", numero: 1, nom: "Activer les contrats signés", responsable: "Maxim", ile: "contrats" },
  { slug: "conquete-internationale", journal: "conquête internationale", numero: 2, nom: "Conquérir de nouveaux groupes", responsable: "Corentin", ile: "conquete" },
  { slug: "reclamations", journal: "réclamations", numero: 3, nom: "Répondre aux réclamations clients", responsable: "Alexandre", ile: "reclamations" },
  { slug: "compte-rendu", journal: "compte rendu", numero: 4, nom: "Rédiger les comptes rendus", responsable: "César", ile: "comptes-rendus" },
];

/** Les quatre workflows sont livrés dans le repo. Les agents 2 et 3 tournent dans n8n, hors du studio :
 *  ils n'ont pas de version publiée, on affiche donc ce qui est vraiment livré et testé. */
const LIVRAISON: Record<string, { version: string; tests: string | null }> = {
  "conquete-internationale": { version: "workflow livré dans n8n, hors studio", tests: "9 cas sur 10 couverts dans le code" },
  reclamations: { version: "workflow livré dans n8n, hors studio", tests: "garde-fous : 10 sur 10" },
};

/** Une action compte comme « en train de travailler » pendant 15 minutes. */
const FENETRE_TRAVAIL_MS = 15 * 60_000;

function texteDe(details: Json | null, detail: string | null): string | null {
  if (details && typeof details === "object" && !Array.isArray(details)) {
    const d = details as Record<string, Json | undefined>;
    const sortie = (d.sortie_corrigee ?? d.sortie) as Record<string, Json | undefined> | null | undefined;
    if (sortie && typeof sortie === "object" && !Array.isArray(sortie)) {
      const t = sortie.raison ?? sortie.resume ?? sortie.message_kam ?? null;
      if (typeof t === "string") return t;
    }
  }
  return detail;
}

export default async function PageIles() {
  const supabase = await createClient();
  const [resAgents, resVersions, resActions, resTests] = await Promise.all([
    supabase.from("agents").select("slug, statut, version_publiee_id"),
    supabase.from("agent_versions").select("version_id, agent_slug, numero, statut, resultat_tests"),
    supabase
      .from("agent_actions")
      .select("action_id, created_at, agent, action, type, detail, status, details, companies(nom)")
      .order("created_at", { ascending: false })
      .limit(40),
    supabase.from("agent_test_runs").select("version_id, lance_le").order("lance_le", { ascending: false }).limit(200),
  ]);
  const agents = verifier(resAgents, "agents");
  const versions = verifier(resVersions, "versions des agents");
  const actions = verifier(resActions, "journal des agents");
  const tests = verifier(resTests, "tests des agents");
  const maintenant = new Date().getTime();

  const evenements: Evenement[] = actions.map((a) => {
    const def = AGENTS.find((x) => x.journal === a.agent);
    const libelle = a.action ? libelleAction(a.action) : a.type ? a.type.charAt(0).toUpperCase() + a.type.slice(1) : "Action";
    return {
      id: a.action_id,
      quand: a.created_at,
      agent: def?.slug ?? a.agent,
      agentNom: def?.nom ?? a.agent,
      libelle,
      statut: a.status,
      compte: (a.companies as { nom: string } | null)?.nom ?? null,
      texte: texteDe(a.details, a.detail),
    };
  });

  const ilots: AgentIle[] = AGENTS.map((def) => {
    const ligne = agents.find((a) => a.slug === def.slug);
    const publiee = versions.find((v) => v.version_id === ligne?.version_publiee_id);
    const versionIds = versions.filter((v) => v.agent_slug === def.slug).map((v) => v.version_id);
    const dernierTest = tests.find((t) => t.version_id !== null && versionIds.includes(t.version_id))?.lance_le ?? null;
    const siens = evenements.filter((e) => e.agent === def.slug);
    const derniere = siens[0]?.quand ?? null;
    const aValider = siens.filter((e) => e.statut === "à valider").length;
    const statut = ligne?.statut ?? "brouillon";
    const recent = [derniere, dernierTest].some((d) => d && maintenant - new Date(d).getTime() < FENETRE_TRAVAIL_MS);
    const resultat = publiee?.resultat_tests as { reussis?: number; total?: number } | null | undefined;

    let etat: AgentIle["etat"];
    let bulle: string;
    if (recent) {
      etat = "travaille";
      bulle = siens[0] && derniere === siens[0].quand ? siens[0].libelle : "Passe ses 10 cas de test";
    } else if (aValider > 0) {
      etat = "attend";
      bulle = aValider > 1 ? `${aValider} propositions à valider` : "Une proposition à valider";
    } else if (statut === "actif" || def.slug in LIVRAISON) {
      etat = "veille";
      bulle = "En veille, prêt à agir";
    } else {
      etat = "atelier";
      bulle = "En construction";
    }
    return {
      ...def,
      statut,
      etat,
      bulle,
      aValider,
      derniere,
      version: publiee ? `version ${publiee.numero} publiée` : LIVRAISON[def.slug]?.version ?? "pas encore publié",
      tests: resultat?.total ? `${resultat.reussis ?? 0} sur ${resultat.total} aux tests` : LIVRAISON[def.slug]?.tests ?? null,
    };
  });

  return (
    <div className="space-y-6">
      <EnDirect tables={["agent_actions"]} />
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-[760px]">
          <h1 className="text-xl font-semibold">Îles des agents</h1>
          <p className="mt-1 text-sm text-texte-2">
            Chaque agent travaille sur son île. Ce que tu vois vient du journal des agents, en temps réel.
          </p>
        </div>
      </header>
      <IlesAgents agents={ilots} evenements={evenements} maintenant={maintenant} />
    </div>
  );
}
