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
import { Badge, classeBoutonSecondaire, classeChamp, classeLibelle, EtatVide, Panneau, tonEtape, tonStatut } from "@/components/ui";
import { BandePays, LegendeBande, Pastille } from "@/components/bande-pays";
import { FormulaireAction } from "@/components/formulaire";
import { ajouterActivite, ouvrirPays } from "./actions";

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

export default async function PageFicheCompte({ params }: PageProps<"/comptes/[id]">) {
  const { id: idBrut } = await params;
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

  const [rContacts, rDeals, rEvents] = await Promise.all([
    supabase.from("contacts").select("*").in("company_id", ids),
    supabase.from("deals").select("*").in("company_id", ids).order("close_date", { ascending: true, nullsFirst: false }),
    supabase.from("events").select("*").in("company_id", ids).order("event_date", { ascending: false }),
  ]);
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

  const bande = bandePays(membres, deals);
  const aOuvrir = paysAOuvrir(bande);
  const contactsTries = [...contacts].sort(
    (a, b) => Number(b.is_decision_maker) - Number(a.is_decision_maker) || nomContact(a).localeCompare(nomContact(b), "fr"),
  );
  const decideurs = contacts.filter((c) => c.is_decision_maker);
  const contactParId = new Map(contacts.map((c) => [c.contact_id, c]));

  // Piste de fuite : dernier événement (hors annulé) il y a plus de 10 mois, aucun depuis.
  const today = aujourdhui();
  const nonAnnules = events.filter((e) => e.status !== "annulé");
  const dernier = nonAnnules.reduce<string | null>((max, e) => (max === null || e.event_date > max ? e.event_date : max), null);
  const fuite = dernier !== null && dernier < moisAvant(today, 10);

  return (
    <div className="grid grid-cols-12 gap-6">
      <header className="col-span-12 rounded-panel border border-filet bg-surface p-6">
        {groupeParent ? (
          <p className="mb-2 text-xs text-texte-2">
            Filiale de{" "}
            <Link href={`/comptes/${groupeParent.id}`} className="font-semibold text-texte hover:underline">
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
              {compte.secteur ? (
                <>
                      <span>{compte.secteur}</span>
                </>
              ) : null}
            </div>
          </div>
          {fuite ? (
            <p className="inline-flex items-center gap-1.5 rounded-ctl border border-alerte px-3 py-1.5 text-sm font-semibold text-alerte">
              <AlertTriangle aria-hidden size={16} />
              Pas de nouvelle réservation depuis le {formatDate(dernier)}
            </p>
          ) : null}
        </div>
        <div className="mt-6">
          <BandePays pays={bande} taille="grand" />
          <div className="mt-3">
            <LegendeBande />
          </div>
        </div>
      </header>

      <Panneau titre="Qui décide" className="col-span-12 xl:col-span-5" sansMarge>
        {decideurs.length === 0 ? (
          <p role="alert" className="flex items-center gap-2 border-b border-filet bg-alerte-clair px-4 py-2.5 text-sm font-semibold text-alerte">
            <AlertTriangle aria-hidden size={16} />
            Aucun décideur connu
          </p>
        ) : null}
        {contactsTries.length === 0 ? (
          <EtatVide titre="Aucun contact" texte="Convertir un lead de ce compte pour ajouter un contact." />
        ) : (
          <ul className="divide-y divide-filet">
            {contactsTries.map((c) => {
              const societe = c.company_id !== null ? nomParId.get(c.company_id) : undefined;
              return (
                <li key={c.contact_id} className="flex min-h-11 items-center gap-3 px-4 py-2">
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-1.5 text-sm font-semibold">
                      {c.is_decision_maker ? <Star aria-label="Décideur" size={14} className="fill-contrat text-contrat" /> : null}
                      {nomContact(c)}
                    </p>
                    <p className="truncate text-xs text-texte-2">
                      {[c.job_title, societe?.nom !== compte.nom ? societe?.nom : null].filter(Boolean).join(", ") || "Fonction non renseignée"}
                    </p>
                  </div>
                  {societe?.pays ? <Pastille pays={societe.pays} etat={bande.find((p) => p.pays === societe.pays)?.etat ?? "ouvrir"} taille="mini" /> : null}
                  {c.is_decision_maker ? <Badge ton="contrat">Décideur</Badge> : <Badge>{c.lifecycle_stage}</Badge>}
                </li>
              );
            })}
          </ul>
        )}
      </Panneau>

      <Panneau titre="Contrats et deals" className="col-span-12 xl:col-span-7" sansMarge>
        {deals.length === 0 ? (
          <EtatVide titre="Aucun deal" texte="Ouvrir un pays ci-dessous pour créer le premier deal." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] text-sm">
              <thead>
                <tr className="h-11 border-b border-filet text-left text-xs text-texte-2">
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
                      {d.company_id !== compte.id ? <p className="text-xs text-texte-2">{nomParId.get(d.company_id ?? -1)?.nom}</p> : null}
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
                      {d.stage === "perdu" && d.lost_reason ? <p className="mt-0.5 text-xs text-texte-2">{d.lost_reason}</p> : null}
                    </td>
                    <td className="nums pr-3 text-right">{formatPourcent(d.probability)}</td>
                    <td className="nums pr-3 text-right">
                      {formatEur(d.amount)}
                      {estOuvert(d) ? <p className="text-xs text-texte-2">{formatEur(valeurPonderee(d))} pondérés</p> : null}
                    </td>
                    <td className="nums pr-4 text-right">{formatDate(d.close_date)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="border-t border-filet p-4">
          <h3 className="text-sm font-semibold">Ouvrir un pays</h3>
          <p className="mt-0.5 text-xs text-texte-2">Crée un deal d&apos;extension en découverte, prérempli avec le pays choisi.</p>
          <FormulaireAction action={ouvrirPays} libelle="Ouvrir le pays" className="mt-3" classeBoutonEnvoi={classeBoutonSecondaire}>
            <input type="hidden" name="company_id" value={compte.id} />
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
              <div>
                <label htmlFor="pays" className={classeLibelle}>
                  Pays
                </label>
                {aOuvrir.length > 0 ? (
                  <select id="pays" name="pays" className={classeChamp} defaultValue={aOuvrir[0]}>
                    {aOuvrir.map((p) => (
                      <option key={p} value={p}>
                        {p} (à ouvrir)
                      </option>
                    ))}
                  </select>
                ) : (
                  <input id="pays" name="pays_libre" required maxLength={2} placeholder="ex. DE" className={`${classeChamp} uppercase`} />
                )}
              </div>
              <div>
                <label htmlFor="amount" className={classeLibelle}>
                  CA annuel attendu (€)
                </label>
                <input id="amount" name="amount" inputMode="numeric" placeholder="ex. 80000" className={`${classeChamp} nums`} />
              </div>
              <div>
                <label htmlFor="probability" className={classeLibelle}>
                  Probabilité (%)
                </label>
                <input id="probability" name="probability" inputMode="numeric" placeholder="ex. 20" className={`${classeChamp} nums`} />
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
                <tr className="h-11 border-b border-filet text-left text-xs text-texte-2">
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
                    <td className="nums pl-4 pr-3">
                      {formatDate(e.event_date)}
                      {e.company_id !== compte.id ? <p className="text-xs text-texte-2">{nomParId.get(e.company_id ?? -1)?.nom}</p> : null}
                    </td>
                    <td className="pr-3">{e.venue_country ?? ""}</td>
                    <td className="pr-3">
                      <Badge ton={estReserve(e) ? "contrat" : "neutre"}>{e.status}</Badge>
                    </td>
                    <td className="nums pr-3 text-right">{e.participants ? formatNombre(e.participants) : ""}</td>
                    <td className="nums pr-3 text-right">{formatEur(e.amount_booked)}</td>
                    <td className="nums pr-3 text-right font-semibold">{formatEur(e.revenue)}</td>
                    <td className="nums pr-4 text-right">{e.csat !== null ? `${e.csat}/10` : ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panneau>

      <Panneau titre="Activités" className="col-span-12 xl:col-span-5">
        <FormulaireAction action={ajouterActivite} libelle="Ajouter une activité">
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

        <ol className="mt-4 border-t border-filet pt-2">
          {activites.length === 0 ? (
            <li className="py-6 text-center text-sm text-texte-2">Aucune activité pour l&apos;instant.</li>
          ) : (
            activites.map((a) => {
              const contact = a.contact_id !== null ? contactParId.get(a.contact_id) : undefined;
              const retard = a.next_action_at !== null && a.next_action_at < today;
              return (
                <li key={a.activity_id} className="relative border-l border-filet py-2.5 pl-4">
                  <span aria-hidden className="absolute -left-[4px] top-4 size-[7px] bg-texte-2" />
                  <p className="flex flex-wrap items-baseline gap-x-2 text-sm">
                    <span className="font-semibold capitalize">{a.type}</span>
                    <span className="nums text-xs text-texte-2">{formatDateHeure(a.occurred_at)}</span>
                    <span className="text-xs text-texte-2">{a.done_by ?? ""}</span>
                  </p>
                  {a.note ? <p className="mt-0.5 text-sm">{a.note}</p> : null}
                  {contact || a.next_action_at ? (
                    <p className="mt-0.5 text-xs text-texte-2">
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
