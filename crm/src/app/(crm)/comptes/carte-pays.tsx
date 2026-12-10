import Link from "next/link";
import type { LigneCompte } from "@/lib/comptes";
import { Pastille } from "@/components/bande-pays";

/** Carte des pays à ouvrir : une ligne par groupe, une colonne par pays. Rendu serveur, cases « à ouvrir » cliquables. */
export function CartePays({ lignes }: { lignes: LigneCompte[] }) {
  const compte = new Map<string, { ouvrir: number; present: number }>();
  for (const l of lignes)
    for (const p of l.bande) {
      const c = compte.get(p.pays) ?? { ouvrir: 0, present: 0 };
      c.present += 1;
      if (p.etat === "ouvrir") c.ouvrir += 1;
      compte.set(p.pays, c);
    }
  const pays = [...compte.entries()]
    .sort((a, b) => b[1].ouvrir - a[1].ouvrir || b[1].present - a[1].present || a[0].localeCompare(b[0]))
    .map(([p]) => p);
  const groupes = [...lignes].sort((a, b) => b.aOuvrir.length - a.aOuvrir.length || a.groupe.nom.localeCompare(b.groupe.nom, "fr"));

  return (
    <div className="max-h-[70vh] overflow-auto">
      <table className="w-full border-separate border-spacing-0 text-sm">
        <caption className="sr-only">Carte des pays par groupe : contrat, en négociation, à ouvrir</caption>
        <thead>
          <tr>
            <th scope="col" className="sticky left-0 top-0 z-20 h-11 w-[220px] min-w-[200px] border-b border-filet bg-surface-pleine pl-4 pr-3 text-left text-xs font-semibold text-texte-3">
              Groupe
            </th>
            {pays.map((p) => (
              <th key={p} scope="col" className="sticky top-0 z-10 h-11 w-9 border-b border-filet bg-surface-pleine text-center text-xs font-semibold text-texte-3">
                <span title={`${compte.get(p)!.ouvrir} groupes où ${p} est à ouvrir`}>{p}</span>
              </th>
            ))}
            <th scope="col" className="sticky top-0 z-10 h-11 w-24 whitespace-nowrap border-b border-l border-filet bg-surface-pleine px-3 text-right text-xs font-semibold text-texte-3">
              À ouvrir
            </th>
            <th scope="col" className="sticky top-0 z-10 h-11 border-b border-filet bg-surface-pleine pl-3 pr-4 text-left text-xs font-semibold text-texte-3">
              Décideur
            </th>
          </tr>
        </thead>
        <tbody>
          {groupes.map((l) => {
            const etat = new Map(l.bande.map((b) => [b.pays, b.etat]));
            return (
              <tr key={l.groupe.id} className="hover:bg-fond/60">
                <th scope="row" className="sticky left-0 z-10 h-11 border-b border-filet bg-surface-pleine pl-4 pr-3 text-left font-semibold">
                  <Link href={`/comptes/${l.groupe.id}`} className="hover:underline">
                    {l.groupe.nom}
                  </Link>
                </th>
                {pays.map((p) => {
                  const e = etat.get(p);
                  return (
                    <td key={p} className="h-11 w-9 border-b border-filet p-0 text-center">
                      {e === "ouvrir" ? (
                        <Link
                          href={`/comptes/${l.groupe.id}?ouvrir=${p}#ouvrir-pays`}
                          aria-label={`${l.groupe.nom}, ${p} : à ouvrir. Ouvrir ce pays.`}
                          className="inline-flex size-8 items-center justify-center rounded-ctl transition-colors duration-150 ease-out hover:bg-ouvrir-clair"
                        >
                          <Pastille pays={p} etat="ouvrir" taille="mini" />
                        </Link>
                      ) : e ? (
                        <span className="inline-flex size-8 items-center justify-center">
                          <Pastille pays={p} etat={e} taille="mini" />
                        </span>
                      ) : null}
                    </td>
                  );
                })}
                <td className={`nums h-11 border-b border-l border-filet px-3 text-right font-semibold ${l.aOuvrir.length === 0 ? "text-texte-2" : ""}`}>{l.aOuvrir.length}</td>
                <td className="h-11 whitespace-nowrap border-b border-filet pl-3 pr-4">
                  {l.decideur ? (
                    <span>
                      {l.decideur.nom}
                      {l.decideur.poste ? <span className="ml-2 text-xs text-texte-3">{l.decideur.poste}</span> : null}
                    </span>
                  ) : (
                    <span className="text-xs font-semibold text-alerte">Aucun décideur connu</span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
