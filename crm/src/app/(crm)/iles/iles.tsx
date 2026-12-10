"use client";

import { useMemo, useState, type CSSProperties, type ReactNode } from "react";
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

/* ─── Projection isométrique ─── */
const TW = 64; // largeur d'une case
const TH = 32; // hauteur d'une case
const N = 5; // une île fait 5 × 5 cases
type P = [number, number];
const proj = (ox: number, oy: number, i: number, j: number, k = 0): P => [ox + ((i - j) * TW) / 2, oy + ((i + j) * TH) / 2 - k];
const pts = (l: P[]) => l.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** Une boîte isométrique posée sur l'île : dessus, face gauche, face droite. */
function Boite({ o, i, j, w, d, h, dessus, gauche, droite, k = 0 }: { o: P; i: number; j: number; w: number; d: number; h: number; dessus: string; gauche: string; droite: string; k?: number }) {
  const [ox, oy] = o;
  const p = (a: number, b: number, c: number) => proj(ox, oy, a, b, c);
  return (
    <g>
      <polygon points={pts([p(i, j + d, k), p(i + w, j + d, k), p(i + w, j + d, k + h), p(i, j + d, k + h)])} fill={gauche} />
      <polygon points={pts([p(i + w, j, k), p(i + w, j + d, k), p(i + w, j + d, k + h), p(i + w, j, k + h)])} fill={droite} />
      <polygon points={pts([p(i, j, k + h), p(i + w, j, k + h), p(i + w, j + d, k + h), p(i, j + d, k + h)])} fill={dessus} />
    </g>
  );
}

/** Un palmier : tronc courbe, palmes en éventail. Le décor répond au fond (un riad au bord d'un bassin). */
function Sapin({ o, i, j, h = 34 }: { o: P; i: number; j: number; h?: number }) {
  const [x, y] = proj(o[0], o[1], i, j);
  const H = h * 1.6;
  const tx = x + 6;
  const ty = y - H;
  const palmes = [-160, -125, -90, -55, -20, 15, 200];
  return (
    <g>
      <ellipse cx={x + 4} cy={y} rx={12} ry={4.5} fill="#000" opacity={0.28} />
      <path d={`M${x - 2.5},${y} Q${x + 1},${y - H * 0.55} ${tx - 1.5},${ty} L${tx + 1.5},${ty} Q${x + 5},${y - H * 0.55} ${x + 2.5},${y} Z`} fill="url(#ile-tronc)" />
      {palmes.map((a, k) => {
        const r = (a * Math.PI) / 180;
        const L = 17 + (k % 3) * 3;
        // Arrondis : Math.cos ne donne pas les mêmes derniers chiffres côté serveur et côté navigateur.
        const f = (v: number) => Math.round(v * 10) / 10;
        const ex = f(tx + Math.cos(r) * L);
        const ey = f(ty + Math.sin(r) * L * 0.6 + 7);
        const cx = f(tx + Math.cos(r) * L * 0.55);
        const cy = f(ty + Math.sin(r) * L * 0.6 - 5);
        return <path key={a} d={`M${tx},${ty} Q${cx},${cy} ${ex},${ey} Q${cx + 2},${cy + 5} ${tx},${ty + 2} Z`} fill={k % 2 ? "#2f5a3c" : "#3d7048"} />;
      })}
      <circle cx={tx} cy={ty + 1} r={2.2} fill="#5a3b26" />
    </g>
  );
}

/** Un petit bassin turquoise, comme dans les lieux de Naboo. */
function Bassin({ o, i, j, w, d }: { o: P; i: number; j: number; w: number; d: number }) {
  const p = (a: number, b: number, c = 0) => proj(o[0], o[1], a, b, c);
  return (
    <g>
      <polygon points={pts([p(i - 0.12, j - 0.12, 0.5), p(i + w + 0.12, j - 0.12, 0.5), p(i + w + 0.12, j + d + 0.12, 0.5), p(i - 0.12, j + d + 0.12, 0.5)])} fill="#e9dcc6" />
      <polygon points={pts([p(i, j), p(i + w, j), p(i + w, j + d), p(i, j + d)])} fill="url(#ile-eau)" />
      <polyline points={pts([p(i, j + d), p(i, j), p(i + w, j)])} fill="none" stroke="#0f3a44" strokeOpacity={0.5} strokeWidth={2} />
      <path className="ile-reflet" d={`M${p(i + w * 0.3, j + d * 0.5)[0]},${p(i + w * 0.3, j + d * 0.5)[1]} l14,4`} stroke="#d9fbff" strokeOpacity={0.7} strokeWidth={1.5} strokeLinecap="round" />
    </g>
  );
}

