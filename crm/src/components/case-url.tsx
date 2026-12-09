"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";

/** Case à cocher mémorisée dans l'URL (?nom=1). */
export function CaseUrl({ nom, libelle }: { nom: string; libelle: string }) {
  const router = useRouter();
  const chemin = usePathname();
  const params = useSearchParams();
  const [, demarrer] = useTransition();
  const coche = params.get(nom) === "1";

  return (
    <label className="inline-flex h-9 cursor-pointer select-none items-center gap-2 rounded-ctl border border-filet bg-surface px-3 text-sm transition-colors duration-150 ease-out hover:border-texte-2 has-checked:border-texte">
      <input
        type="checkbox"
        checked={coche}
        className="size-4 accent-texte"
        onChange={(e) => {
          const p = new URLSearchParams(params.toString());
          if (e.target.checked) p.set(nom, "1");
          else p.delete(nom);
          const qs = p.toString();
          demarrer(() => router.replace(qs ? `${chemin}?${qs}` : chemin, { scroll: false }));
        }}
      />
      {libelle}
    </label>
  );
}
