"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { Check, Mail } from "lucide-react";
import { REGLES, type Relance } from "@/lib/relances";
import { formatEur } from "@/lib/naboo";
import { Badge, classeBoutonPetit } from "@/components/ui";
import type { Resultat } from "@/lib/resultat";
import { enregistrerRelance } from "./actions";

const tonRegle = { lead: "alerte", deal: "alerte", action: "neutre", reservation: "alerte", deploiement: "ouvrir", expansion: "ouvrir" } as const;
const libelleUrgence = { 1: "Aujourd'hui", 2: "Cette semaine", 3: "Ce mois-ci" } as const;

function lienMail(r: Relance): string {
  return `mailto:${encodeURIComponent(r.email ?? "")}?subject=${encodeURIComponent(r.sujet)}&body=${encodeURIComponent(r.corps)}`;
}

export function ListeRelances({ relances }: { relances: Relance[] }) {
  const [retour, setRetour] = useState<Resultat | null>(null);
  const [enCours, demarrer] = useTransition();
  const [ouverte, setOuverte] = useState<string | null>(null);

  const infos = (r: Relance) => ({ regle: r.regle, companyId: r.companyId, contactId: r.contactId, dealId: r.dealId, leadId: r.leadId, email: r.email });

  // Le lien mailto ouvre la messagerie ; le clic journalise la relance dans le CRM.
  const journaliser = (r: Relance) => demarrer(async () => setRetour(await enregistrerRelance(infos(r), "envoyee")));

  return (
    <>
      <p aria-live="polite" className="px-4 text-sm empty:hidden">
        {retour ? (
          <span key={retour.cle} className={`animate-apparition block py-2 font-semibold ${retour.ok ? "text-elan-texte" : "text-alerte"}`}>
            {retour.message}
          </span>
        ) : null}
      </p>
      <ul className="divide-y divide-filet">
        {relances.map((r) => (
          <li key={r.cle} className="px-4 py-3">
            <div className="grid grid-cols-12 items-center gap-3">
              <div className="col-span-12 min-w-0 md:col-span-5">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge ton={tonRegle[r.regle]}>{REGLES[r.regle].libelle}</Badge>
                  <span className="text-xs text-texte-3">{libelleUrgence[r.urgence]}</span>
                </div>
                <p className="mt-1.5 truncate text-sm font-semibold">
                  {r.companyId ? (
                    <Link href={`/comptes/${r.companyId}`} className="hover:underline">
                      {r.compte}
                    </Link>
                  ) : (
                    r.compte
                  )}
                </p>
                <p className="truncate text-xs text-texte-3">
                  {r.contactNom ?? "Aucun contact"}
                  {r.email && r.contactNom !== r.email ? `, ${r.email}` : ""}
                </p>
              </div>
              <div className="col-span-4 text-xs text-texte-3 md:col-span-2">
                {r.responsable ?? <span className="font-semibold text-alerte">Sans responsable</span>}
              </div>
              <div className="col-span-4 text-xs text-texte-3 md:col-span-2">{r.depuis}</div>
              <div className="nums col-span-4 text-right text-sm font-semibold md:col-span-1">{r.enJeu > 0 ? formatEur(r.enJeu) : ""}</div>
              <div className="col-span-12 flex justify-end gap-1.5 md:col-span-2">
                <button type="button" className={classeBoutonPetit} aria-expanded={ouverte === r.cle} onClick={() => setOuverte(ouverte === r.cle ? null : r.cle)}>
                  {ouverte === r.cle ? "Masquer" : "Voir l'email"}
                </button>
              </div>
            </div>
            {ouverte === r.cle ? (
              <div className="animate-apparition mt-3 max-w-[720px] rounded-ctl border border-filet bg-fond p-4">
                <p className="text-xs text-texte-3">
                  À : {r.email ?? "aucune adresse connue"}
                  <br />
                  Objet : <span className="font-semibold text-texte">{r.sujet}</span>
                </p>
                <p className="mt-2 whitespace-pre-line text-sm">{r.corps}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {r.email ? (
                    <a
                      href={lienMail(r)}
                      onClick={() => journaliser(r)}
                      aria-disabled={enCours}
                      className={classeBoutonPetit}
                    >
                      <Mail aria-hidden size={14} />
                      Préparer l&apos;email
                    </a>
                  ) : null}
                  <button
                    type="button"
                    disabled={enCours}
                    onClick={() => demarrer(async () => setRetour(await enregistrerRelance(infos(r), "faite")))}
                    className={classeBoutonPetit}
                  >
                    <Check aria-hidden size={14} />
                    Marquer comme traitée
                  </button>
                  {!r.email ? <span className="self-center text-xs text-alerte">Aucun email connu : ajouter un contact sur la fiche compte.</span> : null}
                </div>
              </div>
            ) : null}
          </li>
        ))}
      </ul>
    </>
  );
}
