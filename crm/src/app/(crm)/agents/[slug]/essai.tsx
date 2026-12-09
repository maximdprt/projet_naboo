"use client";

import { useState, useTransition } from "react";
import type { ConfigAgent, SlugStudio } from "@/lib/agents/config";
import { aujourdhui } from "@/lib/naboo";
import { classeBoutonSecondaire, classeChamp, classeLibelle } from "@/components/ui";
import { essayer, type RetourEssai } from "../actions";
import { Chronologie } from "./chronologie";

export type CasEssai = { cas_id: number; numero: number; situation: string; entree: Record<string, unknown>; critique: boolean; actif: boolean };

type Props = {
  slug: SlugStudio;
  config: ConfigAgent;
  versionId: number | null;
  configPubliee: ConfigAgent | null;
  versionPublieeId: number | null;
  cas: CasEssai[];
  groupes: { id: number; nom: string }[];
  comptes: string[];
  erreursConfig: string[];
};

/** Panneau « Essayer » : envoie l'état de l'éditeur (même non enregistré) au webhook de test de n8n. */
export function PanneauEssai({ slug, config, versionId, configPubliee, versionPublieeId, cas, groupes, comptes, erreursConfig }: Props) {
  const [source, setSource] = useState<"cas" | "crm">("cas");
  const [casId, setCasId] = useState<number>(cas[0]?.cas_id ?? 0);
  const [groupeId, setGroupeId] = useState<number>(groupes[0]?.id ?? 0);
  const [date, setDate] = useState<string>(String(cas[0]?.entree.maintenant ?? cas[0]?.entree.aujourdhui ?? aujourdhui()));
  const [notes, setNotes] = useState("");
  const [compte, setCompte] = useState("");
  const [comparer, setComparer] = useState(false);
  const [resultats, setResultats] = useState<{ brouillon: RetourEssai | null; publiee: RetourEssai | null } | null>(null);
  const [enCours, demarrer] = useTransition();

  const casChoisi = cas.find((c) => c.cas_id === casId);
  const entree = (): Record<string, unknown> => {
    if (source === "cas" && casChoisi) {
      const e = { ...casChoisi.entree, cas: casChoisi.numero };
      return slug === "activation-des-contrats" ? { ...e, maintenant: date } : { ...e, aujourdhui: date };
    }
    return slug === "activation-des-contrats" ? { groupe_id: groupeId, maintenant: date } : { notes, compte, aujourdhui: date };
  };

  const lancer = () =>
    demarrer(async () => {
      setResultats(null);
      const e = entree();
      const [brouillon, publiee] = await Promise.all([
        essayer(slug, config, e, versionId),
        comparer && configPubliee ? essayer(slug, configPubliee, e, versionPublieeId) : Promise.resolve(null),
      ]);
      setResultats({ brouillon, publiee });
    });

  const pret = erreursConfig.length === 0 && (source === "cas" ? Boolean(casChoisi) : slug === "activation-des-contrats" ? groupes.length > 0 : notes.trim().length > 0 && compte.trim().length > 0);

  return (
    <section aria-labelledby="titre-essai" className="rounded-panel border border-filet bg-surface">
      <div className="border-b border-filet px-5 py-4">
        <h2 id="titre-essai" className="text-lg font-semibold">Essayer</h2>
        <p className="mt-1 text-sm text-texte-3">Essai : rien n&apos;est envoyé, rien n&apos;est écrit dans le CRM.</p>
      </div>
      <div className="space-y-5 px-5 py-5">
        <fieldset>
          <legend className={classeLibelle}>Source</legend>
          <div className="flex flex-wrap gap-4 text-sm">
            <label className="flex items-center gap-2">
              <input type="radio" name="source" checked={source === "cas"} onChange={() => setSource("cas")} className="accent-[var(--color-texte)]" />
              Un cas de test
            </label>
            <label className="flex items-center gap-2">
              <input type="radio" name="source" checked={source === "crm"} onChange={() => setSource("crm")} className="accent-[var(--color-texte)]" />
              {slug === "activation-des-contrats" ? "Un groupe du CRM" : "Des notes de rendez-vous"}
            </label>
          </div>
        </fieldset>

        {source === "cas" ? (
          <div>
            <label htmlFor="essai-cas" className={classeLibelle}>Cas</label>
            <select id="essai-cas" className={classeChamp} value={casId} onChange={(e) => setCasId(Number(e.target.value))}>
              {cas.map((c) => (
                <option key={c.cas_id} value={c.cas_id}>
                  {c.numero}. {c.situation}{c.critique ? " (critique)" : ""}
                </option>
              ))}
            </select>
          </div>
        ) : slug === "activation-des-contrats" ? (
          <div>
            <label htmlFor="essai-groupe" className={classeLibelle}>Groupe sous contrat</label>
            <select id="essai-groupe" className={classeChamp} value={groupeId} onChange={(e) => setGroupeId(Number(e.target.value))} disabled={groupes.length === 0}>
              {groupes.map((g) => <option key={g.id} value={g.id}>{g.nom}</option>)}
            </select>
            {groupes.length < 3 ? (
              <p className="mt-1 text-xs text-texte-3">
                {groupes.length === 0 ? "Aucun groupe n'a de contrat gagné dans le CRM." : `Le CRM n'a que ${groupes.length} groupe${groupes.length > 1 ? "s" : ""} avec un contrat gagné : les cas de test couvrent les autres situations.`}
              </p>
            ) : null}
          </div>
        ) : (
          <>
            <div>
              <label htmlFor="essai-notes" className={classeLibelle}>Notes du rendez-vous</label>
              <textarea id="essai-notes" rows={5} value={notes} onChange={(e) => setNotes(e.target.value)} className="block w-full rounded-ctl border border-filet bg-surface px-3 py-2 text-sm leading-relaxed hover:border-texte-2"
                placeholder="Call Danone, Claire OK pour séminaire 80 pers. à Lyon en mars, veut une propal avant vendredi" />
            </div>
            <div>
              <label htmlFor="essai-compte" className={classeLibelle}>Compte</label>
              <input id="essai-compte" list="essai-comptes" value={compte} onChange={(e) => setCompte(e.target.value)} className={classeChamp} placeholder="Nom du compte" autoComplete="off" />
              <datalist id="essai-comptes">{comptes.map((c) => <option key={c} value={c} />)}</datalist>
            </div>
          </>
        )}

        <div className="flex flex-wrap items-end gap-4">
          <div>
            <label htmlFor="essai-date" className={classeLibelle}>Date du jour simulée</label>
            <input id="essai-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} className={`${classeChamp} nums max-w-44`} />
          </div>
          {configPubliee ? (
            <label className="flex h-9 items-center gap-2 text-sm">
              <input type="checkbox" checked={comparer} onChange={(e) => setComparer(e.target.checked)} className="accent-[var(--color-texte)]" />
              Comparer avec la version publiée
            </label>
          ) : null}
        </div>

        <div className="space-y-2">
          <button type="button" className={classeBoutonSecondaire} onClick={lancer} disabled={!pret || enCours} aria-busy={enCours}>
            {enCours ? <span className="text-cours">Essai en cours…</span> : "Essayer avec le brouillon"}
          </button>
          {erreursConfig.length ? <p className="text-xs font-semibold text-alerte">Corrige l&apos;éditeur avant d&apos;essayer : {erreursConfig[0]}</p> : null}
        </div>
      </div>

      <div aria-live="polite" className="border-t border-filet px-5 py-5 empty:hidden">
        {enCours ? (
          <div className="space-y-3">
            <p className="text-sm text-cours">n8n calcule, appelle Gemini et vérifie la réponse (jusqu&apos;à 60 secondes).</p>
            <ol aria-hidden className="space-y-3">
              {[44, 36, 52, 40].map((l, i) => (
                <li key={i} className="flex items-center gap-3">
                  <span className="size-4 shrink-0 rounded-full border border-filet" />
                  <span className="h-3 rounded-ctl bg-filet/60" style={{ width: `${l}%` }} />
                </li>
              ))}
            </ol>
          </div>
        ) : null}
        {resultats ? (
          <div className={resultats.publiee ? "grid gap-6 2xl:grid-cols-2" : ""}>
            <Resultat slug={slug} r={resultats.brouillon} titre={resultats.publiee ? "Brouillon" : undefined} />
            {resultats.publiee ? <Resultat slug={slug} r={resultats.publiee} titre="Version publiée" /> : null}
          </div>
        ) : null}
      </div>
    </section>
  );
}

function Resultat({ slug, r, titre }: { slug: SlugStudio; r: RetourEssai | null; titre?: string }) {
  if (!r) return null;
  if (!r.ok) {
    return (
      <p role="alert" className="rounded-ctl bg-alerte-clair px-3 py-2 text-sm text-alerte">
        <span className="font-semibold">{titre ? `${titre} : essai impossible.` : "Essai impossible."}</span> {r.erreur}
      </p>
    );
  }
  return <Chronologie slug={slug} reponse={r.reponse} titre={titre} />;
}
