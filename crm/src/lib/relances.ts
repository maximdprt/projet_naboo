import { bandePays, paysAOuvrir, perimetre } from "./bande";
import { estReserve } from "./comptes";
import {
  aujourdhui,
  estOuvert,
  formatDate,
  formatEur,
  joursEntre,
  nomContact,
  valeurPonderee,
  type Activity,
  type Company,
  type Contact,
  type Deal,
  type Lead,
  type NabooEvent,
} from "./naboo";

export const REGLES = {
  lead: { libelle: "Lead chaud (P1) sans réponse", detail: "Lead P1 (fit et intent à 60 ou plus) sans première réponse depuis plus d'une heure." },
  deal: { libelle: "Deal sans activité", detail: "Deal ouvert sans activité depuis plus de 45 jours." },
  action: { libelle: "Action en retard", detail: "Prochaine action dépassée, rien n'a été fait depuis." },
  reservation: { libelle: "Compte qui ne réserve plus", detail: "Dernier événement il y a plus de 10 mois, aucun depuis." },
  deploiement: { libelle: "Contrat sans premier événement", detail: "Contrat signé il y a plus de 60 jours, aucun événement réservé depuis." },
  expansion: { libelle: "Pays à ouvrir", detail: "Groupe client avec des filiales dans des pays non couverts par un contrat." },
} as const;

export type Regle = keyof typeof REGLES;

export type Relance = {
  cle: string;
  regle: Regle;
  urgence: 1 | 2 | 3; // 1 = aujourd'hui
  compte: string;
  companyId: number | null;
  responsable: string | null;
  contactId: number | null;
  contactNom: string | null;
  email: string | null;
  dealId: number | null;
  leadId: number | null;
  enJeu: number; // euros de CA annuel en jeu (0 si inconnu)
  depuis: string; // phrase courte : « depuis 3 h », « 52 jours »
  sujet: string;
  corps: string;
};

const signature = "\n\nBien cordialement,\nL'équipe Naboo";

function dureeDepuis(iso: string, maintenant: number): string {
  const minutes = Math.floor((maintenant - new Date(iso).getTime()) / 60_000);
  if (minutes < 120) return `${minutes} min`;
  if (minutes < 48 * 60) return `${Math.floor(minutes / 60)} h`;
  return `${Math.floor(minutes / 1440)} jours`;
}

function prenom(c?: Contact | null): string {
  return c?.first_name ? `Bonjour ${c.first_name},` : "Bonjour,";
}

/** Une relance déjà faite (activité « email » notée « Relance ») sur ce compte depuis moins de 3 jours la met en pause. */
function enPause(activites: Activity[], companyId: number | null, maintenant: number): boolean {
  if (companyId === null) return false;
  return activites.some(
    (a) => a.company_id === companyId && a.type === "email" && (a.note ?? "").startsWith("Relance") && maintenant - new Date(a.occurred_at).getTime() < 3 * 86_400_000,
  );
}

