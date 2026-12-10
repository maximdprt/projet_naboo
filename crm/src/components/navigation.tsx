"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bot, BellRing, LifeBuoy, Building2, CalendarCheck, CalendarRange, Columns3, Globe2, Inbox, SlidersHorizontal, Target, Users } from "lucide-react";

const sections = [
  {
    titre: "Piloter",
    liens: [
      { href: "/", libelle: "Cette semaine", icone: CalendarCheck },
      { href: "/objectif", libelle: "Objectif 2027", icone: Target },
      { href: "/relances", libelle: "Relances", icone: BellRing },
      { href: "/pays", libelle: "Pays", icone: Globe2 },
    ],
  },
  {
    titre: "Vendre",
    liens: [
      { href: "/comptes", libelle: "Comptes", icone: Building2 },
      { href: "/contacts", libelle: "Contacts", icone: Users },
      { href: "/pipeline", libelle: "Pipeline", icone: Columns3 },
      { href: "/leads", libelle: "Leads", icone: Inbox },
      { href: "/agents", libelle: "Agents", icone: Bot },
    ],
  },
  {
    titre: "Livrer",
    liens: [
      { href: "/evenements", libelle: "Événements", icone: CalendarRange },
      { href: "/support", libelle: "Support", icone: LifeBuoy },
    ],
  },
] as const;

const sectionBasse = [{ href: "/reglages/scoring", libelle: "Réglages du scoring", icone: SlidersHorizontal }] as const;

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
        actif ? "border-filet bg-surface font-semibold text-texte" : "border-transparent text-texte-3 hover:bg-surface hover:text-texte"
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
  if (bas) {
    return (
      <nav aria-label="Réglages">
        <ul>
          {sectionBasse.map((l) => (
            <li key={l.href}>
              <LienNav lien={l} />
            </li>
          ))}
        </ul>
      </nav>
    );
  }
  return (
    <nav aria-label="Navigation principale" className="space-y-5">
      {sections.map((s) => (
        <div key={s.titre} role="group" aria-labelledby={`nav-${s.titre}`}>
          <p id={`nav-${s.titre}`} className="px-2.5 pb-2 text-xs font-semibold text-texte-3">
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
