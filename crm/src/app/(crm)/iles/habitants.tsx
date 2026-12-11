"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import type { AgentIle } from "./iles";

/*
 * Les habitants des îles : un personnage par agent, dessiné en SVG par-dessus la scène (fond sans personnages,
 * public/iles-agents-vide.jpg). Son comportement suit l'état réel de l'agent, lu dans le journal :
 * - au travail : il file à son bureau et tape à fond (bandeau, gouttes de sueur, café qui fume) ;
 * - attend ton oui : il se lève à côté du bureau et fait signe, avec le nombre de propositions à valider ;
 * - en veille : il vit sa vie sur son île (café, étirements, arrosage, téléphone, lecture, pause au bord de la piscine).
 * Un moteur unique (requestAnimationFrame) déplace les personnages en écrivant directement dans le DOM ;
 * React ne se redessine qu'au changement de pose. Tout s'arrête avec prefers-reduced-motion.
 */

type Pt = [number, number];
type Activite = "cafe" | "etirement" | "arrosage" | "telephone" | "lecture" | "contemplation" | "detente";
export type Pose = Activite | "marche" | "appel" | "tryhard";
export type Apercu = "reel" | "travail" | "pause";

type Spot = { p: Pt; activite: Activite; dir: 1 | -1; libelle: string };
type Ile = {
  /** Dessus et face avant du bureau, recopiés du fond par-dessus le personnage assis : le bureau passe devant lui. */
  bureau: Pt[];
  /** Hanches du personnage assis (ou pieds, pour le bureau debout de l'île conquête). */
  siege: Pt;
  debout: boolean;
  /** Où il arrive à pied avant de s'asseoir, et où il attend ton oui. */
  entree: Pt;
  /** Carrefour de l'île : les trajets passent par là, pour rester sur le dallage. */
  hub: Pt;
  spots: Spot[];
};

const ILES: Record<AgentIle["ile"], Ile> = {
  contrats: {
    bureau: [[407, 191], [435, 180], [481, 199], [481, 204], [455, 218], [407, 196]],
    siege: [466, 194],
    debout: false,
    entree: [476, 227],
    hub: [410, 232],
    spots: [
      { p: [308, 236], activite: "detente", dir: 1, libelle: "Pause au bord de la piscine" },
      { p: [360, 222], activite: "etirement", dir: 1, libelle: "Quelques étirements" },
      { p: [432, 247], activite: "arrosage", dir: 1, libelle: "Arrose la lavande" },
      { p: [262, 194], activite: "cafe", dir: -1, libelle: "Café sous la pergola" },
      { p: [466, 258], activite: "contemplation", dir: -1, libelle: "Regarde la tour" },
    ],
  },
  conquete: {
    bureau: [[1043, 186], [1062, 176], [1107, 199], [1107, 204], [1088, 214], [1043, 191]],
    siege: [1091, 229],
    debout: true,
    entree: [1075, 243],
    hub: [1010, 240],
    spots: [
      { p: [1040, 241], activite: "cafe", dir: 1, libelle: "Café en terrasse" },
      { p: [960, 202], activite: "telephone", dir: 1, libelle: "Un appel devant la serre" },
      { p: [935, 226], activite: "contemplation", dir: 1, libelle: "Relit la carte du monde" },
      { p: [1050, 268], activite: "arrosage", dir: -1, libelle: "Arrose les plantes" },
    ],
  },
  reclamations: {
    bureau: [[406, 532], [435, 523], [477, 547], [477, 552], [450, 562], [406, 537]],
    siege: [460, 535],
    debout: false,
    entree: [482, 567],
    hub: [405, 580],
    spots: [
      { p: [258, 567], activite: "telephone", dir: -1, libelle: "Au téléphone, au salon" },
      { p: [370, 599], activite: "detente", dir: 1, libelle: "Pause au bord de la piscine" },
      { p: [376, 541], activite: "arrosage", dir: 1, libelle: "Arrose le palmier" },
      { p: [352, 561], activite: "etirement", dir: 1, libelle: "Quelques étirements" },
      { p: [440, 601], activite: "contemplation", dir: -1, libelle: "Regarde la tour" },
    ],
  },
  "comptes-rendus": {
    bureau: [[1046, 528], [1071, 519], [1120, 543], [1120, 548], [1097, 558], [1046, 533]],
    siege: [1102, 527],
    debout: false,
    entree: [1090, 569],
    hub: [1010, 580],
    spots: [
      { p: [962, 541], activite: "lecture", dir: 1, libelle: "Feuillette un classeur" },
      { p: [1012, 521], activite: "cafe", dir: 1, libelle: "Café sur l'estrade" },
      { p: [1022, 601], activite: "arrosage", dir: 1, libelle: "Arrose la plante" },
      { p: [982, 563], activite: "etirement", dir: -1, libelle: "Quelques étirements" },
      { p: [930, 576], activite: "telephone", dir: 1, libelle: "Un appel près de la table à dessin" },
    ],
  },
};

/** Allure de chaque personnage, reprise de l'illustration d'origine. */
type Look = { peau: string; cheveux: string; haut: string; bas: string; chaussures: string; extra: "casque" | "longs" | "boucles" | "barbe" };
const LOOKS: Record<AgentIle["ile"], Look> = {
  contrats: { peau: "#f1c7a1", cheveux: "#6b4426", haut: "#2f5f74", bas: "#2d3340", chaussures: "#5a3a22", extra: "casque" },
  conquete: { peau: "#f3cba8", cheveux: "#7a4a2a", haut: "#e8835f", bas: "#2f3b52", chaussures: "#3b2d26", extra: "longs" },
  reclamations: { peau: "#e9b993", cheveux: "#5b3520", haut: "#9a68c2", bas: "#34405e", chaussures: "#4a3326", extra: "boucles" },
  "comptes-rendus": { peau: "#d9a47c", cheveux: "#1f1a17", haut: "#f4f1ea", bas: "#2b2f3a", chaussures: "#2a211c", extra: "barbe" },
};

