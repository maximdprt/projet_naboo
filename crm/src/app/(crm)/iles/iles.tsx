"use client";

import { useMemo, useState } from "react";
import Link from "next/link";

export type AgentIle = {
  slug: string;
  journal: string;
  numero: number;
  nom: string;
  responsable: string;
  ile: "contrats" | "conquete" | "reclamations" | "comptes-rendus";
  statut: string;
  /** travaille : une action ou un test il y a moins de 15 minutes ; attend : une proposition à valider ;
   *  veille : publié, rien à faire ; atelier : pas encore publié. */
  etat: "travaille" | "attend" | "veille" | "atelier";
  bulle: string;
  aValider: number;
  derniere: string | null;
  version: string;
  tests: string | null;
};

export type Evenement = {
  id: number;
  quand: string;
  agent: string;
  agentNom: string;
  libelle: string;
  statut: string;
  compte: string | null;
  texte: string | null;
};

/*
 * La scène : l'illustration des quatre îles et de la tour de contrôle (public/iles-agents.jpg, 1344 × 756),
 * nettoyée de ses textes. Par-dessus, en SVG aux mêmes coordonnées : les bulles d'état, les noms, les zones cliquables
 * et les impulsions de données qui montent vers la tour quand un agent travaille. Tout ce qui est écrit vient du journal.
 */
const LARGEUR = 1344;
const HAUTEUR = 756;

type Place = {
  /** Contour cliquable de l'île. */
  zone: string;
  /** Bulle : centre, et pointe vers la tête du personnage. */
  bulle: [number, number];
  pointe: [number, number];
  /** Nom et responsable, sous l'île. */
  libelle: [number, number];
  /** Tête du personnage : là où s'affichent l'activité et le sommeil. */
  tete: [number, number];
  /** Trajet des données, du bord de la scène à l'île puis à la tour. */
  flux: string;
  couleurFlux: string;
};

const PLACES: Record<AgentIle["ile"], Place> = {
  contrats: {
    zone: "160,205 300,92 430,58 528,210 385,332 250,300",
    bulle: [482, 103],
    pointe: [455, 150],
    libelle: [343, 350],
    tete: [456, 160],
    flux: "M0,62 C80,100 140,140 196,176 M448,262 C500,290 548,312 604,342",
    couleurFlux: "#7fe7ef",
  },
  conquete: {
    zone: "818,205 1000,58 1184,205 1012,332 880,302",
    bulle: [1122, 84],
    pointe: [1090, 160],
    libelle: [1000, 350],
    tete: [1086, 168],
    flux: "M1344,62 C1260,100 1200,140 1150,176 M896,262 C840,290 790,312 742,342",
    couleurFlux: "#ffd38a",
  },
  reclamations: {
    zone: "160,560 330,416 528,560 362,672 230,642",
    bulle: [226, 425],
    pointe: [300, 460],
    libelle: [357, 694],
    tete: [456, 492],
    flux: "M0,718 C80,680 160,640 232,606 M480,520 C530,500 570,478 610,452",
    couleurFlux: "#7fe7ef",
  },
  "comptes-rendus": {
    zone: "818,560 1000,418 1184,560 1012,672 880,642",
    bulle: [1118, 432],
    pointe: [1100, 488],
    libelle: [987, 694],
    tete: [1092, 488],
    flux: "M1344,718 C1260,680 1180,640 1104,606 M846,520 C800,500 768,478 736,452",
    couleurFlux: "#ffd38a",
  },
};

/** Couleur des bulles selon l'état, dans l'esprit de l'illustration (menthe, pêche, lavande, sable). */
const BULLES: Record<AgentIle["etat"], { fond: string; texte: string; lueur: string }> = {
  veille: { fond: "#d4f2e4", texte: "#1f4a3d", lueur: "#8de3c0" },
  travaille: { fond: "#fbe3c2", texte: "#5a3a12", lueur: "#ffc27a" },
  attend: { fond: "#e6dcfb", texte: "#3b2a6b", lueur: "#b9a2ff" },
  atelier: { fond: "#efe6d6", texte: "#4a4033", lueur: "#d8c6a6" },
};

const ACCENTS: Record<AgentIle["ile"], string> = {
  contrats: "#a2de1e",
  conquete: "#f3bc77",
  reclamations: "#a98bff",
  "comptes-rendus": "#aabba5",
};

