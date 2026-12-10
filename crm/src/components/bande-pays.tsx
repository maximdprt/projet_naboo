import type { EtatPays, PaysEtat } from "@/lib/bande";

const libelles: Record<EtatPays, string> = {
  contrat: "contrat signé",
  nego: "en négociation",
  ouvrir: "à ouvrir",
};

const styles: Record<EtatPays, string> = {
  contrat: "border-contrat bg-contrat text-sur-contrat",
  nego: "pastille-nego border-cours bg-surface text-cours",
  ouvrir: "border-ouvrir-texte bg-ouvrir-clair text-ouvrir-texte",
};

const tailles = {
  mini: "h-[18px] min-w-[26px] px-1 text-xs border",
  normal: "h-[22px] min-w-[32px] px-1.5 text-xs border-[1.5px]",
  grand: "h-7 min-w-[40px] px-2 text-sm border-2",
};

export function Pastille({ pays, etat, taille = "normal" }: { pays: string; etat: EtatPays; taille?: keyof typeof tailles }) {
  return (
    <span
      role="img"
      aria-label={`${pays} : ${libelles[etat]}`}
      title={`${pays} : ${libelles[etat]}`}
      className={`nums inline-flex items-center justify-center rounded-ctl font-semibold leading-none ${tailles[taille]} ${styles[etat]}`}
    >
      {pays}
    </span>
  );
}

export function BandePays({ pays, taille = "normal" }: { pays: PaysEtat[]; taille?: keyof typeof tailles }) {
  if (pays.length === 0) return <span className="text-xs text-texte-3">Aucun pays renseigné</span>;
  return (
    <div className="flex flex-wrap items-center gap-1" aria-label="Bande pays">
      {pays.map((p) => (
        <Pastille key={p.pays} pays={p.pays} etat={p.etat} taille={taille} />
      ))}
    </div>
  );
}

export function LegendeBande() {
  return (
    <div className="flex flex-wrap items-center gap-4 text-xs text-texte-3">
      {(Object.keys(libelles) as EtatPays[]).map((etat) => (
        <span key={etat} className="inline-flex items-center gap-1.5">
          <Pastille pays="XX" etat={etat} taille="mini" />
          {libelles[etat].charAt(0).toUpperCase() + libelles[etat].slice(1)}
        </span>
      ))}
    </div>
  );
}
