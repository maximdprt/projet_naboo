import { formatEur } from "@/lib/naboo";

const pct = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1 });

/** Valeur d'un KPI selon son unité ; une valeur absente faute de données s'affiche « À mesurer », jamais 0. */
export function formatKpi(valeur: number | null | undefined, unite: string | null | undefined): string {
  if (valeur === null || valeur === undefined || !Number.isFinite(valeur)) return "À mesurer";
  if (unite === "euros") return formatEur(valeur);
  if (unite === "pourcentage") return `${pct.format(valeur)} %`;
  return pct.format(valeur);
}

export type TonStatut = "elan" | "nego" | "neutre" | "ecarte";
export const STATUTS_AGENT: Record<string, { libelle: string; ton: TonStatut }> = {
  brouillon: { libelle: "Brouillon", ton: "nego" },
  actif: { libelle: "Actif", ton: "elan" },
  "en pause": { libelle: "En pause", ton: "neutre" },
  archivé: { libelle: "Archivé", ton: "ecarte" },
};

export const STATUTS_VERSION: Record<string, { libelle: string; ton: TonStatut }> = {
  brouillon: { libelle: "Brouillon", ton: "nego" },
  publiée: { libelle: "Publiée", ton: "elan" },
  remplacée: { libelle: "Remplacée", ton: "neutre" },
};

export const STATUTS_ACTION: Record<string, { libelle: string; ton: "elan" | "nego" | "neutre" | "ecarte" | "alerte" | "realise" }> = {
  "à valider": { libelle: "À valider", ton: "nego" },
  validée: { libelle: "Validée", ton: "elan" },
  "modifiée puis validée": { libelle: "Modifiée puis validée", ton: "realise" },
  refusée: { libelle: "Refusée", ton: "neutre" },
  exécutée: { libelle: "Exécutée", ton: "realise" },
  erreur: { libelle: "Erreur", ton: "alerte" },
  envoyée: { libelle: "Envoyée", ton: "realise" },
};

const date = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", timeZone: "Europe/Paris" });
const heure = new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" });
/** « 9 décembre à 15 h 10 » */
export function dateEtHeure(v: string | null | undefined): string {
  if (!v) return "";
  const d = new Date(v);
  return `${date.format(d)} à ${heure.format(d).replace(":", " h ")}`;
}

export function duree(ms: number | null | undefined): string {
  if (ms === null || ms === undefined) return "";
  return ms < 1000 ? `${ms} ms` : `${pct.format(ms / 1000)} s`;
}
