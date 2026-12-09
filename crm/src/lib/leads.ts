import type { Json } from "./database.types";

export const PRIORITES = ["P1", "P2", "P3", "P4"] as const;
export type Priorite = (typeof PRIORITES)[number];

export const SEGMENTS: Record<Priorite, string> = {
  P1: "À appeler cette semaine",
  P2: "À nurturer",
  P3: "Piège : ne pas courir après",
  P4: "Ne pas contacter",
};

export const REGIONS = [
  { cle: "us", libelle: "États-Unis", responsable: "KAM États-Unis" },
  { cle: "fr", libelle: "France", responsable: "KAM France" },
  { cle: "europe", libelle: "Europe", responsable: "KAM Europe" },
] as const;
export type CleRegion = (typeof REGIONS)[number]["cle"];

/** Région commerciale d'un code pays (pays de la filiale, sinon du siège). */
export function regionDe(pays: string | null | undefined): CleRegion | null {
  const p = (pays ?? "").toUpperCase();
  if (!p) return null;
  if (p === "US") return "us";
  if (p === "FR") return "fr";
  return "europe";
}

export type ElementScore = { axe: "fit" | "intent"; critere: string; valeur: string; points: number; max: number };

/** Détail du score : `score_breakdown` (structuré) en priorité, sinon `score_details` (« libellé : +40/40 ; … »). */
export function detailScore(breakdown: Json | null, details: string | null): ElementScore[] {
  if (Array.isArray(breakdown)) {
    return breakdown.flatMap((b) => {
      if (!b || typeof b !== "object" || Array.isArray(b)) return [];
      const o = b as Record<string, Json | undefined>;
      const axe = o.axe === "intent" ? "intent" : "fit";
      return [{ axe, critere: String(o.critere ?? ""), valeur: o.valeur == null ? "" : String(o.valeur), points: Number(o.points ?? 0), max: Number(o.max ?? 0) }];
    });
  }
  if (!details) return [];
  return details.split(";").flatMap((morceau) => {
    const m = morceau.trim().match(/^(.*):\s*\+?(-?\d+)(?:\/(\d+))?\s*$/);
    if (!m) return [];
    return [{ axe: "fit" as const, critere: m[1].trim(), valeur: "", points: Number(m[2]), max: Number(m[3] ?? 0) }];
  });
}

/** Libellés lisibles des éléments de `score_details`, dans l'ordre du breakdown. */
export function libellesDetails(details: string | null): string[] {
  if (!details) return [];
  return details.split(";").map((m) => m.trim().replace(/\s*:\s*\+?-?\d+(\/\d+)?\s*$/, ""));
}

const majuscule = (s: string) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);

/** « poste Head of People (décide du budget séminaires) » → « Poste Head of People, décide du budget séminaires ». */
export function phraseCritere(libelle: string): string {
  // Seule l'explication finale entre parenthèses devient une incise ; « (s) » et « (FR, US) » restent tels quels.
  return majuscule(libelle.replace(/\s*\(([^)]*\s[^)]*)\)$/, (tout, dedans: string) => (/^[A-Z]{2}(, [A-Z]{2})*$/.test(dedans) ? tout : `, ${dedans}`)));
}

/** Raison principale d'un piège (P3) ou d'un P4 : le critère de fit le plus loin de son maximum. */
export function raisonPrincipale(persona: string | null, elements: ElementScore[]): string {
  if (persona === "hors persona") return "Poste hors persona";
  const fit = elements.filter((e) => e.axe === "fit" && e.max > 0);
  if (fit.length === 0) return "Fit trop faible";
  const pire = [...fit].sort((a, b) => b.max - b.points - (a.max - a.points))[0];
  const noms: Record<string, string> = {
    poste: "Poste peu décisionnaire",
    "taille du groupe": "Groupe trop petit",
    "ICP (CAC 40 ou S&P 500)": "Hors CAC 40 et S&P 500",
    secteur: "Secteur peu porteur",
    "dimension multinationale": "Pas de dimension multinationale",
  };
  return noms[pire.critere] ?? `Fit faible : ${pire.critere}`;
}

/** Décalage déterministe (−1 à 1) à partir d'un identifiant : écarte les points superposés du quadrant. */
export function jitter(id: number, graine: number): number {
  let x = (id * 2654435761 + graine * 40503) >>> 0;
  x ^= x >>> 16;
  x = Math.imul(x, 2246822507) >>> 0;
  x ^= x >>> 13;
  return ((x % 2001) / 1000) - 1;
}

export function nomLead(l: { first_name: string | null; last_name: string | null; email: string | null }): string {
  return [l.first_name, l.last_name].filter(Boolean).join(" ") || l.email || "Lead sans nom";
}
