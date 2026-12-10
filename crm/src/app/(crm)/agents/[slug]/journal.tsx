import Link from "next/link";
import { X } from "lucide-react";
import { createClient, verifier } from "@/lib/supabase/server";
import { Badge, classeBoutonSecondaire, classeChamp, classeLibelle, EtatVide } from "@/components/ui";
import { dateEtHeure, duree, STATUTS_ACTION } from "@/lib/agents/format";

type Sp = Record<string, string | string[] | undefined>;
/** Il y a n jours, en ISO (hors du rendu : la date du jour est lue une fois par requête). */
function ilYa(jours: number): string {
  return new Date(new Date().getTime() - jours * 86_400_000).toISOString();
}
const lire = (sp: Sp, k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
const PERIODES: Record<string, { libelle: string; jours: number | null }> = {
  "7j": { libelle: "7 derniers jours", jours: 7 },
  "30j": { libelle: "30 derniers jours", jours: 30 },
  tout: { libelle: "Tout", jours: null },
};

/** Onglet « Journal » : les lignes de agent_actions de cet agent, en temps réel (EnDirect sur agent_actions dans la page). */
export async function OngletJournal({ slug, nomJournal, sp }: { slug: string; nomJournal: string; sp: Sp }) {
  const supabase = await createClient();
  const statut = lire(sp, "statut");
  const periode = PERIODES[lire(sp, "periode")] ? lire(sp, "periode") : "30j";
  const compte = Number(lire(sp, "compte")) || null;
  const ouverte = Number(lire(sp, "action")) || null;

  let q = supabase
    .from("agent_actions")
    .select("action_id, created_at, company_id, deal_id, action, status, decided_by, decided_at, latency_ms, tokens, details, companies(nom)")
    .eq("agent", nomJournal)
    .order("created_at", { ascending: false })
    .limit(200);
  if (statut) q = q.eq("status", statut);
  if (compte) q = q.eq("company_id", compte);
  const jours = PERIODES[periode].jours;
  if (jours) q = q.gte("created_at", ilYa(jours));
  const lignes = verifier(await q, "journal");

  const semaine = verifier(
    await supabase.from("agent_actions").select("status").eq("agent", nomJournal).gte("created_at", ilYa(7)),
    "journal de la semaine",
  );
  const n = (s: string[]) => semaine.filter((x) => s.includes(x.status)).length;
  const phrase = semaine.length === 0
    ? "Aucune proposition cette semaine."
    : `${semaine.length} proposition${semaine.length > 1 ? "s" : ""} cette semaine, ${n(["validée", "modifiée puis validée", "exécutée"])} acceptée${n(["validée", "modifiée puis validée", "exécutée"]) > 1 ? "s" : ""}, ${n(["refusée"])} refusée${n(["refusée"]) > 1 ? "s" : ""}, ${n(["à valider"])} en attente${n(["erreur"]) ? `, ${n(["erreur"])} en erreur` : ""}.`;

  const comptes = [...new Map(lignes.filter((l) => l.company_id).map((l) => [l.company_id!, (l.companies as { nom: string } | null)?.nom ?? `Compte ${l.company_id}`])).entries()];
  const detail = ouverte ? lignes.find((l) => l.action_id === ouverte) ?? null : null;
  const lien = (extra: Record<string, string | number | null>) => {
    const p = new URLSearchParams({ onglet: "journal", periode, ...(statut ? { statut } : {}), ...(compte ? { compte: String(compte) } : {}) });
    for (const [k, v] of Object.entries(extra)) {
      if (v === null) p.delete(k);
      else p.set(k, String(v));
    }
    return `/agents/${slug}?${p.toString()}`;
  };

  return (
    <div className="grid gap-6 min-[1180px]:grid-cols-[minmax(0,1fr)_auto]">
      <div className="min-w-0">
        <p className="mb-4 max-w-[72ch] text-base font-semibold">{phrase}</p>
        <form method="get" className="mb-6 flex flex-wrap items-end gap-3">
          <input type="hidden" name="onglet" value="journal" />
          <div className="w-48">
            <label htmlFor="j-statut" className={classeLibelle}>Statut</label>
            <select id="j-statut" name="statut" defaultValue={statut} className={classeChamp}>
              <option value="">Tous</option>
              {Object.entries(STATUTS_ACTION).map(([v, s]) => <option key={v} value={v}>{s.libelle}</option>)}
            </select>
          </div>
          <div className="w-48">
            <label htmlFor="j-periode" className={classeLibelle}>Période</label>
            <select id="j-periode" name="periode" defaultValue={periode} className={classeChamp}>
              {Object.entries(PERIODES).map(([v, p]) => <option key={v} value={v}>{p.libelle}</option>)}
            </select>
          </div>
          <div className="w-56">
            <label htmlFor="j-compte" className={classeLibelle}>Compte</label>
            <select id="j-compte" name="compte" defaultValue={compte ?? ""} className={classeChamp}>
              <option value="">Tous</option>
              {comptes.map(([id, nom]) => <option key={id} value={id}>{nom}</option>)}
            </select>
          </div>
          <button type="submit" className={classeBoutonSecondaire}>Filtrer</button>
        </form>

        <div className="rounded-panel border border-filet bg-surface">
          {lignes.length === 0 ? (
            <EtatVide
              titre="Aucune proposition"
              texte={statut || compte || periode !== "30j" ? "Aucune proposition ne correspond à ces filtres." : "Le journal se remplit dès que n8n exécute la version publiée de l'agent."}
              action={statut || compte || periode !== "30j" ? <Link href={`/agents/${slug}?onglet=journal`} className="text-sm font-semibold underline underline-offset-2">Retirer les filtres</Link> : undefined}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-sm">
                <caption className="sr-only">Journal des propositions de l&apos;agent</caption>
                <thead>
                  <tr className="border-b border-filet text-left text-xs text-texte-3">
                    <th scope="col" className="px-4 py-2.5 font-semibold">Date</th>
                    <th scope="col" className="px-3 py-2.5 font-semibold">Compte</th>
                    <th scope="col" className="px-3 py-2.5 font-semibold">Action</th>
                    <th scope="col" className="px-3 py-2.5 font-semibold">Statut</th>
                    <th scope="col" className="px-3 py-2.5 font-semibold">Décidé par</th>
                    <th scope="col" className="px-3 py-2.5 font-semibold">Version</th>
                    <th scope="col" className="px-4 py-2.5 text-right font-semibold">Latence</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-filet">
                  {lignes.map((l) => {
                    const s = STATUTS_ACTION[l.status] ?? { libelle: l.status, ton: "neutre" as const };
                    const details = (l.details ?? {}) as Record<string, unknown>;
                    return (
                      <tr key={l.action_id} className={`relative h-11 hover:bg-fond ${l.action_id === ouverte ? "bg-fond" : ""}`}>
                        <td className="nums whitespace-nowrap px-4">
                          <Link
                            href={lien({ action: l.action_id })}
                            scroll={false}
                            aria-current={l.action_id === ouverte ? "true" : undefined}
                            className="font-semibold underline-offset-2 after:absolute after:inset-0 after:content-[''] hover:underline"
                          >
                            {dateEtHeure(l.created_at)}
                          </Link>
                        </td>
                        <td className="px-3">{(l.companies as { nom: string } | null)?.nom ?? "—"}</td>
                        <td className="px-3 font-mono text-xs">{l.action ?? "—"}</td>
                        <td className="px-3"><Badge ton={s.ton}>{s.libelle}</Badge></td>
                        <td className="max-w-48 truncate px-3 text-texte-3">{l.decided_by ?? "—"}</td>
                        <td className="nums px-3 text-texte-3">{details.version_id ? `id ${details.version_id}` : "—"}</td>
                        <td className="nums px-4 text-right text-texte-3">{duree(l.latency_ms)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {detail ? (
        <aside aria-label="Détail de la proposition" className="w-full rounded-panel border border-filet bg-surface min-[1180px]:sticky min-[1180px]:top-6 min-[1180px]:w-[420px] min-[1180px]:self-start">
          <div className="flex items-center justify-between gap-3 border-b border-filet px-4 py-3">
            <h2 className="text-base font-semibold">Proposition du {dateEtHeure(detail.created_at)}</h2>
            <Link href={lien({ action: null })} scroll={false} aria-label="Fermer le détail" className="inline-flex size-8 shrink-0 items-center justify-center rounded-ctl text-texte-3 hover:bg-fond hover:text-texte"><X aria-hidden size={16} /></Link>
          </div>
          <DetailAction detail={detail} />
          {detail.company_id ? (
            <p className="border-t border-filet px-4 py-3 text-sm">
              <Link href={`/comptes/${detail.company_id}`} className="font-semibold underline underline-offset-2">Voir le compte</Link>
            </p>
          ) : null}
        </aside>
      ) : null}
    </div>
  );
}

function DetailAction({ detail }: { detail: { details: unknown; tokens: number | null; latency_ms: number | null } }) {
  const d = (detail.details ?? {}) as Record<string, unknown>;
  const sortie = (d.sortie ?? null) as Record<string, unknown> | null;
  const email = (sortie?.email ?? sortie?.email_suivi ?? null) as { objet: string; corps: string; langue: string } | null;
  const verification = (d.verification ?? { erreurs: d.erreurs ?? [] }) as { erreurs?: string[]; ok?: boolean };
  return (
    <div className="space-y-3 px-4 py-4 text-sm">
      {sortie?.raison ? <p><span className="font-semibold">Raison : </span>{String(sortie.raison)}</p> : null}
      {sortie?.resume ? <p><span className="font-semibold">Résumé : </span>{String(sortie.resume)}</p> : null}
      {sortie?.message_kam ? <p className="rounded-ctl bg-fond px-3 py-2 text-texte-3">Message au KAM : {String(sortie.message_kam)}</p> : null}
      {email ? (
        <article className="rounded-ctl border border-filet">
          <header className="border-b border-filet px-3 py-2 text-xs text-texte-3">Objet : <span className="font-semibold text-texte">{email.objet}</span> ({email.langue})</header>
          <p className="whitespace-pre-wrap px-3 py-2">{email.corps}</p>
        </article>
      ) : null}
      <div>
        <p className="font-semibold">Vérification</p>
        {verification.erreurs?.length ? (
          <ul className="mt-1 list-disc pl-5 text-alerte">{verification.erreurs.map((e) => <li key={e}>{e}</li>)}</ul>
        ) : (
          <p className="text-texte-3">Tous les contrôles du code passent.</p>
        )}
      </div>
      <p className="text-xs text-texte-3">
        Latence <span className="nums">{duree(detail.latency_ms)}</span>
        {detail.tokens ? <>, <span className="nums">{detail.tokens.toLocaleString("fr-FR")}</span> jetons</> : null}. Version id <span className="nums">{String(d.version_id ?? "inconnue")}</span>.
      </p>
      <details>
        <summary className="cursor-pointer text-xs font-semibold text-texte-3">Sortie complète</summary>
        <pre className="mt-2 max-h-80 overflow-auto rounded-ctl bg-fond p-3 font-mono text-xs leading-relaxed">{JSON.stringify(d, null, 2)}</pre>
      </details>
    </div>
  );
}
