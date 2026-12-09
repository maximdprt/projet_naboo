"use client";

import { useState } from "react";
import type { Company, Lead } from "@/lib/naboo";
import { classeChamp, classeLibelle } from "@/components/ui";
import { FormulaireAction } from "@/components/formulaire";
import { convertirLead } from "./actions";

export type CompanyCourte = Pick<Company, "id" | "nom" | "pays" | "filiale" | "owner_id">;
type LeadConversion = Pick<Lead, "lead_id" | "company_name" | "email" | "country" | "first_name" | "last_name" | "job_title">;

export function Conversion({ lead, companies, fermer }: { lead: LeadConversion; companies: CompanyCourte[]; fermer: () => void }) {
  const proche = companies.find((c) => lead.company_name && c.nom.toLowerCase() === lead.company_name.toLowerCase());
  const [choix, setChoix] = useState<string>(proche ? String(proche.id) : "nouvelle");

  return (
    <div className="p-5">
      <h2 id="titre-conversion" className="text-base font-semibold">
        Convertir le lead : {lead.company_name ?? lead.email}
      </h2>
      <p className="mt-1 text-xs text-texte-3">Crée le contact {lead.email} et le rattache à une company.</p>
      <FormulaireAction action={convertirLead} libelle="Convertir le lead" className="mt-4">
        <input type="hidden" name="lead_id" value={lead.lead_id} />
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="first_name" className={classeLibelle}>
              Prénom
            </label>
            <input id="first_name" name="first_name" defaultValue={lead.first_name ?? ""} className={classeChamp} />
          </div>
          <div>
            <label htmlFor="last_name" className={classeLibelle}>
              Nom
            </label>
            <input id="last_name" name="last_name" defaultValue={lead.last_name ?? ""} className={classeChamp} />
          </div>
          <div>
            <label htmlFor="job_title" className={classeLibelle}>
              Fonction
            </label>
            <input id="job_title" name="job_title" defaultValue={lead.job_title ?? ""} className={classeChamp} />
          </div>
          <label className="mt-5 inline-flex items-center gap-2 text-sm">
            <input type="checkbox" name="is_decision_maker" className="size-4 accent-texte" />
            Décideur
          </label>
          <div className="col-span-2">
            <label htmlFor="company_id" className={classeLibelle}>
              Company
            </label>
            <select id="company_id" name="company_id" value={choix} onChange={(e) => setChoix(e.target.value)} className={classeChamp}>
              <option value="nouvelle">Créer une nouvelle company</option>
              {companies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nom}
                  {c.pays ? ` (${c.pays})` : ""}
                  {c.filiale ? ", filiale" : ""}
                </option>
              ))}
            </select>
          </div>
          {choix === "nouvelle" ? (
            <>
              <div>
                <label htmlFor="nouvelle_nom" className={classeLibelle}>
                  Nom de la company
                </label>
                <input id="nouvelle_nom" name="nouvelle_nom" defaultValue={lead.company_name ?? ""} required className={classeChamp} />
              </div>
              <div>
                <label htmlFor="nouvelle_pays" className={classeLibelle}>
                  Pays (code)
                </label>
                <input id="nouvelle_pays" name="nouvelle_pays" defaultValue={lead.country ?? ""} maxLength={2} className={`${classeChamp} uppercase`} />
              </div>
            </>
          ) : null}
        </div>
      </FormulaireAction>
      <button type="button" onClick={fermer} className="mt-2 text-xs font-semibold text-texte-3 hover:text-texte">
        Fermer
      </button>
    </div>
  );
}
