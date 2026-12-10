import Link from "next/link";
import { createClient, verifier } from "@/lib/supabase/server";
import { bandePays, perimetre } from "@/lib/bande";
import { dateIlYa, estReserve } from "@/lib/comptes";
import { aujourdhui, estOuvert, formatEur, formatNombre, lirePays, valeurPonderee } from "@/lib/naboo";
import { classeBoutonSecondaire, EtatVide, Panneau, PhraseReponse } from "@/components/ui";
import { BarreFiltres } from "@/components/barre-filtres";
import { Pastille } from "@/components/bande-pays";
import { CartePays } from "@/components/graphiques";

export const metadata = { title: "Pays | Naboo CRM" };

const nomsPays = new Intl.DisplayNames("fr", { type: "region" });
/** Nom du pays en français à partir du code ISO (« DE » : Allemagne), ou rien si le code est inconnu. */
function nomPays(code: string): string | null {
  try {
    const nom = nomsPays.of(code);
    return nom && nom !== code ? nom : null;
  } catch {
    return null;
  }
}

type LignePays = {
  pays: string;
  ca: number;
  volume: number;
  evenements: number;
  comptes: number;
  clients: number;
  couverts: string[];
  enNego: string[];
  aOuvrir: { id: number; nom: string }[];
  pipeline: number;
  leads: number;
  leadsEnAttente: number;
};

