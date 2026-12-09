import type { Kpi } from "@/lib/agents/donnees";
import { formatKpi } from "@/lib/agents/format";

const ROLES: Record<string, string> = { résultat: "Résultat", levier: "Levier", qualité: "Qualité" };

/** Ligne de tendance de 80 × 20 px ; les semaines sans mesure sont sautées (pas d'historique inventé). */
function Tendance({ serie, nom }: { serie: { semaine: string; valeur: number | null }[]; nom: string }) {
  const points = serie.map((p, i) => ({ i, v: p.valeur })).filter((p): p is { i: number; v: number } => p.v !== null);
  if (points.length < 2) return <PasHistorique />;
  const max = Math.max(100, ...points.map((p) => p.v));
  const x = (i: number) => 2 + (i / Math.max(serie.length - 1, 1)) * 76;
  const y = (v: number) => 18 - (v / max) * 16;
  const d = points.map((p, k) => `${k === 0 ? "M" : "L"}${x(p.i).toFixed(1)},${y(p.v).toFixed(1)}`).join(" ");
  const resume = points.map((p) => `${serie[p.i].semaine} : ${p.v} %`).join(", ");
  return (
    <svg width="80" height="20" viewBox="0 0 80 20" role="img" aria-label={`Tendance de ${nom} sur 8 semaines : ${resume}`}>
      <path d={d} fill="none" stroke="var(--color-texte-3)" strokeWidth="1.5" strokeLinejoin="round" />
      <circle cx={x(points.at(-1)!.i)} cy={y(points.at(-1)!.v)} r="2" fill="var(--color-texte)" />
    </svg>
  );
}

function PasHistorique() {
  return <span className="whitespace-nowrap text-xs text-texte-2">Pas d&apos;historique</span>;
}

export function TableauKpis({
  kpis,
  valeurs,
  series,
  requetes,
}: {
  kpis: Kpi[];
  valeurs: Record<string, number | null>;
  series: Record<string, { semaine: string; valeur: number | null }[]>;
  requetes: Record<string, string>;
}) {
  return (
    <section aria-labelledby="titre-kpis" className="rounded-panel border border-filet bg-surface">
      <h2 id="titre-kpis" className="sr-only">Les trois KPIs de l&apos;agent</h2>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-sm">
          <caption className="sr-only">Les trois KPIs de l&apos;agent : valeur du jour, cible et tendance sur 8 semaines</caption>
          <thead>
            <tr className="border-b border-filet text-left text-xs text-texte-3">
              <th scope="col" className="w-24 px-4 py-2.5 font-semibold">Rôle</th>
              <th scope="col" className="px-3 py-2.5 font-semibold">KPI</th>
              <th scope="col" className="w-28 whitespace-nowrap px-3 py-2.5 text-right font-semibold">Aujourd&apos;hui</th>
              <th scope="col" className="w-36 px-3 py-2.5 font-semibold xl:w-48">Cible</th>
              <th scope="col" className="w-px whitespace-nowrap px-4 py-2.5 font-semibold">8 semaines</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-filet">
            {kpis.map((k) => {
              const valeur = k.colonne ? valeurs[k.colonne] : null;
              const requete = k.vue ? requetes[k.vue] : null;
              return (
                <tr key={k.role} className="align-top">
                  <td className="px-4 py-4 text-texte-3">{ROLES[k.role] ?? k.role}</td>
                  <td className="px-3 py-4">
                    <p className="font-semibold">{k.nom}</p>
                    <p className="mt-1 max-w-[72ch] text-xs text-texte-3">{k.formule}. Départ : {k.depart}.</p>
                    {requete ? (
                      <details className="group mt-2">
                        <summary className="cursor-pointer text-xs font-semibold text-texte-3 underline underline-offset-2 hover:text-texte">
                          Voir la requête
                        </summary>
                        <p className="mt-2 text-xs text-texte-3">
                          Vue <code className="font-mono">{k.vue}</code>, colonne <code className="font-mono">{k.colonne}</code> :
                        </p>
                        <pre className="mt-2 max-h-72 overflow-auto rounded-ctl border border-filet bg-fond p-3 font-mono text-xs leading-relaxed">{requete.trim()}</pre>
                      </details>
                    ) : null}
                  </td>
                  <td className={`whitespace-nowrap px-3 py-4 text-right ${valeur === null || valeur === undefined ? "text-texte-2" : "nums text-base font-semibold"}`}>
                    {formatKpi(valeur, k.unite)}
                  </td>
                  <td className="px-3 py-4 text-texte-3">{k.cible}</td>
                  <td className="px-4 py-4">
                    {k.colonne && series[k.colonne] ? <Tendance serie={series[k.colonne]} nom={k.nom} /> : <PasHistorique />}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
