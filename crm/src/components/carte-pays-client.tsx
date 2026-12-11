"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { formatEur, formatNombre, montantEnLettres } from "@/lib/naboo";

/*
 * La carte des pays, calque interactif. Règles (DESIGN.md, skill dataviz) :
 * - une couleur porte un sens : vert pour le contrat (plus foncé quand le pays rapporte plus), taupe en pointillés
 *   pour la négociation, sable hachuré pour « à ouvrir », rouge seulement pour les leads sans réponse ;
 * - pas de noir sur la carte : le noir reste aux boutons et au texte ;
 * - l'état se lit aussi sans la couleur (pointillés, hachures, étiquettes directes) ;
 * - traits de taille constante quel que soit le zoom (vector-effect), texte en HTML pour rester net.
 */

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

/** Cadre dans les coordonnées de la carte : [x, y, largeur, hauteur]. */
export type Cadre = [number, number, number, number];
export type Vue = { id: string; libelle: string; cadre: Cadre };
export type PaysCarte = TuilePays & { d: string; c: [number, number]; b: [number, number, number, number] };

const OCEAN = "#f7f5f1";
/** Rampe du contrat : un seul vert, du clair (petit chiffre d'affaires) au foncé (gros chiffre d'affaires). */
const VERT_CLAIR = "#b4d5ad";
const VERT_FONCE = "#2e6b3d";
const NEGO_FOND = "#ece4da";
const NEGO_TRAIT = "#8b735a";
const OUVRIR_FOND = "#f6ecdf";
const OUVRIR_HACHURE = "#d3a974";
const OUVRIR_TRAIT = "#a87a45";
const ACTIVITE = "#d2cabd";
const ALERTE = "#c0392b";

const LIBELLE_ETAT: Record<TuilePays["etat"], string> = {
  contrat: "Sous contrat",
  nego: "En négociation",
  ouvrir: "À ouvrir",
  aucun: "Activité sans contrat",
};

