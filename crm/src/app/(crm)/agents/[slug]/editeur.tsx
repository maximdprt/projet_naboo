"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, CircleAlert, XCircle } from "lucide-react";
import {
  BORNES,
  DEFINITIONS_ACTIONS,
  DEFINITIONS_ETAPES,
  estimationJetons,
  JOURS_SEMAINE,
  LIBELLES_DECLENCHEURS,
  MOTS_INTERDITS_BASE,
  nombreDeChangements,
  nombreDeMots,
  OUTILS,
  POURQUOI_SECTION,
  PROMPT_MAX_CARACTERES,
  SECTIONS_OBLIGATOIRES,
  SECTIONS_PROMPT,
  sectionsDuPrompt,
  validerConfig,
  VERROUS,
  type ConfigActivation,
  type ConfigAgent,
  type ConfigCompteRendu,
  type SlugStudio,
} from "@/lib/agents/config";
import type { ResultatTests } from "@/lib/agents/donnees";
import { classeBouton, classeBoutonPetit, classeBoutonSecondaire, classeChamp } from "@/components/ui";
import { enregistrerBrouillon, lancerCas, publier, terminerTests, type RetourStudio } from "../actions";
import { Cadenas, ChampNombre, Interrupteur, Section } from "./champs";
import { PanneauEssai, type CasEssai } from "./essai";

export type VersionEditeur = { version_id: number; numero: number; statut: string; note: string | null; config: ConfigAgent; resultat: ResultatTests | null };

const copie = <T,>(v: T): T => JSON.parse(JSON.stringify(v));

/** La version que l'éditeur affiche : le brouillon s'il existe, sinon la version publiée, sinon la plus récente. */
export function versionAffichee(versions: VersionEditeur[], publieeId: number | null) {
  return versions.find((v) => v.statut === "brouillon") ?? versions.find((v) => v.version_id === publieeId) ?? versions[0] ?? null;
}

type Props = {
  slug: SlugStudio;
  agentNom: string;
  peutModifier: boolean;
  versions: VersionEditeur[];
  publieeId: number | null;
  email: string | null;
  modeles: { modele: string; description: string | null }[];
  cas: CasEssai[];
  groupes: { id: number; nom: string }[];
  comptes: string[];
  schema: unknown;
  exemple: { titre: string; donnees: unknown; message: string } | null;
};

export function Editeur(props: Props) {
  const base = versionAffichee(props.versions, props.publieeId);
  // Remonte l'éditeur quand la version affichée change en base (après un enregistrement ou une publication).
  const cle = base ? `${base.version_id}-${base.statut}-${JSON.stringify(base.config).length}-${base.note}` : "vide";
  if (!base) return <p className="text-sm text-texte-2">Aucune version : la migration de seed crée la version 1.</p>;
  return <EditeurVersion key={cle} {...props} base={base} />;
}

