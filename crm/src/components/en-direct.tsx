"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { clientNavigateur } from "@/lib/supabase/browser";

type Table = "companies" | "contacts" | "deals" | "activities" | "leads" | "events" | "support_tickets" | "agent_actions";

const heure = new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" });
const formatHeure = (d: Date) => heure.format(d).replace(":", " h ");

/**
 * Abonnement temps réel : à chaque changement dans les tables demandées, rafraîchit la page
 * (regroupement de 600 ms). Affiche l'heure de la dernière mise à jour, ou une alerte si le canal tombe.
 */
export function EnDirect({ tables }: { tables: Table[] }) {
  const router = useRouter();
  const [aJour, setAJour] = useState<Date | null>(null);
  const [perdu, setPerdu] = useState(false);
  const minuteur = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cle = tables.join(",");

  useEffect(() => {
    const supabase = clientNavigateur();
    const canal = supabase.channel(`en-direct-${cle}-${Math.random().toString(36).slice(2)}`);
    for (const table of cle.split(",")) {
      canal.on("postgres_changes", { event: "*", schema: "public", table }, () => {
        if (minuteur.current) clearTimeout(minuteur.current);
        minuteur.current = setTimeout(() => {
          router.refresh();
          setAJour(new Date());
        }, 600);
      });
    }
    canal.subscribe((statut) => {
      if (statut === "SUBSCRIBED") {
        setPerdu(false);
        setAJour((d) => d ?? new Date());
      } else if (statut === "CHANNEL_ERROR" || statut === "TIMED_OUT" || statut === "CLOSED") {
        setPerdu(true);
      }
    });
    return () => {
      if (minuteur.current) clearTimeout(minuteur.current);
      supabase.removeChannel(canal);
    };
  }, [cle, router]);

  if (perdu) {
    return (
      <p role="status" className="absolute right-6 top-1.5 text-xs font-semibold text-alerte xl:right-8">
        Connexion perdue : les données peuvent dater
      </p>
    );
  }
  return (
    <p role="status" aria-live="polite" className="nums absolute right-6 top-1.5 text-xs text-texte-3 xl:right-8">
      {aJour ? `À jour à ${formatHeure(aJour)}` : " "}
    </p>
  );
}
