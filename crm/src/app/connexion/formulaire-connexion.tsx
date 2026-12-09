"use client";

import { useActionState } from "react";
import { envoyerLienMagique, type EtatConnexion } from "./actions";
import { BoutonEnvoi } from "@/components/formulaire";
import { classeBouton, classeChamp, classeLibelle } from "@/components/ui";

export function FormulaireConnexion({ suite }: { suite: string }) {
  const [etat, envoyer] = useActionState<EtatConnexion, FormData>(envoyerLienMagique, null);
  return (
    <form action={envoyer} className="mt-6 rounded-panel border border-filet bg-surface p-6">
      <input type="hidden" name="suite" value={suite} />
      <label htmlFor="email" className={classeLibelle}>
        Email
      </label>
      <input
        id="email"
        name="email"
        type="email"
        required
        autoComplete="email"
        placeholder="prenom.nom@naboo.com"
        spellCheck={false}
        className={classeChamp}
      />
      <div className="mt-4">
        <BoutonEnvoi className={`${classeBouton} w-full`}>Recevoir le lien de connexion</BoutonEnvoi>
      </div>
      <p aria-live="polite" className="mt-3 min-h-5 text-sm">
        {etat ? (
          <span className={`animate-apparition font-semibold ${etat.ok ? "text-elan-texte" : "text-alerte"}`}>{etat.message}</span>
        ) : null}
      </p>
    </form>
  );
}
