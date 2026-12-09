import { bandePays, paysAOuvrir, perimetre, type PaysEtat } from "./bande";
import { aujourdhui, estOuvert, nomContact, valeurPonderee, type Company, type Contact, type Deal, type NabooEvent } from "./naboo";

export type LigneCompte = {
  groupe: Company;
  filiales: (Company & { bande: PaysEtat[] })[];
  bande: PaysEtat[];
  aOuvrir: string[];
  ca12Mois: number;
  pipelinePondere: number;
  /** Décideur connu dans le groupe ou ses filiales (le premier par ordre alphabétique). */
  decideur: { nom: string; poste: string | null } | null;
  /** Potentiel multinational = pays à ouvrir × présence d'un décideur. */
  potentiel: number;
};

/** Événements réservés qui comptent dans le chiffre d'affaires : confirmés ou livrés. */
export const estReserve = (e: Pick<NabooEvent, "status">) => e.status === "confirmé" || e.status === "livré";

export function dateIlYa(jours: number): string {
  const d = new Date(`${aujourdhui()}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - jours);
  return d.toISOString().slice(0, 10);
}

export function construireComptes(companies: Company[], deals: Deal[], events: NabooEvent[], contacts: Contact[] = []): LigneCompte[] {
  const today = aujourdhui();
  const debut12Mois = dateIlYa(365);
  const groupes = companies.filter((c) => c.filiale === null);

  return groupes.map((groupe) => {
    const membres = perimetre(companies, groupe.id);
    const ids = new Set(membres.map((m) => m.id));
    const dealsGroupe = deals.filter((d) => d.company_id !== null && ids.has(d.company_id));
    const bande = bandePays(membres, dealsGroupe);
    const filiales = membres
      .filter((m) => m.id !== groupe.id)
      .map((f) => ({ ...f, bande: bandePays([f], dealsGroupe).filter((p) => p.pays === f.pays?.toUpperCase()) }));

    const ca12Mois = events
      .filter((e) => e.company_id !== null && ids.has(e.company_id) && estReserve(e) && e.event_date >= debut12Mois && e.event_date <= today)
      .reduce((s, e) => s + (e.revenue ?? 0), 0);
    const pipelinePondere = dealsGroupe.filter(estOuvert).reduce((s, d) => s + valeurPonderee(d), 0);

    const dm = contacts
      .filter((c) => c.is_decision_maker && c.company_id !== null && ids.has(c.company_id))
      .sort((a, b) => nomContact(a).localeCompare(nomContact(b), "fr"))[0];
    const decideur = dm ? { nom: nomContact(dm), poste: dm.job_title } : null;
    const aOuvrir = paysAOuvrir(bande);

    return { groupe, filiales, bande, aOuvrir, ca12Mois, pipelinePondere, decideur, potentiel: decideur ? aOuvrir.length : 0 };
  });
}