const TRAIT = "#2a2320";
const ECHELLE = 1.1;
const VITESSE = 34; // unités de scène par seconde

const distance = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const hasard = (min: number, max: number) => min + Math.random() * (max - min);

type Corps = {
  pos: Pt;
  chemin: Pt[];
  dir: 1 | -1;
  pose: Pose;
  assis: boolean;
  spot: number;
  fin: number;
  /** Où il va : le bureau (travail), l'entrée (attente) ou un coin de l'île (veille). */
  but: "bureau" | "entree" | "spot" | null;
};

/** Position de départ, la même au rendu serveur et client. */
function depart(agent: AgentIle, mode: AgentIle["etat"]): Corps {
  const ile = ILES[agent.ile];
  if (mode === "travaille") return { pos: ile.siege, chemin: [], dir: 1, pose: "tryhard", assis: true, spot: -1, fin: 0, but: "bureau" };
  if (mode === "attend") return { pos: ile.entree, chemin: [], dir: -1, pose: "appel", assis: false, spot: -1, fin: 0, but: "entree" };
  const s = ile.spots[0];
  return { pos: s.p, chemin: [], dir: s.dir, pose: s.activite, assis: false, spot: 0, fin: 0, but: "spot" };
}

const route = (ile: Ile, de: Pt, a: Pt): Pt[] => (distance(de, a) < 70 || distance(de, ile.hub) < 12 ? [a] : [ile.hub, a]);

