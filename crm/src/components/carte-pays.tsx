import { GRATICULE, HAUTEUR_CARTE, LARGEUR_CARTE, PAYS_MONDE, PROJECTION } from "@/lib/carte-monde";
import { CarteInteractive, type Cadre, type PaysCarte, type TuilePays, type Vue } from "./carte-pays-client";

export type { TuilePays };

/** Place un point (longitude, latitude, en degrés) sur la carte : projection Natural Earth, mêmes constantes que le fond. */
function projeter(lon: number, lat: number): [number, number] {
  const l = (lon * Math.PI) / 180;
  const p = (lat * Math.PI) / 180;
  const p2 = p * p;
  const p4 = p2 * p2;
  const x = l * (0.8707 - 0.131979 * p2 + p4 * (-0.013791 + p4 * (0.003971 * p2 - 0.001529 * p4)));
  const y = p * (1.007226 + p2 * (0.015085 + p4 * (-0.044475 + 0.028874 * p2 - 0.005916 * p4)));
  return [PROJECTION.tx + PROJECTION.k * x, PROJECTION.ty - PROJECTION.k * y];
}

/** Cadre d'une région donnée en degrés (ouest, sud, est, nord). */
function region(ouest: number, sud: number, est: number, nord: number): Cadre {
  const pts = [projeter(ouest, sud), projeter(ouest, nord), projeter(est, sud), projeter(est, nord), projeter((ouest + est) / 2, nord)];
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)];
}

const REGIONS: { id: string; libelle: string; cadre: Cadre }[] = [
  { id: "europe", libelle: "Europe", cadre: region(-11, 35, 31, 61.5) },
  { id: "amerique", libelle: "Amérique du Nord", cadre: region(-127, 14, -58, 55) },
  { id: "asie", libelle: "Asie-Pacifique", cadre: region(68, -42, 155, 46) },
];

/** Vrai si le centre [x, y] tombe dans le cadre. */
const dans = ([x, y]: [number, number], [cx, cy, cl, ch]: Cadre) => x >= cx && x <= cx + cl && y >= cy && y <= cy + ch;

/**
 * La carte du monde des pays. Rendu serveur du fond (pays non suivis, méridiens et parallèles) : ses tracés ne passent
 * pas dans le JavaScript du navigateur. Le calque interactif (pays suivis, étiquettes, zoom par région) est côté client.
 */
export function CartePays({ pays }: { pays: TuilePays[] }) {
  const suivis: PaysCarte[] = pays.flatMap((p) => {
    const forme = PAYS_MONDE[p.code];
    return forme ? [{ ...p, d: forme.d, c: forme.c, b: forme.b }] : [];
  });
  const codes = new Set(suivis.map((p) => p.code));

  // Vue d'ensemble : le cadre qui contient la métropole de chaque pays suivi, avec une marge.
  let ensemble: Cadre = [0, 0, LARGEUR_CARTE, HAUTEUR_CARTE];
  if (suivis.length) {
    const x0 = Math.min(...suivis.map((p) => p.b[0]));
    const y0 = Math.min(...suivis.map((p) => p.b[1]));
    const x1 = Math.max(...suivis.map((p) => p.b[2]));
    const y1 = Math.max(...suivis.map((p) => p.b[3]));
    const l = Math.max(x1 - x0, 90);
    const h = Math.max(y1 - y0, 45);
    const marge = 0.14;
    ensemble = [(x0 + x1) / 2 - (l * (1 + 2 * marge)) / 2, (y0 + y1) / 2 - (h * (1 + 2 * marge)) / 2, l * (1 + 2 * marge), h * (1 + 2 * marge)];
  }

  const vues: Vue[] = [
    { id: "ensemble", libelle: "Pays suivis", cadre: ensemble },
    ...REGIONS.filter((r) => suivis.some((p) => dans(p.c, r.cadre))),
    { id: "monde", libelle: "Monde", cadre: [0, 0, LARGEUR_CARTE, HAUTEUR_CARTE] },
  ];

  const fond = (
    <>
      <path d={GRATICULE} fill="none" stroke="rgb(30 25 20 / 0.07)" strokeWidth={0.75} vectorEffect="non-scaling-stroke" />
      {Object.entries(PAYS_MONDE).map(([code, { d }]) =>
        codes.has(code) ? null : <path key={code} d={d} fill="#e7e2d9" stroke="#ffffff" strokeWidth={0.6} vectorEffect="non-scaling-stroke" strokeLinejoin="round" />,
      )}
    </>
  );

  return <CarteInteractive pays={suivis} vues={vues} fond={fond} />;
}
