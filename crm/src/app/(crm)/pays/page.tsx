import Link from "next/link";
import { createClient, verifier } from "@/lib/supabase/server";
import { bandePays, perimetre } from "@/lib/bande";
import { dateIlYa, estReserve } from "@/lib/comptes";
import { aujourdhui, estOuvert, formatEur, formatNombre, lirePays, valeurPonderee } from "@/lib/naboo";
import { EnTete, EtatVide, Panneau } from "@/components/ui";
import { BarreFiltres } from "@/components/barre-filtres";
import { Pastille } from "@/components/bande-pays";

export const metadata = { title: "Pays | Naboo CRM" };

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

  return (
    <>
      <EnTete
        titre="Pays"
        question={`Combien chaque pays rapporte-t-il, et où ouvrir ensuite ? ${formatEur(caTotal)} de CA sur 12 mois, dans ${toutes.filter((l) => l.ca > 0).length} pays.`}
      />
      <BarreFiltres recherche={{ libelle: "Code pays", placeholder: "ex. DE" }} cases={[{ nom: "ouvrir", libelle: "Avec des groupes à ouvrir" }]} />
      <Panneau sansMarge>
        {affichees.length === 0 ? (
          <EtatVide titre="Aucun pays" texte="Retirer un filtre." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] text-sm">
              <thead>
                <tr className="h-11 border-b border-filet text-left text-xs text-texte-3">
                  <th scope="col" className="pl-4 font-semibold">Pays</th>
                  <th scope="col" className="w-[220px] font-semibold">CA 12 mois (lieu de l&apos;événement)</th>
                  <th scope="col" className="text-right font-semibold">Volume réservé</th>
                  <th scope="col" className="text-right font-semibold">Comptes, clients</th>
                  <th scope="col" className="text-right font-semibold">Pipeline pondéré</th>
                  <th scope="col" className="font-semibold">Groupes à ouvrir</th>
                  <th scope="col" className="pr-4 text-right font-semibold">Leads</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-filet">
                {affichees.map((l) => (
                  <tr key={l.pays} className="h-12 hover:bg-fond/60">
                    <td className="pl-4 pr-3">
                      <Link href={`/comptes?pays=${l.pays}`} className="inline-flex items-center gap-2 font-semibold hover:underline">
                        <Pastille pays={l.pays} etat={l.couverts.length ? "contrat" : l.enNego.length ? "nego" : "ouvrir"} />
                      </Link>
                    </td>
                    <td className="py-2 pr-3">
                      <p className="nums font-semibold">{formatEur(l.ca)}</p>
                      <div className="relative mt-1 h-1.5 rounded-ctl bg-fond" aria-hidden>
                        <div className="absolute inset-y-0 left-0 rounded-ctl border border-realise-texte bg-realise" style={{ width: `${(l.ca / caMax) * 100}%` }} />
                      </div>
                    </td>
                    <td className="nums pr-3 text-right text-texte-2">
                      {formatEur(l.volume)}
                      <p className="text-xs">
                        {formatNombre(l.evenements)} {l.evenements > 1 ? "événements" : "événement"}
                      </p>
                    </td>
                    <td className="nums pr-3 text-right">
                      {l.comptes}, {l.clients}
                    </td>
                    <td className="nums pr-3 text-right">{l.pipeline ? formatEur(l.pipeline) : ""}</td>
                    <td className="py-2 pr-3">
                      {l.aOuvrir.length ? (
                        <div className="flex flex-wrap gap-1">
                          {l.aOuvrir.map((g) => (
                            <Link
                              key={g.id}
                              href={`/comptes/${g.id}`}
                              className="rounded-ctl border border-ouvrir-texte px-1.5 py-0.5 text-xs font-semibold text-ouvrir-texte hover:bg-ouvrir-clair"
                            >
                              {g.nom}
                            </Link>
                          ))}
                        </div>
                      ) : (
                        <span className="text-xs text-texte-3">{l.couverts.length ? `Couvert : ${l.couverts.join(", ")}` : ""}</span>
                      )}
                    </td>
                    <td className="nums pr-4 text-right">
                      {l.leads}
                      {l.leadsEnAttente ? <p className="text-xs font-semibold text-alerte">{l.leadsEnAttente} en attente</p> : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panneau>
      <p className="mt-3 text-xs text-texte-3">
        CA : événements confirmés et livrés des 12 derniers mois, au pays du lieu. Pipeline pondéré : deals ouverts, montant réparti à parts égales entre les pays couverts.
      </p>
    </>
  );
}
