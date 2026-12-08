import { createClient, verifier } from "@/lib/supabase/server";
import { formatPourcent, type Lead } from "@/lib/naboo";
import { EnTete, EtatVide, Panneau } from "@/components/ui";
import { BoiteLeads } from "./boite-leads";

export const metadata = { title: "Leads | Naboo CRM" };

function formatDuree(minutes: number): string {
  if (minutes < 60) return `${Math.round(minutes)} min`;
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  if (h < 48) return m ? `${h} h ${String(m).padStart(2, "0")}` : `${h} h`;
  return `${Math.round(h / 24)} jours`;
}

function statistiques(leads: Lead[], maintenant: number) {
  const depuis = maintenant - 30 * 86_400_000;
  const recents = leads.filter((l) => new Date(l.created_at).getTime() >= depuis);
  const delais = recents
    .filter((l) => l.first_response_at)
    .map((l) => (new Date(l.first_response_at!).getTime() - new Date(l.created_at).getTime()) / 60_000)
    .sort((a, b) => a - b);
  const median =
    delais.length === 0 ? null : delais.length % 2 ? delais[(delais.length - 1) / 2] : (delais[delais.length / 2 - 1] + delais[delais.length / 2]) / 2;
  const sousUneHeure = delais.filter((d) => d <= 60).length;
  return { median, part: recents.length ? sousUneHeure / recents.length : null, total: recents.length, sousUneHeure };
}

export default async function PageLeads() {
  const supabase = await createClient();
  const [rl, rc] = await Promise.all([
    supabase.from("leads").select("*").order("created_at", { ascending: true }),
    supabase.from("companies").select("id, nom, pays, filiale").order("nom"),
  ]);
  const leads = verifier(rl, "leads");
  const companies = verifier(rc, "comptes");
  const maintenant = new Date().getTime();
  const stats = statistiques(leads, maintenant);

  // Boîte de réception : les leads qui attendent d'abord (les plus anciens en tête), puis les autres, du plus récent au plus ancien.
  const enAttente = leads.filter((l) => l.status === "nouveau" && !l.first_response_at);
  const autres = leads.filter((l) => !(l.status === "nouveau" && !l.first_response_at)).reverse();

  return (
    <>
      <EnTete titre="Leads" question="Qui attend une réponse, et répond-on en moins d'une heure ?" />
      <section aria-label="Speed to lead" className="mb-6 grid grid-cols-3 divide-x divide-filet rounded-panel border border-filet bg-surface">
        <div className="p-4">
          <p className="text-xs text-texte-2">Délai médian de première réponse, 30 jours</p>
          <p className="nums mt-1 text-xl font-semibold">{stats.median === null ? "Aucune réponse" : formatDuree(stats.median)}</p>
        </div>
        <div className="p-4">
          <p className="text-xs text-texte-2">Leads répondus en moins d&apos;une heure, 30 jours</p>
          <p className={`nums mt-1 text-xl font-semibold ${stats.part !== null && stats.part < 0.5 ? "text-alerte" : ""}`}>
            {stats.part === null ? "Aucun lead" : formatPourcent(stats.part)}
          </p>
          <p className="nums text-xs text-texte-2">
            {stats.sousUneHeure} sur {stats.total} leads reçus
          </p>
        </div>
        <div className="p-4">
          <p className="text-xs text-texte-2">En attente de première réponse</p>
          <p className={`nums mt-1 text-xl font-semibold ${enAttente.length ? "text-alerte" : "text-contrat"}`}>{enAttente.length}</p>
          <p className="text-xs text-texte-2">Cible : répondre en moins d&apos;une heure.</p>
        </div>
      </section>
      <Panneau titre="Boîte de réception" sansMarge>
        {leads.length === 0 ? (
          <EtatVide titre="Aucun lead" texte="Les demandes entrantes (formulaire, appel d'offres, Clay) arriveront ici." />
        ) : (
          <BoiteLeads leads={[...enAttente, ...autres]} companies={companies} />
        )}
      </Panneau>
    </>
  );
}
