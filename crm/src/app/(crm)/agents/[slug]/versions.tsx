import type { ConfigAgent } from "@/lib/agents/config";
import { LIBELLES_DECLENCHEURS } from "@/lib/agents/config";
import { diffCompact, diffLignes, reglagesQuiChangent } from "@/lib/agents/diff";
import { lireResultat, type Version } from "@/lib/agents/donnees";
import { Badge, classeBoutonPetit, classeChamp, classeLibelle } from "@/components/ui";
import { dateEtHeure, STATUTS_VERSION } from "@/lib/agents/format";
import { BoutonRepartir } from "./bouton-repartir";

type Sp = Record<string, string | string[] | undefined>;

const LIBELLES: Record<string, string> = {
  modele: "Modèle",
  temperature: "Température",
  "garde_fous.delai_relance_jours": "Délai de relance (jours)",
  "garde_fous.mots_max_email": "Longueur de l'email (mots)",
  "garde_fous.mots_interdits_ajoutes": "Mots interdits ajoutés",
  "garde_fous.jours_max_prochaine_action": "Prochaine action au plus tard (jours)",
  "garde_fous.seuil_deals_dormants_jours": "Seuil des deals dormants (jours)",
  "outils.gmail.mode": "Mode de Gmail",
  ...Object.fromEntries(Object.entries(LIBELLES_DECLENCHEURS).flatMap(([k, v]) => [[`declencheurs.${k}.actif`, v], [`declencheurs.${k}.heure`, `${v} : heure`], [`declencheurs.${k}.jour`, `${v} : jour`]])),
};

