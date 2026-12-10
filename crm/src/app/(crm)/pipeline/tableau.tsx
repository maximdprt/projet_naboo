"use client";

import Link from "next/link";
import { useOptimistic, useRef, useState, useTransition, type DragEvent, type KeyboardEvent } from "react";
import { Clock, Globe2 } from "lucide-react";
import { ETAPES, formatDateCourte, formatEur, formatNombre, formatPourcent, type Etape } from "@/lib/naboo";
import type { EtatPays } from "@/lib/bande";
import { Pastille } from "@/components/bande-pays";
import { classeBoutonSecondaire, classeChamp, classeLibelle } from "@/components/ui";
import type { Resultat } from "@/lib/resultat";
import { changerEtape } from "./actions";

export type CarteDeal = {
  id: number;
  compteId: number | null;
  compte: string;
  responsable: string | null;
  type: string;
  etape: string;
  montant: number;
  probabilite: number;
  echeance: string | null;
  raisonPerte: string | null;
  pays: { pays: string; etat: EtatPays }[];
  joursSansActivite: number | null;
  inactif: boolean;
};

const TITRES: Record<Etape, string> = {
  découverte: "Découverte",
  proposition: "Proposition",
  négociation: "Négociation",
  gagné: "Gagné",
  perdu: "Perdu",
};

