// Génère src/lib/carte-monde.ts. Dépendances à installer dans un dossier de travail (pas dans le CRM) :
//   npm i d3-geo world-atlas topojson-client topojson-simplify i18n-iso-countries
//   node carte-monde.mjs 0.2   (part des points gardés : 0.2 = un sur cinq environ)
import fs from "node:fs";
import { geoNaturalEarth1, geoPath, geoArea, geoCentroid, geoGraticule } from "d3-geo";
import * as topo from "topojson-client";
import * as simp from "topojson-simplify";
import iso from "i18n-iso-countries";

const W = 1000;
const seuil = Number(process.argv[2] ?? 0.02);
let t = JSON.parse(fs.readFileSync("node_modules/world-atlas/countries-50m.json", "utf8"));
t = simp.presimplify(t);
t = simp.simplify(t, simp.quantile(t, seuil));
const fc = topo.feature(t, t.objects.countries);
fc.features = fc.features.filter((f) => f.properties.name !== "Antarctica");
const proj = geoNaturalEarth1().fitWidth(W, fc);
const H = Math.ceil(geoPath(proj).bounds(fc)[1][1]);
const [tx, ty] = proj.translate();
const k = proj.scale();
const path = geoPath(proj).digits(1);
const sorties = {};
const alias = { Kosovo: "XK", "N. Cyprus": null, Somaliland: null, "Indian Ocean Ter.": null, "Ashmore and Cartier Is.": null, "Siachen Glacier": null };
for (const f of fc.features) {
  let a2 = f.id ? iso.numericToAlpha2(String(f.id).padStart(3, "0")) : undefined;
  if (!a2 && f.properties.name in alias) a2 = alias[f.properties.name];
  if (!a2) { if (alias[f.properties.name] === undefined) console.error("sans code", f.id, f.properties.name); continue; }
  const d = path(f);
  if (!d) continue;
  // Polygone principal : le plus grand (la métropole), pour l'étiquette et le cadrage.
  const polys = f.geometry.type === "MultiPolygon" ? f.geometry.coordinates : [f.geometry.coordinates];
  const principal = polys.map((p) => ({ type: "Polygon", coordinates: p })).sort((a, b) => geoArea(b) - geoArea(a))[0];
  const c = proj(geoCentroid(principal)).map((v) => Math.round(v * 10) / 10);
  const bb = geoPath(proj).bounds(principal).flat().map((v) => Math.round(v * 10) / 10);
  if (sorties[a2]) { sorties[a2].d += d; continue; }
  sorties[a2] = { d, c, b: bb };
}
const r = (v) => Math.round(v * 1000) / 1000;
const ts = `// Fond de carte du monde : Natural Earth 1:50m (world-atlas), projection Natural Earth, sans l'Antarctique.
// Généré une fois par un script (d3-geo, topojson-simplify), ne pas modifier à la main.
// Clé : code pays ISO à deux lettres. d : tracé SVG ; c : centre de la métropole [x, y] ; b : cadre de la métropole [x0, y0, x1, y1].
export const LARGEUR_CARTE = ${W};
export const HAUTEUR_CARTE = ${H};
/** Échelle et translation de la projection, pour placer un point (longitude, latitude) sur la carte avec projeter(). */
export const PROJECTION = { k: ${r(k)}, tx: ${r(tx)}, ty: ${r(ty)} };
/** Méridiens et parallèles tous les dix degrés, pour donner l'échelle quand on zoome. */
export const GRATICULE = "${geoPath(proj).digits(1)(geoGraticule().step([10, 10]).extentMinor([[-180, -60], [180, 85]])())}";
export const PAYS_MONDE: Record<string, { d: string; c: [number, number]; b: [number, number, number, number] }> = ${JSON.stringify(sorties)};
`;
fs.writeFileSync("carte-monde.ts", ts);
console.log("pays", Object.keys(sorties).length, "taille", ts.length, "H", H, "k", k, tx, ty);
