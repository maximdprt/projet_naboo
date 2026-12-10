"use client";

import { useEffect, useRef, useState, useTransition, type KeyboardEvent } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ChevronRight, Mail, Phone } from "lucide-react";
import { SEUIL_SCORE } from "@/lib/naboo";
import { jitter, nomLead, phraseCritere, type CleRegion, type ElementScore, type Priorite } from "@/lib/leads";
import { BadgePriorite, classeBoutonPetit, Panneau } from "@/components/ui";
import type { Resultat } from "@/lib/resultat";
import { marquerContacte, marquerPerdu } from "./actions";
import { Conversion, type CompanyCourte } from "./conversion";

export type LigneLead = {
  id: number;
  prenom: string | null;
  nom: string | null;
  email: string | null;
  telephone: string | null;
  poste: string | null;
  entreprise: string | null;
  indice: string | null;
  pays: string | null;
  region: CleRegion | null;
  responsable: string | null;
  priorite: Priorite;
  score: number;
  fit: number;
  intent: number;
  /** Faux tant que n8n n'a pas écrit le fit et l'intent dans score_reason. */
  note: boolean;
  source: string | null;
  statut: string;
  creeLe: string | null;
  repondu: boolean;
  donnees: string | null;
  elements: (ElementScore & { libelle: string })[];
  raison: string | null;
};

/** Couleur des points du quadrant, par priorité (plein + bord au ton texte pour le contraste 3:1). */
const POINT: Record<Priorite, { fill: string; stroke: string }> = {
  P1: { fill: "var(--color-elan)", stroke: "var(--color-elan-texte)" },
  P2: { fill: "var(--color-ouvrir)", stroke: "var(--color-ouvrir-texte)" },
  P3: { fill: "var(--color-ecarte)", stroke: "var(--color-ecarte-texte)" },
  P4: { fill: "var(--color-surface)", stroke: "var(--color-texte-2)" },
};

