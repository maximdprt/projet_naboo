"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { Timer } from "lucide-react";
import { formatDateHeure, type Company, type Lead } from "@/lib/naboo";
import { Badge, classeBoutonPetit, classeChamp, classeLibelle } from "@/components/ui";
import { FormulaireAction } from "@/components/formulaire";
import type { Resultat } from "@/lib/resultat";
import { convertirLead, marquerContacte, marquerPerdu } from "./actions";

type CompanyCourte = Pick<Company, "id" | "nom" | "pays" | "filiale">;

/** Minutes écoulées depuis une date, rafraîchies toutes les 15 secondes. */
function useMinutesDepuis(iso: string, actif: boolean): number {
  const calc = () => Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60_000));
  const [minutes, setMinutes] = useState(calc);
  useEffect(() => {
    if (!actif) return;
    const id = setInterval(() => setMinutes(Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60_000))), 15_000);
    return () => clearInterval(id);
  }, [iso, actif]);
  return minutes;
}

function Chrono({ creeLe }: { creeLe: string }) {
  const minutes = useMinutesDepuis(creeLe, true);
  // Vert sous 30 min, ambre de 30 à 60 min, rouge au-delà d'une heure.
  const ton = minutes < 30 ? "text-contrat" : minutes <= 60 ? "text-ouvrir-texte" : "text-alerte";
  const texte =
    minutes < 60 ? `${minutes} min` : minutes < 48 * 60 ? `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, "0")}` : `${Math.floor(minutes / 1440)} jours`;
  return (
    <span suppressHydrationWarning className={`nums inline-flex items-center gap-1 text-sm font-semibold ${ton}`} role="timer" aria-label={`En attente depuis ${texte}`}>
      <Timer aria-hidden size={14} />
      {texte}
    </span>
  );
}

function delaiReponse(l: Lead): string {
  if (!l.first_response_at) return "Sans réponse";
  const m = Math.round((new Date(l.first_response_at).getTime() - new Date(l.created_at).getTime()) / 60_000);
  if (m < 60) return `Répondu en ${m} min`;
  if (m < 48 * 60) return `Répondu en ${Math.floor(m / 60)} h`;
  return `Répondu en ${Math.round(m / 1440)} jours`;
}

const tonStatutLead = (s: string) => (s === "converti" ? "contrat" : s === "nouveau" ? "ouvrir" : s === "contacté" || s === "qualifié" ? "nego" : "neutre") as
  | "contrat"
  | "ouvrir"
  | "nego"
  | "neutre";

