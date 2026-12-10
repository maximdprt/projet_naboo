"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { SLIDES, type Agent, type Slide } from "./contenu";

const L = 1600;
const H = 900;

/* ------------------------------------------------------------------ Navigation, échelle, script et sources */

export function Deck() {
  const [i, setI] = useState(0);
  const [echelle, setEchelle] = useState(1);
  const [notes, setNotes] = useState(false);
  const [sources, setSources] = useState(false);
  const [zoom, setZoom] = useState(false);
  const total = SLIDES.length;

  const aller = useCallback(
    (n: number) => {
      const k = Math.max(0, Math.min(total - 1, n));
      setI(k);
      window.history.replaceState(null, "", `#${k + 1}`);
    },
    [total],
  );

  useEffect(() => {
    const depart = Number(window.location.hash.slice(1));
    // Reprend la slide de l'adresse (#7) au chargement.
    // eslint-disable-next-line react-hooks/set-state-in-effect -- lecture unique de l'adresse au montage
    if (depart >= 1 && depart <= total) setI(depart - 1);
    const ajuster = () => setEchelle(Math.min(window.innerWidth / L, window.innerHeight / H));
    ajuster();
    window.addEventListener("resize", ajuster);
    return () => window.removeEventListener("resize", ajuster);
  }, [total]);

  useEffect(() => {
    const touche = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key.toLowerCase();
      if (["arrowright", "pagedown", " ", "enter"].includes(k)) { setZoom(false); aller(i + 1); }
      else if (["arrowleft", "pageup", "backspace"].includes(k)) { setZoom(false); aller(i - 1); }
      else if (k === "home") aller(0);
      else if (k === "end") aller(total - 1);
      else if (k === "n") setNotes((v) => !v);
      else if (k === "s") setSources((v) => !v);
      else if (k === "z" || (k === "escape" && zoom)) setZoom((v) => (k === "escape" ? false : !v));
      else if (k === "f") {
        if (document.fullscreenElement) void document.exitFullscreen();
        else void document.documentElement.requestFullscreen();
      } else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", touche);
    return () => window.removeEventListener("keydown", touche);
  }, [i, aller, total, zoom]);

  const slide = SLIDES[i];
  // La capture du workflow de la slide, affichée en grand avec Z.
  const capture = slide.agent?.workflow ?? (slide.type === "scoring" ? "/pitch/scoring.jpg" : null);

  return (
    <>
      <div className="deck" onClick={(e) => (e.target as HTMLElement).closest("a, button") ? null : aller(i + 1)}>
        <div className="canvas" style={{ transform: `translate(-50%, -50%) scale(${echelle})` }} aria-live="polite">
          <div key={slide.id} className="entree h-full w-full">
            <Rendu slide={slide} n={i + 1} total={total} />
          </div>
        </div>

        {zoom && capture ? (
          <div className="absolute inset-0 flex items-center justify-center" style={{ zIndex: 58, background: "#121214", padding: 24 }} onClick={(e) => { e.stopPropagation(); setZoom(false); }}>
            {/* eslint-disable-next-line @next/next/no-img-element -- capture du workflow en plein écran */}
            <img src={capture} alt="Workflow en grand" style={{ maxWidth: "100%", maxHeight: "100%", objectFit: "contain" }} />
          </div>
        ) : null}

        {notes ? (
          <aside className="panneau" aria-label="Script" onClick={(e) => e.stopPropagation()}>
            <p style={{ fontSize: 13, opacity: 0.7 }}>
              Slide {i + 1} sur {total} : {slide.orateur}, {slide.duree}
            </p>
            {slide.script.map((l) => (
              <p key={l} style={{ marginTop: 6 }}>{l}</p>
            ))}
          </aside>
        ) : null}
        {sources ? (
          <aside className="panneau" aria-label="Sources" onClick={(e) => e.stopPropagation()} style={{ bottom: notes ? "calc(46vh + 30px)" : 18 }}>
            <p style={{ fontSize: 13, opacity: 0.7 }}>Sources et statut des chiffres</p>
            {slide.sources.length ? slide.sources.map((s) => <p key={s} style={{ marginTop: 6 }}>{s}</p>) : <p style={{ marginTop: 6 }}>Aucun chiffre sourcé sur cette slide.</p>}
          </aside>
        ) : null}

        <div className="commandes" onClick={(e) => e.stopPropagation()}>
          <button type="button" onClick={() => aller(i - 1)} aria-label="Slide précédente">←</button>
          <button type="button" onClick={() => aller(i + 1)} aria-label="Slide suivante">→</button>
          <button type="button" onClick={() => setNotes((v) => !v)}>Script (N)</button>
          <button type="button" onClick={() => setSources((v) => !v)}>Sources (S)</button>
          {capture ? <button type="button" onClick={() => setZoom((v) => !v)}>Workflow en grand (Z)</button> : null}
        </div>
      </div>

      {/* Export PDF : toutes les slides, une par page (Ctrl+P). */}
      <div className="deck-impression" aria-hidden>
        <div className="deck">
          {SLIDES.map((s, k) => (
            <div key={s.id} className="canvas">
              <Rendu slide={s} n={k + 1} total={total} />
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ Gabarit commun */

const PARCOURS = [
  { libelle: "Naboo", ids: ["intro"] },
  { libelle: "Les quatre agents", ids: ["agent-1", "agent-2", "agent-3", "agent-4"] },
  { libelle: "Le scoring", ids: ["scoring"] },
  { libelle: "Démo", ids: ["demo"] },
];

function Gabarit({ slide, n, total, children }: { slide: Slide; n: number; total: number; children: React.ReactNode }) {
  const etape = PARCOURS.findIndex((p) => p.ids.includes(slide.id));
  return (
    <div className="relative h-full w-full" style={{ padding: "60px 80px 0" }}>
      {children}
      <footer className="absolute inset-x-0 bottom-0 flex items-center gap-10" style={{ height: 64, padding: "0 80px", fontSize: 15 }}>
        <span className="secondaire" style={{ fontWeight: 600 }}>Projet Naboo</span>
        <div className="relative flex flex-1 items-center justify-between" aria-hidden>
          <div className="absolute inset-x-0 top-1/2" style={{ height: 2, background: "var(--filet)" }} />
          {PARCOURS.map((p, k) => (
            <span key={p.libelle} className="relative flex items-center gap-2" style={{ background: "var(--fond)", paddingRight: 8, paddingLeft: k ? 8 : 0 }}>
              <span style={{ width: 10, height: 10, borderRadius: 99, background: k === etape ? "var(--pin)" : k < etape ? "#8fb3a0" : "var(--filet)" }} />
              <span style={{ color: k === etape ? "var(--pin)" : "var(--encre-2)", fontWeight: k === etape ? 700 : 500 }}>{p.libelle}</span>
            </span>
          ))}
        </div>
        <span className="secondaire chiffre" style={{ fontSize: 15, fontWeight: 600 }}>
          {n} / {total}
        </span>
      </footer>
    </div>
  );
}

function Capture({ src, alt }: { src: string; alt: string }) {
  return (
    <figure className="flex items-center justify-center overflow-hidden" style={{ background: "#1c1c1f", borderRadius: 18, padding: 16, minHeight: 0, height: "100%" }}>
      {/* eslint-disable-next-line @next/next/no-img-element -- capture du workflow dans n8n */}
      <img src={src} alt={alt} style={{ maxWidth: "100%", maxHeight: "100%", objectFit: "contain", display: "block" }} />
    </figure>
  );
}

/* ------------------------------------------------------------------ Les slides */

function Rendu({ slide, n, total }: { slide: Slide; n: number; total: number }) {
  const corps =
    slide.type === "intro" ? <SlideIntro /> : slide.type === "agent" ? <SlideAgent agent={slide.agent as Agent} /> : slide.type === "scoring" ? <SlideScoring /> : <SlideDemo />;
  return <Gabarit slide={slide} n={n} total={total}>{corps}</Gabarit>;
}

function SlideIntro() {
  const equipe = [
    ["Maxim Duprat", "le CRM, l'agent 1"],
    ["Corentin", "l'agent 2"],
    ["Alexandre Mc Namara", "l'agent 3"],
    ["César", "l'agent 4"],
  ];
  const fuites = [
    ["Agent 2", "Les leads attendent une réponse"],
    ["Agent 1", "Les contrats signés ne deviennent pas des réservations"],
    ["Agent 3", "Une réclamation la nuit met le renouvellement en danger"],
    ["Agent 4", "Le CRM n'est pas rempli, les relances sont oubliées"],
  ];
  const construit = ["Un CRM dans Supabase, avec une interface Next.js", "Un scoring des leads automatique dans n8n", "Quatre agents IA dans n8n, avec Gemini ou Claude"];
  const colonne = { borderTop: "4px solid var(--pin)", paddingTop: 14 } as const;
  return (
    <div className="flex h-full flex-col" style={{ paddingBottom: 80 }}>
      <header className="flex items-start justify-between gap-10">
        <div>
          <h1 className="titre" style={{ fontSize: 64 }}>Projet Naboo</h1>
          <p className="titre" style={{ fontSize: 30, fontWeight: 700, color: "var(--pin)", marginTop: 6 }}>Un CRM et des agents IA pour la croissance</p>
        </div>
        <ul className="grid" style={{ gridTemplateColumns: "1fr 1fr", columnGap: 36, rowGap: 8, marginTop: 6 }}>
          {equipe.map(([nom, role]) => (
            <li key={nom} style={{ fontSize: 17 }}>
              <strong>{nom}</strong> <span className="secondaire">: {role}</span>
            </li>
          ))}
        </ul>
      </header>

      <div className="flex flex-1 items-center">
      <div className="grid w-full" style={{ gridTemplateColumns: "1fr 1.15fr 1fr", gap: 48 }}>
        <div style={colonne}>
          <p style={{ fontSize: 20, fontWeight: 700, color: "var(--pin)" }}>Naboo</p>
          <p style={{ fontSize: 26, fontWeight: 600, marginTop: 10, lineHeight: 1.3 }}>Les séminaires des grands groupes{"\u00a0"}: un seul interlocuteur, une seule facture</p>
          <p className="chiffre" style={{ fontSize: 84, marginTop: 18 }}>15 %</p>
          <p className="secondaire" style={{ fontSize: 19, marginTop: 8 }}>de commission : 10 % prestataire, 5 % client (notre hypothèse)</p>
        </div>
        <div style={{ ...colonne, borderTopColor: "var(--ambre)" }}>
          <p style={{ fontSize: 20, fontWeight: 700, color: "var(--ambre-texte)" }}>Notre pari</p>
          <p className="chiffre" style={{ fontSize: 84, marginTop: 10 }}>17 → 170</p>
          <p style={{ fontSize: 22, fontWeight: 600, marginTop: 8 }}>millions d&apos;euros de chiffre d&apos;affaires, de 2025 à{"\u00a0"}2027</p>
          <p className="secondaire" style={{ fontSize: 20, marginTop: 16, lineHeight: 1.35 }}>
            Signer des contrats multinationaux avec les <strong style={{ color: "var(--encre)" }}>405 grands groupes</strong> du CAC 40 et du S&amp;P 500, puis faire réserver chaque pays et chaque équipe
          </p>
        </div>
        <div style={colonne}>
          <p style={{ fontSize: 20, fontWeight: 700, color: "var(--pin)" }}>Ce qu&apos;on a construit</p>
          <ul style={{ marginTop: 8 }}>
            {construit.map((t) => (
              <li key={t} className="flex gap-2" style={{ fontSize: 23, fontWeight: 600, lineHeight: 1.3, marginTop: 16 }}>
                <span aria-hidden style={{ color: "var(--pin)" }}>✓</span>
                {t}
              </li>
            ))}
          </ul>
        </div>
      </div>
      </div>

      <div>
        <p style={{ fontSize: 17, fontWeight: 700 }}>
          Notre métrique : <span style={{ color: "var(--ambre-texte)" }}>la croissance du chiffre d&apos;affaires</span>. <span style={{ color: "var(--fuite)" }}>Elle fuit à quatre endroits :</span>
        </p>
        <div className="grid" style={{ gridTemplateColumns: "repeat(4, 1fr)", gap: 14, marginTop: 10 }}>
          {fuites.map(([agent, texte]) => (
            <div key={agent} style={{ background: "#f6e2df", borderLeft: "5px solid var(--fuite)", borderRadius: 10, padding: "12px 16px" }}>
              <p style={{ fontSize: 15, fontWeight: 800, color: "var(--fuite)" }}>{agent}</p>
              <p style={{ fontSize: 17, fontWeight: 600, marginTop: 4, lineHeight: 1.25 }}>{texte}</p>
            </div>
          ))}
        </div>
        <p className="secondaire" style={{ fontSize: 13, marginTop: 12 }}>Chiffres de Naboo : sources publiques datées ou nos hypothèses. Données du CRM fictives.</p>
      </div>
    </div>
  );
}

function SlideAgent({ agent }: { agent: Agent }) {
  return (
    <div className="flex h-full flex-col" style={{ paddingBottom: 88, gap: 26 }}>
      <header className="flex items-end justify-between gap-10">
        <div>
          <p className="titre" style={{ fontSize: 30, color: "var(--pin)" }}>Agent {agent.numero}</p>
          <h1 className="titre" style={{ fontSize: 58, marginTop: 6 }}>{agent.nom}</h1>
        </div>
        <div style={{ textAlign: "right", maxWidth: 560 }}>
          <p style={{ fontSize: 22, fontWeight: 600, lineHeight: 1.3 }}>{agent.question}</p>
          <p className="secondaire" style={{ fontSize: 18, marginTop: 6 }}>{agent.responsable}</p>
        </div>
      </header>
      <div style={{ flex: "1 1 auto", minHeight: 0 }}>
        <Capture src={agent.workflow} alt={`Workflow n8n de l'agent ${agent.numero}`} />
      </div>
    </div>
  );
}

function SlideScoring() {
  const cases = [
    { p: "P1", titre: "À appeler dans l'heure", fond: "var(--ambre)" },
    { p: "P2", titre: "À nurturer", fond: "var(--pin-doux)" },
    { p: "P3", titre: "Piège : réponse courte", fond: "var(--ambre-doux)" },
    { p: "P4", titre: "Ne pas contacter", fond: "#e9ece8" },
  ];
  const barres: { titre: string; sous: string; blocs: [string, number][] }[] = [
    { titre: "Fit", sous: "la bonne personne, dans la bonne entreprise", blocs: [["Poste", 35], ["Taille", 25], ["CAC 40 ou S&P 500", 15], ["Multinational", 15], ["Secteur", 10]] },
    { titre: "Intent", sous: "le bon moment", blocs: [["Source", 50], ["Fraîcheur", 25], ["Comité d'achat", 15], ["Engagement", 10]] },
  ];
  const couleurs = ["var(--pin)", "#4f8a6c", "#7aa98f", "#a9c6b5", "#cfe0d5"];
  return (
    <div className="flex h-full flex-col" style={{ paddingBottom: 88, gap: 24 }}>
      <header>
        <p className="titre" style={{ fontSize: 30, color: "var(--pin)" }}>Le scoring</p>
        <h1 className="titre" style={{ fontSize: 58, marginTop: 6 }}>Chaque lead noté automatiquement</h1>
      </header>
      <div style={{ flex: "1 1 auto", minHeight: 0 }}>
        <Capture src="/pitch/scoring.jpg" alt="Workflow n8n du scoring des leads" />
      </div>
      <div className="grid" style={{ gridTemplateColumns: "1fr 1fr 470px", gap: 36 }}>
        {barres.map((b) => (
          <div key={b.titre}>
            <p style={{ fontSize: 20 }}>
              <strong>{b.titre} sur 100</strong> <span className="secondaire">: {b.sous}</span>
            </p>
            <div className="mt-2 flex overflow-hidden" style={{ height: 40, borderRadius: 10, gap: 3 }}>
              {b.blocs.map(([nom, pts], k) => (
                <div key={nom} className="flex items-center justify-center" style={{ flex: pts, background: couleurs[k], color: k < 2 ? "#fff" : "var(--encre)", fontWeight: 800, fontSize: 17 }} title={nom}>{pts}</div>
              ))}
            </div>
            <div className="mt-1.5 flex" style={{ gap: 3 }}>
              {b.blocs.map(([nom, pts]) => (
                <p key={nom} style={{ flex: pts, fontSize: 13, lineHeight: 1.2, paddingRight: 2 }} className="secondaire">{nom}</p>
              ))}
            </div>
          </div>
        ))}
        <div className="grid" style={{ gridTemplateColumns: "1fr 1fr", gap: 8 }}>
          {cases.map((c) => (
            <div key={c.p} className="flex items-center gap-3" style={{ background: c.fond, borderRadius: 10, padding: "8px 12px" }}>
              <span className="titre" style={{ fontSize: 26 }}>{c.p}</span>
              <span style={{ fontSize: 15, fontWeight: 600, lineHeight: 1.2 }}>{c.titre}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function SlideDemo() {
  return (
    <div className="flex h-full flex-col items-center justify-center" style={{ paddingBottom: 88 }}>
      <h1 className="titre" style={{ fontSize: 190, fontStretch: "112%" }}>Démo</h1>
      <p className="titre" style={{ fontSize: 40, fontWeight: 700, color: "var(--pin)", marginTop: 8 }}>Notre CRM, en direct</p>
      <Link href="/" style={{ display: "inline-flex", marginTop: 54, height: 62, alignItems: "center", padding: "0 32px", borderRadius: 16, background: "var(--ambre)", color: "var(--encre)", fontWeight: 800, fontSize: 24, textDecoration: "none" }}>
        Ouvrir le CRM
      </Link>
    </div>
  );
}
