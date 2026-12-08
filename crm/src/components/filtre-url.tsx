"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";
import { classeChamp, classeLibelle } from "./ui";

/** Liste déroulante dont la valeur est mémorisée dans l'URL (?nom=valeur). */
export function FiltreUrl({
  nom,
  libelle,
  options,
  tous = "Tous",
  largeur = "w-48",
}: {
  nom: string;
  libelle: string;
  options: { valeur: string; libelle: string }[];
  tous?: string;
  largeur?: string;
}) {
  const router = useRouter();
  const chemin = usePathname();
  const params = useSearchParams();
  const [enCours, demarrer] = useTransition();

  return (
    <div className={largeur}>
      <label htmlFor={`filtre-${nom}`} className={classeLibelle}>
        {libelle}
      </label>
      <select
        id={`filtre-${nom}`}
        className={classeChamp}
        value={params.get(nom) ?? ""}
        aria-busy={enCours}
        onChange={(e) => {
          const p = new URLSearchParams(params.toString());
          if (e.target.value) p.set(nom, e.target.value);
          else p.delete(nom);
          const qs = p.toString();
          demarrer(() => router.replace(qs ? `${chemin}?${qs}` : chemin, { scroll: false }));
        }}
      >
        <option value="">{tous}</option>
        {options.map((o) => (
          <option key={o.valeur} value={o.valeur}>
            {o.libelle}
          </option>
        ))}
      </select>
    </div>
  );
}
