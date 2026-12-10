"use client";

import { useActionState, useState, useTransition } from "react";
import type { Regle } from "@/lib/naboo";
import type { Resultat } from "@/lib/resultat";
import { classeBouton, classeBoutonPetit } from "@/components/ui";
import { Retour } from "@/components/formulaire";
import { ajouterRegle, modifierRegle, recalculerScores } from "./actions";

const PERSONAS = ["décideur", "organisateur", "influenceur", "hors persona"];
const champ =
  "h-8 w-full rounded-ctl border border-filet bg-surface px-2 text-sm transition-colors duration-150 ease-out placeholder:text-texte-2 hover:border-texte-2 focus-visible:border-texte";

export function BoutonRecalcul() {
  const [retour, setRetour] = useState<Resultat | null>(null);
  const [enCours, demarrer] = useTransition();
  return (
    <div className="flex items-center gap-3">
      <Retour etat={retour} />
      <button type="button" disabled={enCours} aria-busy={enCours} className={classeBouton} onClick={() => demarrer(async () => setRetour(await recalculerScores()))}>
        {enCours ? "Recalcul…" : "Recalculer les scores"}
      </button>
    </div>
  );
}

export function TableauRegles({
  categorie,
  regles,
  libelleAjout,
  avecPersona,
}: {
  categorie: string;
  regles: Regle[];
  libelleAjout: string;
  avecPersona: boolean;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[560px] text-sm">
        <thead>
          <tr className="h-10 border-b border-filet text-left text-xs text-texte-3">
            <th scope="col" className="pl-4 font-semibold">Valeur</th>
            <th scope="col" className="w-20 pr-2 text-right font-semibold">Points</th>
            {avecPersona ? <th scope="col" className="w-36 font-semibold">Persona</th> : null}
            <th scope="col" className="font-semibold">Libellé</th>
            <th scope="col" className="pr-4"><span className="sr-only">Action</span></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-filet">
          {regles.map((r) => (
            <LigneRegle key={`${r.rule_id}-${r.value}-${r.points}-${r.label}-${r.persona}`} regle={r} avecPersona={avecPersona} />
          ))}
          <LigneAjout categorie={categorie} libelle={libelleAjout} avecPersona={avecPersona} />
        </tbody>
      </table>
    </div>
  );
}

function Champs({ regle, avecPersona, prefixe }: { regle?: Regle; avecPersona: boolean; prefixe: string }) {
  // Les champs vivent dans les cellules ; ils rejoignent le formulaire de la ligne par l'attribut form.
  return (
    <>
      <td className="py-1.5 pl-4 pr-2">
        <label htmlFor={`${prefixe}-value`} className="sr-only">Valeur</label>
        <input id={`${prefixe}-value`} name="value" form={prefixe} required defaultValue={regle?.value ?? ""} className={champ} placeholder="ex. head of people" />
      </td>
      <td className="pr-2">
        <label htmlFor={`${prefixe}-points`} className="sr-only">Points</label>
        <input
          id={`${prefixe}-points`}
          name="points" form={prefixe}
          type="number"
          min={0}
          max={60}
          step={1}
          required
          defaultValue={regle?.points ?? ""}
          className={`${champ} nums text-right`}
        />
      </td>
      {avecPersona ? (
        <td className="pr-2">
          <label htmlFor={`${prefixe}-persona`} className="sr-only">Persona</label>
          <select id={`${prefixe}-persona`} name="persona" form={prefixe} defaultValue={regle?.persona ?? ""} className={champ}>
            <option value="">Aucun</option>
            {PERSONAS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </td>
      ) : null}
      <td className="pr-2">
        <label htmlFor={`${prefixe}-label`} className="sr-only">Libellé</label>
        <input id={`${prefixe}-label`} name="label" form={prefixe} defaultValue={regle?.label ?? ""} className={champ} placeholder="ex. décide du budget séminaires" />
      </td>
    </>
  );
}

function LigneRegle({ regle, avecPersona }: { regle: Regle; avecPersona: boolean }) {
  const [etat, envoyer, enCours] = useActionState(modifierRegle, null);
  const form = `regle-${regle.rule_id}`;
  return (
    <>
      <tr>
        <Champs regle={regle} avecPersona={avecPersona} prefixe={form} />
        <td className="whitespace-nowrap pr-4 text-right">
          <form id={form} action={envoyer}>
            <input type="hidden" name="rule_id" value={regle.rule_id} />
            <input type="hidden" name="category" value={regle.category} />
          </form>
          <button type="submit" form={form} disabled={enCours} className={classeBoutonPetit}>
            {enCours ? "Enregistrement…" : "Enregistrer"}
          </button>
        </td>
      </tr>
      {etat ? (
        <tr>
          <td colSpan={avecPersona ? 5 : 4} className="px-4 pb-2">
            <Retour etat={etat} />
          </td>
        </tr>
      ) : null}
    </>
  );
}

function LigneAjout({ categorie, libelle, avecPersona }: { categorie: string; libelle: string; avecPersona: boolean }) {
  const [etat, envoyer, enCours] = useActionState(ajouterRegle, null);
  const form = `ajout-${categorie}`;
  return (
    <>
      <tr className="bg-fond/60">
        <Champs avecPersona={avecPersona} prefixe={form} key={etat?.ok ? etat.cle : "vide"} />
        <td className="whitespace-nowrap pr-4 text-right">
          <form id={form} action={envoyer}>
            <input type="hidden" name="category" value={categorie} />
          </form>
          <button type="submit" form={form} disabled={enCours} className={classeBoutonPetit}>
            {enCours ? "Ajout…" : libelle}
          </button>
        </td>
      </tr>
      {etat ? (
        <tr>
          <td colSpan={avecPersona ? 5 : 4} className="px-4 pb-2">
            <Retour etat={etat} />
          </td>
        </tr>
      ) : null}
    </>
  );
}
