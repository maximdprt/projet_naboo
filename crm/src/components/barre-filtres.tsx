"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { FiltreUrl } from "./filtre-url";
import { Recherche } from "./recherche";
import { CaseUrl } from "./case-url";

type Option = { valeur: string; libelle: string };
type Filtre = { nom: string; libelle: string; options: Option[]; tous?: string; largeur?: string };

/** Barre de filtres mémorisés dans l'URL : recherche, listes, cases à cocher, et « Réinitialiser ». */
export function BarreFiltres(props: {
  recherche?: { libelle: string; placeholder: string; nom?: string };
  filtres?: Filtre[];
  cases?: { nom: string; libelle: string }[];
  droite?: ReactNode;
}) {
  return (
    <Suspense fallback={<div className="mb-4 h-[58px]" aria-hidden />}>
      <Barre {...props} />
    </Suspense>
  );
}

function Barre({
  recherche,
  filtres = [],
  cases = [],
  droite,
}: {
  recherche?: { libelle: string; placeholder: string; nom?: string };
  filtres?: Filtre[];
  cases?: { nom: string; libelle: string }[];
  droite?: ReactNode;
}) {
  const chemin = usePathname();
  const params = useSearchParams();
  const noms = [recherche?.nom ?? "q", ...filtres.map((f) => f.nom), ...cases.map((c) => c.nom)];
  const actifs = noms.filter((n) => params.get(n)).length;

  return (
    <div className="mb-4 flex flex-wrap items-end gap-3">
      {recherche ? <Recherche nom={recherche.nom} libelle={recherche.libelle} placeholder={recherche.placeholder} /> : null}
      {filtres.map((f) => (
        <FiltreUrl key={f.nom} nom={f.nom} libelle={f.libelle} options={f.options} tous={f.tous} largeur={f.largeur ?? "w-44"} />
      ))}
      {cases.map((c) => (
        <CaseUrl key={c.nom} nom={c.nom} libelle={c.libelle} />
      ))}
      {actifs > 0 ? (
        <Link href={chemin} scroll={false} className="inline-flex h-9 items-center px-1 text-sm font-semibold text-texte-3 underline decoration-filet underline-offset-2 transition-colors hover:text-texte hover:decoration-texte">
          Réinitialiser ({actifs})
        </Link>
      ) : null}
      {droite ? <div className="ml-auto pb-1.5">{droite}</div> : null}
    </div>
  );
}