function Bulle({ agent, place }: { agent: AgentIle; place: Place }) {
  const style = BULLES[agent.etat];
  const texte = agent.bulle.length > 30 ? `${agent.bulle.slice(0, 29)}…` : agent.bulle;
  const l = Math.min(240, texte.length * 7 + 28);
  const [cx, cy] = place.bulle;
  return (
    <g>
      <path d={`M${cx},${cy + 12} Q${(cx + place.pointe[0]) / 2 + 10},${(cy + place.pointe[1]) / 2} ${place.pointe[0]},${place.pointe[1]}`} fill="none" stroke="#f2f2ec" strokeOpacity={0.8} strokeWidth={1.5} />
      <circle cx={place.pointe[0]} cy={place.pointe[1]} r={2.5} fill="#f2f2ec" />
      <rect x={cx - l / 2 - 3} y={cy - 16} width={l + 6} height={32} rx={12} fill={style.lueur} opacity={0.35} filter="url(#ile-flou)" />
      <rect x={cx - l / 2} y={cy - 13} width={l} height={26} rx={10} fill={style.fond} />
      <text x={cx} y={cy + 4.5} textAnchor="middle" fontSize={13} fontWeight={600} fill={style.texte}>
        {texte}
      </text>
    </g>
  );
}

const ETATS: Record<AgentIle["etat"], { libelle: string; classe: string }> = {
  travaille: { libelle: "Au travail", classe: "bg-elan-clair text-elan-texte" },
  attend: { libelle: "Attend ton oui", classe: "bg-cours-clair text-cours" },
  veille: { libelle: "En veille", classe: "bg-white/[0.06] text-texte-3" },
  atelier: { libelle: "En construction", classe: "bg-ouvrir-clair text-ouvrir-texte" },
};

const relatif = new Intl.RelativeTimeFormat("fr", { numeric: "auto" });
/** « il y a 5 minutes », calculé par rapport à l'heure du serveur : même texte au rendu serveur et client. */
function ilYa(iso: string | null, maintenant: number): string {
  if (!iso) return "aucune action";
  const min = Math.round((new Date(iso).getTime() - maintenant) / 60_000);
  if (Math.abs(min) < 60) return relatif.format(min, "minute");
  const h = Math.round(min / 60);
  if (Math.abs(h) < 48) return relatif.format(h, "hour");
  return relatif.format(Math.round(h / 24), "day");
}

