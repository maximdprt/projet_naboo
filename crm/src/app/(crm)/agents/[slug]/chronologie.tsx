"use client";

import { CheckCircle2, ChevronRight, CircleDashed, XCircle } from "lucide-react";
import type { ReponseEssai } from "@/lib/agents/n8n";
import type { SlugStudio } from "@/lib/agents/config";
import { Badge } from "@/components/ui";
import { duree } from "@/lib/agents/format";

/** Les contrôles du code, dans l'ordre ; chaque erreur de verifierSortie() est rattachée à son contrôle par son début. */
const CONTROLES: Record<SlugStudio, { libelle: string; prefixes: string[] }[]> = {
  "activation-des-contrats": [
    { libelle: "L'action est dans l'enum et active", prefixes: ["action inconnue", "action désactivée"] },
    { libelle: "Le contact existe dans la fiche", prefixes: ["contact inventé", "l'action"] },
    { libelle: "Pas de relance du même contact trop tôt", prefixes: ["contact relancé"] },
    { libelle: "Le pays visé est couvert et sans événement", prefixes: ["pays hors contrat", "ouvrir_pays_couvert"] },
    { libelle: "Un email seulement pour un contact qui a un email", prefixes: ["email rédigé"] },
    { libelle: "Email assez court", prefixes: ["email trop long"] },
    { libelle: "Aucune promesse ni mot interdit", prefixes: ["promesse interdite", "mot interdit"] },
    { libelle: "Chaque nombre cité existe dans la fiche", prefixes: ["nombres absents"] },
  ],
  "compte-rendu": [
    { libelle: "Type d'activité et étape dans leurs enums", prefixes: ["type d'activité", "étape inconnue"] },
    { libelle: "Prochaine action datée, dans le futur et dans la limite", prefixes: ["date"] },
    { libelle: "Pas de retour en arrière dans le pipeline", prefixes: ["retour en arrière"] },
    { libelle: "« gagné » seulement si les notes parlent de signature", prefixes: ["gagné"] },
    { libelle: "Le montant cité existe dans les notes", prefixes: ["montant"] },
    { libelle: "Email assez court, sans promesse ni mot interdit", prefixes: ["email trop long", "promesse", "mot interdit"] },
  ],
};

function Icone({ statut }: { statut: string }) {
  if (statut === "ok") return <CheckCircle2 aria-hidden size={16} className="text-elan-texte" />;
  if (statut === "ignorée") return <CircleDashed aria-hidden size={16} className="text-texte-2" />;
  return <XCircle aria-hidden size={16} className="text-alerte" />;
}

const LIBELLE_STATUT: Record<string, string> = { ok: "réussie", ignorée: "non lancée", erreur: "en erreur", refusée: "refusée" };

type Fiche = { statut?: string; taux_capture_pct?: number; pays_couverts_sans_evenement?: string[]; groupe?: string; contacts?: { contact_id: number; nom: string; poste: string | null; pays: string | null }[] };
type Sortie = Record<string, unknown> & { email?: { langue: string; objet: string; corps: string } | null; email_suivi?: { langue: string; objet: string; corps: string } | null };