export function Habitants({
  agents,
  apercu,
  bulles,
  onChoisir,
}: {
  agents: AgentIle[];
  apercu: Apercu;
  bulles: Record<AgentIle["ile"], Pt>;
  onChoisir: (slug: string) => void;
}) {
  const corps = useRef<Record<string, Corps>>({});
  const noeuds = useRef<Record<string, { g: SVGGElement | null; flip: SVGGElement | null; queue: SVGPathElement | null; tete: SVGGElement | null }>>({});
  const [poses, setPoses] = useState<Record<string, { pose: Pose; assis: boolean }>>(() =>
    Object.fromEntries(agents.map((a) => { const c = depart(a, a.etat); return [a.slug, { pose: c.pose, assis: c.assis }]; })),
  );
  const [saut, setSaut] = useState<Record<string, number>>({});
  const [dit, setDit] = useState<{ slug: string; texte: string } | null>(null);
  const [survol, setSurvol] = useState<string | null>(null);
  const modes = useRef<Record<string, AgentIle["etat"]>>({});
  // Le moteur lit le mode de chaque agent (réel ou aperçu) ; les corps sont créés une fois, puis conservés.
  useEffect(() => {
    for (const a of agents) {
      modes.current[a.slug] = apercu === "travail" ? "travaille" : apercu === "pause" ? "veille" : a.etat;
      corps.current[a.slug] ??= depart(a, a.etat);
    }
  }, [agents, apercu]);

  useEffect(() => {
    const reduit = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let avant = performance.now();

    const poser = (slug: string, c: Corps) => setPoses((p) => (p[slug]?.pose === c.pose && p[slug]?.assis === c.assis ? p : { ...p, [slug]: { pose: c.pose, assis: c.assis } }));

    const decider = (a: AgentIle, c: Corps, maintenant: number) => {
      const ile = ILES[a.ile];
      const mode = modes.current[a.slug];
      if (mode === "travaille") {
        if (c.assis) return;
        if (c.but === "bureau" && c.chemin.length === 0) {
          c.assis = true;
          c.pos = ile.siege;
          c.pose = "tryhard";
          c.dir = 1;
          return;
        }
        if (c.but !== "bureau") {
          c.but = "bureau";
          c.chemin = route(ile, c.pos, ile.entree);
          c.pose = "marche";
        }
        return;
      }
      if (c.assis) {
        // Il se lève : il repart de l'entrée du bureau.
        c.assis = false;
        c.pos = ile.entree;
      }
      if (mode === "attend") {
        if (c.but === "entree" && c.chemin.length === 0) {
          c.pose = "appel";
          c.dir = -1;
          return;
        }
        if (c.but !== "entree") {
          c.but = "entree";
          c.chemin = route(ile, c.pos, ile.entree);
          c.pose = "marche";
        }
        return;
      }
      // Veille : une activité, puis un autre coin de l'île.
      if (c.but === "spot" && c.chemin.length === 0 && c.pose !== "marche" && maintenant < c.fin) return;
      if (c.but === "spot" && c.chemin.length === 0 && c.pose === "marche") {
        const s = ile.spots[c.spot];
        c.pose = s.activite;
        c.dir = s.dir;
        c.fin = maintenant + hasard(5500, 9500);
        return;
      }
      if (c.but === "spot" && c.chemin.length > 0) return;
      let n = Math.floor(Math.random() * ile.spots.length);
      if (n === c.spot) n = (n + 1) % ile.spots.length;
      c.spot = n;
      c.but = "spot";
      c.chemin = route(ile, c.pos, ile.spots[n].p);
      c.pose = "marche";
    };

    const dessiner = (a: AgentIle, c: Corps) => {
      const n = noeuds.current[a.slug];
      if (!n) return;
      n.g?.setAttribute("transform", `translate(${c.pos[0].toFixed(1)} ${c.pos[1].toFixed(1)}) scale(${ECHELLE})`);
      n.flip?.setAttribute("transform", `scale(${c.dir} 1)`);
      // La queue de la bulle suit la tête du personnage.
      const [bx, by] = bulles[a.ile];
      const haut = c.assis ? (ILES[a.ile].debout ? 66 : 40) : c.pose === "detente" ? 40 : 66;
      const tx = c.pos[0];
      const ty = c.pos[1] - haut * ECHELLE;
      n.queue?.setAttribute("d", `M${bx},${by + 13} Q${(bx + tx) / 2 + 12},${(by + ty) / 2} ${tx.toFixed(1)},${ty.toFixed(1)}`);
      n.tete?.setAttribute("transform", `translate(${tx.toFixed(1)} ${ty.toFixed(1)})`);
    };

    const pas = (t: number) => {
      const dt = Math.min(0.05, (t - avant) / 1000);
      avant = t;
      for (const a of agents) {
        const c = corps.current[a.slug];
        if (!c) continue;
        const posePrecedente = c.pose;
        const assisPrecedent = c.assis;
        decider(a, c, t);
        if (c.chemin.length) {
          if (reduit) {
            c.pos = c.chemin[c.chemin.length - 1];
            c.chemin = [];
          } else {
            const cible = c.chemin[0];
            const d = distance(c.pos, cible);
            const v = VITESSE * dt;
            if (d <= v) {
              c.pos = cible;
              c.chemin.shift();
            } else {
              const dx = (cible[0] - c.pos[0]) / d;
              c.pos = [c.pos[0] + dx * v, c.pos[1] + ((cible[1] - c.pos[1]) / d) * v];
              if (Math.abs(dx) > 0.15) c.dir = dx < 0 ? 1 : -1;
            }
          }
        }
        if (c.pose !== posePrecedente || c.assis !== assisPrecedent) poser(a.slug, c);
        dessiner(a, c);
      }
      raf = requestAnimationFrame(pas);
    };
    raf = requestAnimationFrame(pas);
    return () => cancelAnimationFrame(raf);
  }, [agents, bulles]);

  const toucher = (a: AgentIle) => {
    setSaut((s) => ({ ...s, [a.slug]: (s[a.slug] ?? 0) + 1 }));
    const c = corps.current[a.slug];
    setDit({ slug: a.slug, texte: c ? phrase(a, c) : a.bulle });
    onChoisir(a.slug);
  };
  useEffect(() => {
    if (!dit) return;
    const t = setTimeout(() => setDit(null), 3200);
    return () => clearTimeout(t);
  }, [dit]);

  return (
    <g>
      <defs>
        {agents.map((a) => (
          <clipPath key={a.slug} id={`bureau-${a.ile}`}>
            <polygon points={ILES[a.ile].bureau.map((p) => p.join(",")).join(" ")} />
          </clipPath>
        ))}
      </defs>

      {/* Queues des bulles : elles relient la bulle de l'île à la tête du personnage, où qu'il soit. */}
      {agents.map((a) => (
        <path
          key={`queue-${a.slug}`}
          ref={(el) => { (noeuds.current[a.slug] ??= { g: null, flip: null, queue: null, tete: null }).queue = el; }}
          fill="none"
          stroke="#f2f2ec"
          strokeOpacity={0.75}
          strokeWidth={1.5}
          strokeDasharray="3 3"
          className="pointer-events-none"
        />
      ))}

      {/* Les bureaux : chaise, personnage assis, puis le bureau recopié du fond par-dessus, puis les mains et le café. */}
      {agents.map((a) => {
        const ile = ILES[a.ile];
        const etat = poses[a.slug];
        const look = LOOKS[a.ile];
        const [sx, sy] = ile.siege;
        const assis = etat?.assis;
        return (
          <g key={`bureau-${a.slug}`}>
            {!ile.debout ? (
              <g transform={`translate(${assis ? sx : sx - 9} ${assis ? sy : sy + 2}) scale(${ECHELLE})`} className="pointer-events-none">
                <Chaise veste={assis ? undefined : look.haut} />
              </g>
            ) : null}
            {assis ? (
              <g transform={`translate(${sx} ${sy}) scale(${ECHELLE})`}>
                <g className={`h-perso h-pose-tryhard ${saut[a.slug] ? `h-saut-${saut[a.slug] % 2}` : ""}`}>
                  {ile.debout ? <CorpsDebout look={look} pose="tryhard" /> : <CorpsAssis look={look} tryhard />}
                </g>
              </g>
            ) : null}
            <image href="/iles-agents-vide.jpg" x={0} y={0} width={1344} height={756} clipPath={`url(#bureau-${a.ile})`} className="pointer-events-none" />
            {assis ? (
              <g transform={`translate(${sx} ${sy}) scale(${ECHELLE})`} className="pointer-events-none">
                <g className="h-perso h-pose-tryhard">
                  <MainsTryhard look={look} debout={ile.debout} />
                </g>
              </g>
            ) : null}
            {assis ? (
              <rect
                x={sx - 22}
                y={sy - (ile.debout ? 80 : 56)}
                width={44}
                height={ile.debout ? 84 : 60}
                fill="transparent"
                className="cursor-pointer"
                onClick={() => toucher(a)}
                onMouseEnter={() => setSurvol(a.slug)}
                onMouseLeave={() => setSurvol(null)}
              />
            ) : null}
          </g>
        );
      })}

      {/* Les personnages debout, qui se promènent. */}
      {agents.map((a) => {
        const etat = poses[a.slug];
        const c = depart(a, a.etat); // position de départ ; le moteur la met à jour à chaque image
        if (etat?.assis) return <g key={a.slug} ref={(el) => { (noeuds.current[a.slug] ??= { g: null, flip: null, queue: null, tete: null }).g = el; }} />;
        return (
          <g
            key={a.slug}
            ref={(el) => { (noeuds.current[a.slug] ??= { g: null, flip: null, queue: null, tete: null }).g = el; }}
            transform={`translate(${c.pos[0]} ${c.pos[1]}) scale(${ECHELLE})`}
            className="cursor-pointer"
            onClick={() => toucher(a)}
            onMouseEnter={() => setSurvol(a.slug)}
            onMouseLeave={() => setSurvol(null)}
          >
            <rect x={-14} y={-72} width={28} height={76} fill="transparent" />
            <g className={saut[a.slug] ? `h-saut-${saut[a.slug] % 2}` : ""}>
              <g ref={(el) => { (noeuds.current[a.slug] ??= { g: null, flip: null, queue: null, tete: null }).flip = el; }} transform={`scale(${c.dir} 1)`}>
                <g className={`h-perso h-pose-${etat?.pose ?? "marche"}`}>
                  {etat?.pose === "detente" ? <CorpsAssis look={LOOKS[a.ile]} detente /> : <CorpsDebout look={LOOKS[a.ile]} pose={etat?.pose ?? "marche"} />}
                </g>
              </g>
            </g>
          </g>
        );
      })}

      {/* Au-dessus des têtes : badge d'attente, nom au survol, phrase quand on clique. Jamais retournés avec le personnage. */}
      {agents.map((a) => {
        const etat = poses[a.slug];
        return (
          <g
            key={`tete-${a.slug}`}
            ref={(el) => { (noeuds.current[a.slug] ??= { g: null, flip: null, queue: null, tete: null }).tete = el; }}
            className="pointer-events-none"
          >
            {etat?.pose === "appel" && a.aValider > 0 ? (
              <g className="ile-balise" transform="translate(0 -14)">
                <polygon points="0,-12 10,0 0,12 -10,0" fill="#a98bff" stroke="#efe9ff" strokeWidth={1.5} />
                <text y={4} textAnchor="middle" fontSize={11} fontWeight={700} fill="#16112a">
                  {a.aValider}
                </text>
              </g>
            ) : null}
            {dit?.slug === a.slug ? (
              <BulleCourte texte={dit.texte} />
            ) : survol === a.slug ? (
              <BulleCourte texte={`${a.responsable}, agent ${a.numero}`} discrete />
            ) : null}
          </g>
        );
      })}
    </g>
  );
}

