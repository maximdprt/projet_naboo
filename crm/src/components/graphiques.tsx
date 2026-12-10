"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { HAUTEUR_CARTE, LARGEUR_CARTE, PAYS_MONDE } from "@/lib/carte-monde";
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

/** Couleur de chaque pays sur la carte, selon son état. Les pays sans donnée restent en gris très léger. */
const STYLE_PAYS: Record<TuilePays["etat"], string> = {
  contrat: "fill-contrat stroke-surface",
  nego: "fill-cours-clair stroke-cours [stroke-dasharray:3_2]",
  ouvrir: "fill-ouvrir-clair stroke-ouvrir-texte",
  aucun: "fill-texte/[0.16] stroke-surface",
};

/**
 * La carte du monde des pays : chaque pays suivi est coloré selon son état (contrat, en négociation, à ouvrir).
 * Survoler un pays affiche son chiffre d'affaires, son pipeline et ses leads ; cliquer ouvre ses comptes.
 * Les petits pays (Luxembourg, Singapour…) ont en plus une pastille pour rester visibles et cliquables.
 */
export function CartePays({ pays }: { pays: TuilePays[] }) {
  const [survol, setSurvol] = useState<string | null>(null);
  const router = useRouter();
  const suivis = new Map(pays.map((p) => [p.code, p]));
  const actif = survol ? suivis.get(survol) : undefined;
  const ouvrir = (code: string) => router.push(`/comptes?pays=${code}`);
  const petits = pays.filter((p) => (PAYS_MONDE[p.code]?.d.length ?? 0) < 700);
  // Cadrage automatique sur les pays suivis (avec une marge), pour que l'Europe ne soit pas minuscule.
  const centres = pays.map((p) => PAYS_MONDE[p.code]?.c).filter((c): c is [number, number] => Boolean(c));
  const cadre = (() => {
    if (centres.length === 0) return [0, 0, LARGEUR_CARTE, HAUTEUR_CARTE];
    const xs = centres.map((c) => c[0]);
    const ys = centres.map((c) => c[1]);
    let x0 = Math.min(...xs) - 70, x1 = Math.max(...xs) + 70, y0 = Math.min(...ys) - 60, y1 = Math.max(...ys) + 60;
    // Ratio 2:1 et largeur minimale de 360 : la carte garde des proportions lisibles.
    const l = Math.max(x1 - x0, (y1 - y0) * 2, 360);
    const h = l / 2;
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    x0 = Math.max(0, Math.min(LARGEUR_CARTE - l, cx - l / 2));
    y0 = Math.max(0, Math.min(HAUTEUR_CARTE - h, cy - h / 2));
    x1 = x0 + l;
    y1 = y0 + h;
    return [x0, y0, x1 - x0, y1 - y0];
  })();
  const echelle = cadre[2] / LARGEUR_CARTE;
  return (
    <div className="relative">
      <svg viewBox={cadre.join(" ")} className="block h-auto w-full" role="img" aria-label="Carte du monde des pays suivis">
        {Object.entries(PAYS_MONDE).map(([code, { d }]) =>
          suivis.has(code) ? null : <path key={code} d={d} className="fill-texte/[0.07] stroke-surface" strokeWidth={0.5 * echelle} />,
        )}
        {pays.map((p) => {
          const forme = PAYS_MONDE[p.code];
          if (!forme) return null;
          return (
            <path
              key={p.code}
              d={forme.d}
              role="link"
              tabIndex={0}
              aria-label={`${p.nom} : ${formatEur(p.ca)} sur 12 mois`}
              onClick={() => ouvrir(p.code)}
              onKeyDown={(e) => (e.key === "Enter" ? ouvrir(p.code) : null)}
              onMouseEnter={() => setSurvol(p.code)}
              onMouseLeave={() => setSurvol(null)}
              onFocus={() => setSurvol(p.code)}
              onBlur={() => setSurvol(null)}
              strokeWidth={(survol === p.code ? 1.6 : 0.8) * echelle}
              className={`cursor-pointer outline-none transition-opacity duration-150 ${STYLE_PAYS[p.etat]} ${survol && survol !== p.code ? "opacity-70" : ""}`}
            />
          );
        })}
        {petits.map((p) => {
          const forme = PAYS_MONDE[p.code];
          return forme ? (
            <circle
              key={`pastille-${p.code}`}
              cx={forme.c[0]}
              cy={forme.c[1]}
              r={4.5 * echelle}
              strokeWidth={echelle}
              onClick={() => ouvrir(p.code)}
              onMouseEnter={() => setSurvol(p.code)}
              onMouseLeave={() => setSurvol(null)}
              className={`cursor-pointer ${STYLE_PAYS[p.etat]}`}
            />
          ) : null;
        })}
        {pays
          .filter((p) => p.leadsEnAttente && PAYS_MONDE[p.code])
          .map((p) => (
            <circle key={`alerte-${p.code}`} cx={PAYS_MONDE[p.code].c[0] + 6 * echelle} cy={PAYS_MONDE[p.code].c[1] - 6 * echelle} r={3 * echelle} className="pointer-events-none fill-alerte" />
          ))}
      </svg>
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