export function Chronologie({ slug, reponse, titre }: { slug: SlugStudio; reponse: ReponseEssai; titre?: string }) {
  const fiche = (reponse.etapes.find((e) => e.nom === "Fiche calculée" || e.nom === "Entrée préparée")?.donnees ?? {}) as Fiche;
  const sortie = (reponse.sortie ?? null) as Sortie | null;
  const erreurs = reponse.verification?.erreurs ?? [];
  const email = sortie?.email ?? sortie?.email_suivi ?? null;
  const contact = sortie && "contact_id" in sortie ? fiche.contacts?.find((k) => k.contact_id === Number(sortie.contact_id)) : null;

  return (
    <div>
      {titre ? <h3 className="mb-3 text-base font-semibold">{titre}</h3> : null}
      {reponse.avertissements_config?.length ? (
        <p className="mb-4 rounded-ctl border border-filet bg-fond px-3 py-2 text-xs text-texte-3">
          n8n a corrigé la configuration : {reponse.avertissements_config.join(" ; ")}.
        </p>
      ) : null}
      {/* Une étape par ligne : pastille d'état dans une colonne de 24 px, reliée à la suivante par un filet vertical. */}
      <ol aria-label="Étapes de l'exécution">
        {reponse.etapes.map((e, i) => {
          const derniere = i === reponse.etapes.length - 1;
          const echec = e.statut !== "ok" && e.statut !== "ignorée";
          return (
            <li key={e.nom} className="relative grid grid-cols-[24px_minmax(0,1fr)] gap-x-3">
              <span aria-hidden className="relative flex justify-center pt-3">
                <span className="relative z-10 flex bg-surface-pleine"><Icone statut={e.statut} /></span>
                {!derniere ? <span className="absolute -bottom-3 left-1/2 top-7 w-px -translate-x-1/2 bg-filet" /> : null}
              </span>
              <details className="group min-w-0" open={e.nom === "Décision de Gemini" || e.nom === "Vérification" || e.nom === "Compte rendu de Gemini"}>
                <summary className="flex min-h-10 cursor-pointer list-none items-center gap-2 rounded-ctl text-sm hover:text-texte [&::-webkit-details-marker]:hidden">
                  <span className="font-semibold">{e.nom}</span>
                  <span className={`text-xs ${echec ? "font-semibold text-alerte" : "text-texte-3"}`}>
                    <span className="sr-only">: étape </span>
                    {LIBELLE_STATUT[e.statut] ?? e.statut}
                  </span>
                  <span className="nums ml-auto text-xs text-texte-2">{duree(e.duree_ms)}</span>
                  <ChevronRight aria-hidden size={14} className="shrink-0 text-texte-2 transition-transform duration-150 ease-out group-open:rotate-90 motion-reduce:transition-none" />
                </summary>
                <div className={`text-sm ${derniere ? "pb-1" : "pb-4"}`}>
                  {e.nom === "Fiche calculée" && slug === "activation-des-contrats" ? (
                    <p className="text-texte-3">
                      Statut : {String(fiche.statut ?? "").replace("_", " ")}. Capture : {fiche.taux_capture_pct ?? 0} %.
                      {fiche.pays_couverts_sans_evenement?.length ? ` Pays sans événement : ${fiche.pays_couverts_sans_evenement.join(", ")}.` : " Tous les pays couverts sont actifs."}
                    </p>
                  ) : null}
                  {(e.nom === "Décision de Gemini" || e.nom === "Compte rendu de Gemini") && sortie ? (
                    <Decision sortie={sortie} contact={contact ? `${contact.nom}${contact.poste ? `, ${contact.poste}` : ""}${contact.pays ? `, ${contact.pays}` : ""}` : null} email={email} />
                  ) : null}
                  {e.nom === "Vérification" && e.statut !== "ignorée" ? (
                    <ul className="space-y-1">
                      {CONTROLES[slug].map((c) => {
                        const rate = erreurs.filter((x) => c.prefixes.some((p) => x.startsWith(p)));
                        return (
                          <li key={c.libelle} className="flex items-start gap-2">
                            {rate.length ? <XCircle aria-hidden size={15} className="mt-0.5 shrink-0 text-alerte" /> : <CheckCircle2 aria-hidden size={15} className="mt-0.5 shrink-0 text-elan-texte" />}
                            <span className={rate.length ? "text-alerte" : "text-texte-3"}>
                              {c.libelle}
                              {rate.length ? ` : ${rate.join(" ; ")}` : ""}
                            </span>
                          </li>
                        );
                      })}
                      {erreurs.filter((x) => !CONTROLES[slug].some((c) => c.prefixes.some((p) => x.startsWith(p)))).map((x) => (
                        <li key={x} className="flex items-start gap-2 text-alerte"><XCircle aria-hidden size={15} className="mt-0.5 shrink-0" />{x}</li>
                      ))}
                      {(reponse.verification?.corrections ?? []).map((x) => (
                        <li key={x} className="pl-[23px] text-texte-3">Correction proposée au commercial : {x}</li>
                      ))}
                    </ul>
                  ) : null}
                  {!["Fiche calculée", "Décision de Gemini", "Compte rendu de Gemini", "Vérification"].includes(e.nom) || (e.nom === "Décision de Gemini" && !sortie) ? (
                    <pre className="max-h-60 overflow-auto rounded-ctl bg-fond p-3 font-mono text-xs leading-relaxed">{JSON.stringify(e.donnees, null, 2)}</pre>
                  ) : null}
                </div>
              </details>
            </li>
          );
        })}
      </ol>

      <p className="mt-4 border-t border-filet pt-3 text-xs text-texte-3">
        Latence <span className="nums">{duree(reponse.latence_ms)}</span>
        {reponse.jetons ? <>, <span className="nums">{reponse.jetons.toLocaleString("fr-FR")}</span> jetons</> : null}.
      </p>
      {reponse.comparaison ? (
        <p className={`mt-2 text-sm font-semibold ${reponse.comparaison.reussi ? "text-elan-texte" : "text-alerte"}`}>
          {reponse.comparaison.reussi ? "Conforme à l'attendu du cas." : `Écart avec l'attendu : ${reponse.comparaison.ecarts.join(" ; ")}`}
        </p>
      ) : null}
      {reponse.erreur ? <p role="alert" className="mt-2 text-sm font-semibold text-alerte">{reponse.erreur}</p> : null}
      {reponse.prompt_envoye ? (
        <details className="mt-4 rounded-ctl border border-filet">
          <summary className="cursor-pointer px-3 py-2 text-sm font-semibold">Voir le prompt envoyé</summary>
          <div className="space-y-3 border-t border-filet px-3 py-3">
            <div>
              <p className="text-xs font-semibold text-texte-3">Texte système</p>
              <pre className="mt-1 max-h-60 overflow-auto rounded-ctl bg-fond p-2 font-mono text-xs leading-relaxed">{reponse.prompt_envoye.systeme}</pre>
            </div>
            <div>
              <p className="text-xs font-semibold text-texte-3">Message utilisateur</p>
              <pre className="mt-1 max-h-60 overflow-auto rounded-ctl bg-fond p-2 font-mono text-xs leading-relaxed">{reponse.prompt_envoye.utilisateur}</pre>
            </div>
          </div>
        </details>
      ) : null}
    </div>
  );
}