function Fenetre({ x, y, w = 7, h = 6 }: { x: number; y: number; w?: number; h?: number }) {
  return <rect x={x} y={y} width={w} height={h} rx={1} fill="#F7C98E" opacity={0.92} />;
}

/** Le socle de l'île : herbe en dégradé, deux strates de terre, roche suspendue. */
function Socle({ o, accent }: { o: P; accent: string }) {
  const [ox, oy] = o;
  const D = 22;
  const p = (a: number, b: number, c = 0) => proj(ox, oy, a, b, c);
  const [gx, gy] = p(0, N, -D);
  const [bx, by] = p(N, N, -D);
  const [dx, dy] = p(N, 0, -D);
  const roche: P[] = [
    [gx, gy],
    [gx + 34, gy + 22],
    [gx + 66, gy + 26],
    [bx - 40, by + 44],
    [bx - 10, by + 70],
    [bx + 14, by + 54],
    [bx + 40, by + 44],
    [dx - 58, dy + 30],
    [dx - 26, dy + 18],
    [dx, dy],
    [bx, by],
  ];
  const lignes = Array.from({ length: N - 1 }, (_, k) => k + 1);
  return (
    <g>
      <polygon points={pts(roche)} fill="url(#ile-roche)" />
      <polygon points={pts([[bx, by], [bx - 40, by + 44], [bx - 10, by + 70], [bx + 14, by + 54]])} fill="#1d151d" opacity={0.6} />
      {/* Terre : deux strates par face, la face droite dans l'ombre */}
      <polygon points={pts([p(0, N), p(N, N), p(N, N, -D), p(0, N, -D)])} fill="#8a5a3f" />
      <polygon points={pts([p(0, N, -12), p(N, N, -12), p(N, N, -D), p(0, N, -D)])} fill="#6f4631" />
      <polygon points={pts([p(N, 0), p(N, N), p(N, N, -D), p(N, 0, -D)])} fill="#6b432f" />
      <polygon points={pts([p(N, 0, -12), p(N, N, -12), p(N, N, -D), p(N, 0, -D)])} fill="#553524" />
      {/* Bord d'herbe */}
      <polygon points={pts([p(0, N), p(N, N), p(N, N, -6), p(0, N, -6)])} fill="#5b7f45" />
      <polygon points={pts([p(N, 0), p(N, N), p(N, N, -6), p(N, 0, -6)])} fill="#4a6a38" />
      <polygon points={pts([p(0, 0), p(N, 0), p(N, N), p(0, N)])} fill="url(#ile-herbe)" />
      {lignes.map((k) => (
        <g key={k} stroke="#ffffff" strokeOpacity={0.05} strokeWidth={1}>
          <line x1={p(k, 0)[0]} y1={p(k, 0)[1]} x2={p(k, N)[0]} y2={p(k, N)[1]} />
          <line x1={p(0, k)[0]} y1={p(0, k)[1]} x2={p(N, k)[0]} y2={p(N, k)[1]} />
        </g>
      ))}
      <polyline points={pts([p(0, N), p(0, 0), p(N, 0)])} fill="none" stroke="#a9c98a" strokeWidth={1.5} opacity={0.55} />
      {/* Allée de dalles claires, de la porte au poste de travail */}
      <polygon points={pts([p(1.6, 2.4), p(3.6, 2.4), p(3.6, 2.9), p(1.6, 2.9)])} fill="#e9dcc6" opacity={0.42} />
      <polygon points={pts([p(3.1, 1.2), p(3.6, 1.2), p(3.6, 4), p(3.1, 4)])} fill="#e9dcc6" opacity={0.42} />
      {/* Fleurs : quelques touches de la couleur de l'agent */}
      {[[0.4, 1.8], [2.2, 4.6], [4.6, 1.6], [1.0, 3.2]].map(([a, b]) => (
        <circle key={`${a}-${b}`} cx={p(a, b)[0]} cy={p(a, b)[1]} r={2.2} fill={accent} opacity={0.85} />
      ))}
    </g>
  );
}

