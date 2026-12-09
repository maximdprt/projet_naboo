"use client";

import type { ReactNode } from "react";
import { Lock } from "lucide-react";

/**
 * Interrupteur accessible (role switch), au clavier comme à la souris.
 * Allumé : encre pleine (le lime reste réservé à « Publier » et aux tests réussis). Éteint : contour texte-2 (4,5:1).
 */
export function Interrupteur({
  actif,
  onChange,
  libelle,
  desactive = false,
}: {
  actif: boolean;
  onChange?: (v: boolean) => void;
  libelle: string;
  desactive?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={actif}
      aria-label={libelle}
      disabled={desactive}
      onClick={() => onChange?.(!actif)}
      className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors duration-150 ease-out motion-reduce:transition-none disabled:cursor-not-allowed disabled:opacity-50 ${
        actif ? "border-texte bg-texte" : "border-texte-2 bg-surface"
      }`}
    >
      <span
        aria-hidden
        className={`inline-block size-3.5 rounded-full transition-transform duration-150 ease-out motion-reduce:transition-none ${actif ? "translate-x-[18px] bg-surface" : "translate-x-[2px] bg-texte-2"}`}
      />
    </button>
  );
}

/** Cadenas avec sa raison, lue par les lecteurs d'écran. */
export function Cadenas({ raison }: { raison: string }) {
  return (
    <span className="inline-flex items-start gap-1.5 text-xs text-texte-3">
      <Lock aria-hidden size={13} strokeWidth={2} className="mt-px shrink-0" />
      <span>
        <span className="sr-only">Verrouillé : </span>
        {raison}
      </span>
    </span>
  );
}

/** Une section de l'éditeur : un filet, un titre de 20 px, et son contenu. Se lit comme un document. */
export function Section({ id, titre, aide, children }: { id: string; titre: string; aide?: ReactNode; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-titre`} className="scroll-mt-6 border-t border-filet py-8 first:border-t-0 first:pt-0 last:pb-0">
      <h2 id={`${id}-titre`} className="text-lg font-semibold">{titre}</h2>
      {aide ? <p className="mt-1 max-w-[68ch] text-sm text-texte-3">{aide}</p> : null}
      <div className="mt-5">{children}</div>
    </section>
  );
}

/** Champ numérique avec ses bornes affichées. */
export function ChampNombre({
  id,
  libelle,
  valeur,
  min,
  max,
  unite,
  onChange,
  desactive,
}: {
  id: string;
  libelle: string;
  valeur: number;
  min: number;
  max: number;
  unite: string;
  onChange: (v: number) => void;
  desactive: boolean;
}) {
  const hors = !(valeur >= min && valeur <= max);
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-xs font-semibold text-texte-3">{libelle}</label>
      <div className="flex items-center gap-2">
        <input
          id={id}
          type="number"
          inputMode="numeric"
          min={min}
          max={max}
          value={Number.isFinite(valeur) ? valeur : ""}
          disabled={desactive}
          aria-describedby={`${id}-bornes`}
          aria-invalid={hors}
          onChange={(e) => onChange(e.target.value === "" ? NaN : Number(e.target.value))}
          className={`nums h-9 w-24 rounded-ctl border bg-surface px-2.5 text-sm ${hors ? "border-alerte" : "border-filet hover:border-texte-2"}`}
        />
        <span className="text-sm text-texte-3">{unite}</span>
      </div>
      <p id={`${id}-bornes`} className={`mt-1 text-xs ${hors ? "font-semibold text-alerte" : "text-texte-2"}`}>
        De {min} à {max} {unite}.
      </p>
    </div>
  );
}
