"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AGENTS, EQUIPE, SLIDES, type Agent, type Slide } from "./contenu";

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
  const capture = slide.agent?.workflow ?? (slide.type === "workflow-scoring" ? "/pitch/scoring.jpg" : null);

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
  { libelle: "Naboo", ids: ["naboo", "modele"] },
  { libelle: "Objectif", ids: ["objectif", "moteur"] },
  { libelle: "Quatre questions", ids: ["metrique", "agent-2", "scoring-workflow", "scoring", "agent-1", "agent-3", "agent-4"] },
  { libelle: "Notre outil", ids: ["outil", "securite"] },
  { libelle: "Démo", ids: ["demo", "fin"] },
];

function Gabarit({ slide, n, total, children }: { slide: Slide; n: number; total: number; children: React.ReactNode }) {
  const etape = PARCOURS.findIndex((p) => p.ids.includes(slide.id));
  return (
    <div className="relative h-full w-full" style={{ padding: "64px 88px 0" }}>
      {children}
      <footer className="absolute inset-x-0 bottom-0 flex items-center gap-10" style={{ height: 70, padding: "0 88px", fontSize: 15 }}>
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

function Titre({ children, sur }: { children: React.ReactNode; sur?: string }) {
  return (
    <header>
      {sur ? <p style={{ fontSize: 20, fontWeight: 700, color: "var(--pin)" }}>{sur}</p> : null}
      <h1 className="titre" style={{ fontSize: 64, marginTop: sur ? 8 : 0 }}>{children}</h1>
    </header>
  );
}

function Kpi({ libelle, valeur, note, taille = 78 }: { libelle: string; valeur: string; note?: string; taille?: number }) {
  return (
    <div className="kpi">
      <p className="kpi-libelle">{libelle}</p>
      <p className="chiffre kpi-valeur" style={{ fontSize: taille }}>{valeur}</p>
      {note ? <p className="kpi-note">{note}</p> : null}
    </div>
  );
}

function Fleche({ largeur = 90, couleur = "var(--pin)", epaisseur = 10 }: { largeur?: number; couleur?: string; epaisseur?: number }) {
  return (
    <svg width={largeur} height={epaisseur * 3} viewBox={`0 0 ${largeur} ${epaisseur * 3}`} aria-hidden>
      <line x1={0} y1={epaisseur * 1.5} x2={largeur - epaisseur * 1.6} y2={epaisseur * 1.5} stroke={couleur} strokeWidth={epaisseur} strokeLinecap="round" />
      <path d={`M${largeur - epaisseur * 2.2},${epaisseur * 0.2} L${largeur},${epaisseur * 1.5} L${largeur - epaisseur * 2.2},${epaisseur * 2.8} Z`} fill={couleur} />
    </svg>
  );
}

/* ------------------------------------------------------------------ Les slides */

function Rendu({ slide, n, total }: { slide: Slide; n: number; total: number }) {
  if (slide.type === "couverture") return <Couverture />;
  const corps = (() => {
    switch (slide.type) {
      case "naboo": return <SlideNaboo />;
      case "modele": return <SlideModele />;
      case "objectif": return <SlideObjectif />;
      case "moteur": return <SlideMoteur />;
      case "metrique": return <SlideMetrique />;
      case "agent": return <SlideAgent agent={slide.agent as Agent} />;
      case "workflow-scoring": return <SlideWorkflowScoring />;
      case "scoring": return <SlideScoring />;
      case "outil": return <SlideOutil />;
      case "securite": return <SlideSecurite />;
      case "demo": return <SlideDemo />;
      case "fin": return <SlideFin />;
      default: return null;
    }
  })();
  return <Gabarit slide={slide} n={n} total={total}>{corps}</Gabarit>;
}

function Couverture() {
  return (
    <div className="relative flex h-full w-full flex-col justify-between" style={{ padding: "88px 104px" }}>
      <div className="absolute" style={{ right: -180, top: -180, width: 720, height: 720, borderRadius: 999, background: "var(--pin-doux)" }} aria-hidden />
      <div className="absolute" style={{ right: 150, top: 260, width: 260, height: 260, borderRadius: 999, background: "var(--ambre-doux)" }} aria-hidden />
      <p className="relative" style={{ fontSize: 22, fontWeight: 600, color: "var(--pin)" }}>CRM for Revenue, Eugenia School</p>
      <div className="relative">
        <h1 className="titre" style={{ fontSize: 168, fontStretch: "112%" }}>Projet Naboo</h1>
        <p className="titre" style={{ fontSize: 46, fontWeight: 700, marginTop: 26, maxWidth: 1300 }}>
          De 17 à <span style={{ color: "var(--pin)" }}>170 millions d&apos;euros</span> de chiffre d&apos;affaires
        </p>
      </div>
      <div className="relative flex items-end justify-between">
        <ul className="flex gap-14">
          {EQUIPE.map((m) => (
            <li key={m.nom}>
              <p style={{ fontSize: 26, fontWeight: 700 }}>{m.nom}</p>
              <p className="secondaire" style={{ fontSize: 18, marginTop: 4 }}>{m.role}</p>
            </li>
          ))}
        </ul>
        <p className="secondaire" style={{ fontSize: 18 }}>11 décembre 2026</p>
      </div>
    </div>
  );
}

function SlideNaboo() {
  const briques = ["Lieu", "Hébergement", "Repas", "Activités", "Transport"];
  return (
    <div className="flex h-full flex-col" style={{ paddingBottom: 100 }}>
      <Titre sur="Qui est Naboo">Les séminaires des grands groupes</Titre>
      <div className="grid flex-1 items-center" style={{ gridTemplateColumns: "600px 1fr", gap: 40 }}>
        <div className="flex flex-col gap-12">
          <div className="titre" style={{ fontSize: 46, lineHeight: 1.14 }}>
            <p>Un seul interlocuteur.</p>
            <p>Un seul devis.</p>
            <p style={{ color: "var(--pin)" }}>Une seule facture.</p>
          </div>
          <Kpi libelle="Entreprises clientes" valeur="4 000" taille={72} />
        </div>
        <div className="flex items-center justify-end gap-4">
          <div className="flex flex-col gap-4">
            {briques.map((b) => (
              <div key={b} className="carte" style={{ width: 190, padding: "14px 20px", fontSize: 24, fontWeight: 600 }}>{b}</div>
            ))}
          </div>
          <Fleche largeur={52} />
          <div style={{ background: "var(--pin)", color: "#fff", borderRadius: 20, padding: "30px 20px", width: 160, textAlign: "center" }}>
            <p className="titre" style={{ fontSize: 42 }}>naboo</p>
          </div>
          <Fleche largeur={52} couleur="var(--ambre)" />
          <div style={{ background: "var(--ambre-doux)", border: "3px solid var(--ambre)", borderRadius: 20, padding: "22px 16px", width: 170, textAlign: "center" }}>
            <p style={{ fontSize: 24, fontWeight: 700 }}>Le groupe client</p>
            <p className="secondaire" style={{ fontSize: 17, marginTop: 6 }}>siège et filiales</p>
          </div>
        </div>
      </div>
    </div>
  );
}

function SlideModele() {
  return (
    <div className="flex h-full flex-col" style={{ paddingBottom: 110 }}>
      <Titre sur="Le modèle">Comment Naboo gagne de l&apos;argent</Titre>
      <div className="grid flex-1 items-center" style={{ gridTemplateColumns: "1.5fr 1fr", gap: 80 }}>
        <div>
          <p style={{ fontSize: 24, fontWeight: 600 }}>Un séminaire réservé : 100 euros de volume</p>
          <div className="mt-5 flex overflow-hidden" style={{ height: 96, borderRadius: 16 }}>
            <div className="flex items-center" style={{ flex: 85, background: "var(--pin-doux)", paddingLeft: 26, fontSize: 24, fontWeight: 600, color: "var(--pin)" }}>
              85 euros pour le prestataire
            </div>
            <div className="flex items-center justify-center" style={{ flex: 10, background: "var(--ambre)", fontSize: 26, fontWeight: 800 }}>10</div>
            <div className="flex items-center justify-center" style={{ flex: 5, background: "#f2c96a", fontSize: 26, fontWeight: 800, borderLeft: "3px solid var(--fond)" }}>5</div>
          </div>
          <div className="mt-6 grid gap-4" style={{ gridTemplateColumns: "1fr 1fr" }}>
            <div className="carte" style={{ padding: "20px 24px" }}>
              <p className="chiffre" style={{ fontSize: 48, color: "var(--ambre-texte)" }}>10 %</p>
              <p style={{ fontSize: 21, marginTop: 6 }}>payés par le prestataire</p>
            </div>
            <div className="carte" style={{ padding: "20px 24px" }}>
              <p className="chiffre" style={{ fontSize: 48, color: "var(--ambre-texte)" }}>5 %</p>
              <p style={{ fontSize: 21, marginTop: 6 }}>payés par le client</p>
            </div>
          </div>
          <p className="titre" style={{ fontSize: 34, marginTop: 44, fontWeight: 700 }}>
            Chiffre d&apos;affaires = volume réservé × 15 %
          </p>
        </div>
        <Kpi libelle="Commission moyenne" valeur="15 %" note="Notre hypothèse, fixée avec l'encadrant" taille={150} />
      </div>
    </div>
  );
}

function SlideObjectif() {
  const barres = [
    { annee: "2025", valeur: 17, texte: "17 millions d'euros", statut: "réalisé" },
    { annee: "2026", valeur: 50, texte: "environ 50 millions d'euros", statut: "objectif de Naboo : ×3" },
    { annee: "2027", valeur: 170, texte: "170 millions d'euros", statut: "notre pari : ×10" },
  ];
  const max = 170;
  return (
    <div className="flex h-full flex-col" style={{ paddingBottom: 100 }}>
      <Titre sur="Notre objectif">Dix fois le chiffre d&apos;affaires de 2025</Titre>
      <div className="grid flex-1" style={{ gridTemplateColumns: "1fr 380px", gap: 80 }}>
        <div className="flex items-end justify-around" style={{ borderBottom: "2px solid var(--filet)", paddingTop: 30 }}>
          {barres.map((b, k) => (
            <div key={b.annee} className="flex flex-col items-center" style={{ width: 240 }}>
              <p className="chiffre" style={{ fontSize: k === 2 ? 34 : 26, textAlign: "center", marginBottom: 12, color: k === 2 ? "var(--encre)" : "var(--encre-2)" }}>{b.texte}</p>
              <div style={{ width: 150, height: Math.max(20, (b.valeur / max) * 430), borderRadius: "14px 14px 0 0", background: k === 2 ? "var(--ambre)" : k === 1 ? "#a9c6b5" : "var(--pin)" }} />
            </div>
          ))}
        </div>
        <div className="flex flex-col justify-center">
          <Kpi libelle="La métrique que nous suivons" valeur="Croissance" note="du chiffre d'affaires" taille={64} />
        </div>
        <div className="flex justify-around" style={{ marginTop: -60 }}>
          {barres.map((b, k) => (
            <div key={b.annee} style={{ width: 240, textAlign: "center" }}>
              <p className="titre" style={{ fontSize: 34 }}>{b.annee}</p>
              <p style={{ fontSize: 18, marginTop: 4, fontWeight: k === 2 ? 700 : 500, color: k === 2 ? "var(--ambre-texte)" : "var(--encre-2)" }}>{b.statut}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function SlideMoteur() {
  const cases = Array.from({ length: 540 }, (_, k) => k < 135);
  return (
    <div className="flex h-full flex-col" style={{ paddingBottom: 100 }}>
      <Titre sur="Notre moteur">405 grands groupes à signer</Titre>
      <div className="grid flex-1 items-center" style={{ gridTemplateColumns: "780px 1fr", gap: 70 }}>
        <div>
          <p style={{ fontSize: 22, fontWeight: 600 }}>Le CAC 40 et le S&amp;P 500 : 540 entreprises</p>
          <div className="mt-5 grid" style={{ gridTemplateColumns: "repeat(36, 1fr)", gap: 5 }} aria-hidden>
            {cases.map((client, k) => (
              <span key={k} style={{ aspectRatio: "1", borderRadius: 4, background: client ? "var(--pin)" : "var(--ambre-doux)", border: client ? "none" : "1.5px solid var(--ambre)" }} />
            ))}
          </div>
          <div className="mt-6 flex gap-12" style={{ fontSize: 21 }}>
            <p className="flex items-center gap-3"><span style={{ width: 18, height: 18, borderRadius: 4, background: "var(--pin)" }} /> 135 déjà avec Naboo (un quart)</p>
            <p className="flex items-center gap-3" style={{ fontWeight: 700 }}><span style={{ width: 18, height: 18, borderRadius: 4, background: "var(--ambre-doux)", border: "1.5px solid var(--ambre)" }} /> 405 cibles</p>
          </div>
        </div>
        <div className="flex flex-col gap-10">
          <div>
            <p style={{ fontSize: 24, fontWeight: 700 }}>Un contrat multinational</p>
            <div className="mt-4 flex items-center gap-4">
              <div style={{ background: "var(--pin)", color: "#fff", borderRadius: 14, padding: "14px 18px", fontSize: 20, fontWeight: 700 }}>Le siège</div>
              <Fleche largeur={56} epaisseur={7} />
              <div className="flex flex-wrap gap-2" style={{ maxWidth: 300 }}>
                {["France", "États-Unis", "Allemagne", "Royaume-Uni", "Espagne", "et les autres pays"].map((p) => (
                  <span key={p} className="puce-pin">{p}</span>
                ))}
              </div>
            </div>
            <p className="secondaire" style={{ fontSize: 19, marginTop: 14 }}>Toutes les filiales passent par Naboo</p>
          </div>
          <Kpi libelle="Par groupe gagné et par an" valeur="378 000 euros" note="si tout le ×10 vient des 405 groupes" taille={64} />
        </div>
      </div>
    </div>
  );
}

function SlideMetrique() {
  const fuites: { agent: 1 | 2 | 3 | 4; texte: string }[] = [
    { agent: 2, texte: "Le lead attend" },
    { agent: 1, texte: "Le contrat dort" },
    { agent: 3, texte: "La réclamation de nuit" },
    { agent: 4, texte: "Le CRM reste vide" },
  ];
  return (
    <div className="flex h-full flex-col" style={{ paddingBottom: 100 }}>
      <Titre sur="Ce qui freine la croissance">Quatre fuites, quatre questions</Titre>
      <div className="flex flex-1 flex-col justify-center">
        <div className="flex items-center">
          <div style={{ background: "var(--pin)", color: "#fff", borderRadius: 20, padding: "28px 34px", width: 260 }}>
            <p className="titre" style={{ fontSize: 36 }}>Un lead</p>
            <p style={{ fontSize: 18, marginTop: 6, opacity: 0.85 }}>un grand groupe</p>
          </div>
          <div className="relative flex-1" style={{ height: 60 }}>
            <div className="absolute inset-x-0 top-1/2" style={{ height: 22, marginTop: -11, background: "var(--pin)" }} />
            <div className="absolute right-0 top-1/2" style={{ width: 0, height: 0, marginTop: -34, borderTop: "34px solid transparent", borderBottom: "34px solid transparent", borderLeft: "44px solid var(--pin)" }} />
          </div>
          <div style={{ background: "var(--ambre-doux)", border: "4px solid var(--ambre)", borderRadius: 20, padding: "24px 30px", width: 330 }}>
            <p className="titre" style={{ fontSize: 34 }}>Croissance</p>
            <p style={{ fontSize: 18, marginTop: 6 }}>du chiffre d&apos;affaires</p>
          </div>
        </div>
        <div className="grid" style={{ gridTemplateColumns: "repeat(4, 1fr)", gap: 28, margin: "0 330px 0 260px" }}>
          {fuites.map((f) => (
            <div key={f.agent} className="flex flex-col items-center text-center">
              <svg width="4" height="56" aria-hidden><line x1="2" y1="0" x2="2" y2="56" stroke="var(--fuite)" strokeWidth="3" strokeDasharray="6 6" /></svg>
              <svg width="34" height="44" viewBox="0 0 34 44" aria-hidden><path d="M17 0 C17 0 0 20 0 28 a17 16 0 0 0 34 0 C34 20 17 0 17 0Z" fill="var(--fuite)" /></svg>
              <p style={{ fontSize: 22, fontWeight: 700, marginTop: 12 }}>{f.texte}</p>
              <p style={{ fontSize: 16, color: "var(--fuite)", fontWeight: 700, marginTop: 6 }}>Agent {f.agent}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function Capture({ src, alt }: { src: string; alt: string }) {
  return (
    <figure className="flex items-center justify-center overflow-hidden" style={{ background: "#1c1c1f", borderRadius: 16, padding: 14, minHeight: 0, height: "100%" }}>
      {/* eslint-disable-next-line @next/next/no-img-element -- capture du workflow dans n8n */}
      <img src={src} alt={alt} style={{ maxWidth: "100%", maxHeight: "100%", objectFit: "contain", display: "block" }} />
    </figure>
  );
}

function BandeAgent({ agent }: { agent: Agent }) {
  const colonnes = [
    { titre: "Lit dans Supabase", items: agent.entree },
    { titre: "Ce que fait l'agent", items: agent.action },
    { titre: "Ce qu'il produit", items: agent.sortie },
  ];
  return (
    <div className="grid" style={{ gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: 24 }}>
      {colonnes.map((c) => (
        <div key={c.titre}>
          <p style={{ fontSize: 16, fontWeight: 700, color: "var(--pin)" }}>{c.titre}</p>
          <ul style={{ marginTop: 6 }}>
            {c.items.slice(0, 3).map((t) => (
              <li key={t} style={{ fontSize: 16, lineHeight: 1.3, marginTop: 4 }}>{t}</li>
            ))}
          </ul>
        </div>
      ))}
      <div style={{ background: "var(--ambre-doux)", borderRadius: 12, padding: "12px 16px" }}>
        <p style={{ fontSize: 16, fontWeight: 700, color: "var(--ambre-texte)" }}>Oui humain</p>
        <p style={{ fontSize: 16, lineHeight: 1.3, marginTop: 6 }}>{agent.ouiHumain}</p>
      </div>
    </div>
  );
}

function SlideAgent({ agent }: { agent: Agent }) {
  const entete = (
    <>
      <p style={{ fontSize: 20, fontWeight: 700, color: "var(--pin)" }}>Agent {agent.numero}, {agent.responsable}</p>
      <p className="secondaire" style={{ fontSize: 19, marginTop: 4 }}>{agent.nom}</p>
    </>
  );
  const kpi = <Kpi libelle={agent.kpi.libelle} valeur={agent.kpi.valeur} note={agent.kpi.note} taille={agent.kpi.valeur.length > 8 ? 48 : 64} />;

  if (agent.format === "large") {
    // Capture très large : la question et le chiffre en haut, le workflow sur toute la largeur.
    return (
      <div className="flex h-full flex-col" style={{ paddingBottom: 90, gap: 22 }}>
        <div className="grid items-end" style={{ gridTemplateColumns: "1fr 440px", gap: 56 }}>
          <div>
            {entete}
            <h1 className="titre" style={{ fontSize: 44, marginTop: 12 }}>{agent.question}</h1>
            <p className="secondaire" style={{ fontSize: 19, marginTop: 10 }}>{agent.probleme}</p>
          </div>
          {kpi}
        </div>
        <div style={{ flex: "1 1 auto", minHeight: 0 }}>
          <Capture src={agent.workflow} alt={`Workflow n8n de l'agent ${agent.numero}`} />
        </div>
        <BandeAgent agent={agent} />
      </div>
    );
  }

  // Capture presque carrée : la question à gauche, le workflow à droite.
  return (
    <div className="flex h-full flex-col" style={{ paddingBottom: 90, gap: 22 }}>
      <div className="grid" style={{ gridTemplateColumns: "520px 1fr", gap: 44, flex: "1 1 auto", minHeight: 0 }}>
        <div className="flex flex-col">
          {entete}
          <h1 className="titre" style={{ fontSize: 46, marginTop: 16 }}>{agent.question}</h1>
          <p className="secondaire" style={{ fontSize: 19, marginTop: 14, lineHeight: 1.35 }}>{agent.probleme}</p>
          <div style={{ marginTop: "auto" }}>{kpi}</div>
        </div>
        <Capture src={agent.workflow} alt={`Workflow n8n de l'agent ${agent.numero}`} />
      </div>
      <BandeAgent agent={agent} />
    </div>
  );
}

function SlideWorkflowScoring() {
  const etapes = [
    { titre: "Se déclenche", texte: "toutes les heures : les nouveaux leads ; chaque jour à 6 h : tous" },
    { titre: "Lit Supabase", texte: "les leads et le barème (scoring_rules)" },
    { titre: "Prépare", texte: "collègues de la même entreprise, doublons, pays du groupe" },
    { titre: "Gemini classe", texte: "poste, secteur, source, email personnel ; aucun point" },
    { titre: "Le code compte", texte: "fit, intent, P1 à P4, et la raison du score" },
    { titre: "Écrit la fiche", texte: "lead_score, priority, score_reason" },
  ];
  return (
    <div className="flex h-full flex-col" style={{ paddingBottom: 90, gap: 24 }}>
      <header>
        <p style={{ fontSize: 20, fontWeight: 700, color: "var(--pin)" }}>Agent 2, Corentin : le second workflow</p>
        <h1 className="titre" style={{ fontSize: 52, marginTop: 8 }}>Chaque lead noté, sans personne</h1>
      </header>
      <div style={{ flex: "1 1 auto", minHeight: 0 }}>
        <Capture src="/pitch/scoring.jpg" alt="Workflow n8n du scoring des leads" />
      </div>
      <ol className="grid" style={{ gridTemplateColumns: "repeat(6, 1fr)", gap: 14 }}>
        {etapes.map((e, k) => (
          <li key={e.titre} style={{ borderTop: `4px solid ${k === 3 ? "var(--ambre)" : "var(--pin)"}`, paddingTop: 10 }}>
            <p style={{ fontSize: 18, fontWeight: 700 }}>
              <span className="chiffre" style={{ color: k === 3 ? "var(--ambre-texte)" : "var(--pin)", marginRight: 8 }}>{k + 1}</span>
              {e.titre}
            </p>
            <p style={{ fontSize: 15, lineHeight: 1.3, marginTop: 6 }} className="secondaire">{e.texte}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}

function Barre({ titre, blocs }: { titre: string; blocs: [string, number][] }) {
  const couleurs = ["var(--pin)", "#4f8a6c", "#7aa98f", "#a9c6b5", "#cfe0d5"];
  return (
    <div>
      <p className="flex items-baseline justify-between" style={{ fontSize: 24, fontWeight: 700 }}>
        {titre} <span className="secondaire" style={{ fontSize: 18, fontWeight: 600 }}>sur 100 points</span>
      </p>
      <div className="mt-3 flex overflow-hidden" style={{ height: 58, borderRadius: 12, gap: 3 }}>
        {blocs.map(([nom, pts], k) => (
          <div key={nom} className="flex items-center justify-center" style={{ flex: pts, background: couleurs[k], color: k < 2 ? "#fff" : "var(--encre)", fontWeight: 800, fontSize: 20 }}>{pts}</div>
        ))}
      </div>
      <div className="mt-2 flex" style={{ gap: 3 }}>
        {blocs.map(([nom, pts]) => (
          <p key={nom} style={{ flex: pts, fontSize: 15, lineHeight: 1.2, paddingRight: 4 }}>{nom}</p>
        ))}
      </div>
    </div>
  );
}

function SlideScoring() {
  const cases = [
    { p: "P2", titre: "À nurturer", texte: "4 emails en 4 semaines", n: 19, fond: "var(--pin-doux)" },
    { p: "P1", titre: "À appeler cette semaine", texte: "appel dans l'heure ; manager alerté après une heure", n: 48, fond: "var(--ambre)" },
    { p: "P4", titre: "Ne pas contacter", texte: "ni fit, ni intent, ou doublon", n: 8, fond: "#e9ece8" },
    { p: "P3", titre: "Piège", texte: "réponse courte, pas de temps commercial", n: 25, fond: "var(--ambre-doux)" },
  ];
  return (
    <div className="flex h-full flex-col" style={{ paddingBottom: 100 }}>
      <Titre sur="Agent 2 : le barème">Fit et intent, sur 100 points chacun</Titre>
      <div className="grid flex-1 items-center" style={{ gridTemplateColumns: "1fr 640px", gap: 72 }}>
        <div className="flex flex-col gap-10">
          <Barre titre="Fit : la bonne personne, dans la bonne entreprise" blocs={[["Poste", 35], ["Taille du groupe", 25], ["CAC 40 ou S&P 500", 15], ["Multinational", 15], ["Secteur", 10]]} />
          <Barre titre="Intent : le bon moment" blocs={[["Source : demande entrante", 50], ["Fraîcheur", 25], ["Comité d'achat", 15], ["Engagement", 10]]} />
          <p style={{ fontSize: 20 }}>
            <strong>Gemini classe, le code compte.</strong> <span className="secondaire">Email personnel : fit plafonné à 40. Pays non couvert : moins 20.</span>
          </p>
        </div>
        <div>
          <div className="flex">
            <p className="secondaire" style={{ writingMode: "vertical-rl", transform: "rotate(180deg)", fontSize: 17, fontWeight: 600, textAlign: "center", marginRight: 10 }}>Fit : 60 ou plus en haut</p>
            <div className="grid flex-1" style={{ gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              {cases.map((c) => (
                <div key={c.p} style={{ background: c.fond, borderRadius: 14, padding: "18px 20px", height: 190 }} className="flex flex-col">
                  <p className="flex items-baseline justify-between">
                    <span className="titre" style={{ fontSize: 44 }}>{c.p}</span>
                    <span className="chiffre" style={{ fontSize: 22 }}>{c.n} leads</span>
                  </p>
                  <p style={{ fontSize: 20, fontWeight: 700, marginTop: 6 }}>{c.titre}</p>
                  <p style={{ fontSize: 16, marginTop: 4, lineHeight: 1.3 }}>{c.texte}</p>
                </div>
              ))}
            </div>
          </div>
          <p className="secondaire" style={{ fontSize: 17, fontWeight: 600, textAlign: "center", marginTop: 10, paddingLeft: 30 }}>Intent : 60 ou plus à droite</p>
          <p className="secondaire" style={{ fontSize: 15, textAlign: "center", marginTop: 6, paddingLeft: 30 }}>Répartition sur nos 100 leads fictifs</p>
        </div>
      </div>
    </div>
  );
}

function Bloc({ titre, sous, items, fond, bord }: { titre: string; sous: string; items: string[]; fond: string; bord: string }) {
  return (
    <div style={{ background: fond, border: `3px solid ${bord}`, borderRadius: 22, padding: "28px 30px", width: 380 }}>
      <p className="titre" style={{ fontSize: 40 }}>{titre}</p>
      <p className="secondaire" style={{ fontSize: 19, marginTop: 6 }}>{sous}</p>
      <ul style={{ marginTop: 20 }}>
        {items.map((t) => (
          <li key={t} style={{ fontSize: 20, marginTop: 8, fontWeight: 600 }}>{t}</li>
        ))}
      </ul>
    </div>
  );
}

function SlideOutil() {
  return (
    <div className="flex h-full flex-col" style={{ paddingBottom: 100 }}>
      <Titre sur="Notre outil">Une base, des automatisations, un CRM</Titre>
      <div className="flex flex-1 flex-col items-center justify-center gap-10">
        <div className="flex items-center gap-6">
          <Bloc titre="n8n" sous="les automatisations" items={["Le scoring des leads", "Les quatre agents IA", "Slack et Gmail"]} fond="var(--blanc)" bord="var(--filet)" />
          <Fleche largeur={86} />
          <Bloc titre="Supabase" sous="la base du CRM" items={["Leads, comptes, deals", "Événements, réclamations", "Journal des agents"]} fond="var(--pin-doux)" bord="var(--pin)" />
          <Fleche largeur={86} />
          <Bloc titre="CRM Next.js" sous="l'écran des commerciaux" items={["Qui j'appelle cette semaine", "Pipeline et relances", "Îles des agents, en direct"]} fond="var(--ambre-doux)" bord="var(--ambre)" />
        </div>
        <div className="flex items-center gap-3" style={{ fontSize: 19 }}>
          <span className="secondaire" style={{ fontWeight: 600, marginRight: 6 }}>Dans n8n :</span>
          {["Gemini", "Claude", "Flux RSS Google News", "Slack", "Gmail"].map((t) => (
            <span key={t} className="puce-pin">{t}</span>
          ))}
        </div>
      </div>
    </div>
  );
}

function SlideSecurite() {
  return (
    <div className="flex h-full flex-col" style={{ paddingBottom: 100 }}>
      <Titre sur="Notre outil">La sécurité de la base</Titre>
      <div className="grid flex-1 content-center" style={{ gridTemplateColumns: "repeat(4, 1fr)", gap: 48 }}>
        <Kpi libelle="Tables protégées ligne par ligne" valeur="17 sur 17" note="45 règles d'accès dans Supabase (RLS)" taille={64} />
        <Kpi libelle="Qui peut entrer" valeur="Sur invitation" note="lien magique, et seulement les membres de l'équipe" taille={50} />
        <Kpi libelle="Clés API dans le code" valeur="0" note="clés gardées dans n8n ; contrôle automatique à chaque push" taille={64} />
        <Kpi libelle="Argent promis sans humain" valeur="0" note="la base refuse la validation sans un nom et une date" taille={64} />
      </div>
    </div>
  );
}

function SlideDemo() {
  const etapes = ["Accueil : qui j'appelle cette semaine", "Prospection : les leads notés, P1 en tête", "Îles des agents : un clic sur une île", "Support : la réclamation de 2 heures du matin"];
  return (
    <div className="flex h-full flex-col" style={{ paddingBottom: 100 }}>
      <Titre sur="En direct">Le CRM</Titre>
      <div className="grid flex-1 items-center" style={{ gridTemplateColumns: "1fr 470px", gap: 56 }}>
        <figure className="overflow-hidden" style={{ borderRadius: 20, boxShadow: "0 18px 50px rgb(27 36 48 / 0.25)" }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- illustration des îles du CRM */}
          <img src="/iles-agents.jpg" alt="Les îles des quatre agents dans le CRM" style={{ display: "block", width: "100%" }} />
        </figure>
        <div>
          <ol>
            {etapes.map((e, k) => (
              <li key={e} className="flex items-start gap-4" style={{ marginTop: k ? 22 : 0 }}>
                <span className="chiffre flex shrink-0 items-center justify-center" style={{ width: 44, height: 44, borderRadius: 99, background: "var(--pin)", color: "#fff", fontSize: 22 }}>{k + 1}</span>
                <span style={{ fontSize: 24, fontWeight: 600, lineHeight: 1.25, paddingTop: 6 }}>{e}</span>
              </li>
            ))}
          </ol>
          <Link href="/" style={{ display: "inline-flex", marginTop: 40, height: 56, alignItems: "center", padding: "0 26px", borderRadius: 14, background: "var(--ambre)", color: "var(--encre)", fontWeight: 800, fontSize: 22, textDecoration: "none" }}>
            Ouvrir le CRM
          </Link>
        </div>
      </div>
    </div>
  );
}

function SlideFin() {
  return (
    <div className="flex h-full flex-col justify-center" style={{ paddingBottom: 100 }}>
      <h1 className="titre" style={{ fontSize: 150 }}>Merci</h1>
      <p className="titre" style={{ fontSize: 44, fontWeight: 700, color: "var(--pin)", marginTop: 12 }}>Vos questions</p>
      <div className="grid" style={{ gridTemplateColumns: "repeat(3, 1fr)", gap: 56, marginTop: 70, maxWidth: 1250 }}>
        <Kpi libelle="Grands groupes à signer" valeur="405" taille={72} />
        <Kpi libelle="Agents actifs dans n8n" valeur={String(Object.keys(AGENTS).length)} taille={72} />
        <Kpi libelle="Objectif 2027" valeur="170 millions d'euros" taille={46} />
      </div>
    </div>
  );
}