export function IlesAgents({ agents, evenements, maintenant }: { agents: AgentIle[]; evenements: Evenement[]; maintenant: number }) {
  const [choisi, setChoisi] = useState<string | null>(null);
  const [survol, setSurvol] = useState<string | null>(null);
  const agentSurvol = agents.find((a) => a.slug === survol);
  const agentChoisi = agents.find((a) => a.slug === choisi);
  const flux = useMemo(() => (choisi ? evenements.filter((e) => e.agent === choisi) : evenements).slice(0, 12), [choisi, evenements]);
  const nomChoisi = agents.find((a) => a.slug === choisi)?.nom;

  return (
    <div className="grid grid-cols-12 gap-6">
      <section className="verre relative col-span-12 overflow-hidden rounded-panel" aria-label="Les îles des quatre agents">
        <style>{CSS}</style>
        <div className="relative">
          {/* eslint-disable-next-line @next/next/no-img-element -- image fixe de la scène, servie depuis public */}
          <img src="/iles-agents.jpg" alt="" width={LARGEUR} height={HAUTEUR} className="block h-auto w-full select-none" draggable={false} />
          <svg viewBox={`0 0 ${LARGEUR} ${HAUTEUR}`} className="absolute inset-0 h-full w-full" role="img" aria-label="Les quatre îles des agents autour de la tour de contrôle">
            <defs>
              <filter id="ile-flou" x="-30%" y="-80%" width="160%" height="260%">
                <feGaussianBlur stdDeviation="6" />
              </filter>
              <filter id="ile-halo" x="-30%" y="-30%" width="160%" height="160%">
                <feGaussianBlur stdDeviation="28" />
              </filter>
              <filter id="ile-lueur" x="-50%" y="-50%" width="200%" height="200%">
                <feGaussianBlur stdDeviation="2.5" />
              </filter>
            </defs>

            {/* La tour : le CRM, où arrivent les données des agents */}
            <circle cx={672} cy={190} r={34} fill="#ffd38a" opacity={0.35} filter="url(#ile-flou)" className="ile-phare" />
            <g>
              <text x={672} y={552} textAnchor="middle" fontSize={15} fontWeight={600} fill="#f2f2ec">
                Tour de contrôle Naboo
              </text>
              <text x={672} y={570} textAnchor="middle" fontSize={12.5} fill="#c9cbd1">
                Le CRM : toutes les données des agents
              </text>
            </g>

            {agents.map((agent) => {
              const place = PLACES[agent.ile];
              const actif = choisi === agent.slug;
              // Les données circulent en permanence ; plus vite quand l'agent agit ou attend une décision.
              const rythme = agent.etat === "travaille" || agent.etat === "attend" ? 2.4 : agent.etat === "veille" ? 4.2 : 6;
              return (
                <g
                  key={agent.slug}
                  className="ile-zone"
                  onClick={() => setChoisi(actif ? null : agent.slug)}
                  onMouseEnter={() => setSurvol(agent.slug)}
                  onMouseLeave={() => setSurvol(null)}
                  onFocus={() => setSurvol(agent.slug)}
                  onBlur={() => setSurvol(null)}
                  role="button"
                  tabIndex={0}
                  aria-pressed={actif}
                  aria-label={`${agent.nom}, ${ETATS[agent.etat].libelle.toLowerCase()} : ${agent.bulle}`}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setChoisi(actif ? null : agent.slug);
                    }
                  }}
                >
                  {/* Sélection : un halo de la couleur de l'agent sous l'île ; le contour sert de zone cliquable */}
                  <ellipse cx={place.libelle[0]} cy={place.libelle[1] - 120} rx={210} ry={115} fill={ACCENTS[agent.ile]} opacity={actif ? 0.22 : 0} filter="url(#ile-halo)" className="ile-halo" />
                  <polygon points={place.zone} fill="#ffffff" fillOpacity={0} className="ile-contour" />

                  {/* Les données qui montent vers la tour, en continu */}
                  {[0, 1, 2, 3].map((k) => (
                    <circle key={k} r={k % 2 ? 2.4 : 3.4} fill={place.couleurFlux} filter="url(#ile-lueur)" className="ile-impulsion">
                      <animateMotion dur={`${rythme}s`} begin={`${(-k * rythme) / 4}s`} repeatCount="indefinite" path={place.flux} />
                    </circle>
                  ))}

                  {agent.etat !== "atelier" ? (
                    <g transform={`translate(${place.tete[0] + 22}, ${place.tete[1] - 26})`}>
                      <rect x={-16} y={-10} width={32} height={18} rx={9} fill="#f2f2ec" opacity={0.92} />
                      {[0, 1, 2].map((k) => (
                        <circle key={k} cx={-7 + k * 7} cy={-1} r={2.2} fill="#4a4033" className="ile-point" style={{ animationDelay: `${k * 0.18}s` }} />
                      ))}
                    </g>
                  ) : null}
                  {agent.etat === "atelier" ? (
                    <g transform={`translate(${place.tete[0] + 24}, ${place.tete[1] - 28})`}>
                      <circle r={11} fill="#efe6d6" opacity={0.95} />
                      <circle r={6} fill="none" stroke="#4a4033" strokeWidth={3} strokeDasharray="3 2.3" className="ile-engrenage" />
                      <circle r={2} fill="#4a4033" />
                    </g>
                  ) : null}
                  {agent.etat === "attend" ? (
                    <g className="ile-balise" transform={`translate(${place.tete[0] + 26}, ${place.tete[1] - 34})`}>
                      <polygon points="0,-14 11,0 0,14 -11,0" fill="#a98bff" stroke="#efe9ff" strokeWidth={1.5} />
                      <text y={4.5} textAnchor="middle" fontSize={12} fontWeight={700} fill="#16112a">
                        {agent.aValider}
                      </text>
                    </g>
                  ) : null}

                  <Bulle agent={agent} place={place} />

                  <text x={place.libelle[0]} y={place.libelle[1]} textAnchor="middle" fontSize={16} fontWeight={600} fill="#f2f2ec">
                    {agent.numero}. {agent.nom}
                  </text>
                  <text x={place.libelle[0]} y={place.libelle[1] + 18} textAnchor="middle" fontSize={13} fill="#c9cbd1">
                    {agent.responsable}, {ETATS[agent.etat].libelle.toLowerCase()}, {agent.version}
                  </text>
                </g>
              );
            })}

            <text x={672} y={730} textAnchor="middle" fontSize={13} fill="#c9cbd1">
              Clique sur une île pour ouvrir la fiche de son agent
            </text>
          </svg>

          {agentSurvol && agentSurvol.slug !== choisi ? (
            <div
              role="tooltip"
              className="verre verre-dense pointer-events-none absolute w-64 -translate-x-1/2 rounded-ctl px-3 py-2.5 text-xs"
              style={{
                left: `${(PLACES[agentSurvol.ile].libelle[0] / LARGEUR) * 100}%`,
                top: `${((PLACES[agentSurvol.ile].libelle[1] - 120) / HAUTEUR) * 100}%`,
              }}
            >
              <p className="text-sm font-semibold">{agentSurvol.nom}</p>
              <p className="mt-0.5 text-texte-2">{agentSurvol.responsable}, {agentSurvol.tests ?? agentSurvol.version}</p>
              <p className="mt-1.5">
                <span className={`inline-flex h-5 items-center rounded-[6px] px-1.5 font-semibold ${ETATS[agentSurvol.etat].classe}`}>{ETATS[agentSurvol.etat].libelle}</span>
                <span className="ml-2 text-texte-2">dernière action {ilYa(agentSurvol.derniere, maintenant)}</span>
              </p>
            </div>
          ) : null}

        </div>
      </section>

      <div className="col-span-12 grid content-start gap-6 md:grid-cols-2">
        {agentChoisi ? (
            <section className="verre rounded-panel p-4" aria-live="polite" aria-label="Fiche de l'agent">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs text-texte-2">Agent {agentChoisi.numero}, {agentChoisi.responsable}</p>
                  <h3 className="mt-0.5 text-base font-semibold">{agentChoisi.nom}</h3>
                </div>
                <button type="button" onClick={() => setChoisi(null)} className="shrink-0 rounded-ctl px-2 py-1 text-xs text-texte-2 hover:bg-white/[0.06] hover:text-texte">
                  Fermer
                </button>
              </div>
              <span className={`mt-3 inline-flex h-6 items-center rounded-ctl px-2 text-xs font-semibold ${ETATS[agentChoisi.etat].classe}`}>{ETATS[agentChoisi.etat].libelle}</span>
              <p className="mt-2 text-sm">{agentChoisi.bulle}</p>
              <dl className="mt-3 space-y-1.5 border-t border-filet pt-3 text-xs">
                <div className="flex justify-between gap-3"><dt className="text-texte-2">Version</dt><dd className="font-semibold">{agentChoisi.version}</dd></div>
                <div className="flex justify-between gap-3"><dt className="text-texte-2">Tests</dt><dd className="font-semibold">{agentChoisi.tests ?? "pas encore lancés"}</dd></div>
                <div className="flex justify-between gap-3"><dt className="text-texte-2">Dernière action</dt><dd className="font-semibold">{ilYa(agentChoisi.derniere, maintenant)}</dd></div>
                <div className="flex justify-between gap-3"><dt className="text-texte-2">À valider</dt><dd className="font-semibold">{agentChoisi.aValider}</dd></div>
              </dl>
              <div className="mt-4 flex flex-wrap gap-2">
                <Link href={`/agents/${agentChoisi.slug}`} className="inline-flex h-8 items-center rounded-ctl border border-elan-texte bg-elan px-3 text-xs font-semibold text-encre hover:bg-[#b3e64a]">
                  Ouvrir dans le studio
                </Link>
                <Link href={`/agents/${agentChoisi.slug}?onglet=journal&periode=tout`} className="inline-flex h-8 items-center rounded-ctl border border-filet px-3 text-xs font-semibold hover:border-texte-2">
                  Voir le journal
                </Link>
              </div>
            </section>
          ) : (
        <section className="verre rounded-panel" aria-labelledby="titre-agents">
          <h2 id="titre-agents" className="border-b border-filet px-4 py-3 text-base font-semibold">
            Les agents
          </h2>
          <ul className="divide-y divide-filet">
            {agents.map((a) => (
              <li key={a.slug}>
                <button
                  type="button"
                  onClick={() => setChoisi(choisi === a.slug ? null : a.slug)}
                  aria-pressed={choisi === a.slug}
                  className={`flex w-full items-start gap-3 px-4 py-3 text-left transition-colors duration-150 ease-out hover:bg-white/[0.04] ${choisi === a.slug ? "bg-white/[0.06]" : ""}`}
                >
                  <span aria-hidden className="mt-1.5 size-2.5 shrink-0 rounded-[3px]" style={{ backgroundColor: ACCENTS[a.ile] }} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{a.nom}</span>
                    <span className="block text-xs text-texte-2">
                      {a.responsable}, {a.tests ?? a.version}, {ilYa(a.derniere, maintenant)}
                    </span>
                  </span>
                  <span className={`inline-flex h-6 shrink-0 items-center rounded-ctl px-2 text-xs font-semibold ${ETATS[a.etat].classe}`}>{ETATS[a.etat].libelle}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
        )}

        <section className="verre rounded-panel" aria-labelledby="titre-activite">
          <div className="flex items-center justify-between gap-3 border-b border-filet px-4 py-3">
            <h2 id="titre-activite" className="text-base font-semibold">
              Activité récente
            </h2>
            {choisi ? (
              <button type="button" onClick={() => setChoisi(null)} className="text-xs text-texte-2 underline decoration-filet hover:text-texte">
                Tous les agents
              </button>
            ) : null}
          </div>
          {flux.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-texte-2">
              {nomChoisi ? `${nomChoisi} n'a encore rien écrit dans le journal.` : "Le journal des agents est vide pour l'instant."}
            </p>
          ) : (
            <ul className="divide-y divide-filet">
              {flux.map((e) => {
                const agent = agents.find((a) => a.slug === e.agent);
                return (
                  <li key={e.id} className="px-4 py-3">
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="flex min-w-0 items-center gap-2 text-sm font-semibold">
                        <span aria-hidden className="size-2 shrink-0 rounded-[2px]" style={{ backgroundColor: agent ? ACCENTS[agent.ile] : "#6b6d76" }} />
                        <span className="truncate">{e.libelle}</span>
                      </span>
                      <span className="shrink-0 text-xs text-texte-2">{ilYa(e.quand, maintenant)}</span>
                    </div>
                    <p className="mt-1 line-clamp-2 text-xs text-texte-2">
                      {[e.compte, e.texte].filter(Boolean).join(" : ") || e.agentNom}
                    </p>
                    <p className="mt-1 text-xs text-texte-3">{e.statut}</p>
                  </li>
                );
              })}
            </ul>
          )}
          <div className="border-t border-filet px-4 py-3">
            <Link href={choisi ? `/agents/${choisi}` : "/agents"} className="text-xs text-texte-2 underline decoration-filet hover:text-texte hover:decoration-texte">
              {choisi ? "Ouvrir cet agent dans le studio" : "Ouvrir le studio des agents"}
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}

/* Animations : les îles flottent, les personnages marchent entre leur poste et leur relais.
   Tout s'arrête si l'utilisateur demande moins de mouvement. */
const CSS = `
.ile-zone { cursor: pointer; outline: none; }
.ile-zone:hover .ile-halo { opacity: 0.12; }
.ile-zone:focus-visible .ile-contour { stroke: #f2f2ec; stroke-width: 2; stroke-opacity: 0.8; }
.ile-halo { transition: opacity 200ms ease-out; }
.ile-point { animation: ile-point 1.1s ease-in-out infinite; }
@keyframes ile-point { 0%, 100% { opacity: 0.25; transform: translateY(0); } 40% { opacity: 1; transform: translateY(-2px); } }
.ile-zz { animation: ile-zz 2.6s ease-in-out infinite; }
@keyframes ile-zz { 0%, 100% { opacity: 0.25; } 50% { opacity: 0.95; } }
.ile-engrenage { transform-box: fill-box; transform-origin: center; animation: ile-tourne 3s linear infinite; }
@keyframes ile-tourne { to { transform: rotate(360deg); } }
.ile-phare { animation: ile-phare 3s ease-in-out infinite; }
@keyframes ile-phare { 0%, 100% { opacity: 0.2; } 50% { opacity: 0.55; } }
.ile-balise { animation: ile-balise 2.4s ease-in-out infinite; }
@keyframes ile-balise { 0%, 100% { translate: 0 0; } 50% { translate: 0 -5px; } }
@media (prefers-reduced-motion: reduce) {
  .ile-point, .ile-zz, .ile-engrenage { transform-box: fill-box; transform-origin: center; animation: ile-tourne 3s linear infinite; }
@keyframes ile-tourne { to { transform: rotate(360deg); } }
.ile-phare { animation: ile-phare 3s ease-in-out infinite; }
@keyframes ile-phare { 0%, 100% { opacity: 0.2; } 50% { opacity: 0.55; } }
.ile-balise { animation: none; }
  .ile-impulsion { display: none; }
}
`;
