import Link from "next/link";
import { notFound } from "next/navigation";
import { AlertTriangle, Star } from "lucide-react";
import { createClient, verifier } from "@/lib/supabase/server";
import { bandePays, paysAOuvrir, perimetre } from "@/lib/bande";
import { estReserve } from "@/lib/comptes";
import {
  aujourdhui,
  estOuvert,
  formatDate,
  formatDateHeure,
  formatEur,
  formatNombre,
  formatPourcent,
  lirePays,
  nomContact,
  TYPES_ACTIVITE,
  valeurPonderee,
} from "@/lib/naboo";
import { EnDirect } from "@/components/en-direct";
import { nomLead } from "@/lib/leads";
import { Badge, BadgePriorite, classeBouton, classeBoutonSecondaire, classeChamp, classeLibelle, EtatVide, Panneau, tonEtape, tonStatut } from "@/components/ui";
import { BandePays, LegendeBande, Pastille } from "@/components/bande-pays";
import { FormulaireAction } from "@/components/formulaire";
import { ajouterActivite, ouvrirPays } from "./actions";
import { LienAgent, ListePropositions, VoirRequete } from "@/components/agents-crm";
import { lirePropositions, requeteDe, SEUIL_DORMANT_JOURS } from "@/lib/agents/crm";
import { formatKpi } from "@/lib/agents/format";

export async function generateMetadata({ params }: PageProps<"/comptes/[id]">) {
  const { id } = await params;
  const supabase = await createClient();
  const { data } = await supabase.from("companies").select("nom").eq("id", Number(id)).maybeSingle();
  return { title: `${data?.nom ?? "Compte"} | Naboo CRM` };
}

function moisAvant(date: string, mois: number): string {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() - mois);
  return d.toISOString().slice(0, 10);
}

