import { createClient, verifier } from "@/lib/supabase/server";
import { calculerRelances, REGLES, type Regle } from "@/lib/relances";
import { formatEur, formatNombre } from "@/lib/naboo";
import Link from "next/link";
import { classeBoutonSecondaire, EtatVide, Panneau, PhraseReponse } from "@/components/ui";
import { BarreFiltres } from "@/components/barre-filtres";
import { ListeRelances } from "./liste-relances";

export const metadata = { title: "Relances | Naboo CRM" };

export default async function PageRelances({ searchParams }: PageProps<"/relances">) {
  const sp = await searchParams;
  const regle = typeof sp.regle === "string" ? sp.regle : "";
  const responsable = typeof sp.responsable === "string" ? sp.responsable : "";
  const q = typeof sp.q === "string" ? sp.q.trim().toLowerCase() : "";

  const supabase = await createClient();
  const [rl, rd, ra, rc, rct, re] = await Promise.all([
    supabase.from("leads").select("*"),
    supabase.from("deals").select("*"),
    supabase.from("activities").select("*"),
    supabase.from("companies").select("*"),
    supabase.from("contacts").select("*"),
    supabase.from("events").select("*"),
  ]);
  const toutes = calculerRelances({
    leads: verifier(rl, "leads"),
    deals: verifier(rd, "deals"),
    activites: verifier(ra, "activités"),
    companies: verifier(rc, "comptes"),
    contacts: verifier(rct, "contacts"),
    events: verifier(re, "événements"),
    maintenant: new Date().getTime(),
  });

  const relances = toutes
    .filter((r) => !regle || r.regle === regle)
    .filter((r) => !responsable || (responsable === "aucun" ? !r.responsable : r.responsable === responsable))
    .filter((r) => !q || r.compte.toLowerCase().includes(q) || (r.contactNom ?? "").toLowerCase().includes(q));

  const parRegle = (Object.keys(REGLES) as Regle[]).map((k) => ({ regle: k, n: toutes.filter((r) => r.regle === k).length }));
  const responsables = Array.from(new Set(toutes.map((r) => r.responsable).filter((x): x is string => Boolean(x)))).sort();
  const enJeu = toutes.reduce((s, r) => s + r.enJeu, 0);
  const aujourdhuiN = toutes.filter((r) => r.urgence === 1).length;

  return (
    <>
      <PhraseReponse
        className="mb-6"
        question="Qui relancer aujourd'hui, et combien d'argent est en jeu ?"
        complement={
          toutes.length ? (
            <p>
              {aujourdhuiN
                ? `Dont ${formatNombre(aujourdhuiN)} à faire aujourd'hui, en tête de liste.`
                : "Aucune n'est à faire aujourd'hui : les plus urgentes sont en tête de liste."}
            </p>
          ) : null
        }
      >
        {toutes.length === 0 ? (
          "Aucune relance à faire : tout est à jour."
        ) : (
          <>
            {formatNombre(toutes.length)} {toutes.length > 1 ? "relances" : "relance"}, <span className="whitespace-nowrap">{formatEur(enJeu)}</span> de chiffre
            d&apos;affaires en jeu.
          </>
        )}
      </PhraseReponse>
      <nav aria-label="Relances par règle" className="mb-4 flex flex-wrap gap-2">
        {parRegle.map(({ regle: k, n }) => (
          <Link
            key={k}
            href={regle === k ? "/relances" : `/relances?regle=${k}`}
            scroll={false}
            aria-current={regle === k ? "true" : undefined}
            title={REGLES[k].detail}
            className={`inline-flex h-8 items-center gap-2 rounded-ctl border px-3 text-xs font-semibold transition-colors duration-150 ease-out ${
              regle === k ? "border-texte bg-surface text-texte" : "border-filet bg-surface text-texte-3 hover:border-texte-2 hover:text-texte"
            }`}
          >
            {REGLES[k].libelle}
            <span className={`nums ${n ? "text-texte" : "font-normal text-texte-3"}`}>{n}</span>
          </Link>
        ))}
      </nav>
      <BarreFiltres
        recherche={{ libelle: "Rechercher", placeholder: "Compte ou contact" }}
        filtres={[
          {
            nom: "responsable",
            libelle: "Responsable",
            tous: "Tous",
            options: [{ valeur: "aucun", libelle: "Sans responsable" }, ...responsables.map((r) => ({ valeur: r, libelle: r }))],
          },
        ]}
      />
      <Panneau sansMarge>
        {relances.length === 0 ? (
          <EtatVide
            titre={toutes.length ? "Aucune relance pour ces filtres" : "Aucune relance à faire"}
            texte={toutes.length ? "Retirer un filtre pour voir les autres relances." : "Tout est à jour : aucun lead, deal ou compte n'attend de relance."}
            action={
              toutes.length ? (
                <Link href="/relances" scroll={false} className={classeBoutonSecondaire}>
                  Voir toutes les relances
                </Link>
              ) : undefined
            }
          />
        ) : (
          <ListeRelances relances={relances} />
        )}
      </Panneau>
      <p className="mt-3 max-w-[880px] text-xs text-texte-3">
        Le CRM détecte les relances à partir des données. « Préparer l&apos;email » ouvre votre messagerie avec l&apos;email prérempli, à relire avant envoi, et
        journalise une activité sur le compte. Une relance traitée disparaît pendant 3 jours.
      </p>
    </>
  );
}
