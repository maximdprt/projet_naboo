import type { Tables } from "./database.types";

/** Agent 3, réclamations 24 heures sur 24 (brief 8). Les règles vivent dans la base (livrables/supabase/11-reclamations-24-7.sql). */
export type KpiSupport = Tables<"v_support_kpi">;
export type TicketATraiter = Tables<"v_support_a_traiter">;
export type ActionAgent = Tables<"agent_actions">;
export type Astreinte = Tables<"astreinte">;

/** Les cibles du brief 8. */
export const CIBLE_DELAI_MINUTES = 15;
export const CIBLE_PART_15_MIN = 100;
export const CIBLE_URGENCES_ESCALADEES = 100;
export const CIBLE_SATISFACTION = 8;

export const GRAVITES = ["urgent", "important", "normal"] as const;

const nombre1 = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1 });

/** 7 → « 7 minutes » ; 420 → « 7 heures » ; 95 → « 1 heure 35 ». */
export function formatDelai(minutes: number | null | undefined): string {
  if (minutes === null || minutes === undefined) return "Pas de donnée";
  if (minutes < 1) return "moins d'une minute";
  if (minutes < 60) {
    const m = Math.round(minutes);
    return `${m} minute${m > 1 ? "s" : ""}`;
  }
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes - h * 60);
  return `${h} heure${h > 1 ? "s" : ""}${m ? ` ${String(m).padStart(2, "0")}` : ""}`;
}

export const formatPart = (v: number | null | undefined) => (v === null || v === undefined ? "Pas de donnée" : `${nombre1.format(v)} %`);
export const formatNote = (v: number | null | undefined) => (v === null || v === undefined ? "Pas de note" : `${nombre1.format(v)} sur 10`);

export type EtatKpi = "atteint" | "manque" | "vide";

/** Chaque KPI, sa valeur sur 30 jours, la période d'avant, la cible et l'état. */
export function lignesKpi(actuel: KpiSupport | undefined, avant: KpiSupport | undefined) {
  const etat = (ok: boolean | null): EtatKpi => (ok === null ? "vide" : ok ? "atteint" : "manque");
  const a = actuel;
  return [
    {
      cle: "delai",
      nom: "Délai médian de première réponse",
      type: "Levier",
      valeur: formatDelai(a?.delai_median_minutes),
      detail: a?.delai_median_nuit_minutes !== null && a?.delai_median_nuit_minutes !== undefined ? `la nuit et le week-end : ${formatDelai(a.delai_median_nuit_minutes)}` : "",
      avant: formatDelai(avant?.delai_median_minutes),
      cible: `moins de ${CIBLE_DELAI_MINUTES} minutes`,
      etat: etat(a?.delai_median_minutes === null || a?.delai_median_minutes === undefined ? null : a.delai_median_minutes <= CIBLE_DELAI_MINUTES),
    },
    {
      cle: "part15",
      nom: "Part des réponses en moins de 15 minutes",
      type: "Levier",
      valeur: formatPart(a?.pct_repondu_15_min),
      detail: a?.sans_reponse ? `${a.sans_reponse} réclamation${a.sans_reponse > 1 ? "s" : ""} encore sans réponse` : "",
      avant: formatPart(avant?.pct_repondu_15_min),
      cible: `${CIBLE_PART_15_MIN} %, de jour comme de nuit`,
      etat: etat(a?.pct_repondu_15_min === null || a?.pct_repondu_15_min === undefined ? null : a.pct_repondu_15_min >= CIBLE_PART_15_MIN),
    },
    {
      cle: "urgences",
      nom: "Urgences escaladées à l'astreinte en moins de 15 minutes",
      type: "Qualité",
      valeur: a?.urgents ? `${formatPart(a.pct_urgents_escalades_15_min)} (${a.urgents_escalades_15_min} sur ${a.urgents})` : "Aucune urgence",
      detail: a?.argent_sans_oui_humain ? `${a.argent_sans_oui_humain} action d'argent sans oui humain` : "aucune promesse d'argent sans oui humain",
      avant: avant?.urgents ? `${formatPart(avant.pct_urgents_escalades_15_min)} (${avant.urgents_escalades_15_min} sur ${avant.urgents})` : "Aucune urgence",
      cible: "100 %, sans exception",
      etat: etat(
        !a?.urgents ? (a?.argent_sans_oui_humain ? false : null) : (a.pct_urgents_escalades_15_min ?? 0) >= CIBLE_URGENCES_ESCALADEES && !a.argent_sans_oui_humain,
      ),
    },
    {
      cle: "csat",
      nom: "Satisfaction après résolution",
      type: "Résultat",
      valeur: formatNote(a?.satisfaction_moyenne),
      detail: a?.notes_recues ? `${a.notes_recues} note${a.notes_recues > 1 ? "s" : ""} reçue${a.notes_recues > 1 ? "s" : ""}` : "",
      avant: formatNote(avant?.satisfaction_moyenne),
      cible: `au moins ${CIBLE_SATISFACTION} sur 10`,
      etat: etat(a?.satisfaction_moyenne === null || a?.satisfaction_moyenne === undefined ? null : a.satisfaction_moyenne >= CIBLE_SATISFACTION),
    },
  ];
}

/** La phrase-réponse en tête de page. */
export function phraseSupport(a: KpiSupport | undefined): string {
  if (!a || !a.reclamations) return "Aucune réclamation sur les 30 derniers jours.";
  const urg = a.urgents
    ? `${a.urgents_escalades_15_min} urgence${(a.urgents_escalades_15_min ?? 0) > 1 ? "s" : ""} sur ${a.urgents} escaladée${a.urgents > 1 ? "s" : ""} à temps`
    : "aucune urgence";
  return `Sur 30 jours, les clients ont eu une première réponse en ${formatDelai(a.delai_median_minutes)} (médiane), ${formatPart(a.pct_repondu_15_min)} en moins de 15 minutes ; ${urg}.`;
}