/* Mélange de deux couleurs dans l'espace OKLab : une rampe régulière à l'œil. */
const lin = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const gam = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
function versOklab(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => lin(parseInt(hex.slice(i, i + 2), 16) / 255));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
function depuisOklab([L, A, B]: number[]) {
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3;
  const m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3;
  const s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
  const rgb = [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
  return `#${rgb.map((c) => Math.round(Math.min(1, Math.max(0, gam(c))) * 255).toString(16).padStart(2, "0")).join("")}`;
}
const LAB_CLAIR = versOklab(VERT_CLAIR);
const LAB_FONCE = versOklab(VERT_FONCE);
const vert = (t: number) => depuisOklab(LAB_CLAIR.map((v, i) => v + (LAB_FONCE[i] - v) * t));

/** Montant court pour une étiquette de carte : en toutes lettres à partir d'un million. */
const montantCourt = (v: number) => (v >= 1_000_000 ? montantEnLettres(v) : formatEur(v));

/** Agrandit le cadre pour qu'il ait les proportions du conteneur, sans déformer la carte. */
function ajuster([x, y, l, h]: Cadre, ratio: number): Cadre {
  if (!ratio) return [x, y, l, h];
  if (l / h < ratio) {
    const nl = h * ratio;
    return [x - (nl - l) / 2, y, nl, h];
  }
  const nh = l / ratio;
  return [x, y - (nh - h) / 2, l, nh];
}

const H_ETIQUETTE = 24;

/** Largeur d'un texte de 12 pixels en Schibsted Grotesk, mesurée par le navigateur (estimation avant le chargement). */
let pinceau: CanvasRenderingContext2D | null = null;
function largeurTexte(texte: string, graisse: 400 | 600): number {
  if (typeof document === "undefined") return texte.length * 7;
  pinceau ??= document.createElement("canvas").getContext("2d");
  if (!pinceau) return texte.length * 7;
  pinceau.font = `${graisse} 12px "Schibsted Grotesk", sans-serif`;
  return Math.ceil(pinceau.measureText(texte).width);
}

const reduit = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function CarteInteractive({ pays, vues, fond }: { pays: PaysCarte[]; vues: Vue[]; fond: ReactNode }) {
  const router = useRouter();
  const id = useId().replace(/:/g, "");
  const boite = useRef<HTMLDivElement>(null);
  const [taille, setTaille] = useState({ l: 0, h: 0 });
  const [vueId, setVueId] = useState(vues[0]?.id ?? "monde");
  const [survol, setSurvol] = useState<string | null>(null);
  const ratio = taille.h ? taille.l / taille.h : 0;
  const cible = ajuster(vues.find((v) => v.id === vueId)?.cadre ?? [0, 0, 1000, 444], ratio);
  const [cadre, setCadre] = useState<Cadre>(cible);
  const courant = useRef(cadre);

  // Taille du conteneur : le cadre en suit les proportions, les étiquettes sont placées en pixels.
  useLayoutEffect(() => {
    const el = boite.current;
    if (!el) return;
    const mesurer = () => setTaille({ l: el.clientWidth, h: el.clientHeight });
    mesurer();
    const ro = new ResizeObserver(mesurer);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Passage d'une vue à l'autre : 220 ms, ease-out. Coupé si l'utilisateur réduit les animations.
  // Seul un changement de vue s'anime : la première mesure et un redimensionnement placent le cadre tout de suite.
  const cleCible = cible.map((v) => v.toFixed(2)).join(" ");
  const derniereVue = useRef(vueId);
  useEffect(() => {
    const depart = courant.current;
    const arrivee = cleCible.split(" ").map(Number) as Cadre;
    const changement = derniereVue.current !== vueId;
    derniereVue.current = vueId;
    if (!changement || reduit() || depart.every((v, i) => Math.abs(v - arrivee[i]) < 0.01)) {
      courant.current = arrivee;
      setCadre(arrivee);
      return;
    }
    let raf = 0;
    const t0 = performance.now();
    const pas = (t: number) => {
      const k = Math.min(1, (t - t0) / 220);
      const e = 1 - (1 - k) ** 3;
      const c = depart.map((v, i) => v + (arrivee[i] - v) * e) as Cadre;
      courant.current = c;
      setCadre(c);
      if (k < 1) raf = requestAnimationFrame(pas);
    };
    raf = requestAnimationFrame(pas);
    return () => cancelAnimationFrame(raf);
  }, [cleCible, vueId]);

  const ppu = cadre[2] ? taille.l / cadre[2] : 0; // pixels par unité de carte
  const ecran = ([x, y]: [number, number]) => [(x - cadre[0]) * ppu, (y - cadre[1]) * ppu] as const;
  const ouvrir = (code: string) => router.push(`/comptes?pays=${code}`);

  // Intensité du vert : échelle logarithmique du chiffre d'affaires, entre le plus petit et le plus gros pays sous contrat.
  const caContrat = pays.filter((p) => p.etat === "contrat" && p.ca > 0).map((p) => p.ca);
  const caMin = Math.min(...caContrat);
  const caMax = Math.max(...caContrat);
  const teinte = (p: PaysCarte) => {
    if (!caContrat.length || p.ca <= 0) return vert(0.15);
    if (caMax === caMin) return vert(0.75);
    return vert(0.15 + 0.85 * ((Math.log(p.ca) - Math.log(caMin)) / (Math.log(caMax) - Math.log(caMin))));
  };
  const remplissage = (p: PaysCarte) =>
    p.etat === "contrat" ? teinte(p) : p.etat === "nego" ? NEGO_FOND : p.etat === "ouvrir" ? `url(#hachures-${id})` : ACTIVITE;

  // Un pays trop petit à l'écran (moins de 14 pixels) reçoit une pastille, pour rester visible et cliquable.
  const petit = (p: PaysCarte) => Math.max(p.b[2] - p.b[0], p.b[3] - p.b[1]) * ppu < 14;

  // Étiquettes directes : une pastille blanche par pays, du plus gros chiffre d'affaires au plus petit.
  // Chaque étiquette essaie plusieurs places (sur le pays, dessous, dessus, à côté) avant d'être laissée au survol.
  const placees: { p: PaysCarte; x: number; y: number; l: number; deplace: boolean }[] = [];
  if (ppu) {
    const ordre = [...pays].sort((a, b) => b.ca - a.ca || b.aOuvrir - a.aOuvrir || b.leads - a.leads);
    for (const p of ordre) {
      const [sx, sy] = ecran(p.c);
      if (sx < 0 || sy < 0 || sx > taille.l || sy > taille.h) continue;
      const l = largeurTexte(p.nom, 600) + (p.ca > 0 ? largeurTexte(montantCourt(p.ca), 400) + 6 : 0) + 18;
      const h = H_ETIQUETTE;
      const ecart = petit(p) ? 10 : 0;
      const places: [number, number][] = petit(p)
        ? [[sx + ecart, sy - h / 2], [sx - ecart - l, sy - h / 2], [sx - l / 2, sy + 9], [sx - l / 2, sy - 9 - h]]
        : [[sx - l / 2, sy - h / 2], [sx - l / 2, sy + h / 2 + 3], [sx - l / 2, sy - h * 1.5 - 3], [sx + 6, sy - h / 2], [sx - l - 6, sy - h / 2]];
      for (const [i, [x, y]] of places.entries()) {
        if (x < 4 || x + l > taille.l - 4 || y < 4 || y + h > taille.h - 4) continue;
        if (placees.some((o) => x < o.x + o.l + 4 && x + l + 4 > o.x && y < o.y + h + 3 && y + h + 3 > o.y)) continue;
        placees.push({ p, x, y, l, deplace: i > 0 || petit(p) });
        break;
      }
    }
  }
  const etiquetes = new Set(placees.map((e) => e.p.code));
  const visible = (p: PaysCarte) => {
    const [sx, sy] = ecran(p.c);
    return sx >= 0 && sy >= 0 && sx <= taille.l && sy <= taille.h;
  };

  const actif = survol ? pays.find((p) => p.code === survol) : undefined;
  const compte = (e: TuilePays["etat"]) => pays.filter((p) => p.etat === e).length;
  const enAttente = pays.filter((p) => p.leadsEnAttente > 0).sort((a, b) => b.leadsEnAttente - a.leadsEnAttente);
  const hachure = ppu ? 5 / ppu : 1;

  const handlers = (p: PaysCarte) => ({
    onClick: () => ouvrir(p.code),
    onKeyDown: (e: KeyboardEvent) => (e.key === "Enter" || e.key === " " ? (e.preventDefault(), ouvrir(p.code)) : null),
    onMouseEnter: () => setSurvol(p.code),
    onMouseLeave: () => setSurvol(null),
    onFocus: () => setSurvol(p.code),
    onBlur: () => setSurvol(null),
  });

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_248px]">
      <div>
        <div role="group" aria-label="Zoom de la carte" className="mb-3 inline-flex flex-wrap gap-1 rounded-ctl border border-filet bg-surface p-1">
          {vues.map((v) => (
            <button
              key={v.id}
              type="button"
              aria-pressed={vueId === v.id}
              onClick={() => setVueId(v.id)}
              className={`h-8 rounded-[6px] px-3 text-xs font-semibold transition-colors duration-150 ease-out ${
                vueId === v.id ? "bg-fond text-texte shadow-[inset_0_0_0_1px_var(--color-filet)]" : "text-texte-2 hover:text-texte"
              }`}
            >
              {v.libelle}
            </button>
          ))}
        </div>

        <div ref={boite} className="relative h-[clamp(340px,40vw,560px)] overflow-hidden rounded-ctl border border-filet" style={{ background: OCEAN }}>
          <svg
            viewBox={cadre.join(" ")}
            preserveAspectRatio="xMidYMid meet"
            className="absolute inset-0 block size-full"
            role="img"
            aria-label="Carte du monde des pays suivis : contrat, en négociation, à ouvrir"
          >
            <defs>
              <pattern id={`hachures-${id}`} patternUnits="userSpaceOnUse" width={hachure} height={hachure} patternTransform="rotate(45)">
                <rect width={hachure} height={hachure} fill={OUVRIR_FOND} />
                <rect width={hachure * 0.34} height={hachure} fill={OUVRIR_HACHURE} />
              </pattern>
            </defs>
            {fond}
            {pays.map((p) => (
              <path
                key={p.code}
                d={p.d}
                role="link"
                tabIndex={0}
                aria-label={`${p.nom}, ${LIBELLE_ETAT[p.etat].toLowerCase()} : ${formatEur(p.ca)} sur 12 mois. Voir les comptes.`}
                {...handlers(p)}
                fill={remplissage(p)}
                stroke={p.etat === "nego" ? NEGO_TRAIT : p.etat === "ouvrir" ? OUVRIR_TRAIT : "#ffffff"}
                strokeWidth={survol === p.code ? 2 : p.etat === "nego" || p.etat === "ouvrir" ? 1.1 : 0.8}
                strokeDasharray={p.etat === "nego" ? "4 3" : undefined}
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
                className="cursor-pointer outline-none transition-opacity duration-150 ease-out"
                style={{ opacity: survol && survol !== p.code ? 0.55 : 1 }}
              />
            ))}
            {/* Contour du pays survolé, par-dessus ses voisins. */}
            {actif ? (
              <path d={actif.d} fill="none" stroke="#3b3530" strokeWidth={1.6} strokeLinejoin="round" vectorEffect="non-scaling-stroke" className="pointer-events-none" />
            ) : null}
            {ppu
              ? pays.filter(petit).map((p) => (
                  <circle
                    key={`pastille-${p.code}`}
                    cx={p.c[0]}
                    cy={p.c[1]}
                    r={5.5 / ppu}
                    fill={remplissage(p)}
                    stroke={p.etat === "nego" ? NEGO_TRAIT : p.etat === "ouvrir" ? OUVRIR_TRAIT : "#ffffff"}
                    strokeWidth={survol === p.code ? 2.2 : 1.4}
                    strokeDasharray={p.etat === "nego" ? "3 2" : undefined}
                    vectorEffect="non-scaling-stroke"
                    className="cursor-pointer"
                    aria-hidden
                    onClick={() => ouvrir(p.code)}
                    onMouseEnter={() => setSurvol(p.code)}
                    onMouseLeave={() => setSurvol(null)}
                  />
                ))
              : null}
          </svg>

          {/* Étiquettes et alertes : en HTML, taille fixe quel que soit le zoom. */}
          <div aria-hidden className="pointer-events-none absolute inset-0">
            {/* Trait de rappel : relie une étiquette déplacée (ou celle d'un petit pays) au centre de son pays. */}
            <svg className="absolute inset-0 size-full overflow-visible">
              {placees
                .filter((e) => e.deplace)
                .map(({ p, x, y, l }) => {
                  const [sx, sy] = ecran(p.c);
                  const ax = Math.min(Math.max(sx, x), x + l);
                  const ay = Math.min(Math.max(sy, y), y + H_ETIQUETTE);
                  return (
                    <g key={p.code} style={{ opacity: survol && survol !== p.code ? 0.4 : 1 }}>
                      <line x1={sx} y1={sy} x2={ax} y2={ay} stroke="rgb(30 25 20 / 0.45)" strokeWidth={1} />
                      {petit(p) ? null : <circle cx={sx} cy={sy} r={2.5} fill="#3b3530" stroke="#ffffff" strokeWidth={1} />}
                    </g>
                  );
                })}
            </svg>
            {placees.map(({ p, x, y, l }) => (
              <div
                key={p.code}
                className={`absolute flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2 text-xs shadow-[0_1px_2px_rgb(30_25_20/0.08)] transition-opacity duration-150 ease-out ${
                  survol === p.code ? "border-texte/40 bg-surface" : "border-filet bg-surface/90"
                }`}
                style={{ left: x, top: y, width: l, height: H_ETIQUETTE, opacity: survol && survol !== p.code ? 0.5 : 1 }}
              >
                <span className="font-semibold text-texte">{p.nom}</span>
                {p.ca > 0 ? <span className="nums text-texte-2">{montantCourt(p.ca)}</span> : null}
              </div>
            ))}
            {ppu
              ? pays
                  .filter((p) => p.leadsEnAttente > 0)
                  .map((p) => {
                    const [sx, sy] = ecran(p.c);
                    const e = placees.find((o) => o.p.code === p.code);
                    // Au coin haut droit de l'étiquette, ou sur le pays si l'étiquette n'a pas la place.
                    const x = e ? e.x + e.l - 6 : sx - 9;
                    const y = e ? e.y - 11 : sy - 9;
                    if (x < 0 || y < 0 || x > taille.l || y > taille.h) return null;
                    return (
                      <span
                        key={`alerte-${p.code}`}
                        className="nums absolute flex h-[18px] min-w-[18px] items-center justify-center rounded-full px-1 text-[11px] font-semibold text-white ring-2 ring-white"
                        style={{ left: x, top: y, background: ALERTE }}
                      >
                        {p.leadsEnAttente}
                      </span>
                    );
                  })
              : null}

            {actif && ppu
              ? (() => {
                  // Contre le bord droit de la métropole (ou gauche s'il n'y a pas la place) : la fiche ne cache ni le pays ni son étiquette.
                  const [, sy] = ecran(actif.c);
                  const [bx0] = ecran([actif.b[0], actif.b[1]]);
                  const [bx1] = ecran([actif.b[2], actif.b[3]]);
                  const l = 232;
                  const x = bx1 + 12 + l < taille.l - 8 ? Math.max(8, bx1 + 12) : bx0 - 12 - l > 8 ? bx0 - 12 - l : taille.l - l - 8;
                  const y = Math.min(Math.max(8, sy - 80), taille.h - 176);
                  return (
                    <div role="tooltip" className="absolute rounded-ctl border border-filet bg-surface-pleine px-3 py-2.5 text-xs shadow-[0_8px_24px_rgb(30_25_20/0.12)]" style={{ left: x, top: y, width: l }}>
                      <p className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold">{actif.nom}</span>
                        <span className="inline-flex items-center gap-1.5 text-texte-2">
                          <Echantillon etat={actif.etat} couleur={actif.etat === "contrat" ? teinte(actif) : undefined} />
                          {LIBELLE_ETAT[actif.etat]}
                        </span>
                      </p>
                      <dl className="mt-2 space-y-1">
                        <Ligne libelle="CA sur 12 mois" valeur={formatEur(actif.ca)} />
                        <Ligne libelle="Pipeline pondéré" valeur={formatEur(actif.pipeline)} />
                        <Ligne libelle="Groupes à ouvrir" valeur={formatNombre(actif.aOuvrir)} />
                        <Ligne libelle="Leads" valeur={formatNombre(actif.leads)} />
                        {actif.leadsEnAttente ? <Ligne libelle="Sans réponse" valeur={formatNombre(actif.leadsEnAttente)} alerte /> : null}
                      </dl>
                      <p className="mt-2 border-t border-filet pt-2 text-texte-2">Cliquer pour voir les comptes</p>
                    </div>
                  );
                })()
              : null}
          </div>
        </div>
      </div>

      {/* Légende et liste : la lecture sans la carte, et un survol lié. */}
      <aside className="flex flex-col gap-5 text-xs lg:pt-11">
        <div>
          <h3 className="mb-2 font-semibold text-texte-3">État du pays</h3>
          <ul className="space-y-1.5">
            {(["contrat", "nego", "ouvrir", "aucun"] as const)
              .filter((e) => e !== "aucun" || compte(e) > 0)
              .map((e) => (
                <li key={e} className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-texte-2">
                    <Echantillon etat={e} />
                    {LIBELLE_ETAT[e]}
                  </span>
                  <span className="nums font-semibold">{compte(e)}</span>
                </li>
              ))}
          </ul>
        </div>

        {caContrat.length > 1 ? (
          <div>
            <h3 className="mb-2 font-semibold text-texte-3">CA sur 12 mois, pays sous contrat</h3>
            <div aria-hidden className="h-2.5 rounded-[3px]" style={{ background: `linear-gradient(90deg, ${[0, 0.25, 0.5, 0.75, 1].map((t) => vert(0.15 + 0.85 * t)).join(", ")})` }} />
            <p className="mt-1 flex justify-between text-texte-2">
              <span>{montantCourt(caMin)}</span>
              <span>{montantCourt(caMax)}</span>
            </p>
          </div>
        ) : null}

        <div>
          <h3 className="mb-2 font-semibold text-texte-3">Leads sans réponse</h3>
          {enAttente.length === 0 ? (
            <p className="text-texte-2">Aucun : chaque lead a reçu une réponse.</p>
          ) : (
            <ul className="space-y-0.5">
              {enAttente.map((p) => (
                <li key={p.code}>
                  <button
                    type="button"
                    onClick={() => ouvrir(p.code)}
                    onMouseEnter={() => setSurvol(p.code)}
                    onMouseLeave={() => setSurvol(null)}
                    onFocus={() => setSurvol(p.code)}
                    onBlur={() => setSurvol(null)}
                    className={`flex w-full items-center justify-between gap-2 rounded-[6px] px-1.5 py-1 text-left transition-colors duration-150 ease-out ${survol === p.code ? "bg-fond" : "hover:bg-fond"}`}
                  >
                    <span>{p.nom}</span>
                    <span className="nums inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full px-1 text-[11px] font-semibold text-white" style={{ background: ALERTE }}>
                      {p.leadsEnAttente}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {pays.some((p) => !etiquetes.has(p.code) && visible(p)) ? (
          <p className="text-texte-2">Certains pays n&apos;ont pas la place d&apos;une étiquette : zoomer sur une région, ou survoler le pays.</p>
        ) : null}
      </aside>
    </div>
  );
}

/** Petit carré de légende : même remplissage et même contour que sur la carte. */
function Echantillon({ etat, couleur }: { etat: TuilePays["etat"]; couleur?: string }) {
  const style =
    etat === "contrat"
      ? { background: couleur ?? vert(0.6), borderColor: "transparent" }
      : etat === "nego"
        ? { background: NEGO_FOND, borderColor: NEGO_TRAIT, borderStyle: "dashed" as const }
        : etat === "ouvrir"
          ? { background: `repeating-linear-gradient(45deg, ${OUVRIR_HACHURE} 0 1.5px, ${OUVRIR_FOND} 1.5px 4px)`, borderColor: OUVRIR_TRAIT }
          : { background: ACTIVITE, borderColor: "transparent" };
  return <span aria-hidden className="inline-block size-3 shrink-0 rounded-[3px] border" style={style} />;
}

function Ligne({ libelle, valeur, alerte = false }: { libelle: string; valeur: string; alerte?: boolean }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className={alerte ? "font-semibold text-alerte" : "text-texte-2"}>{libelle}</dt>
      <dd className={`nums font-semibold ${alerte ? "text-alerte" : ""}`}>{valeur}</dd>
    </div>
  );
}
