"use client";

import { useActionState, useState } from "react";
import { useRouter } from "next/navigation";
import type { Json } from "@/lib/database.types";
import type { ReponseEssai } from "@/lib/agents/n8n";
import { estSlugStudio } from "@/lib/agents/config";
import { Badge, classeBoutonPetit, classeBoutonSecondaire, classeChamp, classeLibelle } from "@/components/ui";
import { basculerCas, enregistrerCas, lancerCas, terminerTests, type RetourStudio } from "../actions";
import { Chronologie } from "./chronologie";

export type LigneCas = {
  cas_id: number;
  numero: number;
  situation: string;
  critique: boolean;
  actif: boolean;
  entree: Json;
  attendu: Json;
  dernier: { reussi: boolean | null; ecarts: string[]; sortie: Json | null; erreur: string | null; version: number | null; lance_le: string } | null;
};

type Props = {
  slug: string;
  phrase: string;
  lignes: LigneCas[];
  peutModifier: boolean;
  brouillon: { id: number; numero: number } | null;
  publiee: { id: number; numero: number } | null;
  resultatOk: boolean;
};

export function TableauTests({ slug, phrase, lignes, peutModifier, brouillon, publiee, resultatOk }: Props) {
  const router = useRouter();
  const [confirmer, setConfirmer] = useState<{ id: number; nom: string } | null>(null);
  const [progres, setProgres] = useState<{ fait: number; total: number } | null>(null);
  const [retour, setRetour] = useState<RetourStudio | null>(null);
  const [ajout, setAjout] = useState(false);
  const actifs = lignes.filter((l) => l.actif);

  const lancer = async (versionId: number) => {
    setConfirmer(null);
    setRetour(null);
    setProgres({ fait: 0, total: actifs.length });
    const file = [...actifs];
    let fait = 0;
    let erreur: string | null = null;
    const travailleur = async () => {
      while (file.length) {
        const l = file.shift()!;
        const r = await lancerCas(slug, versionId, l.cas_id);
        if (r.erreur) erreur = r.erreur;
        fait += 1;
        setProgres({ fait, total: actifs.length });
      }
    };
    await Promise.all([travailleur(), travailleur()]);
    const fin = await terminerTests(slug, versionId);
    setProgres(null);
    setRetour(erreur ? { ok: false, message: erreur, cle: Date.now() } : fin);
    router.refresh();
  };

  return (
    <div>
      <p className={`nums mb-4 text-lg font-semibold ${resultatOk ? "" : ""}`}>{phrase}</p>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        {brouillon ? (
          <button type="button" className={classeBoutonSecondaire} disabled={Boolean(progres)} onClick={() => setConfirmer({ id: brouillon.id, nom: `le brouillon de la version ${brouillon.numero}` })}>
            Lancer les tests sur le brouillon
          </button>
        ) : null}
        {publiee ? (
          <button type="button" className={classeBoutonSecondaire} disabled={Boolean(progres)} onClick={() => setConfirmer({ id: publiee.id, nom: `la version ${publiee.numero} publiée` })}>
            Lancer les tests sur la version publiée
          </button>
        ) : null}
        {peutModifier ? (
          <button type="button" className={classeBoutonPetit} onClick={() => setAjout((v) => !v)}>
            {ajout ? "Fermer" : "Ajouter un cas"}
          </button>
        ) : null}
        {progres ? <span className="nums text-sm text-cours" aria-live="polite">{progres.fait} sur {progres.total}</span> : null}
        {retour ? <span aria-live="polite" className={`text-sm font-semibold ${retour.ok ? "text-elan-texte" : "text-alerte"}`}>{retour.message}</span> : null}
      </div>

      {confirmer ? (
        <div role="alertdialog" aria-labelledby="confirmer-tests" className="mb-4 max-w-[520px] rounded-panel border border-filet bg-surface p-4">
          <p id="confirmer-tests" className="text-sm">
            Les {actifs.length} tests appellent Gemini {actifs.length} fois, deux cas à la fois, sur {confirmer.nom}.
          </p>
          <div className="mt-3 flex gap-2">
            <button type="button" className={classeBoutonSecondaire} onClick={() => lancer(confirmer.id)} autoFocus>Lancer</button>
            <button type="button" className={classeBoutonPetit} onClick={() => setConfirmer(null)}>Annuler</button>
          </div>
        </div>
      ) : null}

      {ajout && peutModifier ? (
        <div className="mb-4 rounded-panel border border-filet bg-surface p-4">
          <FormulaireCas slug={slug} cas={null} onFini={() => setAjout(false)} />
        </div>
      ) : null}

      <div className="rounded-panel border border-filet bg-surface">
        <div className="grid grid-cols-[48px_minmax(0,1fr)_96px_minmax(0,1fr)] border-b border-filet px-4 py-2 text-xs font-semibold text-texte-3">
          <span>Cas</span>
          <span>Situation</span>
          <span>Résultat</span>
          <span>Écarts</span>
        </div>
        <ul className="divide-y divide-filet">
          {lignes.map((l) => (
            <LigneTest key={l.cas_id} slug={slug} ligne={l} peutModifier={peutModifier} />
          ))}
        </ul>
      </div>
    </div>
  );
}