/** Ce que dit un personnage quand on clique dessus : ce qu'il fait, ou un chiffre du jour lu dans la base. */
function phrase(a: AgentIle, c: Corps): string {
  const chiffre = a.fiche.aujourdhui[Math.floor(Math.random() * a.fiche.aujourdhui.length)];
  const stat = chiffre ? `${chiffre.libelle} : ${chiffre.valeur}` : a.bulle;
  if (c.pose === "tryhard") return Math.random() < 0.5 ? a.bulle : stat;
  if (c.pose === "appel") return a.aValider > 1 ? `${a.aValider} propositions t'attendent` : "Une proposition t'attend";
  if (c.pose === "marche") return Math.random() < 0.5 ? "Je fais un tour de l'île" : stat;
  const spot = ILES[a.ile].spots[c.spot];
  return Math.random() < 0.5 && spot ? spot.libelle : stat;
}

function BulleCourte({ texte, discrete = false }: { texte: string; discrete?: boolean }) {
  const t = texte.length > 44 ? `${texte.slice(0, 43)}…` : texte;
  const l = t.length * 6.1 + 18;
  return (
    <g transform="translate(0 -14)" className="h-apparition">
      <rect x={-l / 2} y={-22} width={l} height={20} rx={10} fill={discrete ? "#1c1b22" : "#fffdf7"} stroke={discrete ? "#f2f2ec" : TRAIT} strokeOpacity={discrete ? 0.35 : 0.8} />
      <path d="M-4,-2 L0,4 L4,-2" fill={discrete ? "#1c1b22" : "#fffdf7"} stroke={discrete ? "#f2f2ec" : TRAIT} strokeOpacity={discrete ? 0.35 : 0.8} />
      <rect x={-5} y={-4} width={10} height={3} fill={discrete ? "#1c1b22" : "#fffdf7"} />
      <text y={-8} textAnchor="middle" fontSize={11} fontWeight={600} fill={discrete ? "#f2f2ec" : "#2a2320"}>
        {t}
      </text>
    </g>
  );
}

/* ---------- Les dessins. Repère : pieds (ou hanches, assis) en 0,0 ; le personnage regarde vers la gauche. ---------- */

function Bras({ de, coude, a, look, main = true, className }: { de: Pt; coude?: Pt; a: Pt; look: Look; main?: boolean; className?: string }) {
  const d = coude ? `M${de[0]},${de[1]} L${coude[0]},${coude[1]} L${a[0]},${a[1]}` : `M${de[0]},${de[1]} L${a[0]},${a[1]}`;
  return (
    <g className={className}>
      <path d={d} fill="none" stroke={TRAIT} strokeWidth={6.6} strokeLinecap="round" strokeLinejoin="round" />
      <path d={d} fill="none" stroke={look.haut} strokeWidth={4.6} strokeLinecap="round" strokeLinejoin="round" />
      {main ? <circle cx={a[0]} cy={a[1]} r={2.4} fill={look.peau} stroke={TRAIT} strokeWidth={1} /> : null}
    </g>
  );
}

