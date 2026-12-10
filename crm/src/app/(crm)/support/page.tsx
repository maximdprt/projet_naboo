import Link from "next/link";
import { createClient, verifier } from "@/lib/supabase/server";
import { formatDateHeure, formatEur, formatNombre } from "@/lib/naboo";
import { formatDelai, lignesKpi } from "@/lib/support";
import { EnDirect } from "@/components/en-direct";
import { Badge, EtatVide, Panneau, EnTetePage } from "@/components/ui";
import { DecisionAction, ResoudreTicket } from "./boutons";

export const metadata = { title: "Support | Naboo CRM" };

const tonGravite = { urgent: "alerte", important: "ouvrir", normal: "neutre" } as const;
const tonEtat = { atteint: "elan", manque: "alerte", vide: "neutre" } as const;
const libelleEtat = { atteint: "Cible atteinte", manque: "Sous la cible", vide: "Pas de donnée" } as const;

export default async function PageSupport() {
  const supabase = await createClient();
  const [rk, rt, ra, rs] = await Promise.all([
    supabase.from("v_support_kpi").select("*"),
    supabase.from("v_support_a_traiter").select("*"),
    supabase.from("agent_actions").select("*").eq("requires_human_yes", true).eq("status", "à valider").order("created_at"),
    supabase.rpc("astreinte_en_cours", { p_region: "Monde" }),
  ]);
  const kpi = verifier(rk, "KPI du support");
  const tickets = verifier(rt, "réclamations à traiter");
  const actions = verifier(ra, "actions à valider");
  const astreinte = rs.error ? [] : (rs.data ?? []);

  const actuel = kpi.find((k) => k.periode === "30 derniers jours");
  const avant = kpi.find((k) => k.periode === "30 jours précédents");
  const lignes = lignesKpi(actuel, avant);
  const ticketParId = new Map(tickets.map((t) => [t.ticket_id, t]));
  const exemples = kpi.some((k) => k.contient_exemples);
  const sansReponse = tickets.filter((t) => t.minutes_premiere_reponse === null).length;

  return (
    <div className="grid grid-cols-12 gap-6">
      <EnDirect tables={["support_tickets", "agent_actions"]} />
      <EnTetePage
        className="col-span-12"
        titre="Réclamations clients"
        description="L'agent réclamations répond aux clients 24 h sur 24 et réveille l'astreinte en cas d'urgence."
        actions={exemples ? <Badge ton="ouvrir">Données d&apos;exemple</Badge> : undefined}
        chiffres={[
          { libelle: "Réclamations ouvertes", valeur: formatNombre(tickets.length) },
          { libelle: "Sans réponse", valeur: formatNombre(sansReponse), alerte: sansReponse > 0 },
          { libelle: "Argent à valider", valeur: formatNombre(actions.length), detail: "remboursements, avoirs, gestes", alerte: actions.length > 0 },
          {
            libelle: "D'astreinte maintenant",
            valeur: astreinte[0]?.full_name ?? "Personne",
            detail: astreinte[0] ? `jusqu'au ${formatDateHeure(astreinte[0].ends_at)}` : "remplir le planning",
            alerte: astreinte.length === 0,
          },
        ]}
        aide={
          <p>
            Les réclamations arrivent par l&apos;agent (n8n et Gemini). La gravité est calculée par la base, pas par le modèle. Détail des règles et des tests :{" "}
            <Link href="https://github.com/maximdprt/projet_naboo/blob/main/agents/prompts/agent-ops.md" className="underline">
              prompt de l&apos;agent
            </Link>
            .
          </p>
        }
      />

      <Panneau titre={`Réclamations ouvertes (${tickets.length})`} className="col-span-12" sansMarge>
        {tickets.length === 0 ? (
          <EtatVide titre="Aucune réclamation ouverte" texte="Toutes les réclamations sont résolues." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[960px] text-sm">
              <thead>
                <tr className="h-11 border-b border-filet text-left text-xs text-texte-3">
                  <th scope="col" className="pl-4 font-semibold">Gravité</th>
                  <th scope="col" className="pr-3 font-semibold">Reçue</th>
                  <th scope="col" className="pr-3 font-semibold">Compte et client</th>
                  <th scope="col" className="pr-3 font-semibold">Réclamation</th>
                  <th scope="col" className="pr-3 font-semibold">Première réponse</th>
                  <th scope="col" className="pr-3 font-semibold">Astreinte</th>
                  <th scope="col" className="pr-4 text-right font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-filet align-top">
                {tickets.map((t) => (
                  <tr key={t.ticket_id}>
                    <td className="py-3 pl-4 pr-3">
                      <Badge ton={tonGravite[(t.severity ?? "normal") as keyof typeof tonGravite] ?? "neutre"}>{t.severity ?? "à classer"}</Badge>
                    </td>
                    <td className="whitespace-nowrap py-3 pr-3 text-texte-3">
                      {formatDateHeure(t.received_at)}
                      {t.nuit_ou_weekend ? <span className="block text-xs">nuit ou week-end</span> : null}
                    </td>
                    <td className="py-3 pr-3">
                      <span className="font-semibold">{t.compte ?? "Client inconnu"}</span>
                      <span className="block text-xs text-texte-3">
                        {t.from_name ?? t.from_email}
                        {t.responsable_compte ? `, KAM : ${t.responsable_compte}` : ""}
                      </span>
                    </td>
                    <td className="py-3 pr-3">
                      {t.summary ?? t.category}
                      <span className="block text-xs text-texte-3">
                        {t.category}
                        {t.is_repeat ? ", relance : le KAM reprend la main" : ""}
                        {t.actions_a_valider ? ", argent à valider" : ""}
                      </span>
                    </td>
                    <td className={`py-3 pr-3 ${t.minutes_premiere_reponse === null || t.minutes_premiere_reponse > 15 ? "font-semibold text-alerte" : ""}`}>
                      {t.minutes_premiere_reponse === null ? "Sans réponse" : formatDelai(t.minutes_premiere_reponse)}
                    </td>
                    <td className="py-3 pr-3">
                      {t.severity !== "urgent" ? (
                        <span className="text-texte-3">Non nécessaire</span>
                      ) : t.minutes_escalade === null ? (
                        <span className="font-semibold text-alerte">Pas encore réveillée</span>
                      ) : (
                        <span className={t.minutes_escalade > 15 ? "font-semibold text-alerte" : ""}>
                          {t.escalated_to}, en {formatDelai(t.minutes_escalade)}
                        </span>
                      )}
                    </td>
                    <td className="py-3 pr-4">{t.ticket_id !== null ? <ResoudreTicket ticketId={t.ticket_id} /> : null}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panneau>

      <Panneau
        titre={`Argent à valider par un humain (${actions.length})`}
        className="col-span-12 lg:col-span-8"
        sansMarge
      >
        {actions.length === 0 ? (
          <EtatVide titre="Rien à valider" texte="L'agent n'a proposé aucun remboursement, avoir, geste ou engagement en attente." />
        ) : (
          <ul className="divide-y divide-filet">
            {actions.map((a) => {
              const t = a.ticket_id ? ticketParId.get(a.ticket_id) : undefined;
              const libelle = `${a.type}${a.amount ? ` de ${formatEur(a.amount)}` : ""}`;
              return (
                <li key={a.action_id} className="grid grid-cols-12 items-center gap-3 px-4 py-3.5">
                  <div className="col-span-12 min-w-0 md:col-span-7">
                    <p className="text-sm font-semibold first-letter:uppercase">
                      {libelle}
                      {t?.compte ? ` pour ${t.compte}` : ""}
                    </p>
                    <p className="text-xs text-texte-3">
                      {a.detail ?? "Sans détail"}
                      {t?.summary ? `. Réclamation : ${t.summary}` : ""}
                    </p>
                  </div>
                  <div className="col-span-12 md:col-span-5">
                    <DecisionAction actionId={a.action_id} libelle={libelle} />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        <p className="border-t border-filet px-4 py-3 text-xs text-texte-3">
          L&apos;agent ne promet jamais d&apos;argent au client. La base refuse toute validation qui ne porte pas l&apos;email d&apos;un membre de l&apos;équipe ou de
          l&apos;astreinte.
        </p>
      </Panneau>

      <Panneau titre="D'astreinte maintenant" className="col-span-12 lg:col-span-4">
        {astreinte.length ? (
          astreinte.map((a) => (
            <div key={a.astreinte_id}>
              <p className="text-base font-semibold">{a.full_name}</p>
              <p className="mt-0.5 text-sm text-texte-3">
                {a.region}, jusqu&apos;au {formatDateHeure(a.ends_at)}
              </p>
              {a.phone ? (
                <a href={`tel:${a.phone.replace(/\s/g, "")}`} className="nums mt-1 inline-block text-sm font-semibold underline">
                  {a.phone}
                </a>
              ) : null}
            </div>
          ))
        ) : (
          <p className="text-sm font-semibold text-alerte">Personne n&apos;est d&apos;astreinte : remplir le planning (table astreinte).</p>
        )}
        <p className="mt-3 text-xs text-texte-3">Une urgence le réveille sur Slack (#astreinte) et par SMS, avec le contexte du client.</p>
      </Panneau>

      <Panneau titre="Les 4 indicateurs de l'agent réclamations" className="col-span-12" sansMarge>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-sm">
            <thead>
              <tr className="h-11 border-b border-filet text-left text-xs text-texte-3">
                <th scope="col" className="pl-4 font-semibold">Indicateur</th>
                <th scope="col" className="pr-3 font-semibold">30 derniers jours</th>
                <th scope="col" className="pr-3 font-semibold">30 jours précédents</th>
                <th scope="col" className="pr-3 font-semibold">Cible</th>
                <th scope="col" className="pr-4 font-semibold">État</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-filet align-top">
              {lignes.map((l) => (
                <tr key={l.cle}>
                  <th scope="row" className="py-3 pl-4 pr-3 text-left">
                    <span className="font-semibold">{l.nom}</span>
                    <span className="block text-xs font-normal text-texte-3">{l.type}</span>
                  </th>
                  <td className="py-3 pr-3">
                    <span className="font-semibold">{l.valeur}</span>
                    {l.detail ? <span className="block text-xs text-texte-3">{l.detail}</span> : null}
                  </td>
                  <td className="py-3 pr-3 text-texte-3">{l.avant}</td>
                  <td className="py-3 pr-3 text-texte-3">{l.cible}</td>
                  <td className="py-3 pr-4">
                    <Badge ton={tonEtat[l.etat]}>{libelleEtat[l.etat]}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="border-t border-filet px-4 py-3 text-sm text-texte-3">
          Un grand compte vaut 150 000 euros à 1,5 million d&apos;euros de chiffre d&apos;affaires par an : une seule urgence ratée peut coûter le renouvellement.
        </p>
      </Panneau>
    </div>
  );
}
