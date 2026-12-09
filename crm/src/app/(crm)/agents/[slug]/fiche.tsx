import type { Agent, Kpi } from "@/lib/agents/donnees";
import { FormulaireFiche } from "./formulaire-fiche";

const ROLES: Record<string, string> = { résultat: "Résultat", levier: "Levier", qualité: "Qualité" };

/** Onglet « Fiche » : la fiche d'une page de l'encadrant. Imprimable sur une page A4, sans la barre latérale. */
export function OngletFiche({ agent, kpis, requetes, peutModifier, nomOwner }: { agent: Agent; kpis: Kpi[]; requetes: Record<string, string>; peutModifier: boolean; nomOwner: string | null }) {
  return (
    <article className="fiche-a4 max-w-[860px] rounded-panel border border-filet bg-surface px-6 py-6 print:border-0 print:p-0">
      <header className="mb-5 border-b border-filet pb-4">
        <p className="text-xs text-texte-3">Fiche d&apos;une page, format de l&apos;encadrant</p>
        <h2 className="text-xl font-semibold">{agent.nom}</h2>
        <p className="mt-1 text-sm text-texte-3">
          Owner :{" "}
          {agent.owner_email ? <a href={`mailto:${agent.owner_email}`} className="font-semibold text-texte underline underline-offset-2">{nomOwner}</a> : "à désigner"}
          {" "}({agent.owner_email ?? "email à renseigner"})
        </p>
      </header>

      <FormulaireFiche
        slug={agent.slug}
        peutModifier={peutModifier}
        valeurs={{
          probleme: agent.probleme ?? "",
          metrique: agent.metrique ?? "",
          donnees_crm: agent.donnees_crm ?? "",
          donnees_externes: agent.donnees_externes ?? "",
          preuve_3_4_mois: agent.preuve_3_4_mois ?? "",
          beneficiaires: (agent.beneficiaires ?? []).join("\n"),
          ou_on_le_voit: agent.ou_on_le_voit ?? "",
        }}
      />

      <section className="mt-6 border-t border-filet pt-5 print:break-inside-avoid">
        <h3 className="text-base font-semibold">Les trois KPIs et leur requête</h3>
        <ul className="mt-3 space-y-3">
          {kpis.map((k) => (
            <li key={k.role} className="text-sm">
              <p><span className="font-semibold">{ROLES[k.role]} : {k.nom}.</span> {k.formule}. Départ : {k.depart}. Cible : {k.cible}.</p>
              {k.vue && requetes[k.vue] ? (
                <details className="mt-1 print:hidden">
                  <summary className="cursor-pointer text-xs font-semibold text-texte-3">Requête de la vue {k.vue}</summary>
                  <pre className="mt-1 max-h-64 overflow-auto rounded-ctl bg-fond p-2 font-mono text-xs">{requetes[k.vue].trim()}</pre>
                </details>
              ) : null}
              {k.vue ? <p className="hidden text-xs text-texte-3 print:block">Vue {k.vue}, colonne {k.colonne}.</p> : <p className="text-xs text-texte-2">Vue à construire avec l&apos;agent.</p>}
            </li>
          ))}
        </ul>
      </section>
    </article>
  );
}
