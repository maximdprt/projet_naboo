"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { formatEur, formatNombre } from "@/lib/naboo";

/*
 * Graphiques du CRM, écrits à la main en HTML (DESIGN.md) :
 * - marques fines, bouts arrondis de 4 px, 2 px d'écart entre deux segments ;
 * - une couleur porte un sens (lime : signé, violet : en cours) ; le reste en neutres ;
 * - le texte reste dans les encres de texte, jamais dans la couleur de la série ;
 * - survol par défaut, avec une cible plus grande que la marque, et le même contenu au clavier (focus).
 */

export type Etape = {
  etape: string;
  /** Montant brut des deals de l'étape. */
  brut: number;
  /** Montant pondéré par la probabilité. */
  pondere: number;
  deals: number;
  /** "signe" pour l'étape gagnée, "cours" pour les étapes ouvertes. */
  sens: "signe" | "cours";
  href?: string;
};

/**
 * Le pipeline par étape : une barre par étape, la longueur est le montant brut,
 * la partie pleine le montant pondéré. Lime pour ce qui est signé, violet pour ce qui est en cours.
 */
export function BarresEtapes({ etapes }: { etapes: Etape[] }) {
  const [survol, setSurvol] = useState<number | null>(null);
  const id = useId();
  const max = Math.max(...etapes.map((e) => e.brut), 1);
  const total = etapes.reduce((s, e) => s + e.brut, 0);

  return (
    <div>
      <ul className="space-y-1" aria-describedby={`${id}-legende`}>
        {etapes.map((e, i) => {
          const actif = survol === i;
          const largeurBrut = (e.brut / max) * 100;
          const largeurPondere = e.brut > 0 ? (e.pondere / e.brut) * largeurBrut : 0;
          const plein = e.sens === "signe" ? "bg-elan" : "bg-cours";
          const contenu = (
            <>
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-sm font-semibold first-letter:uppercase">{e.etape}</span>
                <span className="nums text-sm font-semibold">{formatEur(e.brut)}</span>
              </div>
              <div className="relative mt-2 h-3" aria-hidden>
                <div className="absolute inset-0 rounded-[4px] bg-texte/[0.05]" />
                <div
                  className={`absolute inset-y-0 left-0 rounded-[4px] bg-texte/[0.16] transition-colors duration-150 ease-out ${actif ? "bg-texte/[0.24]" : ""}`}
                  style={{ width: `${largeurBrut}%` }}
                />
                {largeurPondere > 0 ? (
                  <div className={`absolute inset-y-0 left-0 rounded-[4px] ${plein}`} style={{ width: `max(${largeurPondere}%, 4px)` }} />
                ) : null}
              </div>
              <div className="mt-1.5 flex justify-between gap-3 text-xs text-texte-2">
                <span className="nums">
                  {formatNombre(e.deals)} {e.deals > 1 ? "deals" : "deal"}
                </span>
                <span className="nums">{e.sens === "signe" ? "signé" : `${formatEur(e.pondere)} pondérés`}</span>
              </div>
            </>
          );
          const classe = `block rounded-ctl px-3 py-2.5 outline-offset-0 transition-colors duration-150 ease-out ${actif ? "bg-texte/[0.05]" : ""}`;
          return (
            <li
              key={e.etape}
              className="relative"
              onMouseEnter={() => setSurvol(i)}
              onMouseLeave={() => setSurvol(null)}
              onFocus={() => setSurvol(i)}
              onBlur={() => setSurvol(null)}
            >
              {e.href ? (
                <Link href={e.href} className={classe}>
                  {contenu}
                </Link>
              ) : (
                <div tabIndex={0} className={classe}>
                  {contenu}
                </div>
              )}
              {actif ? (
                <div
                  role="tooltip"
                  className="verre verre-dense pointer-events-none absolute right-3 top-full z-20 mt-1 w-56 rounded-ctl px-3 py-2.5 text-xs"
                >
                  <p className="text-sm font-semibold first-letter:uppercase">{e.etape}</p>
                  <dl className="mt-1.5 space-y-1">
                    <Ligne libelle="Brut" valeur={formatEur(e.brut)} />
                    <Ligne libelle={e.sens === "signe" ? "Signé" : "Pondéré"} valeur={formatEur(e.pondere)} />
                    <Ligne libelle="Part du pipeline" valeur={`${total > 0 ? Math.round((e.brut / total) * 100) : 0} %`} />
                  </dl>
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>
      <p id={`${id}-legende`} className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1 border-t border-filet px-3 pt-3 text-xs text-texte-2">
        <Pastille classe="bg-elan" /> Signé
        <Pastille classe="bg-cours" /> Pondéré par la probabilité
        <Pastille classe="bg-texte/[0.16]" /> Brut
      </p>
    </div>
  );
}

function Ligne({ libelle, valeur }: { libelle: string; valeur: string }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-texte-2">{libelle}</dt>
      <dd className="nums font-semibold">{valeur}</dd>
    </div>
  );
}

function Pastille({ classe }: { classe: string }) {
  return <span aria-hidden className={`-mr-3 inline-block h-2 w-3 rounded-[2px] ${classe}`} />;
}

export type Segment = { cle: string; libelle: string; valeur: number; couleur: string; href?: string };

/**
 * Une part : une seule barre empilée, 2 px d'écart entre les segments, et la liste des valeurs dessous
 * (le nom et le chiffre en encre de texte, la couleur seulement dans la pastille).
 */
export function BarrePartage({ segments, unite }: { segments: Segment[]; unite: [string, string] }) {
  const [survol, setSurvol] = useState<string | null>(null);
  const total = segments.reduce((s, x) => s + x.valeur, 0);
  const visibles = segments.filter((s) => s.valeur > 0);
  return (
    <div>
      <div className="flex h-4 gap-[2px]" role="img" aria-label={segments.map((s) => `${s.libelle} : ${s.valeur}`).join(", ")}>
        {visibles.map((s) => (
          <div
            key={s.cle}
            className={`h-full rounded-[4px] transition-opacity duration-150 ease-out ${survol && survol !== s.cle ? "opacity-40" : ""}`}
            style={{ width: `${(s.valeur / Math.max(total, 1)) * 100}%`, minWidth: 6, backgroundColor: s.couleur }}
          />
        ))}
      </div>
      <ul className="mt-4 divide-y divide-filet">
        {segments.map((s) => {
          const part = total > 0 ? Math.round((s.valeur / total) * 100) : 0;
          const ligne = (
            <span className="flex h-10 items-center gap-3 px-1 text-sm">
              <span aria-hidden className="size-2.5 shrink-0 rounded-[3px]" style={{ backgroundColor: s.couleur }} />
              <span className="min-w-0 flex-1 truncate">{s.libelle}</span>
              <span className="nums w-12 text-right text-texte-2">{part} %</span>
              <span className="nums w-10 text-right font-semibold">{formatNombre(s.valeur)}</span>
            </span>
          );
          return (
            <li key={s.cle} onMouseEnter={() => setSurvol(s.cle)} onMouseLeave={() => setSurvol(null)}>
              {s.href ? (
                <Link href={s.href} className="block rounded-ctl transition-colors duration-150 ease-out hover:bg-texte/[0.05]" onFocus={() => setSurvol(s.cle)} onBlur={() => setSurvol(null)}>
                  {ligne}
                </Link>
              ) : (
                ligne
              )}
            </li>
          );
        })}
      </ul>
      <p className="mt-2 px-1 text-xs text-texte-2">
        <span className="nums">{formatNombre(total)}</span> {total > 1 ? unite[1] : unite[0]} au total
      </p>
    </div>
  );
}

export type TuilePays = {
  code: string;
  nom: string;
  etat: "contrat" | "nego" | "ouvrir" | "aucun";
  ca: number;
  pipeline: number;
  leads: number;
  leadsEnAttente: number;
  aOuvrir: number;
};

/** Position de chaque pays sur la carte en tuiles (colonne, ligne), à peu près à sa place sur la carte. */
const GRILLE: Record<string, [number, number]> = {
  US: [0, 1], CA: [0, 0], MX: [0, 2], BR: [1, 4],
  IS: [2, 0], IE: [2, 1], GB: [3, 1], NO: [4, 0], SE: [5, 0], FI: [6, 0], DK: [4, 1], NL: [5, 1], DE: [6, 1], PL: [7, 1],
  PT: [2, 3], FR: [3, 2], BE: [4, 2], LU: [5, 2], CH: [6, 2], AT: [7, 2], CZ: [8, 2],
  ES: [3, 3], IT: [6, 3], GR: [8, 3], MA: [3, 4], AE: [9, 3], SG: [10, 4], JP: [11, 1], CN: [10, 1], IN: [9, 4],
};

const STYLE_TUILE: Record<TuilePays["etat"], string> = {
  contrat: "bg-contrat text-sur-contrat border-contrat",
  nego: "bg-cours-clair text-texte border-cours border-dashed",
  ouvrir: "bg-ouvrir-clair text-texte border-ouvrir-texte",
  aucun: "bg-texte/[0.04] text-texte-2 border-filet",
};

/**
 * La carte en tuiles des pays : une tuile par pays, placée à peu près à sa place.
 * La forme et la couleur disent l'état (contrat, en négociation, à ouvrir) ; le chiffre est le CA sur 12 mois.
 */
export function CartePays({ pays }: { pays: TuilePays[] }) {
  const [survol, setSurvol] = useState<string | null>(null);
  const places = pays.map((p, k) => ({ ...p, place: GRILLE[p.code] ?? ([k % 12, 6] as [number, number]) }));
  const cols = Math.max(...places.map((p) => p.place[0])) + 1;
  const lignes = Math.max(...places.map((p) => p.place[1])) + 1;
  const T = 72;
  const G = 8;
  const actif = places.find((p) => p.code === survol);
  return (
    <div className="relative overflow-x-auto">
      <div className="relative" style={{ width: cols * (T + G), height: lignes * (T + G) }}>
        {places.map((p) => (
          <Link
            key={p.code}
            href={`/comptes?pays=${p.code}`}
            onMouseEnter={() => setSurvol(p.code)}
            onMouseLeave={() => setSurvol(null)}
            onFocus={() => setSurvol(p.code)}
            onBlur={() => setSurvol(null)}
            aria-label={`${p.nom} : ${formatEur(p.ca)} sur 12 mois`}
            className={`absolute flex flex-col justify-between rounded-[10px] border p-2 transition-transform duration-150 ease-out hover:-translate-y-0.5 ${STYLE_TUILE[p.etat]}`}
            style={{ left: p.place[0] * (T + G), top: p.place[1] * (T + G), width: T, height: T }}
          >
            <span className="text-sm font-semibold leading-none">{p.code}</span>
            <span className="nums text-[11px] leading-tight opacity-90">{p.ca ? formatEur(p.ca).replace(/ €|\s€/, " €") : "0 €"}</span>
            {p.leadsEnAttente ? <span aria-hidden className="absolute right-1.5 top-1.5 size-2 rounded-full bg-alerte" /> : null}
          </Link>
        ))}
      </div>
      {actif ? (
        <div role="tooltip" className="verre verre-dense pointer-events-none absolute right-0 top-0 w-60 rounded-ctl px-3 py-2.5 text-xs">
          <p className="text-sm font-semibold">{actif.nom}</p>
          <dl className="mt-1.5 space-y-1">
            <Ligne libelle="CA sur 12 mois" valeur={formatEur(actif.ca)} />
            <Ligne libelle="Pipeline pondéré" valeur={formatEur(actif.pipeline)} />
            <Ligne libelle="Groupes à ouvrir" valeur={formatNombre(actif.aOuvrir)} />
            <Ligne libelle="Leads" valeur={`${formatNombre(actif.leads)}${actif.leadsEnAttente ? `, ${formatNombre(actif.leadsEnAttente)} sans réponse` : ""}`} />
          </dl>
        </div>
      ) : null}
    </div>
  );
}
