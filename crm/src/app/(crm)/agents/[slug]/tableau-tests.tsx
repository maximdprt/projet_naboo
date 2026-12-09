"use client";

import { useActionState, useState } from "react";
import { ChevronRight } from "lucide-react";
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

export function TableauTests({ slug, phrase, lignes, peutModifier, brouillon, publiee }: Props) {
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
      <p className="mb-4 max-w-[72ch] text-base font-semibold">
        {phrase}
      </p>

      <div className="mb-6 flex flex-wrap items-center gap-3">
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
          <button type="button" className={classeBoutonSecondaire} onClick={() => setAjout((v) => !v)} aria-expanded={ajout}>
            {ajout ? "Fermer le formulaire" : "Ajouter un cas"}
          </button>
        ) : null}
        {progres ? (
          <span className="text-sm text-cours" aria-live="polite">
            Tests en cours : <span className="nums">{progres.fait}</span> sur <span className="nums">{progres.total}</span>
          </span>
        ) : null}
        {retour ? <span aria-live="polite" className={`text-sm font-semibold ${retour.ok ? "text-elan-texte" : "text-alerte"}`}>{retour.message}</span> : null}
      </div>

      {confirmer ? (
        <div role="alertdialog" aria-labelledby="confirmer-tests" className="mb-6 max-w-[520px] rounded-panel border border-texte-2 bg-surface p-4">
          <p id="confirmer-tests" className="text-sm">
            Les {actifs.length} tests appellent Gemini {actifs.length} fois, deux cas à la fois, sur {confirmer.nom}.
          </p>
          <div className="mt-4 flex gap-2">
            <button type="button" className={classeBoutonSecondaire} onClick={() => lancer(confirmer.id)} autoFocus>Lancer</button>
            <button type="button" className={classeBoutonSecondaire} onClick={() => setConfirmer(null)}>Annuler</button>
          </div>
        </div>
      ) : null}

      {ajout && peutModifier ? (
        <div className="mb-6 max-w-[720px] rounded-panel border border-filet bg-surface p-5">
          <h2 className="mb-4 text-base font-semibold">Nouveau cas de test</h2>
          <FormulaireCas slug={slug} cas={null} onFini={() => setAjout(false)} />
        </div>
      ) : null}

      <div className="rounded-panel border border-filet bg-surface">
        <div className={`${COLONNES} border-b border-filet px-4 py-2.5 text-xs font-semibold text-texte-3`}>
          <span>Cas</span>
          <span>Situation</span>
          <span>Résultat</span>
          <span>Écarts</span>
          <span />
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

/** Colonnes du tableau des cas : numéro, situation, résultat, écarts, flèche d'ouverture. */
const COLONNES = "grid grid-cols-[40px_minmax(0,1.4fr)_112px_minmax(0,1fr)_16px] gap-x-4";

function LigneTest({ slug, ligne: l, peutModifier }: { slug: string; ligne: LigneCas; peutModifier: boolean }) {
  const [modifier, setModifier] = useState(false);
  const [retour, setRetour] = useState<RetourStudio | null>(null);
  const d = l.dernier;
  // Lime pour un test réussi ; rouge pour un échec sur un cas critique ou une erreur ; un échec simple reste neutre.
  const resultat = !d ? (
    <span className="text-texte-2">Jamais lancé</span>
  ) : d.reussi === true ? (
    <Badge ton="elan">Réussi</Badge>
  ) : d.reussi === false ? (
    <Badge ton={l.critique ? "alerte" : "neutre"}>Échoué</Badge>
  ) : (
    <Badge ton="alerte">Erreur</Badge>
  );
  const sortie = d?.sortie as unknown as ReponseEssai | null;
  return (
    <li className={l.actif ? "" : "text-texte-3"}>
      <details className="group">
        <summary className={`${COLONNES} cursor-pointer list-none items-start px-4 py-3 text-sm leading-6 hover:bg-fond [&::-webkit-details-marker]:hidden`}>
          <span className="nums font-semibold">{l.numero}</span>
          <span>
            {l.situation}
            {l.critique || !l.actif ? (
              <span className="ml-2 inline-flex gap-1 align-[1px]">
                {l.critique ? (
                  <span className="inline-flex h-5 items-center rounded-ctl border border-texte-3 px-1.5 text-xs font-semibold leading-none text-texte-3">Critique</span>
                ) : null}
                {!l.actif ? <span className="inline-flex h-5 items-center rounded-ctl bg-fond px-1.5 text-xs font-semibold leading-none text-texte-3">Désactivé</span> : null}
              </span>
            ) : null}
          </span>
          <span>
            {resultat}
            {d?.version ? <span className="block text-xs leading-5 text-texte-2">version <span className="nums">{d.version}</span></span> : null}
          </span>
          <span className={d?.erreur || (d?.reussi === false && l.critique) ? "text-alerte" : "text-texte-3"}>
            {d ? (d.erreur ? d.erreur : d.ecarts.length ? d.ecarts.join(" ; ") : "Aucun") : null}
          </span>
          <ChevronRight aria-hidden size={16} className="mt-1 text-texte-2 transition-transform duration-150 ease-out group-open:rotate-90 motion-reduce:transition-none" />
        </summary>
        <div className="grid gap-6 border-t border-filet bg-fond px-4 py-5 lg:grid-cols-2">
          <div>
            <p className={classeLibelle}>Entrée</p>
            <pre className="max-h-64 overflow-auto rounded-ctl border border-filet bg-surface p-3 font-mono text-xs leading-relaxed">{JSON.stringify(l.entree, null, 2)}</pre>
            <p className={`${classeLibelle} mt-4`}>Attendu</p>
            <pre className="max-h-40 overflow-auto rounded-ctl border border-filet bg-surface p-3 font-mono text-xs leading-relaxed">{JSON.stringify(l.attendu, null, 2)}</pre>
            {peutModifier ? (
              <div className="mt-4 flex flex-wrap items-center gap-2">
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
            {modifier ? <div className="mt-4 rounded-panel border border-filet bg-surface p-4"><FormulaireCas slug={slug} cas={l} onFini={() => setModifier(false)} /></div> : null}
          </div>
          <div>
            <p className={classeLibelle}>Sortie obtenue au dernier passage</p>
            {sortie && Array.isArray(sortie.etapes) && estSlugStudio(slug) ? (
              <div className="rounded-panel border border-filet bg-surface p-4"><Chronologie slug={slug} reponse={sortie} /></div>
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
    <form action={action} className="space-y-4">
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
              className={`block w-full rounded-ctl border bg-surface px-3 py-2 font-mono text-xs leading-relaxed ${ok ? "border-filet hover:border-texte-2" : "border-alerte"}`}
            />
            {!ok ? <p className="mt-1 text-xs font-semibold text-alerte">JSON invalide : vérifie les guillemets et les virgules.</p> : null}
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