function Tete({ look, tryhard = false }: { look: Look; tryhard?: boolean }) {
  return (
    <g className="h-tete">
      {look.extra === "longs" ? <path d="M-9,-4 Q-11,10 -7,14 L8,14 Q11,8 9,-4 Z" fill={look.cheveux} stroke={TRAIT} strokeWidth={1} /> : null}
      <circle r={9.5} fill={look.peau} stroke={TRAIT} strokeWidth={1.1} />
      {look.extra === "barbe" ? <path d="M-8.6,1 Q-8,10 -1,10.5 Q6,10 7.5,3 Q3,6 -1,5.5 Q-5,6 -8.6,1 Z" fill={look.cheveux} stroke={TRAIT} strokeWidth={0.8} /> : null}
      {/* Yeux, joue, bouche : le visage regarde à gauche */}
      <circle cx={-4.2} cy={0.5} r={1.15} fill={TRAIT} />
      <circle cx={1.6} cy={0.5} r={1.15} fill={TRAIT} />
      <circle cx={-6.2} cy={3.6} r={1.6} fill="#f08f80" opacity={look.extra === "barbe" ? 0 : 0.45} />
      {look.extra !== "barbe" ? <path d="M-4,4.8 q1.6,1.3 3.2,0" fill="none" stroke={TRAIT} strokeWidth={0.9} strokeLinecap="round" /> : null}
      {/* Cheveux */}
      {look.extra === "boucles" ? (
        <g fill={look.cheveux} stroke={TRAIT} strokeWidth={0.8}>
          <circle cx={-6} cy={-6} r={4} />
          <circle cx={0} cy={-8.5} r={4.4} />
          <circle cx={6} cy={-6} r={4} />
          <circle cx={8.6} cy={-0.5} r={3.4} />
          <circle cx={-8.4} cy={-1} r={2.6} />
        </g>
      ) : (
        <path d="M-9.6,-0.5 Q-10.5,-11 0,-11.6 Q10.5,-11 9.6,-0.5 Q7,-6.5 0.5,-6.2 Q-5,-6 -9.6,-0.5 Z" fill={look.cheveux} stroke={TRAIT} strokeWidth={1} />
      )}
      {look.extra === "casque" ? (
        <g>
          <path d="M-8.5,-3 Q0,-15.5 8.5,-3" fill="none" stroke="#2b2d33" strokeWidth={1.8} />
          <rect x={6.6} y={-3.5} width={4.2} height={6.5} rx={1.8} fill="#2b2d33" />
          <path d="M8.5,2.5 Q4,8.5 -2.5,6.8" fill="none" stroke="#2b2d33" strokeWidth={1} />
        </g>
      ) : null}
      {tryhard ? (
        <g>
          <path d="M-9.6,-4.4 Q0,-8.2 9.6,-4.4 L9.4,-1.6 Q0,-5.4 -9.4,-1.6 Z" fill="#d94b4b" stroke={TRAIT} strokeWidth={0.8} />
          <path className="h-bandeau" d="M9.2,-3.2 L15,-6 L14.2,-1.4 Z M9.2,-3 L16,-1 L13,2 Z" fill="#d94b4b" stroke={TRAIT} strokeWidth={0.6} />
          {/* Sourcils froncés */}
          <path d="M-6,-2.2 L-2.6,-1.2 M3.4,-1.4 L0,-1" stroke={TRAIT} strokeWidth={1} strokeLinecap="round" />
        </g>
      ) : null}
    </g>
  );
}

function Fumee({ x, y }: { x: number; y: number }) {
  return (
    <g fill="none" stroke="#ffffff" strokeOpacity={0.75} strokeWidth={1} strokeLinecap="round">
      <path className="h-fumee" d={`M${x},${y} q-2,-3 0,-6 q2,-3 0,-6`} />
      <path className="h-fumee h-fumee-2" d={`M${x + 2.5},${y} q-2,-3 0,-6 q2,-3 0,-6`} />
    </g>
  );
}

function Tasse({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <rect x={x - 2.6} y={y - 4} width={5.2} height={5} rx={1} fill="#f4efe6" stroke={TRAIT} strokeWidth={0.8} />
      <path d={`M${x + 2.6},${y - 3} q2.2,0.4 0,2.6`} fill="none" stroke={TRAIT} strokeWidth={0.8} />
      <Fumee x={x - 0.6} y={y - 5} />
    </g>
  );
}

