import { estOuvert, lirePays, type Company, type Deal } from "./naboo";

export type EtatPays = "contrat" | "nego" | "ouvrir";
export type PaysEtat = { pays: string; etat: EtatPays };

const ordre: Record<EtatPays, number> = { contrat: 0, nego: 1, ouvrir: 2 };

/**
 * Bande pays d'un périmètre (un groupe et ses filiales, ou une seule company).
 * - contrat : pays couvert par un deal gagné ;
 * - nego : pays d'un deal ouvert, pas encore couvert ;
 * - ouvrir : siège ou filiale présent, ni couvert ni en négociation.
 */
export function bandePays(companies: Pick<Company, "pays">[], deals: Pick<Deal, "stage" | "countries_covered">[]): PaysEtat[] {
  const contrat = new Set<string>();
  const nego = new Set<string>();
  for (const d of deals) {
    const pays = lirePays(d.countries_covered);
    if (d.stage === "gagné") pays.forEach((p) => contrat.add(p));
    else if (estOuvert(d)) pays.forEach((p) => nego.add(p));
  }
  const presents = new Set(companies.map((c) => c.pays?.trim().toUpperCase()).filter((p): p is string => Boolean(p)));

  const tous = new Set([...contrat, ...nego, ...presents]);
  const res: PaysEtat[] = [];
  for (const pays of tous) {
    const etat: EtatPays = contrat.has(pays) ? "contrat" : nego.has(pays) ? "nego" : "ouvrir";
    res.push({ pays, etat });
  }
  return res.sort((a, b) => ordre[a.etat] - ordre[b.etat] || a.pays.localeCompare(b.pays));
}

export const paysAOuvrir = (bande: PaysEtat[]) => bande.filter((p) => p.etat === "ouvrir").map((p) => p.pays);

/** Un groupe et ses filiales directes. */
export function perimetre(companies: Company[], groupeId: number): Company[] {
  return companies.filter((c) => c.id === groupeId || c.filiale === groupeId);
}