function EditeurVersion({ slug, peutModifier, versions, publieeId, modeles, cas, groupes, comptes, schema, exemple, base }: Props & { base: VersionEditeur }) {
  const router = useRouter();
  const [config, setConfig] = useState<ConfigAgent>(() => copie(base.config));
  const [note, setNote] = useState("");
  const [retour, setRetour] = useState<RetourStudio | null>(null);
  const [enCours, demarrer] = useTransition();
  const [tests, setTests] = useState<{ fait: number; total: number } | null>(null);
  const publiee = versions.find((v) => v.version_id === publieeId) ?? null;
  const brouillonNumero = base.statut === "brouillon" ? base.numero : Math.max(...versions.map((v) => v.numero)) + 1;

  const changements = useMemo(() => nombreDeChangements(base.config, config), [base.config, config]);
  const erreurs = useMemo(() => validerConfig(slug, config, modeles.map((m) => m.modele)), [slug, config, modeles]);
  const lecture = !peutModifier;

  useEffect(() => {
    if (changements === 0) return;
    const avant = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    window.addEventListener("beforeunload", avant);
    return () => window.removeEventListener("beforeunload", avant);
  }, [changements]);

  const maj = (f: (c: ConfigAgent) => void) =>
    setConfig((c) => {
      const n = copie(c);
      f(n);
      return n;
    });

  const enregistrer = () =>
    demarrer(async () => {
      const r = await enregistrerBrouillon(slug, config, note);
      setRetour(r);
      if (r.ok) router.refresh();
    });

  const lancerTests = async () => {
    if (base.statut !== "brouillon") return;
    const actifs = cas.filter((c) => c.actif);
    setTests({ fait: 0, total: actifs.length });
    setRetour(null);
    let fait = 0;
    let erreurN8n: string | null = null;
    const file = [...actifs];
    const travailleur = async () => {
      while (file.length) {
        const c = file.shift()!;
        const r = await lancerCas(slug, base.version_id, c.cas_id);
        if (r.erreur) erreurN8n = r.erreur;
        fait += 1;
        setTests({ fait, total: actifs.length });
      }
    };
    await Promise.all([travailleur(), travailleur()]);   // deux cas à la fois au plus
    const fin = await terminerTests(slug, base.version_id);
    setTests(null);
    setRetour(erreurN8n ? { ok: false, message: erreurN8n, cle: Date.now() } : fin);
    router.refresh();
  };

  const publierVersion = () =>
    demarrer(async () => {
      const r = await publier(slug, base.version_id);
      setRetour(r);
      if (r.ok) router.refresh();
    });

  const r = base.resultat;
  const raisonPublier =
    base.statut !== "brouillon"
      ? "Modifie un réglage pour créer un brouillon"
      : changements > 0
        ? "Enregistre le brouillon d'abord"
        : !r
          ? "Lance les tests d'abord"
          : r.reussis < 9
            ? `${r.reussis} sur ${r.total} : il en faut 9`
            : !r.critiques_ok
              ? "Un cas critique a échoué"
              : null;
  const barreVisible = !lecture && (changements > 0 || base.statut === "brouillon");

  const sommaire = [
    ["modele", "Modèle"],
    ["instructions", "Instructions"],
    [slug === "activation-des-contrats" ? "actions" : "etapes", slug === "activation-des-contrats" ? "Actions possibles" : "Étapes du pipeline"],
    ["connaissances", "Connaissances"],
    ["outils", "Outils"],
    ["garde-fous", "Garde-fous"],
    ["declencheurs", "Déclencheurs"],
  ];

  return (
    <div className="grid gap-6 min-[1180px]:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <div className="min-w-0">
        <div className="rounded-panel border border-filet bg-surface px-5 py-5">
          <p className="text-sm text-texte-3">
            {base.statut === "brouillon" ? `Brouillon de la version ${base.numero}` : `Version ${base.numero} ${base.statut}`}
            {base.note ? ` : ${base.note}` : ""}
          </p>
          <nav aria-label="Sommaire de l'éditeur" className="mt-3 flex flex-wrap gap-x-4 gap-y-1 border-b border-filet pb-4 text-sm">
            {sommaire.map(([id, libelle]) => (
              <a key={id} href={`#${id}`} className="text-texte-3 underline-offset-2 hover:text-texte hover:underline">{libelle}</a>
            ))}
          </nav>

          <div className="pt-6">
            <Section id="modele" titre="Modèle" aide="Le modèle et sa température. Le modèle entre dans l'URL de l'appel n8n.">
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="modele" className="mb-1 block text-xs font-semibold text-texte-3">Modèle</label>
                  <select id="modele" className={classeChamp} value={config.modele} disabled={lecture} onChange={(e) => maj((c) => void (c.modele = e.target.value))}>
                    {modeles.map((m) => <option key={m.modele} value={m.modele}>{m.modele}</option>)}
                    {!modeles.some((m) => m.modele === config.modele) ? <option value={config.modele}>{config.modele} (non autorisé)</option> : null}
                  </select>
                  <p className="mt-1 text-xs text-texte-2">{modeles.find((m) => m.modele === config.modele)?.description ?? "L'équipe ajoute les modèles dans Supabase (table modeles_autorises)."}</p>
                </div>
                <div>
                  <label htmlFor="temperature" className="mb-1 flex justify-between text-xs font-semibold text-texte-3">
                    Température <span className="nums text-texte">{String(config.temperature).replace(".", ",")}</span>
                  </label>
                  <input
                    id="temperature"
                    type="range"
                    min={BORNES.temperature.min}
                    max={BORNES.temperature.max}
                    step={BORNES.temperature.pas}
                    value={config.temperature}
                    disabled={lecture}
                    aria-describedby="temperature-aide"
                    onChange={(e) => maj((c) => void (c.temperature = Math.round(Number(e.target.value) * 10) / 10))}
                    className="w-full accent-[var(--color-texte)]"
                  />
                  <p id="temperature-aide" className="mt-1 text-xs text-texte-2">0,2 conseillé : l&apos;agent doit répondre de la même façon aux mêmes cas.</p>
                </div>
              </div>
            </Section>

            <Section id="instructions" titre="Instructions" aide="Le prompt système. Court et structuré : les playbooks vivent dans les connaissances, chargées seulement quand elles servent.">
              <EditeurPrompt
                valeur={config.prompt_systeme}
                lecture={lecture}
                onChange={(v) => maj((c) => void (c.prompt_systeme = v))}
                publie={publiee?.config.prompt_systeme ?? null}
              />
              {exemple ? (
                <details className="mt-4 rounded-ctl border border-filet">
                  <summary className="cursor-pointer px-3 py-2 text-sm font-semibold">Ce que l&apos;agent reçoit</summary>
                  <div className="border-t border-filet px-3 py-3">
                    <p className="text-xs text-texte-3">{exemple.titre}. C&apos;est le message envoyé à Gemini avec le prompt ci-dessus.</p>
                    <pre className="mt-2 max-h-80 overflow-auto rounded-ctl bg-fond p-3 font-mono text-xs leading-relaxed">{exemple.message}</pre>
                  </div>
                </details>
              ) : null}
            </Section>

            {slug === "activation-des-contrats" ? (
              <SectionActions config={config as ConfigActivation} lecture={lecture} maj={maj} schema={schema} />
            ) : (
              <SectionEtapes config={config as ConfigCompteRendu} schema={schema} />
            )}

            <Section id="connaissances" titre="Connaissances" aide="Ces textes ne sont ajoutés au prompt que lorsque la situation du groupe le demande.">
              <div className="space-y-5">
                {config.connaissances.map((k, i) => (
                  <div key={k.cle}>
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <label htmlFor={`k-${k.cle}`} className="text-sm font-semibold">{k.titre}</label>
                      <span className="nums text-xs text-texte-2">{nombreDeMots(k.texte)} mots</span>
                    </div>
                    <p className="mb-1.5 text-xs text-texte-3">Chargé quand : {k.chargee_quand} (c&apos;est le code qui décide)</p>
                    <textarea
                      id={`k-${k.cle}`}
                      value={k.texte}
                      disabled={lecture}
                      rows={Math.max(3, Math.ceil(k.texte.length / 90))}
                      onChange={(e) => maj((c) => void (c.connaissances[i].texte = e.target.value))}
                      className="w-full rounded-ctl border border-filet bg-surface px-3 py-2 text-sm leading-relaxed hover:border-texte-2"
                    />
                  </div>
                ))}
              </div>
            </Section>

            <SectionOutils slug={slug} config={config} lecture={lecture} maj={maj} />
            <SectionGardeFous slug={slug} config={config} lecture={lecture} maj={maj} />
            <SectionDeclencheurs slug={slug} config={config} lecture={lecture} maj={maj} />
          </div>
        </div>

        {barreVisible ? (
          <div className="sticky bottom-0 z-10 -mx-1 mt-4 rounded-panel border border-filet bg-surface px-4 py-3">
            <div className="flex flex-wrap items-center gap-3">
              <p className="nums mr-auto text-sm">
                <span className="font-semibold">Brouillon de la version {brouillonNumero}</span>
                {changements > 0 ? ` : ${changements} changement${changements > 1 ? "s" : ""} non enregistré${changements > 1 ? "s" : ""}` : " : enregistré"}
                {r && base.statut === "brouillon" && changements === 0 ? (
                  <span className={r.reussis >= 9 && r.critiques_ok ? "text-elan-texte" : "text-alerte"}> ; tests : {r.reussis} sur {r.total}</span>
                ) : null}
              </p>
              {changements > 0 ? (
                <>
                  <label htmlFor="note-version" className="sr-only">Ce qui change, en une phrase</label>
                  <input
                    id="note-version"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Ce qui change, en une phrase"
                    className={`${classeChamp} w-64`}
                  />
                  <button type="button" className={classeBoutonSecondaire} onClick={enregistrer} disabled={enCours || erreurs.length > 0 || !note.trim()}>
                    {enCours ? "Enregistrement…" : "Enregistrer le brouillon"}
                  </button>
                </>
              ) : null}
              <button
                type="button"
                className={classeBoutonSecondaire}
                onClick={lancerTests}
                disabled={Boolean(tests) || changements > 0 || base.statut !== "brouillon"}
                title={changements > 0 ? "Enregistre le brouillon d'abord" : undefined}
              >
                {tests ? `Tests : ${tests.fait} sur ${tests.total}` : `Lancer les ${cas.filter((c) => c.actif).length} tests`}
              </button>
              <button type="button" className={classeBouton} onClick={publierVersion} disabled={enCours || Boolean(raisonPublier)} aria-describedby="raison-publier">
                Publier la version {brouillonNumero}
              </button>
            </div>
            <div className="mt-1.5 flex flex-wrap gap-x-4 text-xs">
              {raisonPublier ? <span id="raison-publier" className="text-texte-3">{raisonPublier}</span> : null}
              {erreurs.length > 0 ? <span role="alert" className="font-semibold text-alerte">{erreurs[0]}</span> : null}
              {tests ? <span className="text-cours" aria-live="polite">Les tests appellent Gemini une fois par cas, deux cas à la fois.</span> : null}
              {retour ? <span aria-live="polite" className={`font-semibold ${retour.ok ? "text-elan-texte" : "text-alerte"}`}>{retour.message}</span> : null}
            </div>
          </div>
        ) : null}
      </div>

      <div className="min-w-0 min-[1180px]:sticky min-[1180px]:top-6 min-[1180px]:max-h-[calc(100vh-3rem)] min-[1180px]:self-start min-[1180px]:overflow-y-auto">
        <PanneauEssai
          slug={slug}
          config={config}
          versionId={changements === 0 ? base.version_id : null}
          configPubliee={publiee?.config ?? null}
          versionPublieeId={publiee?.version_id ?? null}
          cas={cas}
          groupes={groupes}
          comptes={comptes}
          erreursConfig={erreurs}
        />
      </div>
    </div>
  );
}