export default async function PagePays({ searchParams }: PageProps<"/pays">) {
  const sp = await searchParams;
  const seulementAOuvrir = sp.ouvrir === "1";
  const q = typeof sp.q === "string" ? sp.q.trim().toUpperCase() : "";

  const supabase = await createClient();
  const [rc, rd, re, rl] = await Promise.all([
    supabase.from("companies").select("*"),
    supabase.from("deals").select("*"),
    supabase.from("events").select("*"),
    supabase.from("leads").select("country, status, first_response_at"),
  ]);
  const companies = verifier(rc, "comptes");
  const deals = verifier(rd, "deals");
  const events = verifier(re, "événements");
  const leads = verifier(rl, "leads");

  const today = aujourdhui();
  const debut = dateIlYa(365);
  const lignes = new Map<string, LignePays>();
  const ligne = (p: string) => {
    const k = p.toUpperCase();
    if (!lignes.has(k))
      lignes.set(k, { pays: k, ca: 0, volume: 0, evenements: 0, comptes: 0, clients: 0, couverts: [], enNego: [], aOuvrir: [], pipeline: 0, leads: 0, leadsEnAttente: 0 });
    return lignes.get(k)!;
  };

  for (const e of events) {
    if (!e.venue_country || !estReserve(e) || e.event_date < debut || e.event_date > today) continue;
    const l = ligne(e.venue_country);
    l.ca += e.revenue ?? 0;
    l.volume += e.amount_booked;
    l.evenements += 1;
  }
  for (const c of companies) {
    if (!c.pays) continue;
    const l = ligne(c.pays);
    l.comptes += 1;
    if (c.statut === "client" || c.statut === "sous contrat") l.clients += 1;
  }
  for (const d of deals.filter(estOuvert)) {
    const ps = lirePays(d.countries_covered);
    ps.forEach((p) => (ligne(p).pipeline += valeurPonderee(d) / ps.length));
  }
  for (const g of companies.filter((c) => c.filiale === null)) {
    const membres = perimetre(companies, g.id);
    const ids = new Set(membres.map((m) => m.id));
    for (const p of bandePays(membres, deals.filter((d) => d.company_id !== null && ids.has(d.company_id)))) {
      const l = ligne(p.pays);
      if (p.etat === "contrat") l.couverts.push(g.nom);
      else if (p.etat === "nego") l.enNego.push(g.nom);
      else l.aOuvrir.push({ id: g.id, nom: g.nom });
    }
  }
  for (const ld of leads) {
    if (!ld.country) continue;
    const l = ligne(ld.country);
    l.leads += 1;
    if (ld.status === "nouveau" && !ld.first_response_at) l.leadsEnAttente += 1;
  }

  const toutes = [...lignes.values()].sort((a, b) => b.ca - a.ca || b.aOuvrir.length - a.aOuvrir.length || a.pays.localeCompare(b.pays));
  const affichees = toutes.filter((l) => (!seulementAOuvrir || l.aOuvrir.length > 0) && (!q || l.pays.includes(q)));
  const caMax = Math.max(...toutes.map((l) => l.ca), 1);
  const caTotal = toutes.reduce((s, l) => s + l.ca, 0);
  const paysAvecCa = toutes.filter((l) => l.ca > 0).length;
  const paysAOuvrir = toutes.filter((l) => l.aOuvrir.length > 0).length;
  const filtre = seulementAOuvrir || q;

  return (
    <>
      <PhraseReponse
        className="mb-6"
        question="Combien chaque pays rapporte-t-il, et où ouvrir ensuite ?"
        complement={
          paysAOuvrir ? (
            <p>
              {formatNombre(paysAOuvrir)} {paysAOuvrir > 1 ? "pays comptent" : "pays compte"} au moins un groupe à ouvrir.
            </p>
          ) : null
        }
      >
        <span className="whitespace-nowrap">{formatEur(caTotal)}</span> de chiffre d&apos;affaires sur 12 mois, dans {formatNombre(paysAvecCa)} pays.
      </PhraseReponse>
      <Panneau
        titre="La carte des pays"
        className="mb-6"
        action={
          <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-texte-2">
            <span className="inline-flex items-center gap-1.5"><span aria-hidden className="size-3 rounded-[3px] bg-contrat" />Contrat</span>
            <span className="inline-flex items-center gap-1.5"><span aria-hidden className="size-3 rounded-[3px] border border-dashed border-cours bg-cours-clair" />En négociation</span>
            <span className="inline-flex items-center gap-1.5"><span aria-hidden className="size-3 rounded-[3px] border border-ouvrir-texte bg-ouvrir-clair" />À ouvrir</span>
            <span className="inline-flex items-center gap-1.5"><span aria-hidden className="size-2 rounded-full bg-alerte" />Leads sans réponse</span>
          </p>
        }
      >
        <CartePays
          pays={toutes.map((l) => ({
            code: l.pays,
            nom: nomPays(l.pays) ?? l.pays,
            etat: l.couverts.length ? "contrat" : l.enNego.length ? "nego" : l.aOuvrir.length ? "ouvrir" : "aucun",
            ca: l.ca,
            pipeline: l.pipeline,
            leads: l.leads,
            leadsEnAttente: l.leadsEnAttente,
            aOuvrir: l.aOuvrir.length,
          }))}
        />
      </Panneau>
      <BarreFiltres recherche={{ libelle: "Code pays", placeholder: "ex. DE" }} cases={[{ nom: "ouvrir", libelle: "Avec des groupes à ouvrir" }]} />
      <Panneau sansMarge>
        {affichees.length === 0 ? (
          <EtatVide
            titre={filtre ? "Aucun pays pour ces filtres" : "Aucun pays renseigné"}
            texte={
              filtre
                ? "Le code pays s'écrit en deux lettres, par exemple DE ou US."
                : "Renseigner le pays des comptes, des deals et des événements pour remplir ce tableau."
            }
            action={
              filtre ? (
                <Link href="/pays" scroll={false} className={classeBoutonSecondaire}>
                  Voir tous les pays
                </Link>
              ) : undefined
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead>
                <tr className="h-11 border-b border-filet text-left text-xs text-texte-3">
                  <th scope="col" className="pl-4 pr-3 font-semibold">Pays</th>
                  <th scope="col" className="w-[140px] pr-4 font-semibold xl:w-[200px] xl:pr-6">CA sur 12 mois</th>
                  <th scope="col" className="pr-4 text-right font-semibold xl:pr-6">Comptes</th>
                  <th scope="col" className="pr-4 text-right font-semibold xl:pr-6">Pipeline pondéré</th>
                  <th scope="col" className="pr-4 font-semibold xl:pr-6">Groupes à ouvrir</th>
                  <th scope="col" className="pr-4 text-right font-semibold">Leads</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-filet">
                {affichees.map((l) => (
                  <tr key={l.pays} className="h-14 transition-colors duration-150 hover:bg-fond/60">
                    <th scope="row" className="pl-4 pr-3 text-left font-normal">
                      <Link href={`/comptes?pays=${l.pays}`} className="group inline-flex items-center gap-2.5">
                        <Pastille pays={l.pays} etat={l.couverts.length ? "contrat" : l.enNego.length ? "nego" : "ouvrir"} />
                        <span className="whitespace-nowrap font-semibold group-hover:underline">{nomPays(l.pays) ?? l.pays}</span>
                      </Link>
                    </th>
                    <td className="py-2 pr-4 xl:pr-6">
                      <p className={`nums font-semibold ${l.ca ? "" : "text-texte-2"}`}>{formatEur(l.ca)}</p>
                      <div className="mt-1.5 h-1.5" aria-hidden>
                        {l.ca > 0 ? (
                          <div className="h-full rounded-ctl border border-realise-texte bg-realise" style={{ width: `${Math.max((l.ca / caMax) * 100, 2)}%` }} />
                        ) : null}
                      </div>
                    </td>
                    <td className="whitespace-nowrap pr-4 text-right xl:pr-6">
                      <p className="nums">{formatNombre(l.comptes)}</p>
                      <p className="text-xs text-texte-3">
                        dont <span className="nums">{formatNombre(l.clients)}</span> {l.clients > 1 ? "clients" : "client"}
                      </p>
                    </td>
                    <td className="nums whitespace-nowrap pr-4 text-right xl:pr-6">{l.pipeline ? formatEur(l.pipeline) : <span className="text-texte-2">Aucun</span>}</td>
                    <td className="py-2 pr-4 xl:pr-6">
                      {l.aOuvrir.length ? (
                        <div className="flex flex-wrap gap-1">
                          {l.aOuvrir.map((g) => (
                            <Link
                              key={g.id}
                              href={`/comptes/${g.id}`}
                              className="inline-flex h-6 items-center rounded-ctl border border-ouvrir-texte bg-surface px-2 text-xs font-semibold text-ouvrir-texte transition-colors duration-150 hover:bg-ouvrir-clair"
                            >
                              {g.nom}
                            </Link>
                          ))}
                        </div>
                      ) : (
                        <span className="text-xs text-texte-3">{l.couverts.length ? `Couvert : ${l.couverts.join(", ")}` : ""}</span>
                      )}
                    </td>
                    <td className="pr-4 text-right">
                      <p className="nums">{formatNombre(l.leads)}</p>
                      {l.leadsEnAttente ? (
                        <p className="whitespace-nowrap text-xs font-semibold text-alerte">
                          <span className="nums">{formatNombre(l.leadsEnAttente)}</span> sans réponse
                        </p>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panneau>
      <p className="mt-3 max-w-[880px] text-xs text-texte-3">
        CA : événements confirmés et livrés des 12 derniers mois, au pays du lieu. Pipeline pondéré : deals ouverts, montant réparti à parts égales entre les pays couverts.
      </p>
    </>
  );
}
