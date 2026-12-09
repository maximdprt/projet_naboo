"use client";

import { useActionState, useEffect, useRef, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { classeBouton } from "./ui";
import type { Resultat } from "@/lib/resultat";

export function Retour({ etat }: { etat: Resultat | null }) {
  return (
    <p aria-live="polite" className="min-h-5 text-sm">
      {etat ? (
        <span key={etat.cle} className={`animate-apparition font-semibold ${etat.ok ? "text-elan-texte" : "text-alerte"}`}>
          {etat.message}
        </span>
      ) : null}
    </p>
  );
}

export function BoutonEnvoi({ children, className = classeBouton }: { children: ReactNode; className?: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={className} aria-busy={pending}>
      {pending ? "Enregistrement…" : children}
    </button>
  );
}

/** Formulaire branché sur une Server Action : confirmation courte, remise à zéro après succès. */
export function FormulaireAction({
  action,
  children,
  libelle,
  className = "",
  classeBoutonEnvoi,
  onSucces,
}: {
  action: (prev: Resultat | null, formData: FormData) => Promise<Resultat>;
  children: ReactNode;
  libelle: string;
  className?: string;
  classeBoutonEnvoi?: string;
  onSucces?: () => void;
}) {
  const [etat, envoyer] = useActionState(action, null);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (etat?.ok) {
      ref.current?.reset();
      onSucces?.();
    }
  }, [etat, onSucces]);

  return (
    <form ref={ref} action={envoyer} className={className}>
      {children}
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <BoutonEnvoi className={classeBoutonEnvoi}>{libelle}</BoutonEnvoi>
        <Retour etat={etat} />
      </div>
    </form>
  );
}