export function calculerRelances(d: {
  leads: Lead[];
  deals: Deal[];
  activites: Activity[];
  companies: Company[];
  contacts: Contact[];
  events: NabooEvent[];
  maintenant: number;
}): Relance[] {
  const { leads, deals, activites, companies, contacts, events, maintenant } = d;
  const today = aujourdhui();
  const parId = new Map(companies.map((c) => [c.id, c]));
  const contactParId = new Map(contacts.map((c) => [c.contact_id, c]));
  const decideur = (ids: number[]) =>
    contacts.filter((c) => c.company_id !== null && ids.includes(c.company_id)).sort((a, b) => Number(b.is_decision_maker) - Number(a.is_decision_maker))[0];
  const res: Relance[] = [];

  // 1. Leads chauds (P1) sans réponse depuis plus d'une heure (même règle que la vue de l'accueil).
  for (const l of leads) {
    if (l.priority !== "P1" || l.status !== "nouveau" || l.first_response_at) continue;
    const minutes = (maintenant - new Date(l.created_at).getTime()) / 60_000;
    if (minutes <= 60) continue;
    res.push({
      cle: `lead-${l.lead_id}`,
      regle: "lead",
      urgence: 1,
      compte: l.company_name ?? "Entreprise inconnue",
      companyId: null,
      responsable: l.owner_id,
      contactId: null,
      contactNom: l.email,
      email: l.email,
      dealId: null,
      leadId: l.lead_id,
      enJeu: 0,
      depuis: dureeDepuis(l.created_at, maintenant),
      sujet: `Votre projet d'événement${l.company_name ? ` pour ${l.company_name}` : ""}`,
      corps:
        `Bonjour,\n\nMerci pour votre demande. Je suis votre interlocuteur chez Naboo : nous organisons séminaires et événements d'entreprise de bout en bout, avec un seul contact et une seule facture.\n\n` +
        `Pour vous proposer des lieux adaptés, pourriez-vous me préciser les dates envisagées, le nombre de participants et la ville ou le pays souhaité ? Je peux aussi vous appeler aujourd'hui, à l'heure qui vous convient.` +
        signature,
    });
  }

  // Dernière activité par deal.
  const derniereParDeal = new Map<number, string>();
  for (const a of activites) {
    if (a.deal_id === null) continue;
    const p = derniereParDeal.get(a.deal_id);
    if (!p || a.occurred_at > p) derniereParDeal.set(a.deal_id, a.occurred_at);
  }

  // 2. Deals ouverts sans activité depuis 45 jours.
  for (const deal of deals.filter(estOuvert)) {
    const der = derniereParDeal.get(deal.deal_id);
    const jours = der ? joursEntre(der) : null;
    if (jours !== null && jours <= 45) continue;
    const compte = deal.company_id !== null ? parId.get(deal.company_id) : undefined;
    if (enPause(activites, compte?.id ?? null, maintenant)) continue;
    const contact = deal.contact_id !== null ? contactParId.get(deal.contact_id) : undefined;
    res.push({
      cle: `deal-${deal.deal_id}`,
      regle: "deal",
      urgence: 2,
      compte: compte?.nom ?? "Compte inconnu",
      companyId: compte?.id ?? null,
      responsable: compte?.owner_id ?? null,
      contactId: contact?.contact_id ?? null,
      contactNom: contact ? nomContact(contact) : null,
      email: contact?.email ?? null,
      dealId: deal.deal_id,
      leadId: null,
      enJeu: valeurPonderee(deal),
      depuis: jours === null ? "aucune activité" : `${jours} jours`,
      sujet: `Notre proposition pour ${compte?.nom ?? "vos événements"}`,
      corps:
        `${prenom(contact)}\n\nJe reviens vers vous au sujet de notre proposition (${deal.type}${deal.countries_covered ? `, ${deal.countries_covered}` : ""}). ` +
        `Avez-vous pu avancer de votre côté ? Je vous propose un point de 20 minutes cette semaine pour répondre à vos questions et caler la suite.` +
        signature,
    });
  }

  // 3. Prochaines actions en retard (rien de plus récent sur le compte).
  const derniereParCompte = new Map<number, string>();
  for (const a of activites) {
    if (a.company_id === null) continue;
    const p = derniereParCompte.get(a.company_id);
    if (!p || a.occurred_at > p) derniereParCompte.set(a.company_id, a.occurred_at);
  }
  const vus = new Set<number>();
  for (const a of [...activites].sort((x, y) => y.occurred_at.localeCompare(x.occurred_at))) {
    if (!a.next_action_at || a.next_action_at >= today || a.company_id === null || vus.has(a.company_id)) continue;
    vus.add(a.company_id);
    if (derniereParCompte.get(a.company_id) !== a.occurred_at) continue;
    if (enPause(activites, a.company_id, maintenant)) continue;
    const compte = parId.get(a.company_id);
    const contact = a.contact_id !== null ? contactParId.get(a.contact_id) : undefined;
    const deal = a.deal_id !== null ? deals.find((x) => x.deal_id === a.deal_id) : undefined;
    res.push({
      cle: `action-${a.activity_id}`,
      regle: "action",
      urgence: 1,
      compte: compte?.nom ?? "Compte inconnu",
      companyId: a.company_id,
      responsable: a.done_by ?? compte?.owner_id ?? null,
      contactId: contact?.contact_id ?? null,
      contactNom: contact ? nomContact(contact) : null,
      email: contact?.email ?? null,
      dealId: deal?.deal_id ?? null,
      leadId: null,
      enJeu: deal && estOuvert(deal) ? valeurPonderee(deal) : 0,
      depuis: `prévue le ${formatDate(a.next_action_at)}`,
      sujet: `Suite de notre échange${compte ? `, ${compte.nom}` : ""}`,
      corps:
        `${prenom(contact)}\n\nComme convenu, je reviens vers vous${a.note ? ` suite à notre échange (${a.note.replace(/\.$/, "")})` : ""}. ` +
        `Quand seriez-vous disponible pour en parler ?` +
        signature,
    });
  }

  // 4. Comptes qui ne réservent plus, 5. contrats sans premier événement, 6. pays à ouvrir : par groupe.
  const groupes = companies.filter((c) => c.filiale === null);
  for (const g of groupes) {
    const membres = perimetre(companies, g.id);
    const ids = membres.map((m) => m.id);
    const evs = events.filter((e) => e.company_id !== null && ids.includes(e.company_id) && e.status !== "annulé");
    const dealsG = deals.filter((x) => x.company_id !== null && ids.includes(x.company_id));
    const contact = decideur(ids);
    const pause = enPause(activites, g.id, maintenant);
    const base = {
      compte: g.nom,
      companyId: g.id,
      responsable: g.owner_id,
      contactId: contact?.contact_id ?? null,
      contactNom: contact ? nomContact(contact) : null,
      email: contact?.email ?? null,
      leadId: null,
    };

    const dernier = evs.reduce<string | null>((m, e) => (m === null || e.event_date > m ? e.event_date : m), null);
    const limite = new Date(`${today}T12:00:00Z`);
    limite.setUTCMonth(limite.getUTCMonth() - 10);
    if (!pause && dernier && dernier < limite.toISOString().slice(0, 10)) {
      const caPasse = evs.filter(estReserve).reduce((s, e) => s + (e.revenue ?? 0), 0);
      res.push({
        ...base,
        cle: `reservation-${g.id}`,
        regle: "reservation",
        urgence: 2,
        dealId: null,
        enJeu: caPasse,
        depuis: `dernier le ${formatDate(dernier)}`,
        sujet: `Vos prochains séminaires avec Naboo`,
        corps:
          `${prenom(contact)}\n\nVotre dernier événement avec Naboo remonte au ${formatDate(dernier)}. Préparez-vous votre prochain séminaire ou votre événement annuel ? ` +
          `Je peux vous envoyer une sélection de lieux et un devis sous 24 heures.` +
          signature,
      });
    }

    for (const gagne of dealsG.filter((x) => x.stage === "gagné" && x.close_date)) {
      if (joursEntre(gagne.close_date!) <= 60) continue;
      if (evs.some((e) => e.event_date >= gagne.close_date!)) continue;
      if (pause) continue;
      res.push({
        ...base,
        cle: `deploiement-${gagne.deal_id}`,
        regle: "deploiement",
        urgence: 1,
        dealId: gagne.deal_id,
        enJeu: gagne.amount ?? 0,
        depuis: `signé le ${formatDate(gagne.close_date)}`,
        sujet: `Lancer vos premiers événements avec Naboo`,
        corps:
          `${prenom(contact)}\n\nNotre contrat est signé depuis le ${formatDate(gagne.close_date)}. Pour que vos équipes en profitent, je vous propose de planifier ensemble les premiers événements ` +
          `et de présenter Naboo aux équipes concernées. Avez-vous 30 minutes cette semaine ?` +
          signature,
      });
    }

    const aOuvrir = paysAOuvrir(bandePays(membres, dealsG));
    const client = g.statut === "client" || g.statut === "sous contrat";
    if (client && aOuvrir.length > 0 && !pause) {
      res.push({
        ...base,
        cle: `expansion-${g.id}`,
        regle: "expansion",
        urgence: 3,
        dealId: null,
        enJeu: 0,
        depuis: `${aOuvrir.length} ${aOuvrir.length > 1 ? "pays" : "pays"} : ${aOuvrir.join(", ")}`,
        sujet: `Étendre Naboo à vos équipes ${aOuvrir.join(", ")}`,
        corps:
          `${prenom(contact)}\n\nVos équipes utilisent déjà Naboo. Vos entités ${aOuvrir.join(", ")} pourraient en profiter aux mêmes conditions, avec un seul contrat et une seule facture pour tout le groupe. ` +
          `Puis-je vous présenter comment nous l'avons fait pour d'autres groupes multinationaux ?` +
          signature,
      });
    }
  }

  return res.sort((a, b) => a.urgence - b.urgence || b.enJeu - a.enJeu || a.compte.localeCompare(b.compte, "fr"));
}

export function resumeEnJeu(r: Relance): string {
  return r.enJeu > 0 ? formatEur(r.enJeu) : "";
}