function LigneTest({ slug, ligne: l, peutModifier }: { slug: string; ligne: LigneCas; peutModifier: boolean }) {
  const [modifier, setModifier] = useState(false);
  const [retour, setRetour] = useState<RetourStudio | null>(null);
  const d = l.dernier;
  const resultat = !d ? <span className="text-texte-2">Jamais lancé</span> : d.reussi === true ? <Badge ton="elan">Réussi</Badge> : d.reussi === false ? <Badge ton="alerte">Échoué</Badge> : <Badge>Erreur</Badge>;
  const sortie = d?.sortie as unknown as ReponseEssai | null;
  return (
    <li className={l.actif ? "" : "opacity-60"}>
      <details>
        <summary className="grid cursor-pointer grid-cols-[48px_minmax(0,1fr)_96px_minmax(0,1fr)] items-start gap-y-1 px-4 py-3 text-sm hover:bg-fond">
          <span className="nums font-semibold">{l.numero}</span>
          <span>
            {l.situation}
            <span className="ml-2 inline-flex gap-1 align-middle">
              {l.critique ? <Badge ton="alerte">Critique</Badge> : null}
              {!l.actif ? <Badge>Désactivé</Badge> : null}
            </span>
          </span>
          <span>
            {resultat}
            {d?.version ? <span className="mt-0.5 block text-xs text-texte-2">version {d.version}</span> : null}
          </span>
          <span className="text-texte-3">{d ? (d.erreur ? d.erreur : d.ecarts.length ? d.ecarts.join(" ; ") : "Aucun") : ""}</span>
        </summary>
        <div className="grid gap-4 border-t border-filet bg-fond/50 px-4 py-4 lg:grid-cols-2">
          <div>
            <p className={classeLibelle}>Entrée</p>
            <pre className="max-h-64 overflow-auto rounded-ctl border border-filet bg-surface p-2 font-mono text-xs">{JSON.stringify(l.entree, null, 2)}</pre>
            <p className={`${classeLibelle} mt-3`}>Attendu</p>
            <pre className="max-h-40 overflow-auto rounded-ctl border border-filet bg-surface p-2 font-mono text-xs">{JSON.stringify(l.attendu, null, 2)}</pre>
            {peutModifier ? (
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" className={classeBoutonPetit} onClick={() => setModifier((v) => !v)}>{modifier ? "Fermer" : "Modifier le cas"}</button>
                <button
                  type="button"
                  className={classeBoutonPetit}
                  onClick={async () => setRetour(await basculerCas(slug, l.cas_id, !l.actif))}
                >
                  {l.actif ? "Désactiver le cas" : "Réactiver le cas"}
                </button>
                {retour ? <span className={`text-xs font-semibold ${retour.ok ? "text-elan-texte" : "text-alerte"}`}>{retour.message}</span> : null}
              </div>
            ) : null}
            {modifier ? <div className="mt-3"><FormulaireCas slug={slug} cas={l} onFini={() => setModifier(false)} /></div> : null}
          </div>
          <div>
            <p className={classeLibelle}>Sortie obtenue au dernier passage</p>
            {sortie && Array.isArray(sortie.etapes) && estSlugStudio(slug) ? (
              <div className="rounded-ctl border border-filet bg-surface p-3"><Chronologie slug={slug} reponse={sortie} /></div>
            ) : (
              <p className="text-sm text-texte-2">Aucune sortie enregistrée.</p>
            )}
          </div>
        </div>
      </details>
    </li>
  );
}