export default async function PageFicheCompte({ params, searchParams }: PageProps<"/comptes/[id]">) {
  const { id: idBrut } = await params;
  const sp = await searchParams;
  const paysDemande = typeof sp.ouvrir === "string" ? sp.ouvrir.toUpperCase() : "";
  const id = Number(idBrut);
  if (!Number.isInteger(id)) notFound();

  const supabase = await createClient();
  const toutes = verifier(await supabase.from("companies").select("*"), "comptes");
  const compte = toutes.find((c) => c.id === id);
  if (!compte) notFound();

  const groupeParent = compte.filiale !== null ? toutes.find((c) => c.id === compte.filiale) : undefined;
  const membres = compte.filiale === null ? perimetre(toutes, compte.id) : [compte];
  const ids = membres.map((m) => m.id);
  const nomParId = new Map(toutes.map((c) => [c.id, c]));

  const [rContacts, rDeals, rEvents, rLeads] = await Promise.all([
    supabase.from("contacts").select("*").in("company_id", ids),
    supabase.from("deals").select("*").in("company_id", ids).order("close_date", { ascending: true, nullsFirst: false }),
    supabase.from("events").select("*").in("company_id", ids).order("event_date", { ascending: false }),
    supabase
      .from("leads")
      .select("lead_id, first_name, last_name, email, job_title, company_name, priority, lead_score, status")
      .not("company_name", "is", null)
      .not("status", "in", "(converti,perdu)"),
  ]);
  // Leads de la même entreprise (par nom, sans tenir compte de la casse), groupe et filiales.
  const nomsPerimetre = new Set(membres.map((m) => m.nom.trim().toLowerCase()));
  const leadsEntreprise = verifier(rLeads, "leads")
    .filter((l) => nomsPerimetre.has((l.company_name ?? "").trim().toLowerCase()))
    .sort((a, b) => (a.priority ?? "P9").localeCompare(b.priority ?? "P9") || (b.lead_score ?? 0) - (a.lead_score ?? 0));
  const contacts = verifier(rContacts, "contacts");
  const deals = verifier(rDeals, "deals");
  const events = verifier(rEvents, "événements");
  const dealIds = deals.map((d) => d.deal_id);

  const filtreActivites = dealIds.length
    ? `company_id.in.(${ids.join(",")}),deal_id.in.(${dealIds.join(",")})`
    : `company_id.in.(${ids.join(",")})`;
  const activites = verifier(
    await supabase.from("activities").select("*").or(filtreActivites).order("occurred_at", { ascending: false }),
    "activités",
  );

  // Ce que les agents voient pour ce compte. L'agent 1 journalise au niveau du groupe (company_id = société mère).
  const groupeId = compte.filiale ?? compte.id;
  const [rActivation, rDormants, propsActivation, propsCompteRendu, sqlActivation, sqlDormants] = await Promise.all([
    supabase.from("v_activation_par_groupe").select("*").eq("groupe_id", groupeId).maybeSingle(),
    supabase.from("v_agent4_deals_ouverts").select("*").in("company_id", ids).gte("jours_sans_activite", SEUIL_DORMANT_JOURS).order("valeur_ponderee", { ascending: false }),
    lirePropositions({ agents: ["activation des contrats"], compteIds: [...new Set([groupeId, ...ids])], limite: 3 }),
    lirePropositions({ agents: ["compte rendu"], compteIds: ids, limite: 3 }),
    requeteDe("v_activation_par_groupe"),
    requeteDe("v_agent4_deals_ouverts"),
  ]);
  const activation = rActivation.data;
  const dormants = verifier(rDormants, "deals qui dorment");

  const bande = bandePays(membres, deals);
  const aOuvrir = paysAOuvrir(bande);
  const contactsTries = [...contacts].sort(
    (a, b) => Number(b.is_decision_maker) - Number(a.is_decision_maker) || nomContact(a).localeCompare(nomContact(b), "fr"),
  );
  const decideurs = contacts.filter((c) => c.is_decision_maker);
  const signes = bande.filter((p) => p.etat === "contrat").length;
  const enNego = bande.filter((p) => p.etat === "nego").map((p) => p.pays);
  const decideur = contactsTries.find((c) => c.is_decision_maker);
  const paysPreselection = aOuvrir.includes(paysDemande) ? paysDemande : aOuvrir[0];
  const contactParId = new Map(contacts.map((c) => [c.contact_id, c]));

  // Piste de fuite : dernier événement (hors annulé) il y a plus de 10 mois, aucun depuis.
  const today = aujourdhui();
  const nonAnnules = events.filter((e) => e.status !== "annulé");
  const dernier = nonAnnules.reduce<string | null>((max, e) => (max === null || e.event_date > max ? e.event_date : max), null);
  const fuite = dernier !== null && dernier < moisAvant(today, 10);

  return (
    <div className="grid grid-cols-12 items-start gap-6">
      <EnDirect tables={["deals", "activities", "events", "contacts"]} />
      <header className="col-span-12 rounded-panel border border-filet bg-surface p-6">
        {groupeParent ? (
          <p className="mb-2 text-sm text-texte-3">
            Filiale de{" "}
            <Link href={`/comptes/${groupeParent.id}`} className="font-semibold text-texte underline">
              {groupeParent.nom}
            </Link>
          </p>
        ) : null}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-xl font-semibold">{compte.nom}</h1>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-texte-2">
              <Badge ton={tonStatut(compte.statut)}>{compte.statut}</Badge>
              <span>{compte.type === "aucun" ? "Hors indice" : compte.type}</span>
              <span>Responsable : {compte.owner_id ?? "non attribué"}</span>
              {compte.secteur ? <span>{compte.secteur}</span> : null}
            </div>
          </div>
          {fuite ? (
            <p className="inline-flex items-center gap-1.5 rounded-ctl border border-alerte px-3 py-1.5 text-sm font-semibold text-alerte">
              <AlertTriangle aria-hidden size={16} />
              Pas de nouvelle réservation depuis le {formatDate(dernier)}
            </p>
          ) : null}
        </div>
        <section aria-labelledby="plan-multinational" className="mt-6 flex flex-wrap items-end justify-between gap-4 border-t border-filet pt-5">
          <div className="max-w-[760px]">
            <h2 id="plan-multinational" className="text-sm font-semibold text-texte-3">
              Plan multinational
            </h2>
            <p className="mt-1 text-lg font-semibold">
              {bande.length === 0
                ? "Aucun pays renseigné pour ce groupe."
                : `Contrat signé dans ${signes} pays sur ${bande.length}.`}
              {enNego.length ? ` En négociation : ${enNego.join(", ")}.` : ""}
              {aOuvrir.length ? ` À ouvrir : ${aOuvrir.join(", ")}.` : " Aucun pays à ouvrir."}{" "}
              {decideur ? (
                <>
                  Décideur : {nomContact(decideur)}
                  {decideur.job_title ? `, ${decideur.job_title}` : ""}.
                </>
              ) : (
                <span className="text-alerte">Aucun décideur connu.</span>
              )}
            </p>
          </div>
          <a href="#ouvrir-pays" className={classeBouton}>
            Ouvrir un pays
          </a>
        </section>
        <div className="mt-5">
          <BandePays pays={bande} taille="grand" />
          <div className="mt-3">
            <LegendeBande />
          </div>
        </div>
      </header>

      <Panneau titre="Agents sur ce compte" className="col-span-12" sansMarge>
        <div className="grid divide-y divide-filet xl:grid-cols-2 xl:divide-x xl:divide-y-0">
          <section aria-labelledby="agent-activation" className="p-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 id="agent-activation" className="text-sm font-semibold">Activation des contrats</h3>
              <LienAgent href="/agents/activation-des-contrats">Ouvrir l&apos;agent 1</LienAgent>
            </div>
            {activation ? (
              <>
                <p className="mt-2 text-sm">
                  Le groupe réserve <span className="nums font-semibold">{formatKpi(activation.taux_capture_pct, "pourcentage")}</span> du budget signé :{" "}
                  <span className="nums">{formatEur(activation.ca_12_mois)}</span> de chiffre d&apos;affaires sur 12 mois, pour{" "}
                  <span className="nums">{formatEur(activation.ca_annuel_contrat)}</span> prévus par an.
                </p>
                <p className="mt-1 text-xs text-texte-3">
                  LTV sur 3 ans : <span className="nums">{formatEur(activation.ltv_3_ans)}</span>. Pays couverts : {activation.pays_couverts ?? "non renseignés"}.
                  {activation.date_signature ? ` Signé le ${formatDate(activation.date_signature)}.` : ""}
                </p>
                <h4 className="mt-4 text-xs font-semibold text-texte-3">Dernières propositions de l&apos;agent</h4>
                <div className="mt-2">
                  <ListePropositions propositions={propsActivation} avecCompte={false} avecAgent={false} vide="Aucune proposition pour l'instant. L'agent passe en revue les groupes sous contrat chaque lundi à 7 h." />
                </div>
                <VoirRequete vue="v_activation_par_groupe" requete={sqlActivation} />
              </>
            ) : (
              <p className="mt-2 text-sm text-texte-2">Aucun contrat gagné pour ce groupe : l&apos;agent 1 intervient après la signature.</p>
            )}
          </section>

          <section aria-labelledby="agent-compte-rendu" className="p-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 id="agent-compte-rendu" className="text-sm font-semibold">Compte rendu et relances</h3>
              <LienAgent href="/agents/compte-rendu">Ouvrir l&apos;agent 4</LienAgent>
            </div>
            {dormants.length === 0 ? (
              <p className="mt-2 text-sm">Aucun deal ouvert de ce compte ne dort depuis plus de {SEUIL_DORMANT_JOURS} jours.</p>
            ) : (
              <>
                <p className="mt-2 text-sm font-semibold text-alerte">
                  {dormants.length > 1 ? `${formatNombre(dormants.length)} deals dorment` : "Un deal dort"} depuis plus de {SEUIL_DORMANT_JOURS} jours.
                </p>
                <ul className="mt-2 divide-y divide-filet text-sm">
                  {dormants.map((d) => (
                    <li key={d.deal_id} className="flex items-baseline justify-between gap-3 py-1.5">
                      <span>
                        {d.type} en {d.stage}
                        <span className="text-xs text-texte-3">
                          {" "}
                          {d.jours_sans_activite === 9999 ? "jamais d'activité" : `${formatNombre(d.jours_sans_activite)} jours sans activité`}
                        </span>
                      </span>
                      <span className="nums whitespace-nowrap font-semibold">{formatEur(d.valeur_ponderee)} pondérés</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-1 text-xs text-texte-3">L&apos;agent les rappelle au responsable chaque jour ouvré à 9 h.</p>
              </>
            )}
            <h4 className="mt-4 text-xs font-semibold text-texte-3">Derniers comptes rendus préparés par l&apos;agent</h4>
            <div className="mt-2">
              <ListePropositions propositions={propsCompteRendu} avecCompte={false} avecAgent={false} vide="Aucun compte rendu pour l'instant. Le commercial envoie ses notes par le formulaire de l'agent." />
            </div>
            <VoirRequete vue="v_agent4_deals_ouverts" requete={sqlDormants} />
          </section>
        </div>
      </Panneau>

      <Panneau titre="Qui décide" className="col-span-12 xl:col-span-5" sansMarge>
        {decideurs.length === 0 ? (
          <p role="alert" className="flex items-center gap-2 border-b border-filet bg-alerte-clair px-4 py-2.5 text-sm font-semibold text-alerte">
            <AlertTriangle aria-hidden size={16} />
            Aucun décideur connu
          </p>
        ) : null}
        {contactsTries.length === 0 && leadsEntreprise.length === 0 ? (
          <EtatVide titre="Aucun contact" texte="Convertir un lead de ce compte pour ajouter un contact." />
        ) : contactsTries.length === 0 ? null : (
          <ul className="divide-y divide-filet">
            {contactsTries.map((c) => {
              const societe = c.company_id !== null ? nomParId.get(c.company_id) : undefined;
              return (
                <li key={c.contact_id} className="flex min-h-11 items-center gap-3 px-4 py-2">
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-1.5 text-sm font-semibold">
                      {c.is_decision_maker ? <Star aria-label="Décideur" size={14} className="fill-texte text-texte" /> : null}
                      {nomContact(c)}
                    </p>
                    <p className="truncate text-xs text-texte-3">
                      {[c.job_title, societe?.nom !== compte.nom ? societe?.nom : null].filter(Boolean).join(", ") || "Fonction non renseignée"}
                    </p>
                  </div>
                  {societe?.pays ? <Pastille pays={societe.pays} etat={bande.find((p) => p.pays === societe.pays)?.etat ?? "ouvrir"} taille="mini" /> : null}
                  {c.is_decision_maker ? <Badge>Décideur</Badge> : <Badge>{c.lifecycle_stage}</Badge>}
                </li>
              );
            })}
          </ul>
        )}
        {leadsEntreprise.length ? (
          <div className="border-t border-filet">
            <h3 className="flex h-10 items-center bg-fond px-4 text-xs font-semibold text-texte-3">Leads de cette entreprise ({leadsEntreprise.length})</h3>
            <ul className="divide-y divide-filet">
              {leadsEntreprise.map((l) => (
                <li key={l.lead_id} className="flex min-h-11 items-center gap-3 px-4 py-2">
                  <div className="min-w-0 flex-1">
                    <Link href={`/leads?ouvert=${l.lead_id}#lead-${l.lead_id}`} className="text-sm font-semibold hover:underline">
                      {nomLead(l)}
                    </Link>
                    <p className="truncate text-xs text-texte-3">{[l.job_title, l.company_name].filter(Boolean).join(", ")}</p>
                  </div>
                  <BadgePriorite priorite={l.priority} />
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </Panneau>

      <Panneau titre="Contrats et deals" className="col-span-12 xl:col-span-7" sansMarge>
        {deals.length === 0 ? (
          <EtatVide titre="Aucun deal" texte="Ouvrir un pays ci-dessous pour créer le premier deal." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] text-sm">
              <thead>
                <tr className="h-11 border-b border-filet text-left text-xs text-texte-3">
                  <th scope="col" className="pl-4 font-semibold">Type</th>
                  <th scope="col" className="font-semibold">Pays couverts</th>
                  <th scope="col" className="font-semibold">Étape</th>
                  <th scope="col" className="text-right font-semibold">Proba.</th>
                  <th scope="col" className="text-right font-semibold">Montant</th>
                  <th scope="col" className="pr-4 text-right font-semibold">Échéance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-filet">
                {deals.map((d) => (
                  <tr key={d.deal_id} className="h-11">
                    <td className="pl-4 pr-3">
                      <span className={d.type === "multinational" ? "font-semibold" : ""}>{d.type}</span>
                      {d.company_id !== compte.id ? <p className="text-xs text-texte-3">{nomParId.get(d.company_id ?? -1)?.nom}</p> : null}
                    </td>
                    <td className="py-2 pr-3">
                      <div className="flex flex-wrap gap-1">
                        {lirePays(d.countries_covered).map((p) => (
                          <Pastille key={p} pays={p} etat={d.stage === "gagné" ? "contrat" : estOuvert(d) ? "nego" : "ouvrir"} taille="mini" />
                        ))}
                      </div>
                    </td>
                    <td className="pr-3">
                      <Badge ton={tonEtape(d.stage)}>{d.stage}</Badge>
                      {d.stage === "perdu" && d.lost_reason ? <p className="mt-0.5 text-xs text-texte-3">{d.lost_reason}</p> : null}
                    </td>
                    <td className="nums pr-3 text-right">{formatPourcent(d.probability)}</td>
                    <td className="nums pr-3 text-right">
                      {formatEur(d.amount)}
                      {estOuvert(d) ? <p className="text-xs text-texte-3">{formatEur(valeurPonderee(d))} pondérés</p> : null}
                    </td>
                    <td className="whitespace-nowrap pr-4 text-right">{formatDate(d.close_date)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div id="ouvrir-pays" className="scroll-mt-6 border-t border-filet p-4">
          <h3 className="text-sm font-semibold">Ouvrir un pays</h3>
          <p className="mt-0.5 text-xs text-texte-3">Crée un deal d&apos;extension en découverte, prérempli avec le pays choisi.</p>
          <FormulaireAction action={ouvrirPays} libelle="Ouvrir le pays" className="mt-3" classeBoutonEnvoi={classeBoutonSecondaire}>
            <input type="hidden" name="company_id" value={compte.id} />
            <div className="grid grid-cols-2 items-end gap-3 lg:grid-cols-5">
              <div>
                <label htmlFor="pays" className={classeLibelle}>
                  Pays
                </label>
                {aOuvrir.length > 0 ? (
                  <select id="pays" name="pays" className={classeChamp} defaultValue={paysPreselection} key={paysPreselection}>
                    {aOuvrir.map((p) => (
                      <option key={p} value={p}>
                        {p} (à ouvrir)
                      </option>
                    ))}
                  </select>
                ) : (
                  <input id="pays" name="pays_libre" required maxLength={2} placeholder="ex. DE" className={`${classeChamp} uppercase placeholder:normal-case`} />
                )}
              </div>
              <div>
                <label htmlFor="amount" className={classeLibelle}>
                  CA annuel (€)
                </label>
                <input id="amount" name="amount" inputMode="numeric" placeholder="ex. 80000" className={classeChamp} />
              </div>
              <div>
                <label htmlFor="probability" className={classeLibelle}>
                  Probabilité (%)
                </label>
                <input id="probability" name="probability" inputMode="numeric" placeholder="ex. 20" className={classeChamp} />
              </div>
              <div>
                <label htmlFor="close_date" className={classeLibelle}>
                  Échéance
                </label>
                <input id="close_date" name="close_date" type="date" className={classeChamp} />
              </div>
              <div>
                <label htmlFor="contact_deal" className={classeLibelle}>
                  Contact
                </label>
                <select id="contact_deal" name="contact_id" className={classeChamp} defaultValue={decideurs[0]?.contact_id ?? ""}>
                  <option value="">Aucun</option>
                  {contactsTries.map((c) => (
                    <option key={c.contact_id} value={c.contact_id}>
                      {nomContact(c)}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </FormulaireAction>
        </div>
      </Panneau>

      <Panneau titre="Événements" className="col-span-12 xl:col-span-7" sansMarge>
        {events.length === 0 ? (
          <EtatVide titre="Aucun événement réservé" texte="Les séminaires et événements réservés pour ce compte apparaîtront ici." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] text-sm">
              <thead>
                <tr className="h-11 border-b border-filet text-left text-xs text-texte-3">
                  <th scope="col" className="pl-4 font-semibold">Date</th>
                  <th scope="col" className="font-semibold">Lieu</th>
                  <th scope="col" className="font-semibold">Statut</th>
                  <th scope="col" className="text-right font-semibold">Participants</th>
                  <th scope="col" className="text-right font-semibold">Montant</th>
                  <th scope="col" className="text-right font-semibold">CA Naboo</th>
                  <th scope="col" className="pr-4 text-right font-semibold">Note</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-filet">
                {events.map((e) => (
                  <tr key={e.event_id} className={`h-11 ${e.status === "annulé" ? "text-texte-2" : ""}`}>
                    <td className="whitespace-nowrap pl-4 pr-3">
                      {formatDate(e.event_date)}
                      {e.company_id !== compte.id ? <p className="text-xs text-texte-3">{nomParId.get(e.company_id ?? -1)?.nom}</p> : null}
                    </td>
                    <td className="pr-3">{e.venue_country ?? ""}</td>
                    <td className="pr-3">
                      <Badge ton={estReserve(e) ? "realise" : "neutre"}>{e.status}</Badge>
                    </td>
                    <td className="nums pr-3 text-right">{e.participants ? formatNombre(e.participants) : ""}</td>
                    <td className="nums pr-3 text-right">{formatEur(e.amount_booked)}</td>
                    <td className="nums pr-3 text-right font-semibold">{formatEur(e.revenue)}</td>
                    <td className="pr-4 text-right">{e.csat !== null ? `${e.csat.toLocaleString("fr-FR")}/10` : ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panneau>

      <Panneau titre="Activités" className="col-span-12 xl:col-span-5">
        <FormulaireAction action={ajouterActivite} libelle="Ajouter une activité" classeBoutonEnvoi={classeBoutonSecondaire}>
          <input type="hidden" name="company_id" value={compte.id} />
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="type" className={classeLibelle}>
                Type
              </label>
              <select id="type" name="type" className={classeChamp} defaultValue="appel">
                {TYPES_ACTIVITE.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="next_action_at" className={classeLibelle}>
                Prochaine action le
              </label>
              <input id="next_action_at" name="next_action_at" type="date" className={classeChamp} />
            </div>
            <div>
              <label htmlFor="contact_activite" className={classeLibelle}>
                Contact
              </label>
              <select id="contact_activite" name="contact_id" className={classeChamp} defaultValue="">
                <option value="">Aucun</option>
                {contactsTries.map((c) => (
                  <option key={c.contact_id} value={c.contact_id}>
                    {nomContact(c)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="deal_activite" className={classeLibelle}>
                Deal
              </label>
              <select id="deal_activite" name="deal_id" className={classeChamp} defaultValue="">
                <option value="">Aucun</option>
                {deals.map((d) => (
                  <option key={d.deal_id} value={d.deal_id}>
                    {d.type}, {d.countries_covered ?? "sans pays"}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-span-2">
              <label htmlFor="note" className={classeLibelle}>
                Note
              </label>
              <textarea id="note" name="note" rows={2} className={`${classeChamp} h-auto py-2`} placeholder="Ce qui a été dit, ce qui est convenu" />
            </div>
          </div>
        </FormulaireAction>

        <ol className="mt-4 border-t border-filet">
          {activites.length === 0 ? (
            <li className="py-6 text-center text-sm text-texte-2">Aucune activité pour l&apos;instant. La première note saisie ci-dessus apparaîtra ici.</li>
          ) : (
            activites.map((a) => {
              const contact = a.contact_id !== null ? contactParId.get(a.contact_id) : undefined;
              const retard = a.next_action_at !== null && a.next_action_at < today;
              return (
                <li key={a.activity_id} className="border-b border-filet py-3 last:border-b-0">
                  <p className="flex flex-wrap items-baseline gap-x-2 text-sm">
                    <span className="font-semibold capitalize">{a.type}</span>
                    <span className="text-xs text-texte-3">{formatDateHeure(a.occurred_at)}</span>
                    <span className="text-xs text-texte-3">{a.done_by ?? ""}</span>
                  </p>
                  {a.note ? <p className="mt-0.5 text-sm">{a.note}</p> : null}
                  {contact || a.next_action_at ? (
                    <p className="mt-0.5 text-xs text-texte-3">
                      {contact ? `Avec ${nomContact(contact)}. ` : ""}
                      {a.next_action_at ? (
                        <span className={retard ? "font-semibold text-alerte" : ""}>
                          Prochaine action le {formatDate(a.next_action_at)}
                          {retard ? " (en retard)" : ""}
                        </span>
                      ) : null}
                    </p>
                  ) : null}
                </li>
              );
            })
          )}
        </ol>
      </Panneau>
    </div>
  );
}
