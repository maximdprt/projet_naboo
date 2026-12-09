"use client";

import { useActionState } from "react";
import { classeBoutonSecondaire } from "@/components/ui";
import { enregistrerFiche } from "../actions";

const CHAMPS = [
  { nom: "probleme", titre: "1. Le problème", lignes: 4 },
  { nom: "metrique", titre: "2. L'agent et la métrique", lignes: 5 },
  { nom: "donnees_crm", titre: "3. Les données du CRM", lignes: 3 },
  { nom: "donnees_externes", titre: "3. Les données de l'extérieur", lignes: 3 },
  { nom: "preuve_3_4_mois", titre: "4. Comment on sait que ça marche dans 3 à 4 mois, et ce qu'on aura généré", lignes: 5 },
  { nom: "beneficiaires", titre: "6. Les bénéficiaires (un par ligne)", lignes: 4 },
  { nom: "ou_on_le_voit", titre: "7. Où on le voit", lignes: 2 },
] as const;

type Valeurs = Record<(typeof CHAMPS)[number]["nom"], string>;

/** La fiche, champ par champ. En lecture seule, les champs deviennent du texte (et c'est ce qui s'imprime). */
export function FormulaireFiche({ slug, peutModifier, valeurs }: { slug: string; peutModifier: boolean; valeurs: Valeurs }) {
  const [etat, action, enCours] = useActionState(enregistrerFiche.bind(null, slug), null);

  if (!peutModifier) {
    return (
      <div className="space-y-5">
        {CHAMPS.map((c) => (
          <section key={c.nom} className="print:break-inside-avoid">
            <h3 className="text-sm font-semibold">{c.titre.replace(" (un par ligne)", "")}</h3>
            {c.nom === "beneficiaires" ? (
              <ul className="mt-1 list-disc pl-5 text-sm">{valeurs.beneficiaires.split("\n").filter(Boolean).map((b) => <li key={b}>{b}</li>)}</ul>
            ) : (
              <p className={`mt-1 max-w-[72ch] whitespace-pre-wrap text-sm ${valeurs[c.nom] ? "text-texte-3" : "text-texte-2"}`}>{valeurs[c.nom] || "À compléter."}</p>
            )}
          </section>
        ))}
        <p className="text-sm"><span className="font-semibold">5. L&apos;owner</span> : voir en tête de fiche.</p>
      </div>
    );
  }

  return (
    <form action={action} className="space-y-5">
      {CHAMPS.map((c) => (
        <div key={c.nom} className="print:break-inside-avoid">
          <label htmlFor={`fiche-${c.nom}`} className="block text-sm font-semibold">{c.titre}</label>
          <textarea
            id={`fiche-${c.nom}`}
            name={c.nom}
            defaultValue={valeurs[c.nom]}
            rows={c.lignes}
            className="mt-2 block min-h-16 w-full resize-y rounded-ctl border border-filet bg-surface px-3 py-2 text-sm leading-relaxed field-sizing-content hover:border-texte-2 print:border-0 print:p-0"
          />
        </div>
      ))}
      <p className="text-sm"><span className="font-semibold">5. L&apos;owner</span> : voir en tête de fiche (changé par un admin dans Supabase).</p>
      <div className="flex items-center gap-3 border-t border-filet pt-5 print:hidden">
        <button type="submit" className={classeBoutonSecondaire} disabled={enCours}>{enCours ? "Enregistrement…" : "Enregistrer la fiche"}</button>
        {etat ? <span aria-live="polite" className={`text-sm font-semibold ${etat.ok ? "text-elan-texte" : "text-alerte"}`}>{etat.message}</span> : null}
      </div>
    </form>
  );
}
