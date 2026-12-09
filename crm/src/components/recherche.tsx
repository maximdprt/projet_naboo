"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { Search } from "lucide-react";
import { classeChamp, classeLibelle } from "./ui";

export function Recherche({
  nom = "q",
  libelle = "Rechercher un compte",
  placeholder = "Nom du groupe ou d'une filiale",
}: {
  nom?: string;
  libelle?: string;
  placeholder?: string;
}) {
  const router = useRouter();
  const chemin = usePathname();
  const params = useSearchParams();
  const [valeur, setValeur] = useState(params.get(nom) ?? "");
  const [, demarrer] = useTransition();
  // « Réinitialiser » vide l'URL : on vide aussi le champ.
  const urlVal = params.get(nom) ?? "";
  const [urlPrec, setUrlPrec] = useState(urlVal);
  if (urlVal !== urlPrec) {
    setUrlPrec(urlVal);
    if (urlVal === "") setValeur("");
  }

  useEffect(() => {
    const id = setTimeout(() => {
      if ((params.get(nom) ?? "") === valeur.trim()) return;
      const p = new URLSearchParams(params.toString());
      if (valeur.trim()) p.set(nom, valeur.trim());
      else p.delete(nom);
      const qs = p.toString();
      demarrer(() => router.replace(qs ? `${chemin}?${qs}` : chemin, { scroll: false }));
    }, 250);
    return () => clearTimeout(id);
  }, [valeur, nom, params, chemin, router]);

  return (
    <div className="w-64">
      <label htmlFor={`recherche-${nom}`} className={classeLibelle}>
        {libelle}
      </label>
      <div className="relative">
        <Search aria-hidden size={14} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-texte-2" />
        <input
          id={`recherche-${nom}`}
          type="search"
          value={valeur}
          onChange={(e) => setValeur(e.target.value)}
          placeholder={placeholder}
          className={`${classeChamp} pl-8`}
        />
      </div>
    </div>
  );
}
