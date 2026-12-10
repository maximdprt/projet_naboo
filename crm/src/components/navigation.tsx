"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bot, BellRing, ChevronRight, LifeBuoy, Building2, CalendarRange, Columns3, Globe2, House, Inbox, SlidersHorizontal, Target, TreePalm, Users } from "lucide-react";

// Les onglets essentiels d'un commercial de Naboo. Les vues secondaires restent dans « Plus ».
const sections = [
  {
    titre: "Vendre",
    liens: [
      { href: "/", libelle: "Accueil", icone: House },
      { href: "/leads", libelle: "Prospection", icone: Inbox },
      { href: "/pipeline", libelle: "Pipeline", icone: Columns3 },
      { href: "/relances", libelle: "Relances", icone: BellRing },
      { href: "/comptes", libelle: "Comptes", icone: Building2 },
      { href: "/pays", libelle: "Pays", icone: Globe2 },
    ],
  },
  {
    titre: "Agents",
    liens: [
      { href: "/iles", libelle: "Îles des agents", icone: TreePalm },
      { href: "/agents", libelle: "Studio des agents", icone: Bot },
    ],
  },
] as const;

const sectionPlus = [
  { href: "/objectif", libelle: "Objectif 2027", icone: Target },
  { href: "/contacts", libelle: "Contacts", icone: Users },
  { href: "/evenements", libelle: "Événements", icone: CalendarRange },
  { href: "/support", libelle: "Support", icone: LifeBuoy },
  { href: "/reglages/scoring", libelle: "Réglages du scoring", icone: SlidersHorizontal },
] as const;

type Lien = { href: string; libelle: string; icone: typeof Inbox };

/** Les compteurs de la navigation : une fuite (lead P1 qui attend) en rouge, une décision à prendre (agents) en violet « en cours ». */
const COMPTEURS: Record<string, { titre: string; classe: string }> = {
  "/leads": { titre: "Leads P1 sans réponse depuis plus d'une heure", classe: "bg-alerte-clair text-alerte" },
  "/agents": { titre: "Propositions des agents à valider", classe: "bg-cours-clair text-cours" },
};

function LienNav({ lien, n }: { lien: Lien; n?: number }) {
  const chemin = usePathname();
  const { href, libelle, icone: Icone } = lien;
  const actif = href === "/" ? chemin === "/" : chemin.startsWith(href);
  return (
    <Link
      href={href}
      aria-current={actif ? "page" : undefined}
      className={`flex h-9 items-center gap-2.5 rounded-ctl border px-2.5 text-sm transition-colors duration-150 ease-out ${
        actif
          ? "border-filet bg-white/[0.09] font-semibold text-texte shadow-[inset_0_1px_0_rgb(255_255_255/0.1)]"
          : "border-transparent text-texte-3 hover:bg-white/[0.05] hover:text-texte"
      }`}
    >
      <Icone aria-hidden size={16} strokeWidth={1.75} className="shrink-0" />
      <span className="truncate">{libelle}</span>
      {n ? (
        <span
          className={`nums ml-auto inline-flex h-5 min-w-5 items-center justify-center rounded-ctl px-1.5 text-xs font-semibold ${COMPTEURS[href]?.classe ?? COMPTEURS["/leads"].classe}`}
          title={COMPTEURS[href]?.titre}
          aria-label={`${n} ${COMPTEURS[href]?.titre.toLowerCase() ?? ""}`}
        >
          {n}
        </span>
      ) : null}
    </Link>
  );
}

export function Navigation({ compteurs = {}, bas = false }: { compteurs?: Record<string, number>; bas?: boolean }) {
  const chemin = usePathname();
  if (bas) {
    const ouvert = sectionPlus.some((l) => chemin.startsWith(l.href));
    return (
      <details className="group" open={ouvert || undefined}>
        <summary className="flex h-9 list-none items-center gap-2.5 rounded-ctl px-2.5 text-sm text-texte-3 transition-colors duration-150 ease-out hover:bg-white/[0.05] hover:text-texte [&::-webkit-details-marker]:hidden">
          <ChevronRight aria-hidden size={16} strokeWidth={1.75} className="shrink-0 transition-transform duration-150 ease-out group-open:rotate-90" />
          Plus
        </summary>
        <ul className="mt-0.5 space-y-0.5">
          {sectionPlus.map((l) => (
            <li key={l.href}>
              <LienNav lien={l} />
            </li>
          ))}
        </ul>
      </details>
    );
  }
  return (
    <nav aria-label="Navigation principale" className="space-y-6">
      {sections.map((s) => (
        <div key={s.titre} role="group" aria-labelledby={`nav-${s.titre}`}>
          <p id={`nav-${s.titre}`} className="px-2.5 pb-2 text-xs text-texte-2">
            {s.titre}
          </p>
          <ul className="space-y-0.5">
            {s.liens.map((l) => (
              <li key={l.href}>
                <LienNav lien={l} n={compteurs[l.href]} />
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}
