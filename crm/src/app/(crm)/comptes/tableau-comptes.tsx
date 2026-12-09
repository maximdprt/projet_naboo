"use client";

import Link from "next/link";
import { Fragment, useState } from "react";
import { ChevronRight } from "lucide-react";
import type { LigneCompte } from "@/lib/comptes";
import { formatEur } from "@/lib/naboo";
import { BandePays } from "@/components/bande-pays";
import { Badge, tonStatut } from "@/components/ui";

export function TableauComptes({ lignes }: { lignes: LigneCompte[] }) {
  const [ouverts, setOuverts] = useState<Set<number>>(new Set());
  const basculer = (id: number) =>
    setOuverts((prev) => {
      const s = new Set(prev);
      if (s.has(id)) s.delete(id);
      else s.add(id);
      return s;
    });

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[720px] text-sm">
        <thead>
          <tr className="h-11 border-b border-filet text-left text-xs text-texte-3">
            <th scope="col" className="w-10 pl-2" aria-label="Filiales" />
            <th scope="col" className="pr-3 font-semibold">Groupe</th>
            <th scope="col" className="hidden pr-3 font-semibold xl:table-cell">Indice</th>
            <th scope="col" className="pr-3 font-semibold">Statut</th>
            <th scope="col" className="hidden pr-3 font-semibold xl:table-cell">Responsable</th>
            <th scope="col" className="pr-3 font-semibold">Bande pays</th>
            <th scope="col" className="whitespace-nowrap pr-3 text-right font-semibold">CA 12 mois</th>
            <th scope="col" className="pr-3 text-right font-semibold">Pipeline pondéré</th>
            <th scope="col" className="w-32 pr-4 text-right font-semibold">
              <abbr title="Pays à ouvrir multipliés par la présence d'un décideur connu" className="no-underline">
                Potentiel multinational
              </abbr>
            </th>
          </tr>
        </thead>
        <tbody>
          {lignes.map((l) => {
            const ouvert = ouverts.has(l.groupe.id);
            return (
              <Fragment key={l.groupe.id}>
                <tr className="h-11 border-b border-filet transition-colors duration-150 ease-out hover:bg-fond/60">
                  <td className="pl-2">
                    {l.filiales.length > 0 ? (
                      <button
                        type="button"
                        onClick={() => basculer(l.groupe.id)}
                        aria-expanded={ouvert}
                        aria-controls={l.filiales.map((f) => `filiale-${f.id}`).join(" ")}
                        aria-label={`${ouvert ? "Replier" : "Déplier"} les filiales de ${l.groupe.nom}`}
                        className="inline-flex size-7 items-center justify-center rounded-ctl text-texte-2 hover:bg-fond hover:text-texte"
                      >
                        <ChevronRight aria-hidden size={16} className={`transition-transform duration-150 ${ouvert ? "rotate-90" : ""}`} />
                      </button>
                    ) : null}
                  </td>
                  <td className="py-2 pr-3">
                    <Link href={`/comptes/${l.groupe.id}`} className="font-semibold hover:underline">
                      {l.groupe.nom}
                    </Link>
                    <span className="block whitespace-nowrap text-xs text-texte-3 xl:ml-2 xl:inline">
                      {l.groupe.pays}
                      {l.filiales.length > 0 ? `, ${l.filiales.length} ${l.filiales.length > 1 ? "filiales" : "filiale"}` : ""}
                      <span className="xl:hidden">, {l.groupe.type === "aucun" ? "hors indice" : l.groupe.type}</span>
                    </span>
                  </td>
                  <td className="hidden whitespace-nowrap pr-3 text-texte-2 xl:table-cell">{l.groupe.type === "aucun" ? "Hors indice" : l.groupe.type}</td>
                  <td className="pr-3">
                    <Badge ton={tonStatut(l.groupe.statut)}>{l.groupe.statut}</Badge>
                  </td>
                  <td className="hidden pr-3 text-texte-2 xl:table-cell">{l.groupe.owner_id ?? "Non attribué"}</td>
                  <td className="py-2 pr-3">
                    <BandePays pays={l.bande} />
                  </td>
                  <td className={`nums whitespace-nowrap pr-3 text-right ${l.ca12Mois === 0 ? "text-texte-2" : ""}`}>{formatEur(l.ca12Mois)}</td>
                  <td className={`nums whitespace-nowrap pr-3 text-right font-semibold ${l.pipelinePondere === 0 ? "font-normal text-texte-2" : ""}`}>{formatEur(l.pipelinePondere)}</td>
                  <td className="nums pr-4 text-right">
                    <span className={`font-semibold ${l.potentiel === 0 ? "font-normal text-texte-2" : ""}`}>{l.potentiel}</span>
                    {l.aOuvrir.length > 0 && !l.decideur ? <p className="text-xs font-semibold text-alerte">Aucun décideur connu</p> : null}
                  </td>
                </tr>
                {ouvert
                  ? l.filiales.map((f) => (
                      <tr key={f.id} id={`filiale-${f.id}`} className="h-11 border-b border-filet bg-fond/50">
                        <td />
                        <td className="py-2 pl-4 pr-3">
                          <Link href={`/comptes/${f.id}`} className="hover:underline">
                            {f.nom}
                          </Link>
                          <span className="ml-2 text-xs text-texte-3">{f.pays ?? "Pays non renseigné"}</span>
                        </td>
                        <td className="hidden xl:table-cell" />
                        <td className="pr-3">
                          <Badge ton={tonStatut(f.statut)}>{f.statut}</Badge>
                        </td>
                        <td className="hidden pr-3 text-texte-2 xl:table-cell">{f.owner_id ?? "Non attribué"}</td>
                        <td className="py-2 pr-3">
                          <BandePays pays={f.bande} taille="mini" />
                        </td>
                        <td />
                        <td />
                        <td />
                      </tr>
                    ))
                  : null}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