export function Tableau({ cartes }: { cartes: CarteDeal[] }) {
  const [optimistes, deplacer] = useOptimistic(cartes, (etat, { id, etape }: { id: number; etape: Etape }) =>
    etat.map((c) => (c.id === id ? { ...c, etape, probabilite: etape === "gagné" ? 1 : etape === "perdu" ? 0 : c.probabilite } : c)),
  );
  const [, demarrer] = useTransition();
  const [retour, setRetour] = useState<Resultat | null>(null);
  const [perte, setPerte] = useState<{ id: number; compte: string } | null>(null);
  const [survol, setSurvol] = useState<Etape | null>(null);
  const dialogue = useRef<HTMLDialogElement>(null);

  function appliquer(id: number, etape: Etape, raison?: string) {
    demarrer(async () => {
      deplacer({ id, etape });
      setRetour(await changerEtape(id, etape, raison));
    });
  }

  function demander(id: number, etape: Etape) {
    const carte = optimistes.find((c) => c.id === id);
    if (!carte || carte.etape === etape) return;
    if (etape === "perdu") {
      setPerte({ id, compte: carte.compte });
      dialogue.current?.showModal();
      return;
    }
    appliquer(id, etape);
  }

  function surDepot(e: DragEvent, etape: Etape) {
    e.preventDefault();
    setSurvol(null);
    const id = Number(e.dataTransfer.getData("text/plain"));
    if (id) demander(id, etape);
  }

  return (
    <>
      <p id="aide-clavier" className="mb-3 text-xs text-texte-3">
        Glisser une carte vers une autre colonne, ou utiliser le menu « Étape » de la carte. Au clavier : Alt + flèche gauche ou droite
        sur une carte.
      </p>
      <p aria-live="polite" className="mb-2 min-h-5 text-sm">
        {retour ? (
          <span key={retour.cle} className={`animate-apparition font-semibold ${retour.ok ? "text-elan-texte" : "text-alerte"}`}>
            {retour.message}
          </span>
        ) : null}
      </p>

      <div className="overflow-x-auto pb-2">
        <div className="grid min-w-[1100px] grid-cols-5 gap-3">
          {ETAPES.map((etape) => {
            const liste = optimistes.filter((c) => c.etape === etape).sort((a, b) => (a.echeance ?? "9999").localeCompare(b.echeance ?? "9999"));
            const brut = liste.reduce((s, c) => s + c.montant, 0);
            const pondere = liste.reduce((s, c) => s + c.montant * c.probabilite, 0);
            const pondereMulti = liste.filter((c) => c.type === "multinational").reduce((s, c) => s + c.montant * c.probabilite, 0);
            return (
              <section
                key={etape}
                aria-labelledby={`col-${etape}`}
                onDragOver={(e) => {
                  e.preventDefault();
                  setSurvol(etape);
                }}
                onDragLeave={() => setSurvol((s) => (s === etape ? null : s))}
                onDrop={(e) => surDepot(e, etape)}
                className={`verre flex min-h-[420px] flex-col rounded-panel transition-colors duration-150 ease-out ${survol === etape ? "border-texte bg-fond" : "border-filet"}`}
              >
                <header className="border-b border-filet px-3 py-3">
                  <h2 id={`col-${etape}`} className="flex items-baseline justify-between text-sm font-semibold">
                    {TITRES[etape]}
                    <span className="nums text-xs font-normal text-texte-3">
                      {formatNombre(liste.length)} {liste.length > 1 ? "deals" : "deal"}
                    </span>
                  </h2>
                  <p className="mt-1.5 text-sm">
                    <span className="nums font-semibold">{formatEur(pondere)}</span> <span className="text-xs text-texte-3">pondérés</span>
                  </p>
                  <p className="text-xs text-texte-3">
                    <span className="nums">{formatEur(brut)}</span> bruts
                  </p>
                  {pondereMulti > 0 && etape !== "gagné" && etape !== "perdu" ? (
                    <p className="mt-1 text-xs text-texte-3">
                      dont multinational : <span className="nums font-semibold text-texte">{formatEur(pondereMulti)}</span>
                    </p>
                  ) : null}
                </header>
                <ul className="flex flex-1 flex-col gap-2 p-2">
                  {liste.length === 0 ? (
                    <li className="flex flex-1 items-center justify-center rounded-ctl border border-dashed border-filet px-2 py-6 text-center text-xs text-texte-3">
                      Aucun deal à cette étape
                    </li>
                  ) : null}
                  {liste.map((c) => (
                    <Carte key={c.id} carte={c} onEtape={(et) => demander(c.id, et)} />
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      </div>

      {/* avoid-ai-design-ignore: K3 (flou du fond derrière le dialogue, voulu par le bureau en verre) */}
      <dialog
        ref={dialogue}
        aria-labelledby="titre-perte"
        onClose={() => setPerte(null)}
        className="m-auto w-[420px] rounded-panel border border-filet bg-surface-pleine p-0 text-texte backdrop:bg-black/50 backdrop:backdrop-blur-sm"
      >
        <form
          method="dialog"
          className="p-5"
          onSubmit={(e) => {
            const raison = String(new FormData(e.currentTarget).get("raison") ?? "").trim();
            if (!raison) {
              e.preventDefault();
              return;
            }
            if (perte) appliquer(perte.id, "perdu", raison);
          }}
        >
          <h2 id="titre-perte" className="text-base font-semibold">
            Passer en perdu : {perte?.compte}
          </h2>
          <label htmlFor="raison" className={`${classeLibelle} mt-4`}>
            Raison de la perte (obligatoire)
          </label>
          <textarea id="raison" name="raison" required rows={3} className={`${classeChamp} h-auto py-2`} placeholder="ex. Budget gelé, concurrent retenu" />
          <div className="mt-4 flex justify-end gap-2">
            <button type="button" className={classeBoutonSecondaire} onClick={() => dialogue.current?.close()}>
              Annuler
            </button>
            <button type="submit" className={`${classeBoutonSecondaire} border-texte`}>
              Marquer comme perdu
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}

function Carte({ carte: c, onEtape }: { carte: CarteDeal; onEtape: (e: Etape) => void }) {
  function surTouche(e: KeyboardEvent<HTMLLIElement>) {
    if (!e.altKey || (e.key !== "ArrowRight" && e.key !== "ArrowLeft")) return;
    e.preventDefault();
    const i = ETAPES.indexOf(c.etape as Etape);
    const j = e.key === "ArrowRight" ? i + 1 : i - 1;
    if (j >= 0 && j < ETAPES.length) onEtape(ETAPES[j]);
  }

  return (
    <li
      draggable
      tabIndex={0}
      aria-describedby="aide-clavier"
      aria-label={`${c.compte}, ${c.type}, ${formatEur(c.montant)}, étape ${c.etape}`}
      onDragStart={(e) => {
        e.dataTransfer.setData("text/plain", String(c.id));
        e.dataTransfer.effectAllowed = "move";
      }}
      onKeyDown={surTouche}
      className={`cursor-grab rounded-ctl border bg-surface p-3 transition-colors duration-150 ease-out active:cursor-grabbing ${c.inactif ? "border-alerte" : "border-filet hover:border-texte-2"}`}
    >
      <div className="flex items-start justify-between gap-2">
        {c.compteId ? (
          <Link href={`/comptes/${c.compteId}`} className="text-sm font-semibold hover:underline">
            {c.compte}
          </Link>
        ) : (
          <span className="text-sm font-semibold">{c.compte}</span>
        )}
        {c.type === "multinational" ? (
          <span className="inline-flex h-6 shrink-0 items-center gap-1 rounded-ctl border border-texte px-1.5 text-xs font-semibold text-texte" title="Contrat multinational">
            <Globe2 aria-hidden size={13} />
            Multinational
          </span>
        ) : (
          <span className="shrink-0 text-xs text-texte-3">{c.type}</span>
        )}
      </div>
      {c.pays.length ? (
        <div className="mt-2 flex flex-wrap gap-1">
          {c.pays.map((p) => (
            <Pastille key={p.pays} pays={p.pays} etat={p.etat} taille="mini" />
          ))}
        </div>
      ) : null}
      <div className="mt-2 flex items-baseline justify-between gap-2 text-xs">
        <span className="nums text-sm font-semibold">{formatEur(c.montant)}</span>
        <span className="text-right text-texte-2">
          {formatPourcent(c.probabilite)}
          {c.echeance ? `, ${formatDateCourte(c.echeance)}` : ""}
        </span>
      </div>
      {c.etape === "perdu" && c.raisonPerte ? <p className="mt-1 text-xs text-texte-3">{c.raisonPerte}</p> : null}
      {c.inactif ? (
        <p className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-alerte">
          <Clock aria-hidden size={12} />
          {c.joursSansActivite === null ? "Aucune activité enregistrée" : `Sans activité depuis ${c.joursSansActivite} jours`}
        </p>
      ) : null}
      <div className="mt-2">
        <label htmlFor={`etape-${c.id}`} className="sr-only">
          Étape de {c.compte}
        </label>
        <select
          id={`etape-${c.id}`}
          value={c.etape}
          onChange={(e) => onEtape(e.target.value as Etape)}
          className="h-8 w-full rounded-ctl border border-filet bg-surface px-2 text-xs text-texte-3 transition-colors duration-150 ease-out hover:border-texte-2"
        >
          {ETAPES.map((et) => (
            <option key={et} value={et}>
              Étape : {et}
            </option>
          ))}
        </select>
      </div>
    </li>
  );
}
