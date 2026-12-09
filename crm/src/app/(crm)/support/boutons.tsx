"use client";

import { useState, useTransition } from "react";
import { classeBoutonPetit } from "@/components/ui";
import type { Resultat } from "@/lib/resultat";
import { deciderAction, resoudreTicket } from "./actions";

function Message({ retour }: { retour: Resultat | null }) {
  return (
    <span aria-live="polite" className="text-xs">
      {retour ? (
        <span key={retour.cle} className={`animate-apparition font-semibold ${retour.ok ? "text-elan-texte" : "text-alerte"}`}>
          {retour.message}
        </span>
      ) : null}
    </span>
  );
}

/** Le oui humain : valider ou refuser une action d'argent. La décision est signée par l'email connecté. */
export function DecisionAction({ actionId, libelle }: { actionId: number; libelle: string }) {
  const [retour, setRetour] = useState<Resultat | null>(null);
  const [enCours, demarrer] = useTransition();
  const decider = (d: "validée" | "refusée") => demarrer(async () => setRetour(await deciderAction(actionId, d)));
  return (
    <div className="flex flex-wrap items-center justify-end gap-1.5">
      <button type="button" className={classeBoutonPetit} disabled={enCours} onClick={() => decider("validée")} aria-label={`Valider : ${libelle}`}>
        Valider
      </button>
      <button type="button" className={classeBoutonPetit} disabled={enCours} onClick={() => decider("refusée")} aria-label={`Refuser : ${libelle}`}>
        Refuser
      </button>
      <Message retour={retour} />
    </div>
  );
}

export function ResoudreTicket({ ticketId }: { ticketId: number }) {
  const [retour, setRetour] = useState<Resultat | null>(null);
  const [ouvert, setOuvert] = useState(false);
  const [note, setNote] = useState("");
  const [enCours, demarrer] = useTransition();
  if (retour?.ok) return <Message retour={retour} />;
  return (
    <div className="flex flex-wrap items-center justify-end gap-1.5">
      {ouvert ? (
        <>
          <label className="sr-only" htmlFor={`resolution-${ticketId}`}>
            Ce qui a été fait
          </label>
          <input
            id={`resolution-${ticketId}`}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Ce qui a été fait"
            className="h-8 w-48 rounded-ctl border border-filet bg-surface px-2 text-xs"
          />
          <button
            type="button"
            className={classeBoutonPetit}
            disabled={enCours}
            onClick={() => demarrer(async () => setRetour(await resoudreTicket(ticketId, note)))}
          >
            Confirmer
          </button>
        </>
      ) : (
        <button type="button" className={classeBoutonPetit} onClick={() => setOuvert(true)}>
          Résolu
        </button>
      )}
      <Message retour={retour} />
    </div>
  );
}
