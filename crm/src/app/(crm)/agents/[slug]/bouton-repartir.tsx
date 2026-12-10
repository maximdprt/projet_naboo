"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { classeBoutonPetit } from "@/components/ui";
import { repartirDe, type RetourStudio } from "../actions";

/** « Repartir de cette version » : le brouillon copie sa configuration ; il faut ensuite tester et publier. */
export function BoutonRepartir({ slug, versionId, numero }: { slug: string; versionId: number; numero: number }) {
  const router = useRouter();
  const [retour, setRetour] = useState<RetourStudio | null>(null);
  const [enCours, demarrer] = useTransition();
  return (
    <span className="inline-flex flex-col items-end gap-1">
      <button
        type="button"
        className={classeBoutonPetit}
        disabled={enCours}
        onClick={() =>
          demarrer(async () => {
            const r = await repartirDe(slug, versionId);
            setRetour(r);
            if (r.ok) router.push(`/agents/${slug}?onglet=construire`);
          })
        }
      >
        {enCours ? "Copie…" : `Repartir de la version ${numero}`}
      </button>
      {retour && !retour.ok ? <span className="text-xs font-semibold text-alerte">{retour.message}</span> : null}
    </span>
  );
}