function CorpsDebout({ look, pose }: { look: Look; pose: Pose }) {
  const tryhard = pose === "tryhard";
  const epaules: [Pt, Pt] = [[-8, -38], [8, -38]];
  let brasArriere: ReactNode = <Bras de={epaules[1]} a={[10, -23]} look={look} className="h-bras h-bras-2" />;
  let brasAvant: ReactNode = <Bras de={epaules[0]} a={[-10, -23]} look={look} className="h-bras h-bras-1" />;
  let accessoire: ReactNode = null;

  if (pose === "cafe") {
    brasAvant = (
      <g className="h-gorgee">
        <Bras de={epaules[0]} coude={[-11, -28]} a={[-12, -35]} look={look} />
        <Tasse x={-12} y={-35} />
      </g>
    );
  } else if (pose === "etirement") {
    brasAvant = <Bras de={epaules[0]} a={[-7, -60]} look={look} />;
    brasArriere = <Bras de={epaules[1]} a={[7, -60]} look={look} />;
  } else if (pose === "arrosage") {
    brasAvant = <Bras de={epaules[0]} a={[-16, -30]} look={look} />;
    accessoire = (
      <g className="h-arrosoir">
        <path d="M-27,-30 L-18,-33 L-16,-24 L-25,-22 Z" fill="#5f9e6e" stroke={TRAIT} strokeWidth={0.9} />
        <path d="M-27,-29 L-35,-35" stroke={TRAIT} strokeWidth={2.4} strokeLinecap="round" />
        <path d="M-27,-29 L-35,-35" stroke="#5f9e6e" strokeWidth={1.2} strokeLinecap="round" />
        {[0, 1, 2].map((k) => (
          <circle key={k} cx={-36 - k * 1.5} cy={-31} r={1} fill="#8fd3ff" className="h-goutte" style={{ animationDelay: `${k * 0.25}s` }} />
        ))}
      </g>
    );
  } else if (pose === "telephone") {
    brasAvant = <Bras de={epaules[0]} coude={[-12, -32]} a={[-8, -46]} look={look} />;
    accessoire = (
      <g>
        <rect x={-10.5} y={-52} width={4} height={8} rx={1} fill="#2b2d33" />
        <path className="h-onde" d="M-15,-54 q-3,3 0,6 M-18,-56 q-4,5 0,10" fill="none" stroke="#f2f2ec" strokeWidth={1} strokeLinecap="round" />
      </g>
    );
  } else if (pose === "lecture") {
    brasAvant = <Bras de={epaules[0]} coude={[-12, -28]} a={[-14, -31]} look={look} />;
    brasArriere = <Bras de={epaules[1]} coude={[-2, -26]} a={[-8, -30]} look={look} />;
    accessoire = (
      <g className="h-page">
        <path d="M-20,-36 L-11,-33 L-11,-24 L-20,-27 Z" fill="#fbf7ee" stroke={TRAIT} strokeWidth={0.8} />
        <path d="M-11,-33 L-3,-36 L-3,-27 L-11,-24 Z" fill="#f1ebdd" stroke={TRAIT} strokeWidth={0.8} />
      </g>
    );
  } else if (pose === "contemplation") {
    brasAvant = <Bras de={epaules[0]} a={[-3, -25]} look={look} main={false} />;
    brasArriere = <Bras de={epaules[1]} a={[3, -25]} look={look} main={false} />;
    accessoire = (
      <g fill="#f2f2ec" fontSize={8} fontWeight={700}>
        <text className="h-note" x={-12} y={-62}>♪</text>
        <text className="h-note h-note-2" x={-4} y={-66}>♫</text>
      </g>
    );
  } else if (pose === "appel") {
    brasAvant = <Bras de={epaules[0]} coude={[-14, -46]} a={[-12, -58]} look={look} className="h-coucou" />;
  } else if (tryhard) {
    brasAvant = <Bras de={epaules[0]} coude={[-14, -30]} a={[-22, -28]} look={look} main={false} />;
    brasArriere = <Bras de={epaules[1]} coude={[-4, -28]} a={[-14, -26]} look={look} main={false} />;
  }

  return (
    <g>
      <ellipse rx={11} ry={3.4} fill="#000" opacity={0.28} />
      <g className="h-corps">
        {brasArriere}
        <g className="h-jambe h-jambe-1">
          <rect x={-6.2} y={-21} width={5.6} height={19} rx={2.6} fill={look.bas} stroke={TRAIT} strokeWidth={1} />
          <ellipse cx={-5} cy={-1.6} rx={4.2} ry={2.2} fill={look.chaussures} stroke={TRAIT} strokeWidth={0.9} />
        </g>
        <g className="h-jambe h-jambe-2">
          <rect x={0.6} y={-21} width={5.6} height={19} rx={2.6} fill={look.bas} stroke={TRAIT} strokeWidth={1} />
          <ellipse cx={1.8} cy={-1.6} rx={4.2} ry={2.2} fill={look.chaussures} stroke={TRAIT} strokeWidth={0.9} />
        </g>
        <path d="M-9,-19 L-10,-36 Q-10,-42 -4.5,-42.5 L4.5,-42.5 Q10,-42 10,-36 L9,-19 Z" fill={look.haut} stroke={TRAIT} strokeWidth={1.1} />
        {look.extra === "barbe" ? <path d="M-3,-42 L0,-37 L3,-42" fill="none" stroke="#cfc9bc" strokeWidth={1} /> : null}
        {brasAvant}
        {accessoire}
        <g transform="translate(0 -52)">
          <Tete look={look} tryhard={tryhard} />
        </g>
        {tryhard ? <Effort y={-62} /> : null}
      </g>
    </g>
  );
}

function CorpsAssis({ look, tryhard = false, detente = false }: { look: Look; tryhard?: boolean; detente?: boolean }) {
  return (
    <g>
      {detente ? <ellipse cx={-6} cy={1} rx={13} ry={3.2} fill="#000" opacity={0.22} /> : null}
      <g className="h-corps">
        {/* Jambes : cuisses vers l'avant, mollets vers le sol (sous le bureau, ou dans le vide au bord de la piscine). */}
        {[0, 1].map((k) => {
          // Assis au bureau, les pieds touchent le sol sous le bureau ; au bord de la piscine, ils pendent.
          const bas = detente ? 19 : 26;
          const jambe = `M0,-2 L-11,2 L-12,${bas}`;
          return (
            <g key={k} transform={`translate(${k * 4} ${k * 1.5})`}>
              <g className={detente ? `h-pied h-pied-${k}` : ""}>
                <path d={jambe} fill="none" stroke={TRAIT} strokeWidth={6.8} strokeLinecap="round" strokeLinejoin="round" />
                <path d={jambe} fill="none" stroke={look.bas} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />
                <ellipse cx={-14} cy={bas + 1} rx={4} ry={2.1} fill={look.chaussures} stroke={TRAIT} strokeWidth={0.9} />
              </g>
            </g>
          );
        })}
        {detente ? <Bras de={[6, -17]} a={[11, -2]} look={look} /> : null}
        <path d="M-8,0 L-9,-16 Q-9,-22 -4,-22.5 L4.5,-22.5 Q9,-22 9,-16 L8,0 Z" fill={look.haut} stroke={TRAIT} strokeWidth={1.1} />
        {detente ? <Bras de={[-6, -17]} a={[-9, -2]} look={look} /> : null}
        <g transform="translate(0 -32)">
          <Tete look={look} tryhard={tryhard} />
        </g>
        {tryhard ? <Effort y={-42} /> : null}
      </g>
    </g>
  );
}

