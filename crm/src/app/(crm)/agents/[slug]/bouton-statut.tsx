"use client";

import { useState, useTransition } from "react";
import { changerStatut, type RetourStudio } from "../actions";
import { classeBoutonPetit, classeBoutonSecondaire } from "@/components/ui";

/** Mettre en pause ou réactiver, avec une confirmation écrite (pas de fenêtre du navigateur). */
export function BoutonStatut({ slug, statut }: { slug: string; statut: string }) {
  const [confirmer, setConfirmer] = useState(false);
  const [retour, setRetour] = useState<RetourStudio | null>(null);
  const [enCours, demarrer] = useTransition();
  const pause = statut === "actif";

  const agir = () =>
    demarrer(async () => {
      setRetour(await changerStatut(slug, pause ? "en pause" : "actif"));
      setConfirmer(false);
    });

  return (
    <div className="flex flex-col items-end gap-2 print:hidden">
      {!confirmer ? (
        <button type="button" className={classeBoutonSecondaire} onClick={() => (pause ? setConfirmer(true) : agir())} disabled={enCours}>
          {pause ? "Mettre en pause" : enCours ? "Réactivation…" : "Réactiver"}
        </button>
      ) : (
        <div role="alertdialog" aria-labelledby="pause-texte" className="max-w-[320px] rounded-panel border border-filet bg-surface-pleine p-3">
          <p id="pause-texte" className="text-sm">L&apos;agent ne fera plus aucune proposition tant qu&apos;il est en pause.</p>
          <div className="mt-3 flex justify-end gap-2">
            <button type="button" className={classeBoutonPetit} onClick={() => setConfirmer(false)} autoFocus>
              Annuler
            </button>
            <button type="button" className={classeBoutonPetit} onClick={agir} disabled={enCours}>
              {enCours ? "Mise en pause…" : "Mettre en pause"}
            </button>
          </div>
        </div>
      )}
      {retour ? (
        <p aria-live="polite" className={`text-xs font-semibold ${retour.ok ? "text-elan-texte" : "text-alerte"}`}>{retour.message}</p>
      ) : null}
    </div>
  );
}
