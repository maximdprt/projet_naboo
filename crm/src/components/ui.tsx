import Link from "next/link";
import type { ReactNode } from "react";

/** Bouton principal : un seul par écran. Fond lime, texte encre, bord 1 px vert foncé (3:1). */
const etatsBouton =
  "transition-colors duration-150 ease-out disabled:cursor-not-allowed disabled:opacity-60 aria-disabled:pointer-events-none aria-disabled:opacity-60";
export const classeBouton = `inline-flex h-9 items-center justify-center gap-2 rounded-ctl border border-elan-texte bg-elan px-3 text-sm font-semibold text-encre hover:bg-[#b3e64a] ${etatsBouton}`;
/** Bouton secondaire : contour filet, texte encre. */
export const classeBoutonSecondaire = `inline-flex h-9 items-center justify-center gap-2 rounded-ctl border border-filet bg-surface px-3 text-sm font-semibold text-texte hover:border-texte-2 ${etatsBouton}`;
export const classeBoutonPetit = `inline-flex h-8 items-center justify-center gap-1.5 rounded-ctl border border-filet bg-surface px-2.5 text-xs font-semibold text-texte hover:border-texte-2 ${etatsBouton}`;
export const classeChamp =
  "h-9 w-full rounded-ctl border border-filet bg-surface px-2.5 text-sm text-texte transition-colors duration-150 ease-out placeholder:text-texte-2 hover:border-texte-2 focus-visible:border-texte disabled:cursor-not-allowed disabled:bg-fond disabled:text-texte-2";
export const classeLibelle = "mb-1 block text-xs font-semibold text-texte-3";

export function EnTete({ titre, question, actions }: { titre: string; question?: string; actions?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-[760px]">
        <h1 className="text-xl font-semibold">{titre}</h1>
        {question ? <p className="mt-1 text-sm text-texte-2">{question}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-end gap-2">{actions}</div> : null}
    </header>
  );
}

/** Un chiffre clé, affiché en carte sous le titre de la page. */
export type ChiffreCle = { libelle: string; valeur: string; detail?: string; alerte?: boolean; href?: string };

/**
 * En-tête de page : le titre, une ligne courte pour dire à quoi sert la page,
 * puis les chiffres clés en cartes. Pas de longue phrase : les chiffres parlent.
 */
export function EnTetePage({
  titre,
  description,
  chiffres = [],
  actions,
  aide,
  className = "",
}: {
  titre: string;
  description?: ReactNode;
  chiffres?: ChiffreCle[];
  actions?: ReactNode;
  aide?: ReactNode;
  className?: string;
}) {
  return (
    <header className={className}>
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <div className="max-w-[880px]">
          <h1 className="text-xl font-semibold xl:text-2xl">{titre}</h1>
          {description ? <div className="mt-1 text-sm text-texte-2">{description}</div> : null}
        </div>
        {actions ? <div className="flex flex-wrap items-end gap-3">{actions}</div> : null}
      </div>
      {chiffres.length ? (
        // Les cartes restent côte à côte : autant de colonnes que de chiffres, chacune d'au moins 180 px.
        <div className="mt-5 grid gap-4" style={{ gridTemplateColumns: `repeat(auto-fit, minmax(min(180px, 100%), 1fr))` }}>
          {chiffres.map((c) => (
            <Chiffre key={c.libelle} {...c} />
          ))}
        </div>
      ) : null}
      {aide ? (
        <details className="group mt-4 text-sm text-texte-2">
          <summary className="inline-flex cursor-pointer list-none items-center gap-1.5 font-semibold hover:text-texte [&::-webkit-details-marker]:hidden">
            <span aria-hidden className="inline-block transition-transform duration-150 group-open:rotate-90">›</span>
            Comment ça marche ?
          </summary>
          <div className="mt-2 max-w-[760px]">{aide}</div>
        </details>
      ) : null}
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
    <section className={`verre rounded-panel ${className}`}>
      {titre ? (
        <div className="flex min-h-12 items-center justify-between gap-3 border-b border-filet px-4 py-3">
          <h2 className="text-base font-semibold">{titre}</h2>
          {action}
        </div>
      ) : null}
      <div className={sansMarge ? "" : "p-4"}>{children}</div>
    </section>
  );
}

/**
 * Un chiffre : un libellé, le nombre, et ce à quoi il se compare. Pas de mini-graphique, pas d'icône.
 * Une fuite (alerte) passe le nombre en rouge, rien d'autre.
 */
export function Chiffre({
  libelle,
  valeur,
  detail,
  alerte = false,
  href,
}: {
  libelle: string;
  valeur: string;
  detail?: string;
  alerte?: boolean;
  href?: string;
}) {
  const contenu = (
    <>
      <p className="text-sm text-texte-2">{libelle}</p>
      <p className={`mt-2 text-xl font-semibold leading-none ${alerte ? "text-alerte" : ""}`}>{valeur}</p>
      {detail ? <p className="mt-2 text-xs text-texte-2">{detail}</p> : null}
    </>
  );
  const classe = "verre block rounded-panel px-5 py-4";
  return href ? (
    <Link href={href} className={`${classe} transition-colors duration-150 ease-out hover:bg-[rgb(28_29_40/0.6)]`}>
      {contenu}
    </Link>
  ) : (
    <div className={classe}>{contenu}</div>
  );
}

type Ton = "neutre" | "contrat" | "elan" | "ouvrir" | "nego" | "realise" | "ecarte" | "alerte";
const tons: Record<Ton, string> = {
  neutre: "bg-fond text-texte-3",
  contrat: "bg-contrat text-sur-contrat",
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

/** État vide : ce qui se passe, puis une seule action pour en sortir (facultative). */
export function EtatVide({ titre, texte, action }: { titre: string; texte: string; action?: ReactNode }) {
  return (
    <div className="mx-auto max-w-[440px] px-4 py-12 text-center">
      <p className="text-base font-semibold">{titre}</p>
      <p className="mt-1 text-sm text-texte-2">{texte}</p>
      {action ? <div className="mt-4 flex justify-center">{action}</div> : null}
    </div>
  );
}

export function Squelette({ className = "" }: { className?: string }) {
  return <div aria-hidden className={`rounded-ctl bg-filet/60 ${className}`} />;
}

export function SqueletteTableau({ lignes = 6 }: { lignes?: number }) {
  return (
    <div className="divide-y divide-filet">
      {Array.from({ length: lignes }).map((_, i) => (
        <div key={i} className="flex h-11 items-center gap-4 px-4">
          <Squelette className={`h-3 ${i % 3 === 1 ? "w-48" : i % 3 === 2 ? "w-32" : "w-40"}`} />
          <Squelette className="h-3 w-24" />
          <Squelette className="ml-auto h-3 w-16" />
        </div>
      ))}
    </div>
  );
}