export function BoiteLeads({ leads, companies }: { leads: Lead[]; companies: CompanyCourte[] }) {
  const [retour, setRetour] = useState<Resultat | null>(null);
  const [enCours, demarrer] = useTransition();
  const [aConvertir, setAConvertir] = useState<Lead | null>(null);
  const dialogue = useRef<HTMLDialogElement>(null);

  const agir = (fn: () => Promise<Resultat>) => demarrer(async () => setRetour(await fn()));

  return (
    <>
      <p aria-live="polite" className="min-h-0 px-4 text-sm empty:hidden">
        {retour ? (
          <span key={retour.cle} className={`animate-apparition block py-2 font-semibold ${retour.ok ? "text-contrat" : "text-alerte"}`}>
            {retour.message}
          </span>
        ) : null}
      </p>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[900px] text-sm">
          <thead>
            <tr className="h-11 border-y border-filet text-left text-xs text-texte-2">
              <th scope="col" className="pl-4 font-semibold">Entreprise</th>
              <th scope="col" className="font-semibold">Pays</th>
              <th scope="col" className="font-semibold">Source</th>
              <th scope="col" className="font-semibold">Responsable</th>
              <th scope="col" className="font-semibold">Statut</th>
              <th scope="col" className="font-semibold">Attente</th>
              <th scope="col" className="pr-4 text-right font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-filet">
            {leads.map((l) => {
              const attend = l.status === "nouveau" && !l.first_response_at;
              const ouvert = l.status !== "converti" && l.status !== "perdu";
              return (
                <tr key={l.lead_id} className="h-11">
                  <td className="py-2 pl-4 pr-3">
                    <p className="font-semibold">{l.company_name ?? "Entreprise inconnue"}</p>
                    <p className="text-xs text-texte-2">
                      {l.email ?? "Sans email"}, reçu le {formatDateHeure(l.created_at)}
                    </p>
                  </td>
                  <td className="pr-3">{l.country ?? ""}</td>
                  <td className="pr-3 text-texte-2">{l.source ?? ""}</td>
                  <td className="pr-3 text-texte-2">{l.owner_id ?? "Non attribué"}</td>
                  <td className="pr-3">
                    <Badge ton={tonStatutLead(l.status)}>{l.status}</Badge>
                  </td>
                  <td className="pr-3">{attend ? <Chrono creeLe={l.created_at} /> : <span className="text-xs text-texte-2">{delaiReponse(l)}</span>}</td>
                  <td className="pr-4">
                    {ouvert ? (
                      <div className="flex justify-end gap-1.5">
                        {attend ? (
                          <button type="button" disabled={enCours} className={classeBoutonPetit} onClick={() => agir(() => marquerContacte(l.lead_id))}>
                            Marquer comme contacté
                          </button>
                        ) : null}
                        <button
                          type="button"
                          disabled={enCours}
                          className={classeBoutonPetit}
                          onClick={() => {
                            setAConvertir(l);
                            dialogue.current?.showModal();
                          }}
                        >
                          Convertir
                        </button>
                        <button type="button" disabled={enCours} className={classeBoutonPetit} onClick={() => agir(() => marquerPerdu(l.lead_id))}>
                          Perdu
                        </button>
                      </div>
                    ) : null}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <dialog
        ref={dialogue}
        aria-labelledby="titre-conversion"
        onClose={() => setAConvertir(null)}
        className="m-auto w-[520px] rounded-panel border border-filet bg-surface p-0 text-texte backdrop:bg-texte/30"
      >
        {aConvertir ? (
          <Conversion key={aConvertir.lead_id} lead={aConvertir} companies={companies} fermer={() => dialogue.current?.close()} />
        ) : null}
      </dialog>
    </>
  );
}

function Conversion({ lead, companies, fermer }: { lead: Lead; companies: CompanyCourte[]; fermer: () => void }) {
  const proche = companies.find((c) => lead.company_name && c.nom.toLowerCase() === lead.company_name.toLowerCase());
  const [choix, setChoix] = useState<string>(proche ? String(proche.id) : "nouvelle");

  return (
    <div className="p-5">
      <h2 id="titre-conversion" className="text-base font-semibold">
        Convertir le lead : {lead.company_name ?? lead.email}
      </h2>
      <p className="mt-1 text-xs text-texte-2">Crée le contact {lead.email} et le rattache à une company.</p>
      <FormulaireAction action={convertirLead} libelle="Convertir le lead" className="mt-4">
        <input type="hidden" name="lead_id" value={lead.lead_id} />
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="first_name" className={classeLibelle}>
              Prénom
            </label>
            <input id="first_name" name="first_name" className={classeChamp} />
          </div>
          <div>
            <label htmlFor="last_name" className={classeLibelle}>
              Nom
            </label>
            <input id="last_name" name="last_name" className={classeChamp} />
          </div>
          <div>
            <label htmlFor="job_title" className={classeLibelle}>
              Fonction
            </label>
            <input id="job_title" name="job_title" className={classeChamp} />
          </div>
          <label className="mt-5 inline-flex items-center gap-2 text-sm">
            <input type="checkbox" name="is_decision_maker" className="size-4 accent-contrat" />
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
      <button type="button" onClick={fermer} className="mt-2 text-xs font-semibold text-texte-2 hover:text-texte">
        Fermer
      </button>
    </div>
  );
}