/** Nuages qui passent sous les îles. */
function Nuages() {
  const nuages: [number, number, number][] = [
    [140, 430, 1],
    [620, 330, 0.8],
    [1040, 640, 1.2],
    [700, 760, 0.9],
  ];
  return (
    <g>
      {nuages.map(([x, y, e], k) => (
        <g key={k} className="ile-nuage" style={{ animationDelay: `${-k * 9}s` }} opacity={0.32}>
          <ellipse cx={x} cy={y} rx={70 * e} ry={18 * e} fill="#f4e6d8" opacity={0.18} />
          <ellipse cx={x - 30 * e} cy={y - 8 * e} rx={36 * e} ry={16 * e} fill="#f4e6d8" opacity={0.16} />
          <ellipse cx={x + 26 * e} cy={y - 10 * e} rx={42 * e} ry={18 * e} fill="#f4e6d8" opacity={0.16} />
        </g>
      ))}
    </g>
  );
}

/* ─── Les décors de chaque île ─── */
function DecorContrats({ o }: { o: P }) {
  const [wx, wy] = proj(o[0], o[1], 0.7, 2.0, 18);
  return (
    <g>
      <Bassin o={o} i={1.0} j={3.3} w={1.6} d={0.9} />
      <Boite o={o} i={0.6} j={0.5} w={2} d={1.5} h={44} dessus="#3a2a28" gauche="#f0dcc4" droite="#d8bfa3" />
      <Boite o={o} i={0.5} j={0.4} w={2.2} d={1.7} h={6} k={44} dessus="#87b81a" gauche="#a2de1e" droite="#7fb012" />
      <Fenetre x={wx + 4} y={wy - 12} />
      <Fenetre x={wx + 18} y={wy - 5} />
      <Fenetre x={wx + 32} y={wy + 2} />
      {/* Le bureau du KAM et la boîte aux lettres des contrats */}
      <Boite o={o} i={3.3} j={1.0} w={1} d={0.6} h={14} dessus="#8a6a4f" gauche="#6d523d" droite="#5a4332" />
      <Boite o={o} i={3.55} j={1.1} w={0.4} d={0.3} h={8} k={14} dessus="#cfe8ff" gauche="#2a2e3a" droite="#23262f" />
      <Boite o={o} i={3.9} j={3.6} w={0.4} d={0.4} h={24} dessus="#a2de1e" gauche="#7fb012" droite="#6b9610" />
      <Sapin o={o} i={0.6} j={4.1} />
      <Sapin o={o} i={1.4} j={4.5} h={28} />
      <Sapin o={o} i={4.4} j={0.6} h={30} />
    </g>
  );
}

function DecorConquete({ o }: { o: P }) {
  const [tx, ty] = proj(o[0], o[1], 1.45, 1.45, 96);
  const [gx, gy] = proj(o[0], o[1], 3.7, 1.4, 18);
  return (
    <g>
      <Bassin o={o} i={2.4} j={3.6} w={1.0} d={0.8} />
      <Boite o={o} i={1} j={1} w={0.9} d={0.9} h={88} dessus="#f3bc77" gauche="#ece7dc" droite="#d2ccbf" />
      <Boite o={o} i={0.95} j={0.95} w={1} d={1} h={10} k={88} dessus="#2c2f3b" gauche="#f3bc77" droite="#d99c56" />
      <circle cx={tx} cy={ty + 12} r={30} fill="#F7C98E" opacity={0.12} />
      <circle cx={tx} cy={ty + 12} r={6} fill="#ffe2b3" />
      {/* Le globe des 405 cibles */}
      <rect x={gx - 1.5} y={gy} width={3} height={16} fill="#4a3428" />
      <circle cx={gx} cy={gy - 6} r={11} fill="#3d6f8f" />
      <path d={`M${gx - 11},${gy - 6} Q${gx},${gy - 12} ${gx + 11},${gy - 6} M${gx},${gy - 17} Q${gx - 6},${gy - 6} ${gx},${gy + 5}`} fill="none" stroke="#9cd0e6" strokeWidth={1} />
      <Boite o={o} i={3.4} j={3.4} w={0.9} d={0.5} h={12} dessus="#8a6a4f" gauche="#6d523d" droite="#5a4332" />
      <Sapin o={o} i={0.5} j={3.6} />
      <Sapin o={o} i={4.3} j={2.6} h={28} />
      <Sapin o={o} i={1.3} j={4.4} h={30} />
    </g>
  );
}