/** Onglet « Versions » : la liste, et la différence entre deux versions (prompt et connaissances ligne à ligne, réglages en phrases). */
export function OngletVersions({ slug, versions, peutModifier, sp }: { slug: string; versions: Version[]; peutModifier: boolean; sp: Sp }) {
  const a = Number(typeof sp.a === "string" ? sp.a : NaN);
  const b = Number(typeof sp.b === "string" ? sp.b : NaN);
  const va = versions.find((v) => v.numero === a) ?? versions[1] ?? null;
  const vb = versions.find((v) => v.numero === b) ?? versions[0] ?? null;

  return (
    <div className="space-y-6">
      <div className="rounded-panel border border-filet bg-surface">
        <table className="w-full text-sm">
          <caption className="sr-only">Les versions de la configuration</caption>
          <thead>
            <tr className="border-b border-filet text-left text-xs text-texte-3">
              <th scope="col" className="px-4 py-2 font-semibold">Version</th>
              <th scope="col" className="px-3 py-2 font-semibold">Statut</th>
              <th scope="col" className="px-3 py-2 font-semibold">Ce qui change</th>
              <th scope="col" className="px-3 py-2 font-semibold">Créée</th>
              <th scope="col" className="px-3 py-2 font-semibold">Publiée</th>
              <th scope="col" className="px-3 py-2 font-semibold">Tests</th>
              <th scope="col" className="px-4 py-2"><span className="sr-only">Action</span></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-filet">
            {versions.map((v) => {
              const s = STATUTS_VERSION[v.statut] ?? { libelle: v.statut, ton: "neutre" as const };
              const r = lireResultat(v.resultat_tests);
              return (
                <tr key={v.version_id} className="h-12 align-middle">
                  <td className="nums px-4 font-semibold">{v.numero}</td>
                  <td className="px-3"><Badge ton={s.ton}>{s.libelle}</Badge></td>
                  <td className="px-3 text-texte-3">{v.note ?? "—"}</td>
                  <td className="nums px-3 text-texte-3">{dateEtHeure(v.cree_le)}<span className="block text-xs">{v.cree_par ?? ""}</span></td>
                  <td className="nums px-3 text-texte-3">{v.publiee_le ? <>{dateEtHeure(v.publiee_le)}<span className="block text-xs">{v.publiee_par}</span></> : "—"}</td>
                  <td className="nums px-3">{r ? <span className={r.reussis >= 9 && r.critiques_ok ? "text-elan-texte" : "text-alerte"}>{r.reussis} sur {r.total}</span> : <span className="text-texte-2">—</span>}</td>
                  <td className="px-4 text-right">{peutModifier && v.statut !== "brouillon" ? <BoutonRepartir slug={slug} versionId={v.version_id} numero={v.numero} /> : null}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {versions.length >= 2 ? (
        <section aria-labelledby="titre-diff" className="rounded-panel border border-filet bg-surface">
          <form method="get" className="flex flex-wrap items-end gap-3 border-b border-filet px-4 py-3">
            <h2 id="titre-diff" className="mr-auto text-base font-semibold">Comparer deux versions</h2>
            <input type="hidden" name="onglet" value="versions" />
            <div>
              <label htmlFor="diff-a" className={classeLibelle}>Avant</label>
              <select id="diff-a" name="a" defaultValue={va?.numero} className={`${classeChamp} w-36`}>
                {versions.map((v) => <option key={v.version_id} value={v.numero}>Version {v.numero}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="diff-b" className={classeLibelle}>Après</label>
              <select id="diff-b" name="b" defaultValue={vb?.numero} className={`${classeChamp} w-36`}>
                {versions.map((v) => <option key={v.version_id} value={v.numero}>Version {v.numero}</option>)}
              </select>
            </div>
            <button type="submit" className={classeBoutonPetit}>Comparer</button>
          </form>
          {va && vb ? <Difference avant={va} apres={vb} /> : null}
        </section>
      ) : (
        <p className="text-sm text-texte-2">Une seule version pour l&apos;instant : la comparaison apparaîtra avec la version 2.</p>
      )}
    </div>
  );
}

function Difference({ avant, apres }: { avant: Version; apres: Version }) {
  const ca = avant.config as unknown as ConfigAgent;
  const cb = apres.config as unknown as ConfigAgent;
  const reglages = reglagesQuiChangent(ca as unknown as Record<string, unknown>, cb as unknown as Record<string, unknown>, LIBELLES);
  const blocs: { titre: string; a: string; b: string }[] = [
    { titre: "Instructions (prompt système)", a: ca.prompt_systeme ?? "", b: cb.prompt_systeme ?? "" },
    ...(cb.connaissances ?? []).map((k) => ({ titre: `Connaissance : ${k.titre}`, a: ca.connaissances?.find((x) => x.cle === k.cle)?.texte ?? "", b: k.texte })),
  ];
  return (
    <div className="space-y-5 px-4 py-4">
      <p className="text-sm text-texte-3">De la version {avant.numero} à la version {apres.numero}.</p>
      <div>
        <h3 className="text-sm font-semibold">Réglages qui changent</h3>
        {reglages.length ? (
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">{reglages.map((r) => <li key={r}>{r}</li>)}</ul>
        ) : (
          <p className="mt-1 text-sm text-texte-2">Aucun réglage ne change.</p>
        )}
      </div>
      {blocs.map((bloc) => {
        if (bloc.a === bloc.b) return (
          <div key={bloc.titre}><h3 className="text-sm font-semibold">{bloc.titre}</h3><p className="mt-1 text-sm text-texte-2">Identique.</p></div>
        );
        const lignes = diffCompact(diffLignes(bloc.a, bloc.b));
        return (
          <div key={bloc.titre}>
            <h3 className="text-sm font-semibold">{bloc.titre}</h3>
            <div className="mt-2 overflow-x-auto rounded-ctl border border-filet font-mono text-xs leading-5" role="table" aria-label={`Différence : ${bloc.titre}`}>
              {lignes.map((l, i) =>
                l.type === "saut" ? (
                  <div key={i} role="row" className="bg-fond px-3 text-texte-2">… {l.nombre} ligne{l.nombre > 1 ? "s" : ""} identique{l.nombre > 1 ? "s" : ""}</div>
                ) : (
                  <div
                    key={i}
                    role="row"
                    className={`flex whitespace-pre ${l.type === "ajout" ? "bg-elan-clair text-elan-texte" : l.type === "retrait" ? "bg-alerte-clair text-alerte" : ""}`}
                  >
                    <span aria-hidden className="w-10 shrink-0 select-none px-2 text-right text-texte-2">{l.numeroA ?? ""}</span>
                    <span aria-hidden className="w-10 shrink-0 select-none px-2 text-right text-texte-2">{l.numeroB ?? ""}</span>
                    <span className="w-5 shrink-0 select-none text-center font-semibold">{l.type === "ajout" ? "+" : l.type === "retrait" ? "−" : " "}</span>
                    <span className="sr-only">{l.type === "ajout" ? "Ajouté : " : l.type === "retrait" ? "Retiré : " : ""}</span>
                    <span className="pr-3">{l.texte || " "}</span>
                  </div>
                ),
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
