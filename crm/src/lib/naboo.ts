import type { Tables } from "./database.types";

/** Part de Naboo sur chaque réservation : 10 % prestataire + 5 % client. */
export const COMMISSION = 0.15;

export type Company = Tables<"companies">;
export type Contact = Tables<"contacts">;
export type Deal = Tables<"deals">;
export type Activity = Tables<"activities">;
/** `score_lead` est un champ calculé (fonction SQL), absent d'un select("*"). */
export type Lead = Omit<Tables<"leads">, "score_lead">;
export type NabooEvent = Tables<"events">;
export type Appel = Tables<"v_qui_jappelle_cette_semaine">;
export type LignePipeline = Tables<"v_combien_on_signe_31_decembre">;

// Valeurs autorisées par les contraintes check de la base.
export const STATUTS_COMPANY = ["prospect", "en cours", "client", "sous contrat", "perdu"] as const;
export const INDICES = ["CAC 40", "S&P 500", "aucun"] as const;
export const ETAPES = ["découverte", "proposition", "négociation", "gagné", "perdu"] as const;
export const ETAPES_OUVERTES = ["découverte", "proposition", "négociation"] as const;
export const TYPES_DEAL = ["multinational", "pays", "extension", "renouvellement"] as const;
export const TYPES_ACTIVITE = ["appel", "email", "réunion", "démo", "note"] as const;
export const STATUTS_LEAD = ["nouveau", "contacté", "qualifié", "converti", "perdu"] as const;
export const STATUTS_EVENT = ["devis", "confirmé", "livré", "annulé"] as const;

export type Etape = (typeof ETAPES)[number];

export function estOuvert(deal: Pick<Deal, "stage">): boolean {
  return (ETAPES_OUVERTES as readonly string[]).includes(deal.stage);
}

const eur = new Intl.NumberFormat("fr-FR", {
  style: "currency",
  currency: "EUR",
  maximumFractionDigits: 0,
});
const nombre = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 });
const pourcent = new Intl.NumberFormat("fr-FR", { style: "percent", maximumFractionDigits: 0 });
const date = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/Paris" });
const dateCourte = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", timeZone: "Europe/Paris" });
const dateHeure = new Intl.DateTimeFormat("fr-FR", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Europe/Paris",
});

export const formatEur = (v: number | null | undefined) => eur.format(v ?? 0);
export const formatNombre = (v: number | null | undefined) => nombre.format(v ?? 0);
export const formatPourcent = (v: number | null | undefined) => pourcent.format(v ?? 0);

/** Les colonnes `date` arrivent en « AAAA-MM-JJ » : on les lit à midi UTC pour éviter tout décalage de jour. */
function lireDate(v: string): Date {
  return /^\d{4}-\d{2}-\d{2}$/.test(v) ? new Date(`${v}T12:00:00Z`) : new Date(v);
}
export const formatDate = (v: string | null | undefined) => (v ? date.format(lireDate(v)) : "Non renseignée");
export const formatDateCourte = (v: string | null | undefined) => (v ? dateCourte.format(lireDate(v)) : "");
export const formatDateHeure = (v: string | null | undefined) => (v ? dateHeure.format(lireDate(v)) : "");

/** Date du jour à Paris, au format AAAA-MM-JJ (comparable aux colonnes `date`). */
export function aujourdhui(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(new Date());
}

export function joursEntre(debut: string | Date, fin: string | Date = new Date()): number {
  const a = typeof debut === "string" ? lireDate(debut) : debut;
  const b = typeof fin === "string" ? lireDate(fin) : fin;
  return Math.floor((b.getTime() - a.getTime()) / 86_400_000);
}

/** « FR, US, DE » → ["FR", "US", "DE"] */
export function lirePays(v: string | null | undefined): string[] {
  if (!v) return [];
  return Array.from(new Set(v.split(",").map((p) => p.trim().toUpperCase()).filter(Boolean)));
}

export function nomContact(c: Pick<Contact, "first_name" | "last_name" | "email">): string {
  const nom = [c.first_name, c.last_name].filter(Boolean).join(" ");
  return nom || c.email || "Contact sans nom";
}

export function valeurPonderee(d: Pick<Deal, "amount" | "probability">): number {
  return (d.amount ?? 0) * (d.probability ?? 0);
}

/** Pourcentage fin pour les petites parts (« 0,96 % »). */
const pourcentFin = new Intl.NumberFormat("fr-FR", { style: "percent", maximumFractionDigits: 2 });
export const formatPourcentFin = (v: number | null | undefined) => pourcentFin.format(v ?? 0);

/** Grands montants en toutes lettres dans les phrases : « 170 millions d'euros ». */
export function montantEnLettres(v: number): string {
  const n = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1 });
  if (Math.abs(v) >= 1_000_000_000) return `${n.format(v / 1_000_000_000)} milliard${Math.abs(v) >= 2_000_000_000 ? "s" : ""} d'euros`;
  if (Math.abs(v) >= 1_000_000) return `${n.format(v / 1_000_000)} million${Math.abs(v) >= 2_000_000 ? "s" : ""} d'euros`;
  return formatEur(v);
}

// Le pari ×10 (source : .claude/skills/naboo/references/growth/pari.md).
/** Chiffre d'affaires 2025 : seul chiffre public. */
export const CA_2025 = 17_000_000;
/** Objectif de chiffre d'affaires du pari (×10). */
export const OBJECTIF_CA = 170_000_000;
export const ANNEE_OBJECTIF = 2027;
/** Groupes cibles : CAC 40 et S&P 500. */
export const GROUPES_CIBLES = 405;
/** Un quart des cibles, à environ 2,5 millions d'euros de volume par an chacun. */
export const GROUPES_A_GAGNER = 101;
/** Plan : conquête ≈ 38 M€ de CA (101 × 2,5 M€ × 15 %), expansion des comptes signés ≈ 115 M€. */
export const PLAN_CONQUETE_CA = 38_000_000;
export const PLAN_EXPANSION_CA = 115_000_000;

/**
 * Seuil des quadrants fit × intent. La règle vit dans la base (score_lead) ;
 * cette constante sert uniquement à dessiner les lignes du graphique.
 */
export const SEUIL_SCORE = 60;

export type Regle = Tables<"scoring_rules">;
export type LeadChaud = Tables<"v_leads_chauds">;