function DecorReclamations({ o }: { o: P }) {
  const [lx, ly] = proj(o[0], o[1], 3.9, 1.0, 0);
  const [wx, wy] = proj(o[0], o[1], 0.8, 2.1, 20);
  return (
    <g>
      <Bassin o={o} i={1.2} j={3.4} w={1.3} d={0.8} />
      <Boite o={o} i={0.7} j={0.7} w={1.4} d={1.4} h={52} dessus="#3a2a28" gauche="#efd9c0" droite="#d6bc9f" />
      <Boite o={o} i={0.6} j={0.6} w={1.6} d={1.6} h={8} k={52} dessus="#a98bff" gauche="#7f5ce0" droite="#6847c4" />
      <Fenetre x={wx + 6} y={wy - 8} w={9} h={9} />
      <Fenetre x={wx + 24} y={wy + 1} w={9} h={9} />
      {/* Le réverbère de l'astreinte, allumé la nuit */}
      <circle cx={lx} cy={ly - 46} r={34} fill="#F7C98E" opacity={0.13} />
      <rect x={lx - 1.5} y={ly - 46} width={3} height={46} fill="#2a2d38" />
      <circle cx={lx} cy={ly - 48} r={5} fill="#ffe2b3" />
      <Boite o={o} i={3.2} j={3.3} w={1.1} d={0.4} h={9} dessus="#8a6a4f" gauche="#6d523d" droite="#5a4332" />
      <Sapin o={o} i={4.4} j={4.2} h={30} />
      <Sapin o={o} i={0.6} j={4.2} />
    </g>
  );
}

function DecorComptesRendus({ o }: { o: P }) {
  const [wx, wy] = proj(o[0], o[1], 0.6, 1.9, 14);
  const pile = (i: number, j: number, n: number) =>
    Array.from({ length: n }).map((_, k) => <Boite key={k} o={o} i={i} j={j} w={0.36} d={0.26} h={3} k={14 + k * 3.5} dessus="#f4f1e8" gauche="#d9d4c6" droite="#c4bfb1" />);
  return (
    <g>
      <Bassin o={o} i={1.6} j={3.5} w={1.2} d={0.8} />
      <Boite o={o} i={0.5} j={0.6} w={2.1} d={1.3} h={40} dessus="#3a2a28" gauche="#f0dcc4" droite="#d8bfa3" />
      <Boite o={o} i={0.4} j={0.5} w={2.3} d={1.5} h={6} k={40} dessus="#aabba5" gauche="#8a9b85" droite="#73846f" />
      <Fenetre x={wx + 6} y={wy - 9} />
      <Fenetre x={wx + 20} y={wy - 2} />
      <Fenetre x={wx + 34} y={wy + 5} />
      {/* La table des comptes rendus, et ses piles de notes */}
      <Boite o={o} i={3.2} j={1.1} w={1.2} d={0.7} h={14} dessus="#8a6a4f" gauche="#6d523d" droite="#5a4332" />
      {pile(3.3, 1.2, 3)}
      {pile(3.8, 1.3, 2)}
      <Boite o={o} i={3.8} j={3.6} w={0.5} d={0.5} h={20} dessus="#aabba5" gauche="#8a9b85" droite="#73846f" />
      <Sapin o={o} i={0.7} j={4.3} h={30} />
      <Sapin o={o} i={4.4} j={0.5} />
    </g>
  );
}

