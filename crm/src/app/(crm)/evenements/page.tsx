import Link from "next/link";
import { createClient, verifier } from "@/lib/supabase/server";
import { estReserve } from "@/lib/comptes";
import { aujourdhui, COMMISSION, formatDate, formatEur, formatNombre, STATUTS_EVENT } from "@/lib/naboo";
import { Badge, classeChamp, classeLibelle, EtatVide, Panneau, PhraseReponse } from "@/components/ui";
import { BarreFiltres } from "@/components/barre-filtres";
import { FormulaireAction } from "@/components/formulaire";
import { ajouterEvenement } from "./actions";

export const metadata = { title: "Événements | Naboo CRM" };

export default async function PageEvenements({ searchParams }: PageProps<"/evenements">) {
  const sp = await searchParams;
  const statut = typeof sp.statut === "string" ? sp.statut : "";
  const pays = typeof sp.pays === "string" ? sp.pays : "";
  const compte = typeof sp.compte === "string" ? sp.compte : "";
  const anneeFiltre = typeof sp.annee === "string" ? sp.annee : "";

  const supabase = await createClient();
  const [re, rc, rd] = await Promise.all([
    supabase.from("events").select("*").order("event_date", { ascending: false }),
    supabase.from("companies").select("id, nom").order("nom"),
    supabase.from("deals").select("deal_id, company_id, type, countries_covered, stage"),
  ]);
  const tous = verifier(re, "événements");
  const companies = verifier(rc, "comptes");
  const deals = verifier(rd, "deals");
  const nomParId = new Map(companies.map((c) => [c.id, c.nom]));

  const annee = aujourdhui().slice(0, 4);
  const anneeEnCours = tous.filter((e) => e.event_date.startsWith(annee) && estReserve(e));
  const totalReserve = anneeEnCours.reduce((s, e) => s + e.amount_booked, 0);
  const totalCa = anneeEnCours.reduce((s, e) => s + (e.revenue ?? 0), 0);

  const nb = anneeEnCours.length;
  const reponse =
    nb === 0
      ? `Aucun événement confirmé ou livré en ${annee} pour l'instant.`
      : `En ${annee}, nos clients ont réservé ${formatEur(totalReserve)} sur ${formatNombre(nb)} ${nb > 1 ? "événements" : "événement"}. Naboo en garde ${formatEur(totalCa)}.`;
  const complement =
    nb === 0
      ? "Le chiffre d'affaires Naboo apparaîtra dès qu'un devis passe en confirmé."
      : `Événements confirmés et livrés. Le chiffre d'affaires Naboo est la commission, soit ${Math.round(COMMISSION * 100)} % du montant réservé.`;

  const evenements = tous
    .filter((e) => !statut || e.status === statut)
    .filter((e) => !pays || e.venue_country === pays)
    .filter((e) => !compte || String(e.company_id) === compte)
    .filter((e) => !anneeFiltre || e.event_date.startsWith(anneeFiltre));
  const annees = Array.from(new Set(tous.map((e) => e.event_date.slice(0, 4)))).sort().reverse();
  const paysLieux = Array.from(new Set(tous.map((e) => e.venue_country).filter((p): p is string => Boolean(p)))).sort();

  return (
    <>
      <PhraseReponse className="mb-6" question="Combien nos clients réservent-ils, et combien Naboo gagne-t-il ?" complement={complement}>
        {reponse}
      </PhraseReponse>

      <div className="grid grid-cols-12 gap-6">
        <div className="col-span-12 xl:col-span-8">
          <BarreFiltres
            filtres={[
              { nom: "statut", libelle: "Statut", options: STATUTS_EVENT.map((s) => ({ valeur: s, libelle: s })), largeur: "w-36" },
              { nom: "pays", libelle: "Pays du lieu", options: paysLieux.map((p) => ({ valeur: p, libelle: p })), largeur: "w-32" },
              { nom: "compte", libelle: "Compte", options: companies.map((c) => ({ valeur: String(c.id), libelle: c.nom })), largeur: "w-52" },
              { nom: "annee", libelle: "Année", options: annees.map((a) => ({ valeur: a, libelle: a })), largeur: "w-28" },
            ]}
          />
          <Panneau sansMarge>
            {evenements.length === 0 ? (
              <EtatVide
                titre="Aucun événement"
                texte={tous.length ? "Retirer un filtre pour voir plus d'événements." : "Ajouter le premier événement avec le formulaire."}
                action={
                  tous.length ? (
                    <Link href="/evenements" className="text-sm font-semibold underline">
                      Voir tous les événements
                    </Link>
                  ) : undefined
                }
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[720px] text-sm">
                  <thead>
                    <tr className="h-11 border-b border-filet text-left text-xs text-texte-3">
                      <th scope="col" className="pl-4 font-semibold">Date</th>
                      <th scope="col" className="font-semibold">Compte</th>
                      <th scope="col" className="font-semibold">Lieu</th>
                      <th scope="col" className="font-semibold">Statut</th>
                      <th scope="col" className="text-right font-semibold">Participants</th>
                      <th scope="col" className="text-right font-semibold">Montant</th>
                      <th scope="col" className="text-right font-semibold">CA Naboo</th>
                      <th scope="col" className="pr-4 text-right font-semibold">Note</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-filet">
                    {evenements.map((e) => (
                      <tr key={e.event_id} className={`h-11 transition-colors duration-150 ease-out hover:bg-fond/60 ${e.status === "annulé" ? "text-texte-2" : ""}`}>
                        <td className="whitespace-nowrap pl-4 pr-3">{formatDate(e.event_date)}</td>
                        <td className="pr-3">
                          {e.company_id ? (
                            <Link href={`/comptes/${e.company_id}`} className="font-semibold hover:underline">
                              {nomParId.get(e.company_id) ?? "Compte inconnu"}
                            </Link>
                          ) : (
                            "Sans compte"
                          )}
                        </td>
                        <td className="pr-3 text-xs font-semibold text-texte-3">{e.venue_country ?? ""}</td>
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
        </div>

        <Panneau titre="Ajouter un événement" className="col-span-12 self-start xl:col-span-4">
          {companies.length === 0 ? (
            <p className="text-sm text-texte-2">
              Créer d&apos;abord une company en convertissant un lead depuis la page{" "}
              <Link href="/leads" className="font-semibold text-texte underline">
                Leads
              </Link>
              .
            </p>
          ) : (
            <FormulaireAction action={ajouterEvenement} libelle="Ajouter l'événement">
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label htmlFor="ev-company" className={classeLibelle}>
                    Company
                  </label>
                  <select id="ev-company" name="company_id" required className={classeChamp} defaultValue="">
                    <option value="" disabled>
                      Choisir
                    </option>
                    {companies.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nom}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="col-span-2">
                  <label htmlFor="ev-deal" className={classeLibelle}>
                    Deal (si besoin)
                  </label>
                  <select id="ev-deal" name="deal_id" className={classeChamp} defaultValue="">
                    <option value="">Aucun</option>
                    {deals.map((d) => (
                      <option key={d.deal_id} value={d.deal_id}>
                        {nomParId.get(d.company_id ?? -1) ?? "Sans compte"} : {d.type}, {d.countries_covered ?? "sans pays"} ({d.stage})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="ev-date" className={classeLibelle}>
                    Date
                  </label>
                  <input id="ev-date" name="event_date" type="date" required className={classeChamp} />
                </div>
                <div>
                  <label htmlFor="ev-pays" className={classeLibelle}>
                    Pays du lieu
                  </label>
                  <input id="ev-pays" name="venue_country" maxLength={2} placeholder="ex. FR" className={`${classeChamp} uppercase placeholder:normal-case`} />
                </div>
                <div>
                  <label htmlFor="ev-participants" className={classeLibelle}>
                    Participants
                  </label>
                  <input id="ev-participants" name="participants" inputMode="numeric" className={classeChamp} />
                </div>
                <div>
                  <label htmlFor="ev-montant" className={classeLibelle}>
                    Montant réservé (€)
                  </label>
                  <input id="ev-montant" name="amount_booked" inputMode="numeric" required className={classeChamp} />
                </div>
                <div>
                  <label htmlFor="ev-statut" className={classeLibelle}>
                    Statut
                  </label>
                  <select id="ev-statut" name="status" className={classeChamp} defaultValue="devis">
                    {STATUTS_EVENT.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="ev-csat" className={classeLibelle}>
                    Note client (/10)
                  </label>
                  <input id="ev-csat" name="csat" inputMode="decimal" className={classeChamp} />
                </div>
              </div>
            </FormulaireAction>
          )}
        </Panneau>
      </div>
    </>
  );
}