/** Le tryhard : gouttes de sueur qui volent, étincelles au-dessus de la tête. */
function Effort({ y }: { y: number }) {
  return (
    <g className="pointer-events-none">
      {[0, 1].map((k) => (
        <path key={k} className={`h-sueur h-sueur-${k}`} d={`M${8 + k * 2},${y + 8} q2.2,3 0,5.4 q-2.2,-2.4 0,-5.4 Z`} fill="#8fd3ff" stroke="#3d7fa8" strokeWidth={0.5} />
      ))}
      {[[-12, y - 2], [10, y - 6], [0, y - 10]].map(([x, yy], k) => (
        <path key={k} className="h-etincelle" style={{ animationDelay: `${k * 0.22}s` }} d={`M${x},${yy - 3} L${x + 0.9},${yy - 0.9} L${x + 3},${yy} L${x + 0.9},${yy + 0.9} L${x},${yy + 3} L${x - 0.9},${yy + 0.9} L${x - 3},${yy} L${x - 0.9},${yy - 0.9} Z`} fill="#ffd38a" />
      ))}
    </g>
  );
}

/** Les mains qui tapent, par-dessus le bureau, avec le café qui fume et les traits de vitesse. */
function MainsTryhard({ look, debout }: { look: Look; debout: boolean }) {
  const e: Pt = debout ? [-8, -38] : [-6, -18];
  const m1: Pt = debout ? [-22, -27] : [-19, -5];
  const m2: Pt = debout ? [-14, -25] : [-11, -3];
  return (
    <g>
      <g className="h-frappe">
        <Bras de={e} coude={[m1[0] + 6, m1[1] - 3]} a={m1} look={look} />
      </g>
      <g className="h-frappe h-frappe-2">
        <Bras de={[e[0] + 10, e[1]]} coude={[m2[0] + 7, m2[1] - 3]} a={m2} look={look} />
      </g>
      <g stroke="#f2f2ec" strokeWidth={0.9} strokeLinecap="round" className="h-vitesse">
        <path d={`M${m1[0] - 5},${m1[1] - 5} l-3,-2`} />
        <path d={`M${m1[0] - 6},${m1[1] - 1} l-4,0`} />
        <path d={`M${m2[0] - 2},${m2[1] - 7} l-1,-3`} />
      </g>
      <Tasse x={m2[0] + 13} y={m2[1] + 4} />
    </g>
  );
}

/** La chaise de bureau. Quand l'agent est parti se promener, sa veste reste sur le dossier. */
function Chaise({ veste }: { veste?: string }) {
  return (
    <g>
      <path d="M3,0 L3,10 M-4,12 L10,8" stroke="#2b2d33" strokeWidth={2} strokeLinecap="round" />
      <g transform="skewY(-14)">
        <rect x={3} y={-31} width={13} height={29} rx={4} fill="#3a4257" stroke={TRAIT} strokeWidth={1} />
        {veste ? (
          <g>
            {/* Veste posée sur le dossier : le corps, le col en V, une manche qui pend de chaque côté. */}
            <path d="M1,-31 Q9.5,-35 18,-31 L18,-9 Q9.5,-6 1,-9 Z" fill={veste} stroke={TRAIT} strokeWidth={1} />
            <path d="M5.5,-32 L9.5,-23 L13.5,-32" fill="#f4efe6" stroke={TRAIT} strokeWidth={0.9} strokeLinejoin="round" />
            <path d="M9.5,-23 L9.5,-10" stroke={TRAIT} strokeWidth={0.7} />
            <path d="M1,-29 Q-3,-20 -2,-8" fill="none" stroke={TRAIT} strokeWidth={5.4} strokeLinecap="round" />
            <path d="M1,-29 Q-3,-20 -2,-8" fill="none" stroke={veste} strokeWidth={3.6} strokeLinecap="round" />
            <path d="M18,-29 Q21,-20 20,-9" fill="none" stroke={TRAIT} strokeWidth={5.4} strokeLinecap="round" />
            <path d="M18,-29 Q21,-20 20,-9" fill="none" stroke={veste} strokeWidth={3.6} strokeLinecap="round" />
          </g>
        ) : null}
      </g>
      <ellipse cx={1} cy={0} rx={10} ry={3.8} fill="#3a4257" stroke={TRAIT} strokeWidth={1} />
    </g>
  );
}