function Decision({ sortie, contact, email }: { sortie: Sortie; contact: string | null; email: { langue: string; objet: string; corps: string } | null }) {
  const action = (sortie.action ?? sortie.etape_proposee) as string | undefined;
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        {action ? <Badge ton="nego">{action}</Badge> : null}
        {"type_activite" in sortie ? <Badge>{String(sortie.type_activite)}</Badge> : null}
        {"confiance" in sortie ? <span className="text-xs text-texte-3">confiance {String(sortie.confiance)}</span> : null}
        {"pays_cible" in sortie && sortie.pays_cible ? <span className="text-xs text-texte-3">pays {String(sortie.pays_cible)}</span> : null}
      </div>
      {contact ? <p className="text-texte-3">Contact choisi : {contact}</p> : null}
      {"raison" in sortie ? <p>{String(sortie.raison)}</p> : null}
      {"resume" in sortie ? <p>{String(sortie.resume)}</p> : null}
      {"prochaine_action" in sortie ? (
        <p className="text-texte-3">Prochaine action : {String(sortie.prochaine_action)}{sortie.date_prochaine_action ? `, le ${String(sortie.date_prochaine_action)}` : ""}</p>
      ) : null}
      {"message_kam" in sortie ? <p className="rounded-ctl bg-fond px-3 py-2 text-texte-3">Message au KAM : {String(sortie.message_kam)}</p> : null}
      {sortie.alerte ? <p className="font-semibold text-alerte">Alerte : {String(sortie.alerte)}</p> : null}
      {email ? (
        <article aria-label="Email proposé" className="rounded-ctl border border-filet">
          <header className="border-b border-filet px-3 py-2 text-xs text-texte-3">
            Objet : <span className="font-semibold text-texte">{email.objet}</span> <span className="ml-2">({email.langue})</span>
          </header>
          <p className="whitespace-pre-wrap px-3 py-2">{email.corps}</p>
        </article>
      ) : "email" in sortie || "email_suivi" in sortie ? (
        <p className="text-xs text-texte-3">Aucun email rédigé.</p>
      ) : null}
    </div>
  );
}
