import Link from "next/link";
import { Bot } from "lucide-react";
import { Badge } from "@/components/ui";
import { dateEtHeure, STATUTS_ACTION } from "@/lib/agents/format";
import { libelleAction, lienProposition, NOM_AGENT, type Proposition } from "@/lib/agents/crm";

/** Une liste de propositions d'agents, chaque ligne mène au journal de l'agent. */
export function ListePropositions({
  propositions,
  vide,
  avecCompte = true,
  avecAgent = true,
}: {
  propositions: Proposition[];
  vide: string;
  avecCompte?: boolean;
  avecAgent?: boolean;
}) {
  if (propositions.length === 0) return <p className="text-sm text-texte-2">{vide}</p>;
  return (
    <ul className="divide-y divide-filet">
      {propositions.map((p) => {
        const statut = STATUTS_ACTION[p.statut] ?? { libelle: p.statut, ton: "neutre" as const };
        const meta = [avecAgent ? NOM_AGENT[p.agent] ?? p.agent : null, avecCompte ? p.compte : null, dateEtHeure(p.creeLe)].filter(Boolean);
        return (
          <li key={p.id} className="relative py-2.5 first:pt-0 last:pb-0">
            <div className="flex items-start justify-between gap-3">
              <Link href={lienProposition(p)} className="text-sm font-semibold underline-offset-2 after:absolute after:inset-0 after:content-[''] hover:underline">
                {libelleAction(p.action)}
              </Link>
              <Badge ton={statut.ton}>{statut.libelle}</Badge>
            </div>
            {p.texte ? <p className="mt-0.5 line-clamp-2 text-xs text-texte-3">{p.texte}</p> : null}
            <p className="mt-0.5 text-xs text-texte-2">{meta.join(", ")}</p>
          </li>
        );
      })}
    </ul>
  );
}

/** Le SQL qui calcule ce qui est affiché, repliable (l'encadrant veut voir la requête). */
export function VoirRequete({ vue, requete }: { vue: string; requete: string | null }) {
  if (!requete) return null;
  return (
    <details className="mt-3">
      <summary className="cursor-pointer text-xs font-semibold text-texte-3 underline underline-offset-2 hover:text-texte">Voir la requête</summary>
      <p className="mt-2 text-xs text-texte-3">
        Vue <code className="font-mono">{vue}</code> :
      </p>
      <pre className="mt-2 max-h-72 overflow-auto rounded-ctl border border-filet bg-fond p-3 font-mono text-xs leading-relaxed">{requete.trim()}</pre>
    </details>
  );
}

/** Lien discret vers le studio d'un agent. */
export function LienAgent({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="inline-flex items-center gap-1.5 text-xs font-semibold text-texte-3 underline underline-offset-2 hover:text-texte">
      <Bot aria-hidden size={14} strokeWidth={1.75} />
      {children}
    </Link>
  );
}