// ─── Instructions : zone de prompt à chasse fixe, numéros de ligne, contrôle des sections ───────────
function EditeurPrompt({ valeur, lecture, onChange, publie }: { valeur: string; lecture: boolean; onChange: (v: string) => void; publie: string | null }) {
  const lignes = valeur.split("\n").length;
  const presentes = sectionsDuPrompt(valeur);
  const zone = useRef<HTMLTextAreaElement>(null);
  return (
    <div>
      <div className="flex overflow-hidden rounded-ctl border border-filet focus-within:border-texte-2">
        <pre aria-hidden className="select-none border-r border-filet bg-fond px-2 py-2 text-right font-mono text-xs leading-5 text-texte-2">
          {Array.from({ length: lignes }, (_, i) => i + 1).join("\n")}
        </pre>
        <label htmlFor="prompt" className="sr-only">Prompt système</label>
        <textarea
          id="prompt"
          ref={zone}
          value={valeur}
          disabled={lecture}
          spellCheck={false}
          rows={lignes}
          wrap="off"
          aria-describedby="prompt-compteurs prompt-sections"
          onChange={(e) => onChange(e.target.value)}
          className="min-w-0 flex-1 resize-none overflow-x-auto whitespace-pre bg-surface px-3 py-2 font-mono text-xs leading-5 outline-none"
        />
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
        <p id="prompt-compteurs" className={`nums ${valeur.length > PROMPT_MAX_CARACTERES ? "font-semibold text-alerte" : "text-texte-3"}`}>
          {valeur.length.toLocaleString("fr-FR")} caractères sur {PROMPT_MAX_CARACTERES.toLocaleString("fr-FR")}, environ {estimationJetons(valeur).toLocaleString("fr-FR")} jetons (estimation)
        </p>
        {publie !== null && publie !== valeur && !lecture ? (
          <button type="button" className={classeBoutonPetit} onClick={() => onChange(publie)}>Revenir au texte publié</button>
        ) : null}
      </div>
      <ul id="prompt-sections" className="mt-3 grid gap-1 sm:grid-cols-2" aria-label="Sections du prompt">
        {SECTIONS_PROMPT.map((s) => {
          const ok = presentes.includes(s);
          const obligatoire = (SECTIONS_OBLIGATOIRES as readonly string[]).includes(s);
          return (
            <li key={s} className="flex items-start gap-1.5 text-xs">
              {ok ? (
                <CheckCircle2 aria-hidden size={14} className="mt-px shrink-0 text-elan-texte" />
              ) : obligatoire ? (
                <XCircle aria-hidden size={14} className="mt-px shrink-0 text-alerte" />
              ) : (
                <CircleAlert aria-hidden size={14} className="mt-px shrink-0 text-texte-2" />
              )}
              <span className={ok ? "text-texte-3" : obligatoire ? "font-semibold text-alerte" : "text-texte-3"}>
                <code className="font-mono">&lt;{s}&gt;</code> {ok ? "présente" : obligatoire ? `manque : ${POURQUOI_SECTION[s]}.` : "absente (facultative)"}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

type Maj = (f: (c: ConfigAgent) => void) => void;

function SchemaSortie({ schema }: { schema: unknown }) {
  if (!schema) return null;
  return (
    <details className="mt-4 rounded-ctl border border-filet">
      <summary className="cursor-pointer px-3 py-2 text-sm font-semibold">Schéma de sortie (lecture seule)</summary>
      <div className="border-t border-filet px-3 py-3">
        <Cadenas raison={VERROUS.schema} />
        <pre className="mt-2 max-h-80 overflow-auto rounded-ctl bg-fond p-3 font-mono text-xs leading-relaxed">{JSON.stringify(schema, null, 2)}</pre>
      </div>
    </details>
  );
}

function SectionActions({ config, lecture, maj, schema }: { config: ConfigActivation; lecture: boolean; maj: Maj; schema: unknown }) {
  return (
    <Section id="actions" titre="Actions possibles" aide="L'agent choisit une seule action dans cette liste. Une action désactivée sort de l'enum envoyé à Gemini, et le code refuse une sortie qui la choisit.">
      <ul className="divide-y divide-filet rounded-ctl border border-filet">
        {config.actions.map((a, i) => (
          <li key={a.valeur} className="flex items-start gap-4 px-3 py-3">
            <div className="min-w-0 flex-1">
              <p className="font-mono text-sm font-semibold">{a.valeur}</p>
              <p className="mt-0.5 text-sm text-texte-3">{DEFINITIONS_ACTIONS[a.valeur]}</p>
              {a.verrouillee ? <div className="mt-1"><Cadenas raison={VERROUS.secours} /></div> : null}
            </div>
            <Interrupteur
              actif={a.active}
              libelle={`Action ${a.valeur} active`}
              desactive={lecture || a.verrouillee}
              onChange={(v) => maj((c) => void ((c as ConfigActivation).actions[i].active = v))}
            />
          </li>
        ))}
      </ul>
      <p className="mt-2"><Cadenas raison={VERROUS.enums} /></p>
      <SchemaSortie schema={schema} />
    </Section>
  );
}

function SectionEtapes({ config, schema }: { config: ConfigCompteRendu; schema: unknown }) {
  return (
    <Section id="etapes" titre="Étapes du pipeline" aide="L'agent propose une étape pour le deal, ou « inchangée ». Le code refuse un retour en arrière (sauf vers « perdu ») et un « gagné » sans mot de signature dans les notes.">
      <ul className="divide-y divide-filet rounded-ctl border border-filet">
        {config.etapes.map((e) => (
          <li key={e.valeur} className="flex items-start gap-4 px-3 py-2.5">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold">{e.valeur}</p>
              <p className="text-sm text-texte-3">{DEFINITIONS_ETAPES[e.valeur]}</p>
            </div>
            <Interrupteur actif={e.active} libelle={`Étape ${e.valeur}`} desactive />
          </li>
        ))}
      </ul>
      <p className="mt-2"><Cadenas raison={VERROUS.etapes} /></p>
      <SchemaSortie schema={schema} />
    </Section>
  );
}

function SectionOutils({ slug, config, lecture, maj }: { slug: SlugStudio; config: ConfigAgent; lecture: boolean; maj: Maj }) {
  const outils = config.outils as Record<string, { actif?: boolean; mode?: string; verrouille?: boolean }>;
  return (
    <Section id="outils" titre="Outils" aide="Ce que l'agent peut faire dans le monde réel. Les identifiants vivent dans les credentials de n8n : seul leur nom s'affiche ici.">
      <ul className="divide-y divide-filet rounded-ctl border border-filet">
        {OUTILS[slug].map((o) => {
          const reglage = outils[o.cle] ?? {};
          return (
            <li key={o.cle} className="flex flex-wrap items-start gap-4 px-3 py-3">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold">{o.nom}</p>
                <p className="text-sm text-texte-3">{o.role}</p>
                <p className="mt-1 text-xs text-texte-2">
                  Nœud n8n : {o.noeud}. Credential : « {o.credential} ».
                </p>
                {o.cle === "slack_validation" ? <div className="mt-1"><Cadenas raison={VERROUS.slack} /></div> : null}
                {o.cle === "gmail" && slug === "compte-rendu" ? <div className="mt-1"><Cadenas raison={VERROUS.gmail_cr} /></div> : null}
              </div>
              {o.cle === "gmail" && slug === "activation-des-contrats" ? (
                <fieldset className="text-sm" disabled={lecture}>
                  <legend className="sr-only">Mode de Gmail</legend>
                  {[
                    ["envoi_apres_oui", "Envoyer après le oui du KAM"],
                    ["brouillon", "Brouillon seulement"],
                  ].map(([v, l]) => (
                    <label key={v} className="flex items-center gap-2 py-0.5">
                      <input
                        type="radio"
                        name="gmail-mode"
                        value={v}
                        checked={reglage.mode === v}
                        onChange={() => maj((c) => void ((c as ConfigActivation).outils.gmail.mode = v as "envoi_apres_oui" | "brouillon"))}
                        className="accent-[var(--color-texte)]"
                      />
                      {l}
                    </label>
                  ))}
                </fieldset>
              ) : o.cle === "gmail" ? (
                <span className="text-sm text-texte-3">Brouillon seulement</span>
              ) : (
                <Interrupteur
                  actif={Boolean(reglage.actif)}
                  libelle={`${o.nom} actif`}
                  desactive={lecture || o.cle === "slack_validation"}
                  onChange={(v) => maj((c) => void ((c.outils as unknown as Record<string, { actif: boolean }>)[o.cle].actif = v))}
                />
              )}
            </li>
          );
        })}
      </ul>
    </Section>
  );
}

function SectionGardeFous({ slug, config, lecture, maj }: { slug: SlugStudio; config: ConfigAgent; lecture: boolean; maj: Maj }) {
  const [nouveau, setNouveau] = useState("");
  const ajoutes = config.garde_fous.mots_interdits_ajoutes;
  const ajouter = () => {
    const m = nouveau.trim().toLowerCase();
    if (!m || MOTS_INTERDITS_BASE.includes(m) || ajoutes.includes(m)) return setNouveau("");
    maj((c) => void c.garde_fous.mots_interdits_ajoutes.push(m));
    setNouveau("");
  };
  return (
    <Section id="garde-fous" titre="Garde-fous" aide="Les limites que le code applique à chaque sortie. Une valeur hors bornes est refusée ici, et ramenée dans les bornes par n8n.">
      <div className="grid gap-5 sm:grid-cols-2">
        {slug === "activation-des-contrats" ? (
          <>
            <ChampNombre id="gf-delai" libelle="Délai entre deux relances d'un même contact" valeur={(config as ConfigActivation).garde_fous.delai_relance_jours} {...BORNES.delai_relance_jours} unite="jours" desactive={lecture}
              onChange={(v) => maj((c) => void ((c as ConfigActivation).garde_fous.delai_relance_jours = v))} />
            <ChampNombre id="gf-mots" libelle="Longueur maximale de l'email" valeur={config.garde_fous.mots_max_email} {...BORNES.mots_max_email} unite="mots" desactive={lecture}
              onChange={(v) => maj((c) => void (c.garde_fous.mots_max_email = v))} />
          </>
        ) : (
          <>
            <ChampNombre id="gf-prochaine" libelle="Prochaine action au plus tard dans" valeur={(config as ConfigCompteRendu).garde_fous.jours_max_prochaine_action} {...BORNES.jours_max_prochaine_action} unite="jours" desactive={lecture}
              onChange={(v) => maj((c) => void ((c as ConfigCompteRendu).garde_fous.jours_max_prochaine_action = v))} />
            <ChampNombre id="gf-mots" libelle="Longueur maximale de l'email" valeur={config.garde_fous.mots_max_email} {...BORNES.mots_max_email} unite="mots" desactive={lecture}
              onChange={(v) => maj((c) => void (c.garde_fous.mots_max_email = v))} />
            <ChampNombre id="gf-dormants" libelle="Un deal dort après" valeur={(config as ConfigCompteRendu).garde_fous.seuil_deals_dormants_jours} {...BORNES.seuil_deals_dormants_jours} unite="jours" desactive={lecture}
              onChange={(v) => maj((c) => void ((c as ConfigCompteRendu).garde_fous.seuil_deals_dormants_jours = v))} />
          </>
        )}
      </div>

      <div className="mt-6">
        <p className="text-sm font-semibold">Mots interdits</p>
        <ul className="mt-2 flex flex-wrap gap-1.5" aria-label="Mots interdits">
          {MOTS_INTERDITS_BASE.map((m) => (
            <li key={m} className="inline-flex h-7 items-center gap-1 rounded-ctl bg-fond px-2 text-xs text-texte-3" title="Liste de base : verrouillée">
              {m}
            </li>
          ))}
          {ajoutes.map((m, i) => (
            <li key={m} className="inline-flex h-7 items-center gap-1 rounded-ctl border border-filet bg-surface pl-2 text-xs font-semibold">
              {m}
              {!lecture ? (
                <button type="button" aria-label={`Retirer ${m}`} className="h-full px-1.5 text-texte-3 hover:text-texte"
                  onClick={() => maj((c) => void c.garde_fous.mots_interdits_ajoutes.splice(i, 1))}>
                  ×
                </button>
              ) : null}
            </li>
          ))}
        </ul>
        <p className="mt-2"><Cadenas raison={VERROUS.mots_base} /></p>
        {!lecture ? (
          <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); ajouter(); }}>
            <label htmlFor="mot-interdit" className="sr-only">Ajouter un mot interdit</label>
            <input id="mot-interdit" value={nouveau} onChange={(e) => setNouveau(e.target.value)} placeholder="Ajouter un mot (par exemple promotion)" className={`${classeChamp} max-w-72`} />
            <button type="submit" className={classeBoutonSecondaire}>Ajouter</button>
          </form>
        ) : null}
        {slug === "activation-des-contrats" ? <p className="mt-3"><Cadenas raison={VERROUS.pourcentage} /></p> : null}
      </div>

      <div className="mt-6">
        <p className="text-sm font-semibold">Toujours actifs</p>
        <ul className="mt-2 space-y-1.5">
          {[
            "Validation humaine : rien ne part et rien n'est écrit sans un oui dans Slack.",
            "Vérification des chiffres : chaque nombre cité doit exister dans la fiche.",
            slug === "activation-des-contrats" ? "Contact connu : l'agent ne peut choisir qu'un contact de la liste." : "Compte connu : en cas de doute, l'agent demande au commercial au lieu de deviner.",
            "Les données sont des données : une note ou un email ne donne jamais d'ordre à l'agent.",
          ].map((t) => (
            <li key={t}><Cadenas raison={t} /></li>
          ))}
        </ul>
      </div>
    </Section>
  );
}

function SectionDeclencheurs({ slug, config, lecture, maj }: { slug: SlugStudio; config: ConfigAgent; lecture: boolean; maj: Maj }) {
  const d = config.declencheurs as Record<string, { actif: boolean; jour?: string; heure?: string; intervalle_minutes?: number; jours_ouvres?: boolean }>;
  const pas = slug === "activation-des-contrats" ? 15 : 5;
  return (
    <Section id="declencheurs" titre="Déclencheurs" aide="Quand l'agent se lance. Les horaires sont en heure de Paris.">
      <ul className="divide-y divide-filet rounded-ctl border border-filet">
        {Object.entries(d).map(([cle, v]) => (
          <li key={cle} className="flex flex-wrap items-center gap-4 px-3 py-3">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold">{LIBELLES_DECLENCHEURS[cle] ?? cle}</p>
              {cle === "transcription_drive" || cle === "commande_slack" ? <p className="text-xs text-texte-2">Pas encore branché dans n8n (version 1 : formulaire).</p> : null}
            </div>
            {v.jour !== undefined ? (
              <>
                <label className="sr-only" htmlFor={`${cle}-jour`}>Jour</label>
                <select id={`${cle}-jour`} value={v.jour} disabled={lecture || !v.actif} className={`${classeChamp} w-32`}
                  onChange={(e) => maj((c) => void ((c.declencheurs as typeof d)[cle].jour = e.target.value))}>
                  {JOURS_SEMAINE.map((j) => <option key={j} value={j}>{j}</option>)}
                </select>
              </>
            ) : null}
            {v.heure !== undefined ? (
              <>
                <label className="sr-only" htmlFor={`${cle}-heure`}>Heure</label>
                <input id={`${cle}-heure`} type="time" value={v.heure} disabled={lecture || !v.actif} step={60 * pas} className={`${classeChamp} nums w-28`}
                  onChange={(e) => maj((c) => void ((c.declencheurs as typeof d)[cle].heure = e.target.value))} />
              </>
            ) : null}
            {v.intervalle_minutes !== undefined ? <span className="nums text-sm text-texte-3">toutes les {v.intervalle_minutes} minutes</span> : null}
            {v.jours_ouvres ? <span className="text-sm text-texte-3">jours ouvrés</span> : null}
            <Interrupteur actif={v.actif} libelle={`${LIBELLES_DECLENCHEURS[cle] ?? cle} actif`} desactive={lecture}
              onChange={(x) => maj((c) => void ((c.declencheurs as typeof d)[cle].actif = x))} />
          </li>
        ))}
      </ul>
      <p className="mt-2 text-sm text-texte-3">
        n8n vérifie toutes les {pas} minutes s&apos;il doit lancer l&apos;agent : un changement d&apos;horaire s&apos;applique au plus tard {pas} minutes après la publication.
      </p>
    </Section>
  );
}
