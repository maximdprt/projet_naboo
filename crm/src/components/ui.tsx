import type { ReactNode } from "react";

/** Bouton principal : un seul par écran. Fond lime, texte encre, bord 1 px vert foncé (3:1). */
export const classeBouton =
  "inline-flex h-9 items-center justify-center gap-2 rounded-ctl border border-elan-texte bg-elan px-3 text-sm font-semibold text-texte hover:bg-[#b3e64a] disabled:opacity-60";
export const classeBoutonSecondaire =
  "inline-flex h-9 items-center justify-center gap-2 rounded-ctl border border-filet bg-surface px-3 text-sm font-semibold text-texte hover:border-texte-2 disabled:opacity-60";
export const classeBoutonPetit =
  "inline-flex h-8 items-center justify-center gap-1.5 rounded-ctl border border-filet bg-surface px-2.5 text-xs font-semibold text-texte hover:border-texte-2 disabled:opacity-60";
export const classeChamp =
  "h-9 w-full rounded-ctl border border-filet bg-surface px-2.5 text-sm text-texte placeholder:text-texte-2 hover:border-texte-2";
export const classeLibelle = "mb-1 block text-xs font-semibold text-texte-3";

export function EnTete({ titre, question, actions }: { titre: string; question: string; actions?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-xl font-semibold">{titre}</h1>
        <p className="mt-1 text-sm text-texte-2">{question}</p>
      </div>
      {actions ? <div className="flex flex-wrap items-end gap-2">{actions}</div> : null}
    </header>
  );
}

export function Panneau({
  titre,
  action,
  children,
  className = "",
  sansMarge = false,
}: {
  titre?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  sansMarge?: boolean;
}) {
  return (
    <section className={`rounded-panel border border-filet bg-surface ${className}`}>
      {titre ? (
        <div className="flex min-h-12 items-center justify-between gap-3 border-b border-filet px-4 py-2">
          <h2 className="text-base font-semibold">{titre}</h2>
          {action}
        </div>
      ) : null}
      <div className={sansMarge ? "" : "p-4"}>{children}</div>
    </section>
  );
}

type Ton = "neutre" | "contrat" | "elan" | "ouvrir" | "nego" | "realise" | "ecarte" | "alerte";
const tons: Record<Ton, string> = {
  neutre: "bg-fond text-texte-3",
  contrat: "bg-contrat text-white",
  elan: "bg-elan-clair text-elan-texte",
  ouvrir: "bg-ouvrir-clair text-ouvrir-texte",
  nego: "bg-cours-clair text-cours",
  realise: "bg-realise-clair text-realise-texte",
  ecarte: "bg-ecarte-clair text-ecarte-texte",
  alerte: "bg-alerte-clair text-alerte",
};

export function Badge({ ton = "neutre", children }: { ton?: Ton; children: ReactNode }) {
  return (
    <span className={`inline-flex h-6 items-center whitespace-nowrap rounded-ctl px-2 text-xs font-semibold ${tons[ton]}`}>
      {children}
    </span>
  );
}

export function tonEtape(stage: string): Ton {
  if (stage === "gagné") return "contrat";
  if (stage === "perdu") return "neutre";
  return "nego";
}

export function tonStatut(statut: string): Ton {
  if (statut === "sous contrat") return "contrat";
  if (statut === "perdu") return "neutre";
  if (statut === "en cours") return "nego";
  return "neutre";
}

/** Badge de priorité de lead (P1 à P4). */
export function BadgePriorite({ priorite }: { priorite: string | null }) {
  const p = priorite ?? "P4";
  const classe =
    p === "P1"
      ? "bg-elan-clair text-elan-texte"
      : p === "P2"
        ? "bg-ouvrir-clair text-ouvrir-texte"
        : p === "P3"
          ? "bg-ecarte-clair text-ecarte-texte"
          : "text-texte-2";
  return <span className={`nums inline-flex h-6 items-center rounded-ctl px-2 text-xs font-semibold ${classe}`}>{p}</span>;
}

export function EtatVide({ titre, texte }: { titre: string; texte: string }) {
  return (
    <div className="px-4 py-10 text-center">
      <p className="text-sm font-semibold">{titre}</p>
      <p className="mt-1 text-sm text-texte-2">{texte}</p>
    </div>
  );
}

export function Squelette({ className = "" }: { className?: string }) {
  return <div aria-hidden className={`rounded-ctl bg-filet/70 ${className}`} />;
}

export function SqueletteTableau({ lignes = 6 }: { lignes?: number }) {
  return (
    <div className="divide-y divide-filet">
      {Array.from({ length: lignes }).map((_, i) => (
        <div key={i} className="flex h-11 items-center gap-4 px-4">
          <Squelette className="h-3 w-40" />
          <Squelette className="h-3 w-24" />
          <Squelette className="ml-auto h-3 w-20" />
        </div>
      ))}
    </div>
  );
}
