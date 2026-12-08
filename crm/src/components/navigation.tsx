"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarCheck, Building2, Columns3, Inbox, CalendarRange } from "lucide-react";

const liens = [
  { href: "/", libelle: "Cette semaine", icone: CalendarCheck },
  { href: "/comptes", libelle: "Comptes", icone: Building2 },
  { href: "/pipeline", libelle: "Pipeline", icone: Columns3 },
  { href: "/leads", libelle: "Leads", icone: Inbox },
  { href: "/evenements", libelle: "Événements", icone: CalendarRange },
] as const;

export function Navigation() {
  const chemin = usePathname();
  return (
    <nav aria-label="Navigation principale">
      <ul className="space-y-0.5">
        {liens.map(({ href, libelle, icone: Icone }) => {
          const actif = href === "/" ? chemin === "/" : chemin.startsWith(href);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={actif ? "page" : undefined}
                className={`flex h-9 items-center gap-2.5 rounded-ctl px-2.5 text-sm ${
                  actif ? "bg-fond font-semibold text-texte" : "text-texte-2 hover:bg-fond hover:text-texte"
                }`}
              >
                <Icone aria-hidden size={16} strokeWidth={1.75} />
                {libelle}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