/** Créer ou modifier un cas : l'entrée et l'attendu en JSON, validés pendant la saisie. */
function FormulaireCas({ slug, cas, onFini }: { slug: string; cas: LigneCas | null; onFini: () => void }) {
  const [entree, setEntree] = useState(cas ? JSON.stringify(cas.entree, null, 2) : "{\n  \n}");
  const [attendu, setAttendu] = useState(cas ? JSON.stringify(cas.attendu, null, 2) : "{\n  \n}");
  const valide = (t: string) => {
    try {
      JSON.parse(t);
      return true;
    } catch {
      return false;
    }
  };
  const [etat, action, enCours] = useActionState(async (prev: RetourStudio | null, fd: FormData) => {
    const r = await enregistrerCas(slug, cas?.cas_id ?? null, prev, fd);
    if (r.ok) onFini();
    return r;
  }, null);
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="actif" value={cas && !cas.actif ? "off" : "on"} />
      <div>
        <label htmlFor={`situation-${cas?.cas_id ?? "nouveau"}`} className={classeLibelle}>Situation</label>
        <input id={`situation-${cas?.cas_id ?? "nouveau"}`} name="situation" defaultValue={cas?.situation ?? ""} className={classeChamp} required />
      </div>
      {[
        ["entree", "Entrée (JSON)", entree, setEntree],
        ["attendu", "Attendu (JSON)", attendu, setAttendu],
      ].map(([nom, libelle, valeur, set]) => {
        const ok = valide(valeur as string);
        return (
          <div key={nom as string}>
            <label htmlFor={`${nom}-${cas?.cas_id ?? "nouveau"}`} className={classeLibelle}>{libelle as string}</label>
            <textarea
              id={`${nom}-${cas?.cas_id ?? "nouveau"}`}
              name={nom as string}
              value={valeur as string}
              onChange={(e) => (set as (v: string) => void)(e.target.value)}
              rows={8}
              spellCheck={false}
              aria-invalid={!ok}
              className={`w-full rounded-ctl border bg-surface px-3 py-2 font-mono text-xs ${ok ? "border-filet" : "border-alerte"}`}
            />
            {!ok ? <p className="text-xs font-semibold text-alerte">JSON invalide.</p> : null}
          </div>
        );
      })}
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="critique" defaultChecked={cas?.critique ?? false} className="accent-[var(--color-texte)]" />
        Cas critique : un échec bloque la publication
      </label>
      <div className="flex items-center gap-3">
        <button type="submit" className={classeBoutonSecondaire} disabled={enCours || !valide(entree) || !valide(attendu)}>
          {enCours ? "Enregistrement…" : cas ? "Enregistrer le cas" : "Ajouter le cas"}
        </button>
        {etat ? <span aria-live="polite" className={`text-sm font-semibold ${etat.ok ? "text-elan-texte" : "text-alerte"}`}>{etat.message}</span> : null}
      </div>
    </form>
  );
}