const DECORS: Record<AgentIle["ile"], (p: { o: P }) => ReactNode> = {
  contrats: DecorContrats,
  conquete: DecorConquete,
  reclamations: DecorReclamations,
  "comptes-rendus": DecorComptesRendus,
};

const ACCENTS: Record<AgentIle["ile"], string> = {
  contrats: "#a2de1e",
  conquete: "#f3bc77",
  reclamations: "#a98bff",
  "comptes-rendus": "#aabba5",
};

/** Où sont posées les îles dans la scène (sommet arrière de l'île), et les deux postes du personnage. */
const PLACES: Record<AgentIle["ile"], { o: P; poste: [number, number]; relais: [number, number] }> = {
  contrats: { o: [310, 110], poste: [3.0, 1.9], relais: [3.6, 3.4] },
  conquete: { o: [890, 140], poste: [2.2, 2.1], relais: [3.6, 2.2] },
  reclamations: { o: [330, 470], poste: [2.6, 2.6], relais: [3.4, 1.6] },
  "comptes-rendus": { o: [910, 490], poste: [3.0, 2.0], relais: [3.5, 3.4] },
};

/* ─── Le personnage ─── */
function Personnage({ agent, o, poste, relais }: { agent: AgentIle; o: P; poste: [number, number]; relais: [number, number] }) {
  const a = proj(o[0], o[1], ...poste);
  const b = proj(o[0], o[1], ...relais);
  const bouge = agent.etat === "travaille" || agent.etat === "veille";
  const depart = agent.etat === "attend" ? b : a;
  const sens = b[0] >= a[0] ? 1 : -1;
  const accent = ACCENTS[agent.ile];
  const bulle = agent.bulle.length > 34 ? `${agent.bulle.slice(0, 33)}…` : agent.bulle;
  const largeur = Math.min(230, bulle.length * 6.3 + 20);
  const style = {
    "--ax": `${a[0]}px`,
    "--ay": `${a[1]}px`,
    "--bx": `${b[0]}px`,
    "--by": `${b[1]}px`,
    "--d": sens,
    transform: `translate(${depart[0]}px, ${depart[1]}px)`,
  } as CSSProperties;

  return (
    <g className={bouge ? (agent.etat === "travaille" ? "ile-marche ile-vite" : "ile-marche ile-lent") : ""} style={style}>
      <g className={bouge ? "ile-sens" : ""} style={{ transform: `scaleX(${agent.etat === "attend" ? -sens : sens}) scale(1.15)` }}>
        <g className={bouge ? "ile-pas" : agent.etat === "atelier" ? "ile-souffle" : ""}>
          <ellipse cx={0} cy={0} rx={9} ry={3.5} fill="#000" opacity={0.3} />
          <rect className={bouge ? "ile-jambe" : ""} x={-4.5} y={-10} width={3.5} height={10} rx={1.5} fill="#262836" />
          <rect className={bouge ? "ile-jambe ile-jambe-2" : ""} x={1} y={-10} width={3.5} height={10} rx={1.5} fill="#262836" />
          <rect className={bouge ? "ile-bras" : ""} x={-10} y={-22} width={3.5} height={11} rx={1.75} fill={accent} opacity={0.85} />
          <rect className={bouge ? "ile-bras ile-bras-2" : ""} x={6.5} y={-22} width={3.5} height={11} rx={1.75} fill={accent} opacity={0.85} />
          <rect x={-7.5} y={-24} width={15} height={16} rx={5.5} fill={accent} />
          <rect x={-7.5} y={-14} width={15} height={6} rx={2} fill="#000" opacity={0.12} />
          <circle cx={0} cy={-31} r={7.5} fill="#e9c6a2" />
          <path d="M-7.5,-32 Q-7,-40 0,-40 Q7.5,-40 7.5,-33 Q3,-36 -2,-34.5 Q-5,-33.5 -7.5,-32 Z" fill="#2b1f19" />
          <circle cx={3.2} cy={-30.5} r={1.1} fill="#1b1410" />
          {agent.etat === "attend" ? <rect x={6} y={-40} width={11} height={14} rx={2} fill="#f4f1e8" stroke="#a98bff" strokeWidth={1.5} /> : null}
        </g>
      </g>
      {agent.etat === "atelier" ? (
        <text x={12} y={-40} fontSize={12} fill="#d2d3cb" className="ile-zz">
          z z
        </text>
      ) : null}
      <g transform={`translate(${-largeur / 2}, -70)`}>
        <rect width={largeur} height={22} rx={8} fill="rgb(14 15 22 / 0.82)" stroke="rgb(255 255 255 / 0.14)" />
        <path d={`M${largeur / 2 - 5},22 L${largeur / 2},28 L${largeur / 2 + 5},22 Z`} fill="rgb(14 15 22 / 0.82)" />
        <text x={largeur / 2} y={15} textAnchor="middle" fontSize={11} fill="#f2f2ec">
          {bulle}
        </text>
      </g>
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
  const flux = useMemo(() => (choisi ? evenements.filter((e) => e.agent === choisi) : evenements).slice(0, 12), [choisi, evenements]);
  const nomChoisi = agents.find((a) => a.slug === choisi)?.nom;

  return (
    <div className="grid grid-cols-12 gap-6">
      <section className="verre relative col-span-12 overflow-hidden rounded-panel 2xl:col-span-8" aria-label="Les îles des quatre agents">
        <style>{CSS}</style>
        <svg viewBox="0 0 1200 760" className="block h-auto w-full" role="img" aria-label="Quatre îles flottantes, une par agent, avec leur personnage">
          <defs>
            <linearGradient id="ile-herbe" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#86ad62" />
              <stop offset="0.55" stopColor="#6a9150" />
              <stop offset="1" stopColor="#557a41" />
            </linearGradient>
            <linearGradient id="ile-roche" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#4a3433" />
              <stop offset="1" stopColor="#1f1720" />
            </linearGradient>
            <linearGradient id="ile-eau" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#5fc2c9" />
              <stop offset="1" stopColor="#257f8c" />
            </linearGradient>
            <linearGradient id="ile-tronc" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#6b4a33" />
              <stop offset="1" stopColor="#3f2b1f" />
            </linearGradient>
            <radialGradient id="ile-halo">
              <stop offset="0" stopColor="#fff" stopOpacity="0.12" />
              <stop offset="1" stopColor="#fff" stopOpacity="0" />
            </radialGradient>
          </defs>
          <Nuages />
          {/* Les flux entre agents : les comptes rendus nourrissent l'activation et la conquête */}
          <path d="M770,600 C660,560 560,470 470,380" fill="none" stroke="#aabba5" strokeOpacity={0.35} strokeWidth={2} strokeDasharray="2 8" strokeLinecap="round" />
          <path d="M910,500 C910,470 900,440 895,410" fill="none" stroke="#aabba5" strokeOpacity={0.35} strokeWidth={2} strokeDasharray="2 8" strokeLinecap="round" />
          <path d="M520,670 C600,700 690,710 770,700" fill="none" stroke="#a98bff" strokeOpacity={0.3} strokeWidth={2} strokeDasharray="2 8" strokeLinecap="round" />
          {agents.map((agent, n) => {
            const place = PLACES[agent.ile];
            const Decor = DECORS[agent.ile];
            const actif = choisi === agent.slug;
            const [lx, ly] = proj(place.o[0], place.o[1], N, N, -20);
            return (
              <g
                key={agent.slug}
                className="ile cursor-pointer"
                style={{ animationDelay: `${-n * 1.7}s` }}
                onClick={() => setChoisi(actif ? null : agent.slug)}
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
                {actif ? <ellipse cx={place.o[0]} cy={place.o[1] + (N * TH) / 2} rx={200} ry={110} fill="url(#ile-halo)" /> : null}
                <Socle o={place.o} accent={ACCENTS[agent.ile]} />
                <Decor o={place.o} />
                <Personnage agent={agent} o={place.o} poste={place.poste} relais={place.relais} />
                {agent.etat === "attend" ? (
                  <g className="ile-balise" transform={`translate(${place.o[0] + 120}, ${place.o[1] - 40})`}>
                    <polygon points="0,-14 10,0 0,14 -10,0" fill="#a98bff" stroke="#e8deff" strokeWidth={1.5} />
                    <text y={4} textAnchor="middle" fontSize={11} fontWeight={600} fill="#0b0c10">{agent.aValider}</text>
                  </g>
                ) : null}
                <g transform={`translate(${lx}, ${ly + 34})`}>
                  <text textAnchor="middle" fontSize={14} fontWeight={600} fill="#f2f2ec">
                    {agent.numero}. {agent.nom}
                  </text>
                  <text textAnchor="middle" y={18} fontSize={12} fill="#a8a9a2">
                    {agent.responsable}, {agent.version}
                  </text>
                </g>
              </g>
            );
          })}
        </svg>
        <p className="absolute bottom-3 left-4 text-xs text-texte-2">Clique sur une île pour voir le journal de son agent</p>
      </section>

      <div className="col-span-12 grid content-start gap-6 md:grid-cols-2 2xl:col-span-4 2xl:grid-cols-1">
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
.ile { animation: ile-flotte 7s ease-in-out infinite; transition: filter 150ms ease-out; }
.ile:hover, .ile:focus-visible { filter: brightness(1.08); }
.ile:focus-visible { outline: none; }
@keyframes ile-flotte { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-4px); } }
.ile-marche { animation: ile-aller var(--duree, 10s) ease-in-out infinite; }
.ile-vite { --duree: 8s; }
.ile-lent { --duree: 18s; }
@keyframes ile-aller {
  0%, 10% { transform: translate(var(--ax), var(--ay)); }
  40%, 60% { transform: translate(var(--bx), var(--by)); }
  90%, 100% { transform: translate(var(--ax), var(--ay)); }
}
.ile-sens { animation: ile-tourne var(--duree, 10s) step-end infinite; }
.ile-vite .ile-sens { --duree: 8s; }
.ile-lent .ile-sens { --duree: 18s; }
@keyframes ile-tourne {
  0% { transform: scaleX(var(--d)); }
  50% { transform: scaleX(calc(var(--d) * -1)); }
}
.ile-pas { animation: ile-pas 0.5s ease-in-out infinite; }
@keyframes ile-pas { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-1.5px); } }
.ile-jambe { transform-box: fill-box; transform-origin: 50% 0; animation: ile-jambe 0.5s ease-in-out infinite; }
.ile-jambe-2 { animation-delay: -0.25s; }
@keyframes ile-jambe { 0%, 100% { transform: rotate(16deg); } 50% { transform: rotate(-16deg); } }
.ile-bras { transform-box: fill-box; transform-origin: 50% 0; animation: ile-jambe 0.5s ease-in-out infinite reverse; }
.ile-bras-2 { animation-delay: -0.25s; }
.ile-nuage { animation: ile-nuage 46s linear infinite; }
@keyframes ile-nuage { 0% { transform: translateX(-60px); } 50% { transform: translateX(60px); } 100% { transform: translateX(-60px); } }
.ile-balise { animation: ile-balise 2.4s ease-in-out infinite; }
@keyframes ile-balise { 0%, 100% { translate: 0 0; } 50% { translate: 0 -5px; } }
.ile-reflet { animation: ile-reflet 3.6s ease-in-out infinite; }
@keyframes ile-reflet { 0%, 100% { opacity: 0.2; } 50% { opacity: 0.9; } }
.ile-souffle { animation: ile-souffle 3.2s ease-in-out infinite; }
@keyframes ile-souffle { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-1px); } }
.ile-zz { animation: ile-zz 2.6s ease-in-out infinite; }
@keyframes ile-zz { 0%, 100% { opacity: 0.25; } 50% { opacity: 0.9; } }
@media (prefers-reduced-motion: reduce) {
  .ile, .ile-marche, .ile-sens, .ile-pas, .ile-jambe, .ile-bras, .ile-souffle, .ile-zz, .ile-nuage, .ile-balise, .ile-reflet { animation: none; }
}
`;
