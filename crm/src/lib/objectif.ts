import { bandePays, paysAOuvrir, perimetre } from "./bande";
import {
  ANNEE_OBJECTIF,
  aujourdhui,
  estOuvert,
  GROUPES_A_GAGNER,
  OBJECTIF_CA,
  valeurPonderee,
  type Company,
  type Deal,
  type NabooEvent,
} from "./naboo";

const ICP = ["CAC 40", "S&P 500"];

export type GroupeSuivi = { id: number; nom: string; detail: string };

export type Objectif = {
  signeAnnuel: number;
  pondereNego: number;
  part: number;
  conquete: { signes: GroupeSuivi[]; ouverts: number; pondere: number };
  ouverture: { paysAOuvrir: number; groupes: number; ouverts: number; pondere: number };
  retention: { ouverts: number; pondere: number; sansReservation: GroupeSuivi[] };
  rythme: { parMois: number; restants: number; signesCetteAnnee: number };
};

function moisAvant(date: string, mois: number): string {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() - mois);
  return d.toISOString().slice(0, 10);
}

/** Où en est le ×10 : tout est calculé depuis deals, companies et events. `deals.amount` = CA annuel attendu. */
export function calculerObjectif(companies: Company[], deals: Deal[], events: NabooEvent[]): Objectif {
  const today = aujourdhui();
  const groupes = companies.filter((c) => c.filiale === null);
  const groupeDe = new Map(companies.map((c) => [c.id, c.filiale ?? c.id]));
  const dealsDuGroupe = (gid: number) => deals.filter((d) => d.company_id !== null && groupeDe.get(d.company_id) === gid);

  const signeAnnuel = deals.filter((d) => d.stage === "gagné").reduce((s, d) => s + (d.amount ?? 0), 0);
  const ouverts = deals.filter(estOuvert);
  const pondereNego = ouverts.reduce((s, d) => s + valeurPonderee(d), 0);

  // Conquête : groupes CAC 40 ou S&P 500 avec un deal multinational gagné.
  const signes: GroupeSuivi[] = [];
  let signesCetteAnnee = 0;
  const debutAnnee = `${today.slice(0, 4)}-01-01`;
  for (const g of groupes.filter((g) => ICP.includes(g.type))) {
    const gagnes = dealsDuGroupe(g.id).filter((d) => d.type === "multinational" && d.stage === "gagné");
    if (gagnes.length === 0) continue;
    signes.push({ id: g.id, nom: g.nom, detail: g.type });
    if (gagnes.some((d) => (d.close_date ?? "") >= debutAnnee)) signesCetteAnnee += 1;
  }
  const multiOuverts = ouverts.filter((d) => d.type === "multinational");

  // Ouverture de pays : pays à ouvrir chez les groupes déjà signés (sous contrat ou deal gagné).
  let paysOuvrir = 0;
  let groupesOuvrir = 0;
  for (const g of groupes) {
    const dg = dealsDuGroupe(g.id);
    const signe = g.statut === "sous contrat" || dg.some((d) => d.stage === "gagné");
    if (!signe) continue;
    const n = paysAOuvrir(bandePays(perimetre(companies, g.id), dg)).length;
    paysOuvrir += n;
    if (n > 0) groupesOuvrir += 1;
  }
  const extOuverts = ouverts.filter((d) => d.type === "extension" || d.type === "pays");

  // Rétention : renouvellements ouverts, comptes sans nouvelle réservation depuis 10 mois.
  const renOuverts = ouverts.filter((d) => d.type === "renouvellement");
  const limite = moisAvant(today, 10);
  const sansReservation: GroupeSuivi[] = [];
  for (const g of groupes) {
    const ids = new Set(perimetre(companies, g.id).map((m) => m.id));
    const dernier = events
      .filter((e) => e.company_id !== null && ids.has(e.company_id) && e.status !== "annulé")
      .reduce<string | null>((m, e) => (m === null || e.event_date > m ? e.event_date : m), null);
    if (dernier && dernier < limite) sansReservation.push({ id: g.id, nom: g.nom, detail: dernier });
  }

  const restants = Math.max(0, GROUPES_A_GAGNER - signes.length);
  const fin = new Date(`${ANNEE_OBJECTIF}-12-31T12:00:00Z`).getTime();
  const moisRestants = Math.max(1, (fin - new Date(`${today}T12:00:00Z`).getTime()) / (30.4375 * 86_400_000));

  return {
    signeAnnuel,
    pondereNego,
    part: (signeAnnuel + pondereNego) / OBJECTIF_CA,
    conquete: { signes, ouverts: multiOuverts.length, pondere: multiOuverts.reduce((s, d) => s + valeurPonderee(d), 0) },
    ouverture: { paysAOuvrir: paysOuvrir, groupes: groupesOuvrir, ouverts: extOuverts.length, pondere: extOuverts.reduce((s, d) => s + valeurPonderee(d), 0) },
    retention: { ouverts: renOuverts.length, pondere: renOuverts.reduce((s, d) => s + valeurPonderee(d), 0), sansReservation },
    rythme: { parMois: restants / moisRestants, restants, signesCetteAnnee },
  };
}