export function SalleDeTri({
  leads,
  segment,
  ouvertInitial,
  segments,
  companies,
  effectifs,
}: {
  leads: LigneLead[];
  segment: Priorite | null;
  ouvertInitial: number | null;
  segments: Record<Priorite, string>;
  companies: CompanyCourte[];
  effectifs: Record<Priorite, number>;
}) {
  const router = useRouter();
  const chemin = usePathname();
  const params = useSearchParams();
  const [ouverts, setOuverts] = useState<Set<number>>(() => new Set(ouvertInitial ? [ouvertInitial] : []));
  const [piegesVisibles, setPiegesVisibles] = useState(() => leads.some((l) => l.id === ouvertInitial && l.priorite === "P3"));
  const [retour, setRetour] = useState<Resultat | null>(null);
  const [enCours, demarrer] = useTransition();
  const [aConvertir, setAConvertir] = useState<LigneLead | null>(null);
  const dialogue = useRef<HTMLDialogElement>(null);
  const [maintenant, setMaintenant] = useState(() => Date.now());

  // Lignes dont la priorité vient de changer (temps réel) : signal bref.
  const [precedents, setPrecedents] = useState(leads);
  const [signales, setSignales] = useState<Set<number>>(new Set());
  if (precedents !== leads) {
    const avant = new Map(precedents.map((l) => [l.id, l.priorite]));
    setSignales(new Set(leads.filter((l) => avant.has(l.id) && avant.get(l.id) !== l.priorite).map((l) => l.id)));
    setPrecedents(leads);
  }

  useEffect(() => {
    const id = setInterval(() => setMaintenant(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (ouvertInitial) document.getElementById(`lead-${ouvertInitial}`)?.scrollIntoView({ block: "center" });
  }, [ouvertInitial]);

  const agir = (fn: () => Promise<Resultat>) => demarrer(async () => setRetour(await fn()));

  function changerSegment(p: Priorite) {
    const q = new URLSearchParams(params.toString());
    if (segment === p) q.delete("segment");
    else q.set("segment", p);
    q.delete("ouvert");
    const qs = q.toString();
    router.replace(qs ? `${chemin}?${qs}` : chemin, { scroll: false });
  }

  function ouvrir(l: LigneLead) {
    setOuverts((s) => new Set(s).add(l.id));
    if (l.priorite === "P3") setPiegesVisibles(true);
    if (segment && segment !== l.priorite) changerSegment(segment);
    requestAnimationFrame(() => {
      const ligne = document.getElementById(`lead-${l.id}`);
      ligne?.scrollIntoView({ block: "center", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
      ligne?.querySelector<HTMLButtonElement>("button[aria-expanded]")?.focus({ preventScroll: true });
    });
  }

  const basculer = (id: number) =>
    setOuverts((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  // Un lead pas encore noté n'a pas de priorité : il forme son propre groupe, juste après les P1.
  const liste = segment ? leads.filter((l) => l.note && l.priorite === segment) : leads;
  const groupes: { p: Groupe; lignes: LigneLead[] }[] = ORDRE_GROUPES.map((p) => ({
    p,
    lignes: liste
      .filter((l) => (p === "attente" ? !l.note : l.note && l.priorite === p))
      .sort((a, b) => b.score - a.score || a.id - b.id),
  })).filter((g) => g.lignes.length > 0);
  const notes = leads.filter((l) => l.note);

  return (
    <>
      <section aria-labelledby="titre-quadrant" className="col-span-12 xl:col-span-4">
        <Panneau titre={<span id="titre-quadrant">Fit × intent</span>}>
          <Quadrant leads={notes} enAttente={leads.length - notes.length} segment={segment} segments={segments} effectifs={effectifs} onZone={changerSegment} onPoint={ouvrir} />
          <p className="mt-3 text-sm text-texte-2">
            Fit : le lead ressemble-t-il à nos clients ? Intent : veut-il acheter maintenant ? Cliquer une zone filtre la liste.
          </p>
        </Panneau>
      </section>

      <section aria-label="Liste des leads" className="col-span-12 xl:col-span-8">
        <Panneau
          sansMarge
          titre={segment ? `${segments[segment]} (${liste.length})` : `Leads à trier (${liste.length})`}
          action={
            segment ? (
              <button type="button" onClick={() => changerSegment(segment)} className="rounded-ctl text-xs font-semibold text-texte-3 underline hover:text-texte">
                Retirer le filtre
              </button>
            ) : null
          }
        >
          <p aria-live="polite" className="px-4 text-sm empty:hidden">
            {retour ? (
              <span key={retour.cle} className={`animate-apparition block border-b border-filet py-2.5 font-semibold ${retour.ok ? "text-elan-texte" : "text-alerte"}`}>
                {retour.message}
              </span>
            ) : null}
          </p>
          <div className="overflow-x-auto">
            <div className="min-w-[720px]">
              <div className={`${GRILLE} h-10 border-b border-filet px-4 text-xs font-semibold text-texte-3`} aria-hidden>
                <span>Contact</span>
                <span>Entreprise</span>
                <span>Région</span>
                <span>Fit</span>
                <span>Intent</span>
                <span>Source</span>
                <span className="text-right">Arrivé</span>
                <span />
              </div>
              {groupes.map((g) => {
                const replie = g.p === "P3" && !piegesVisibles && !segment;
                return (
                  <section key={g.p} aria-labelledby={`groupe-${g.p}`}>
                    <h3 id={`groupe-${g.p}`} className="flex h-10 items-center gap-2 border-b border-filet bg-fond px-4 text-sm font-semibold">
                      {g.p === "attente" ? (
                        <>
                          <span className="inline-flex h-6 items-center rounded-ctl border border-dashed border-texte-2 px-2 text-xs font-semibold text-texte-3">
                            À noter
                          </span>
                          Pas encore scoré
                        </>
                      ) : (
                        <>
                          <BadgePriorite priorite={g.p} />
                          {segments[g.p]}
                        </>
                      )}
                      <span className="nums font-normal text-texte-2">{g.lignes.length}</span>
                      {g.p === "attente" ? (
                        <span className="ml-auto hidden text-xs font-normal text-texte-3 md:inline">n8n écrit le fit et l&apos;intent de chaque lead</span>
                      ) : null}
                      {g.p === "P3" && !segment ? (
                        <button
                          type="button"
                          aria-expanded={!replie}
                          aria-controls="liste-P3"
                          onClick={() => setPiegesVisibles((v) => !v)}
                          className="ml-auto rounded-ctl text-xs font-semibold text-texte-3 underline hover:text-texte"
                        >
                          {replie ? `Afficher les ${g.lignes.length} pièges` : "Replier les pièges"}
                        </button>
                      ) : null}
                    </h3>
                    {replie ? null : (
                      <ul id={`liste-${g.p}`} className="divide-y divide-filet border-b border-filet">
                        {g.lignes.map((l) => (
                          <Ligne
                            key={l.id}
                            lead={l}
                            ouvert={ouverts.has(l.id)}
                            signal={signales.has(l.id)}
                            maintenant={maintenant}
                            enCours={enCours}
                            onBascule={() => basculer(l.id)}
                            onContacte={() => agir(() => marquerContacte(l.id))}
                            onPerdu={() => agir(() => marquerPerdu(l.id))}
                            onConvertir={() => {
                              setAConvertir(l);
                              dialogue.current?.showModal();
                            }}
                          />
                        ))}
                      </ul>
                    )}
                  </section>
                );
              })}
            </div>
          </div>
        </Panneau>
      </section>

      {/* avoid-ai-design-ignore: K3 (flou du fond derrière le dialogue, voulu par le bureau en verre) */}
      <dialog
        ref={dialogue}
        aria-labelledby="titre-conversion"
        onClose={() => setAConvertir(null)}
        className="m-auto w-[520px] rounded-panel border border-filet bg-surface-pleine p-0 text-texte backdrop:bg-black/50 backdrop:backdrop-blur-sm"
      >
        {aConvertir ? (
          <Conversion
            key={aConvertir.id}
            lead={{
              lead_id: aConvertir.id,
              company_name: aConvertir.entreprise,
              email: aConvertir.email,
              country: aConvertir.pays,
              first_name: aConvertir.prenom,
              last_name: aConvertir.nom,
              job_title: aConvertir.poste,
            }}
            companies={companies}
            fermer={() => dialogue.current?.close()}
          />
        ) : null}
      </dialog>
    </>
  );
}

type Groupe = Priorite | "attente";
const ORDRE_GROUPES: Groupe[] = ["P1", "attente", "P2", "P3", "P4"];

const GRILLE = "grid grid-cols-[minmax(0,1.6fr)_minmax(0,1.4fr)_44px_88px_88px_minmax(0,1fr)_72px_24px] items-center gap-3";

function duree(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  if (minutes < 48 * 60) return `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, "0")}`;
  return `${Math.floor(minutes / 1440)} j`;
}

function MiniBarre({ valeur, libelle }: { valeur: number; libelle: string }) {
  return (
    <span className="flex items-center gap-1.5" aria-label={`${libelle} ${valeur} sur 100`} role="img">
      <svg width="48" height="8" aria-hidden className="shrink-0">
        <rect x="0" y="1" width="48" height="6" rx="2" fill="var(--color-filet)" />
        <rect x="0" y="1" width={(48 * valeur) / 100} height="6" rx="2" fill={valeur >= SEUIL_SCORE ? "var(--color-texte)" : "var(--color-texte-2)"} />
        <line x1={(48 * SEUIL_SCORE) / 100} x2={(48 * SEUIL_SCORE) / 100} y1="0" y2="8" stroke="var(--color-surface)" strokeWidth="1.5" />
      </svg>
      <span className="nums text-xs text-texte-3">{valeur}</span>
    </span>
  );
}

function Ligne({
  lead: l,
  ouvert,
  signal,
  maintenant,
  enCours,
  onBascule,
  onContacte,
  onPerdu,
  onConvertir,
}: {
  lead: LigneLead;
  ouvert: boolean;
  signal: boolean;
  maintenant: number;
  enCours: boolean;
  onBascule: () => void;
  onContacte: () => void;
  onPerdu: () => void;
  onConvertir: () => void;
}) {
  const minutes = l.creeLe ? Math.max(0, Math.floor((maintenant - new Date(l.creeLe).getTime()) / 60_000)) : null;
  const fuite = l.note && l.priorite === "P1" && l.statut === "nouveau" && !l.repondu && minutes !== null && minutes > 60;
  const piege = l.note && l.priorite === "P3";
  const fit = l.elements.filter((e) => e.axe === "fit");
  const intent = l.elements.filter((e) => e.axe === "intent");
  const nom = nomLead({ first_name: l.prenom, last_name: l.nom, email: l.email });

  return (
    <li id={`lead-${l.id}`} className={`${signal ? "signal-changement" : ""} ${piege ? "bg-ecarte-clair/50" : ""}`}>
      <div className={`${GRILLE} min-h-[52px] px-4 py-1.5 text-sm`}>
        <div className="min-w-0">
          <button
            type="button"
            onClick={onBascule}
            aria-expanded={ouvert}
            aria-controls={`detail-${l.id}`}
            className={`block max-w-full truncate rounded-ctl text-left font-semibold hover:underline ${piege ? "text-ecarte-texte" : ""}`}
          >
            {nom}
          </button>
          <p className="truncate text-xs text-texte-3">
            {piege && l.raison ? <span className="font-semibold text-ecarte-texte">{l.raison}. </span> : null}
            {l.poste ?? "Poste inconnu"}
          </p>
        </div>
        <div className="min-w-0">
          <p className="truncate">{l.entreprise ?? "Entreprise inconnue"}</p>
          <p className="flex min-w-0 items-center gap-2 whitespace-nowrap text-xs text-texte-3">
            <span className="shrink-0">{l.indice && l.indice !== "aucun" ? l.indice : "Hors indice"}</span>
            {l.donnees ? (
              <span title={l.donnees} className="cursor-help truncate font-semibold text-ouvrir-texte underline decoration-dotted">
                À vérifier
              </span>
            ) : null}
          </p>
        </div>
        <span className="text-xs font-semibold text-texte-3">{l.pays ?? ""}</span>
        {l.note ? (
          <>
            <MiniBarre valeur={l.fit} libelle="Fit" />
            <MiniBarre valeur={l.intent} libelle="Intent" />
          </>
        ) : (
          <span className="col-span-2 text-xs text-texte-2">En attente de n8n</span>
        )}
        <span className="truncate text-xs text-texte-3">{l.source ?? ""}</span>
        <span
          suppressHydrationWarning
          className={`nums text-right text-xs ${fuite ? "font-semibold text-alerte" : "text-texte-3"}`}
          title={fuite ? "Lead P1 sans réponse depuis plus d'une heure" : undefined}
        >
          {minutes === null ? "" : duree(minutes)}
          {fuite ? <span className="sr-only"> sans réponse</span> : null}
        </span>
        <button
          type="button"
          onClick={onBascule}
          aria-label={`${ouvert ? "Replier" : "Déplier"} le détail de ${nom}`}
          className="inline-flex size-6 items-center justify-center rounded-ctl text-texte-3 hover:bg-fond hover:text-texte"
        >
          <ChevronRight aria-hidden size={16} className={`transition-transform duration-150 ease-out ${ouvert ? "rotate-90" : ""}`} />
        </button>
      </div>

      {ouvert ? (
        <div id={`detail-${l.id}`} className="animate-apparition grid gap-6 border-t border-filet bg-fond/60 px-4 py-4 lg:grid-cols-[minmax(0,1fr)_240px]">
          <div>
            <h4 className="text-sm font-semibold">{l.note ? "Pourquoi ce score" : "Pas encore scoré"}</h4>
            {!l.note ? (
              <p className="mt-2 max-w-[560px] text-sm text-texte-2">
                n8n n&apos;a pas encore noté ce lead. Il écrira ici le fit, l&apos;intent et le détail des points, puis le rangera de P1 à P4.
              </p>
            ) : l.elements.length === 0 ? (
              <p className="mt-2 text-sm text-texte-2">Détail du score non disponible pour ce lead.</p>
            ) : (
              <dl className="mt-2 max-w-[560px] text-sm">
                <Bloc titre="Fit" elements={fit} total={l.fit} />
                <Bloc titre="Intent" elements={intent} total={l.intent} />
              </dl>
            )}
            {l.donnees ? <p className="mt-3 text-sm text-ouvrir-texte">Données à vérifier : {l.donnees}</p> : null}
          </div>
          <div className="space-y-3">
            <div className="text-sm">
              <p>{l.responsable ?? "Sans responsable"}</p>
              {l.telephone ? <p className="nums text-texte-3">{l.telephone}</p> : null}
              {l.email ? <p className="truncate text-texte-3">{l.email}</p> : null}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {l.telephone ? (
                <a href={`tel:${l.telephone.replace(/\s/g, "")}`} className={classeBoutonPetit}>
                  <Phone aria-hidden size={14} />
                  Appeler
                </a>
              ) : null}
              {l.email ? (
                <a href={`mailto:${l.email}`} className={classeBoutonPetit}>
                  <Mail aria-hidden size={14} />
                  Écrire
                </a>
              ) : null}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {l.statut === "nouveau" ? (
                <button type="button" disabled={enCours} onClick={onContacte} className={classeBoutonPetit}>
                  Marquer comme contacté
                </button>
              ) : null}
              <button type="button" disabled={enCours} onClick={onConvertir} className={classeBoutonPetit}>
                Convertir
              </button>
              <button type="button" disabled={enCours} onClick={onPerdu} className={classeBoutonPetit}>
                Perdu
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </li>
  );
}

function Bloc({ titre, elements, total }: { titre: string; elements: (ElementScore & { libelle: string })[]; total: number }) {
  return (
    <div className="mb-3">
      {elements.map((e, i) => (
        <div key={i} className="flex items-baseline justify-between gap-4 border-b border-filet py-1">
          <dt className={e.points === 0 ? "text-texte-2" : ""}>{phraseCritere(e.libelle)}</dt>
          <dd className="nums shrink-0 text-right">
            <span className="font-semibold">+{e.points}</span>
            {e.max ? <span className="text-xs text-texte-3"> sur {e.max}</span> : null}
          </dd>
        </div>
      ))}
      <div className="flex items-baseline justify-between gap-4 py-1.5">
        <dt className="font-semibold">Total {titre.toLowerCase()}</dt>
        <dd className="nums font-semibold">{total}</dd>
      </div>
    </div>
  );
}

/* ---------- Quadrant fit × intent (SVG fait main) ---------- */

const G = 32; // marge gauche (axe intent)
const H = 8; // marge haute
const T = 280; // côté de la zone de tracé
const px = (fit: number) => G + (fit / 100) * T;
const py = (intent: number) => H + T - (intent / 100) * T;

type Zone = { p: Priorite; x: number; y: number; w: number; h: number; lignes: string[]; ancre: "start" | "end"; tx: number; ty: number; clair: string };

function zones(effectifs: Record<Priorite, number>): Zone[] {
  const s = px(SEUIL_SCORE);
  const t = py(SEUIL_SCORE);
  return [
    { p: "P1", x: s, y: H, w: G + T - s, h: t - H, lignes: ["À appeler", "cette semaine", `(${effectifs.P1})`], ancre: "end", tx: G + T - 6, ty: H + 16, clair: "var(--color-elan-clair)" },
    { p: "P3", x: G, y: H, w: s - G, h: t - H, lignes: ["Piège : ne pas", `courir après (${effectifs.P3})`], ancre: "start", tx: G + 6, ty: H + 16, clair: "var(--color-ecarte-clair)" },
    { p: "P2", x: s, y: t, w: G + T - s, h: H + T - t, lignes: [`À nurturer (${effectifs.P2})`], ancre: "end", tx: G + T - 6, ty: H + T - 8, clair: "var(--color-ouvrir-clair)" },
    { p: "P4", x: G, y: t, w: s - G, h: H + T - t, lignes: ["Ne pas contacter", `(${effectifs.P4})`], ancre: "start", tx: G + 6, ty: H + T - 22, clair: "var(--color-fond)" },
  ];
}

function Quadrant({
  leads,
  enAttente,
  segment,
  segments,
  effectifs,
  onZone,
  onPoint,
}: {
  leads: LigneLead[];
  enAttente: number;
  segment: Priorite | null;
  segments: Record<Priorite, string>;
  effectifs: Record<Priorite, number>;
  onZone: (p: Priorite) => void;
  onPoint: (l: LigneLead) => void;
}) {
  const ordonnes = [...leads].sort((a, b) => b.score - a.score || a.id - b.id);
  const [actif, setActif] = useState(0);
  const [survol, setSurvol] = useState<LigneLead | null>(null);
  const refs = useRef<(SVGCircleElement | null)[]>([]);
  const indexActif = Math.min(actif, Math.max(0, ordonnes.length - 1));

  function surTouche(e: KeyboardEvent<SVGCircleElement>, i: number) {
    let j = i;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") j = Math.min(ordonnes.length - 1, i + 1);
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") j = Math.max(0, i - 1);
    else if (e.key === "Home") j = 0;
    else if (e.key === "End") j = ordonnes.length - 1;
    else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onPoint(ordonnes[i]);
      return;
    } else return;
    e.preventDefault();
    setActif(j);
    refs.current[j]?.focus();
  }

  const position = (l: LigneLead) => ({
    x: Math.min(G + T - 3, Math.max(G + 3, px(l.fit) + jitter(l.id, 1) * 4)),
    y: Math.min(H + T - 3, Math.max(H + 3, py(l.intent) + jitter(l.id, 2) * 4)),
  });

  return (
    <div className="relative mx-auto w-full max-w-[320px]">
      <svg viewBox="0 0 320 320" className="block w-full" role="group" aria-label="Quadrant fit × intent : un point par lead">
        {zones(effectifs).map((z) => {
          const choisi = segment === z.p;
          return (
            <g key={z.p}>
              <rect
                x={z.x}
                y={z.y}
                width={z.w}
                height={z.h}
                fill={choisi ? z.clair : "var(--color-surface)"}
                className="cursor-pointer outline-none focus-visible:[stroke:var(--color-texte)] focus-visible:[stroke-width:2]"
                role="button"
                tabIndex={0}
                aria-pressed={choisi}
                aria-label={`${choisi ? "Retirer le filtre" : "Filtrer la liste"} : ${segments[z.p]} (${effectifs[z.p]})`}
                onClick={() => onZone(z.p)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onZone(z.p);
                  }
                }}
              />
            </g>
          );
        })}
        {/* Cadre et seuils à 60. */}
        <rect x={G} y={H} width={T} height={T} fill="none" stroke="var(--color-filet)" pointerEvents="none" />
        <line x1={px(SEUIL_SCORE)} x2={px(SEUIL_SCORE)} y1={H} y2={H + T} stroke="var(--color-texte-2)" strokeWidth="1" pointerEvents="none" />
        <line x1={G} x2={G + T} y1={py(SEUIL_SCORE)} y2={py(SEUIL_SCORE)} stroke="var(--color-texte-2)" strokeWidth="1" pointerEvents="none" />
        {/* Axes. */}
        {[0, SEUIL_SCORE, 100].map((v) => (
          <text key={`x${v}`} x={px(v)} y={H + T + 14} textAnchor={v === 0 ? "start" : v === 100 ? "end" : "middle"} fontSize="12" fill="var(--color-texte-3)" className="nums">
            {v}
          </text>
        ))}
        {[0, SEUIL_SCORE, 100].map((v) => (
          <text key={`y${v}`} x={G - 6} y={py(v) + 4} textAnchor="end" fontSize="12" fill="var(--color-texte-3)" className="nums">
            {v}
          </text>
        ))}
        <text x={G + T / 2} y={H + T + 30} textAnchor="middle" fontSize="12" fontWeight="600" fill="var(--color-texte-3)">
          Fit
        </text>
        <text x={10} y={H + T / 2} textAnchor="middle" fontSize="12" fontWeight="600" fill="var(--color-texte-3)" transform={`rotate(-90 10 ${H + T / 2})`}>
          Intent
        </text>
        {/* Points. */}
        {ordonnes.map((l, i) => {
          const { x, y } = position(l);
          const c = POINT[l.priorite];
          const attenue = segment !== null && segment !== l.priorite;
          return (
            <circle
              key={l.id}
              ref={(el) => {
                refs.current[i] = el;
              }}
              cx={x}
              cy={y}
              r={3}
              fill={c.fill}
              stroke={c.stroke}
              strokeWidth={1}
              opacity={attenue ? 0.35 : 1}
              tabIndex={i === indexActif ? 0 : -1}
              role="button"
              aria-label={`${nomLead({ first_name: l.prenom, last_name: l.nom, email: l.email })}, ${l.entreprise ?? "entreprise inconnue"}, fit ${l.fit}, intent ${l.intent}, ${l.priorite}. Entrée pour ouvrir la ligne.`}
              className="cursor-pointer outline-none focus-visible:[stroke:var(--color-texte)] focus-visible:[stroke-width:2.5]"
              onMouseEnter={() => setSurvol(l)}
              onMouseLeave={() => setSurvol((s) => (s?.id === l.id ? null : s))}
              onFocus={() => {
                setActif(i);
                setSurvol(l);
              }}
              onBlur={() => setSurvol((s) => (s?.id === l.id ? null : s))}
              onClick={() => onPoint(l)}
              onKeyDown={(e) => surTouche(e, i)}
            />
          );
        })}
        {/* Noms des zones, au-dessus des points, avec un liseré pour rester lisibles. */}
        {zones(effectifs).map((z) => (
          <text
            key={`t${z.p}`}
            x={z.tx}
            y={z.ty}
            textAnchor={z.ancre}
            fontSize="12"
            fontWeight="600"
            fill="var(--color-texte-3)"
            stroke="var(--color-surface)"
            strokeWidth="3"
            paintOrder="stroke"
            pointerEvents="none"
          >
            {z.lignes.map((ligne, k) => (
              <tspan key={k} x={z.tx} dy={k === 0 ? 0 : 14}>
                {ligne}
              </tspan>
            ))}
          </text>
        ))}
      </svg>
      {leads.length === 0 ? (
        <div className="pointer-events-none absolute inset-x-[12%] top-[34%] rounded-ctl border border-filet bg-surface-pleine px-3 py-2.5 text-center">
          <p className="text-sm font-semibold">Aucun lead noté pour l&apos;instant</p>
          <p className="mt-0.5 text-xs text-texte-3">
            {enAttente > 0
              ? `Les ${enAttente} leads apparaîtront ici dès que n8n aura écrit leur fit et leur intent.`
              : "Chaque lead noté par n8n apparaîtra ici."}
          </p>
        </div>
      ) : null}
      {survol ? <Infobulle lead={survol} x={position(survol).x} y={position(survol).y} /> : null}
    </div>
  );
}

function Infobulle({ lead: l, x, y }: { lead: LigneLead; x: number; y: number }) {
  const aGauche = x > 200;
  return (
    <div
      role="tooltip"
      className="pointer-events-none absolute z-10 w-max max-w-[220px] rounded-ctl border border-filet bg-surface-pleine px-2.5 py-1.5 text-xs"
      style={{
        left: `${(x / 320) * 100}%`,
        top: `${(y / 320) * 100}%`,
        transform: `translate(${aGauche ? "calc(-100% - 8px)" : "8px"}, -50%)`,
      }}
    >
      <p className="font-semibold">{nomLead({ first_name: l.prenom, last_name: l.nom, email: l.email })}</p>
      <p className="text-texte-3">{l.entreprise ?? "Entreprise inconnue"}</p>
      <p className="text-texte-3">
        Fit {l.fit}, intent {l.intent}
      </p>
    </div>
  );
}

