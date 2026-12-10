import Link from "next/link";
import { createClient, verifier } from "@/lib/supabase/server";
import { Badge, EnTete, EtatVide, Panneau } from "@/components/ui";
import { EnDirect } from "@/components/en-direct";
import { estSlugStudio } from "@/lib/agents/config";
import { lireResultat } from "@/lib/agents/donnees";
import { dateEtHeure, formatKpi, STATUTS_AGENT } from "@/lib/agents/format";

export const metadata = { title: "Agents | Naboo CRM" };

export default async function PageAgents() {
  const supabase = await createClient();
  const agents = verifier(await supabase.from("v_agents_tableau").select("*"), "agents");
  const ordre = ["activation-des-contrats", "conquete-internationale", "reclamations", "compte-rendu"];
  agents.sort((a, b) => ordre.indexOf(a.slug ?? "") - ordre.indexOf(b.slug ?? ""));

  const actifs = agents.filter((a) => a.statut === "actif").length;
  const aValider = agents.reduce((s, a) => s + (a.propositions_a_valider ?? 0), 0);
  const testes = agents.filter((a) => lireResultat(a.dernier_test)).sort((a, b) =>
    String(lireResultat(b.dernier_test)?.lance_le).localeCompare(String(lireResultat(a.dernier_test)?.lance_le)));
  const dernier = testes[0];
  const r = dernier ? lireResultat(dernier.dernier_test) : null;

  const phrase = [
    // Une phrase ne finit pas par un chiffre suivi d'une phrase qui commence par un chiffre (« sur 4. 2 propositions » se lit « 4,2 »).
    actifs === 0 ? `Aucun des ${agents.length} agents n'est actif.` : `${actifs} agent${actifs > 1 ? "s" : ""} actif${actifs > 1 ? "s" : ""} sur ${agents.length}.`,
    aValider === 0 ? "Aucune proposition n'attend de validation." : `Propositions à valider : ${aValider}.`,
    r && dernier ? `Dernier test : ${r.reussis} sur ${r.total} pour ${dernier.nom}.` : "Aucun test lancé pour l'instant.",
  ].join(" ");

  return (
    <>
      <EnDirect tables={["agent_actions"]} />
      <EnTete titre="Agents" question="Que font nos agents, et lequel attend une décision ?" />
      <p className="mb-8 max-w-[1040px] text-xl font-semibold xl:text-2xl">{phrase}</p>

      <Panneau sansMarge>
        {agents.length === 0 ? (
          <EtatVide titre="Aucun agent" texte="Les agents se créent par la migration de seed du studio." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm">
              <caption className="sr-only">Les quatre agents de Naboo, leur version publiée et leur KPI résultat</caption>
              <thead>
                <tr className="border-b border-filet text-left text-xs text-texte-3">
                  <th scope="col" className="w-[22%] px-4 py-2.5 font-semibold">Agent</th>
                  <th scope="col" className="hidden px-3 py-2.5 font-semibold xl:table-cell">Famille</th>
                  <th scope="col" className="min-w-28 px-3 py-2.5 font-semibold">Owner</th>
                  <th scope="col" className="px-3 py-2.5 font-semibold">Statut</th>
                  <th scope="col" className="min-w-32 px-3 py-2.5 font-semibold xl:whitespace-nowrap">Version publiée</th>
                  <th scope="col" className="w-[26%] px-3 py-2.5 font-semibold">KPI résultat</th>
                  <th scope="col" className="whitespace-nowrap px-3 py-2.5 text-right font-semibold">À valider</th>
                  <th scope="col" className="min-w-32 px-4 py-2.5 font-semibold xl:whitespace-nowrap">Dernière exécution</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-filet">
                {agents.map((a) => {
                  const studio = estSlugStudio(a.slug ?? "");
                  const statut = studio ? STATUTS_AGENT[a.statut ?? ""] ?? { libelle: a.statut ?? "", ton: "neutre" as const } : { libelle: "À construire", ton: "ecarte" as const };
                  const href = studio ? `/agents/${a.slug}` : `/agents/${a.slug}?onglet=fiche`;
                  return (
                    <tr key={a.slug} className="relative align-middle hover:bg-fond focus-within:bg-fond">
                      <td className="px-4 py-3">
                        <Link href={href} className="font-semibold underline-offset-2 after:absolute after:inset-0 after:content-[''] hover:underline">
                          {a.nom}
                        </Link>
                        <p className="mt-0.5 text-xs text-texte-3 xl:hidden">
                          {a.famille === "business" ? "Business" : "Support"}
                          {!studio ? ". Fiche seulement" : ""}
                        </p>
                        {!studio ? <p className="mt-0.5 hidden text-xs text-texte-3 xl:block">Fiche seulement</p> : null}
                      </td>
                      <td className="hidden px-3 py-3 text-texte-3 xl:table-cell">{a.famille === "business" ? "Business" : "Support"}</td>
                      <td className="px-3 py-3 xl:whitespace-nowrap">{a.owner_nom ?? a.owner_email ?? <span className="text-texte-2">À désigner</span>}</td>
                      <td className="px-3 py-3"><Badge ton={statut.ton}>{statut.libelle}</Badge></td>
                      <td className="px-3 py-3 xl:whitespace-nowrap">
                        {a.version_publiee_numero ? <>Version <span className="nums">{a.version_publiee_numero}</span></> : <span className="text-texte-2">Aucune</span>}
                        {a.brouillon_numero ? <p className="mt-0.5 text-xs text-cours">Brouillon {a.brouillon_numero} en cours</p> : null}
                      </td>
                      <td className="px-3 py-3">
                        {a.kpi_resultat_nom ? (
                          <>
                            <span className={studio && a.kpi_resultat_valeur !== null ? "nums font-semibold" : "text-texte-2"}>
                              {studio ? formatKpi(a.kpi_resultat_valeur, a.kpi_resultat_unite) : "À mesurer"}
                            </span>
                            <p className="mt-0.5 text-xs text-texte-3">{a.kpi_resultat_nom}, cible {a.kpi_resultat_cible}</p>
                          </>
                        ) : null}
                      </td>
                      <td className="nums px-3 py-3 text-right">
                        {a.propositions_a_valider ? <span className="font-semibold text-cours">{a.propositions_a_valider}</span> : <span className="text-texte-2">0</span>}
                      </td>
                      <td className="px-4 py-3 text-texte-3 xl:whitespace-nowrap">{a.derniere_execution ? <span className="nums">{dateEtHeure(a.derniere_execution)}</span> : "Jamais"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panneau>
      <p className="mt-3 max-w-[96ch] text-xs text-texte-3">
        Moteur des agents : n8n avec Gemini. Le CRM ne contient aucune clé Gemini : il lit et écrit les versions dans Supabase, et parle à n8n par un webhook de test.
      </p>
    </>
  );
}