/** Les animations des habitants (classes h-*). Coupées par prefers-reduced-motion. */
export const CSS_HABITANTS = `
.h-perso * { transform-box: fill-box; }
.h-jambe { transform-origin: 50% 0%; }
.h-bras { transform-origin: 50% 0%; }
.h-pose-marche .h-jambe-1 { animation: h-pas 0.46s ease-in-out infinite alternate; }
.h-pose-marche .h-jambe-2 { animation: h-pas 0.46s ease-in-out infinite alternate-reverse; }
.h-pose-marche .h-bras-1 { animation: h-balance 0.46s ease-in-out infinite alternate-reverse; }
.h-pose-marche .h-bras-2 { animation: h-balance 0.46s ease-in-out infinite alternate; }
.h-pose-marche .h-corps { animation: h-rebond 0.23s ease-in-out infinite alternate; }
@keyframes h-pas { from { transform: rotate(-24deg); } to { transform: rotate(24deg); } }
@keyframes h-balance { from { transform: rotate(-28deg); } to { transform: rotate(28deg); } }
@keyframes h-rebond { from { transform: translateY(0); } to { transform: translateY(-1.6px); } }

.h-pose-cafe .h-gorgee { transform-origin: 80% 100%; animation: h-gorgee 3.2s ease-in-out infinite; }
@keyframes h-gorgee { 0%, 60%, 100% { transform: translateY(0); } 70%, 85% { transform: translateY(-6px) rotate(-8deg); } }
.h-fumee { animation: h-fumee 1.8s ease-out infinite; opacity: 0; }
.h-fumee-2 { animation-delay: 0.9s; }
@keyframes h-fumee { 0% { opacity: 0; transform: translateY(2px); } 30% { opacity: 0.8; } 100% { opacity: 0; transform: translateY(-5px); } }

.h-pose-etirement .h-corps { transform-origin: 50% 100%; animation: h-etire 2.4s ease-in-out infinite; }
@keyframes h-etire { 0%, 100% { transform: rotate(-5deg); } 50% { transform: rotate(5deg) translateY(-1px); } }

.h-arrosoir { transform-origin: 100% 50%; animation: h-arrose 2.6s ease-in-out infinite; }
@keyframes h-arrose { 0%, 100% { transform: rotate(0deg); } 40%, 70% { transform: rotate(-14deg); } }
.h-goutte { animation: h-goutte 0.75s linear infinite; }
@keyframes h-goutte { from { transform: translateY(0); opacity: 1; } to { transform: translateY(14px); opacity: 0; } }

.h-onde { animation: h-onde 1.2s ease-in-out infinite; }
@keyframes h-onde { 0%, 100% { opacity: 0.2; } 50% { opacity: 1; } }
.h-pose-telephone .h-corps { animation: h-hoche 1.6s ease-in-out infinite; }
@keyframes h-hoche { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-1px); } }

.h-page { transform-origin: 50% 100%; animation: h-page 3s ease-in-out infinite; }
@keyframes h-page { 0%, 100% { transform: rotate(0deg); } 50% { transform: rotate(3deg); } }

.h-note { animation: h-note 2.4s ease-out infinite; opacity: 0; }
.h-note-2 { animation-delay: 1.2s; }
@keyframes h-note { 0% { opacity: 0; transform: translate(0, 0); } 20% { opacity: 1; } 100% { opacity: 0; transform: translate(-6px, -12px); } }

.h-pied { transform-origin: 90% 0%; animation: h-pied 1.4s ease-in-out infinite alternate; }
.h-pied-1 { animation-delay: -0.7s; }
@keyframes h-pied { from { transform: rotate(-8deg); } to { transform: rotate(10deg); } }

.h-coucou { transform-origin: 100% 100%; animation: h-coucou 0.6s ease-in-out infinite alternate; }
@keyframes h-coucou { from { transform: rotate(-16deg); } to { transform: rotate(16deg); } }
.h-pose-appel .h-corps { animation: h-trepigne 0.6s ease-in-out infinite alternate; }
@keyframes h-trepigne { from { transform: translateY(0); } to { transform: translateY(-2px); } }

/* Le tryhard : la tête qui hoche au rythme des touches, les mains qui martèlent, la sueur qui vole. */
.h-pose-tryhard .h-tete { animation: h-concentre 0.32s ease-in-out infinite alternate; }
@keyframes h-concentre { from { transform: translate(0, 0) rotate(-3deg); } to { transform: translate(-1px, 1px) rotate(2deg); } }
.h-pose-tryhard .h-corps { animation: h-rebond 0.16s ease-in-out infinite alternate; }
.h-frappe { animation: h-frappe 0.13s ease-in-out infinite alternate; }
.h-frappe-2 { animation-delay: -0.065s; }
@keyframes h-frappe { from { transform: translateY(0); } to { transform: translateY(-2.6px); } }
.h-vitesse { animation: h-vitesse 0.26s steps(2) infinite; }
@keyframes h-vitesse { 0% { opacity: 1; } 100% { opacity: 0.15; } }
.h-sueur { animation: h-sueur 0.9s ease-out infinite; opacity: 0; }
.h-sueur-1 { animation-delay: 0.45s; }
@keyframes h-sueur { 0% { opacity: 0; transform: translate(0, 0); } 15% { opacity: 1; } 100% { opacity: 0; transform: translate(9px, 10px); } }
.h-etincelle { animation: h-etincelle 0.7s ease-in-out infinite; opacity: 0; }
@keyframes h-etincelle { 0%, 100% { opacity: 0; transform: scale(0.4); } 50% { opacity: 1; transform: scale(1.1); } }
.h-bandeau { animation: h-bandeau 0.2s ease-in-out infinite alternate; transform-origin: 0% 50%; }
@keyframes h-bandeau { from { transform: rotate(-8deg); } to { transform: rotate(10deg); } }

/* Clic sur un personnage : un petit saut. Deux classes pour relancer l'animation à chaque clic. */
.h-saut-0, .h-saut-1 { transform-box: fill-box; transform-origin: 50% 100%; }
.h-saut-0 { animation: h-saut-a 0.45s ease-out; }
.h-saut-1 { animation: h-saut-b 0.45s ease-out; }
@keyframes h-saut-a { 0% { transform: translateY(0); } 40% { transform: translateY(-12px) scale(1.04, 0.97); } 100% { transform: translateY(0); } }
@keyframes h-saut-b { 0% { transform: translateY(0); } 40% { transform: translateY(-12px) scale(1.04, 0.97); } 100% { transform: translateY(0); } }
.h-apparition { animation: h-apparition 160ms ease-out; }
@keyframes h-apparition { from { opacity: 0; } to { opacity: 1; } }

@media (prefers-reduced-motion: reduce) {
  .h-perso *, .h-perso, .h-saut-0, .h-saut-1, .h-apparition, .h-fumee, .h-goutte, .h-note, .h-sueur, .h-etincelle { animation: none !important; }
  .h-fumee, .h-note, .h-sueur, .h-etincelle { opacity: 0.8; }
}
`;
