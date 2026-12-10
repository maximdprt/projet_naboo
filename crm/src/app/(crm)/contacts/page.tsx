import Link from "next/link";
import { Star } from "lucide-react";
import { createClient, verifier } from "@/lib/supabase/server";
import { formatDate, formatNombre, nomContact } from "@/lib/naboo";
import { Badge, EtatVide, Panneau, PhraseReponse } from "@/components/ui";
import { BarreFiltres } from "@/components/barre-filtres";

/** « A, B et C ». */
const enListe = (noms: string[]) => (noms.length < 2 ? noms.join("") : `${noms.slice(0, -1).join(", ")} et ${noms[noms.length - 1]}`);

export const metadata = { title: "Contacts | Naboo CRM" };

const ETAPES_CONTACT = ["lead", "qualifié", "client", "perdu"];

export default async function PageContacts({ searchParams }: PageProps<"/contacts">) {
  const sp = await searchParams;
  const lire = (n: string) => (typeof sp[n] === "string" ? (sp[n] as string) : "");
  const [fEtape, fPays, fCompte, q] = [lire("etape"), lire("pays"), lire("compte"), lire("q").trim().toLowerCase()];
  const seulementDecideurs = lire("decideur") === "1";

  const supabase = await createClient();
  const [rct, rc, ra] = await Promise.all([
    supabase.from("contacts").select("*"),
    supabase.from("companies").select("id, nom, pays, filiale, owner_id"),
    supabase.from("activities").select("contact_id, occurred_at").not("contact_id", "is", null),
  ]);
  const contacts = verifier(rct, "contacts");
  const companies = verifier(rc, "comptes");
  const activites = verifier(ra, "activités");
  const parId = new Map(companies.map((c) => [c.id, c]));
  const groupeDe = (id: number | null) => {
    const c = id !== null ? parId.get(id) : undefined;
    return c ? (c.filiale !== null ? parId.get(c.filiale) ?? c : c) : undefined;
  };
  const derniere = new Map<number, string>();
  for (const a of activites) {
    if (a.contact_id === null) continue;
    const p = derniere.get(a.contact_id);
    if (!p || a.occurred_at > p) derniere.set(a.contact_id, a.occurred_at);
  }

  const lignes = contacts
    .map((c) => ({ c, societe: c.company_id !== null ? parId.get(c.company_id) : undefined, groupe: groupeDe(c.company_id) }))
    .filter(({ c }) => !seulementDecideurs || c.is_decision_maker)
    .filter(({ c }) => !fEtape || c.lifecycle_stage === fEtape)
    .filter(({ societe }) => !fPays || societe?.pays === fPays)
    .filter(({ groupe }) => !fCompte || String(groupe?.id) === fCompte)
    .filter(({ c, societe }) => !q || [nomContact(c), c.email, c.job_title, societe?.nom].some((v) => (v ?? "").toLowerCase().includes(q)))
    .sort((a, b) => Number(b.c.is_decision_maker) - Number(a.c.is_decision_maker) || (a.groupe?.nom ?? "").localeCompare(b.groupe?.nom ?? "", "fr"));

  const pays = Array.from(new Set(companies.map((c) => c.pays).filter((p): p is string => Boolean(p)))).sort();
  const groupes = companies.filter((c) => c.filiale === null).sort((a, b) => a.nom.localeCompare(b.nom, "fr"));
  const decideurs = contacts.filter((c) => c.is_decision_maker).length;
  // Groupes dont aucun contact (siège ou filiale) n'est décideur : là où il faut chercher.
  const groupesSansDecideur = groupes.filter((g) => !contacts.some((c) => c.is_decision_maker && groupeDe(c.company_id)?.id === g.id)).map((g) => g.nom);
  const reponse =
    contacts.length === 0
      ? "Aucun contact pour l'instant."
      : `${formatNombre(decideurs)} ${decideurs > 1 ? "décideurs connus" : "décideur connu"} sur ${formatNombre(contacts.length)} contacts.`;
  const complement =
    groupesSansDecideur.length === 0
      ? contacts.length
        ? "Chaque groupe a au moins un décideur connu."
        : "Convertir un lead depuis la page Leads crée le premier contact."
      : `${groupesSansDecideur.length > 1 ? `${formatNombre(groupesSansDecideur.length)} groupes n'ont` : "Un groupe n'a"} encore aucun décideur : ${enListe(groupesSansDecideur)}.`;

  return (
    <>
      <PhraseReponse className="mb-6" question="Qui décide, dans quel groupe et dans quel pays ?" complement={complement}>
        {reponse}
      </PhraseReponse>
      <BarreFiltres
        recherche={{ libelle: "Rechercher", placeholder: "Nom, email, fonction, société" }}
        filtres={[
          { nom: "compte", libelle: "Groupe", options: groupes.map((g) => ({ valeur: String(g.id), libelle: g.nom })), largeur: "w-52" },
          { nom: "pays", libelle: "Pays", options: pays.map((p) => ({ valeur: p, libelle: p })), largeur: "w-28" },
          { nom: "etape", libelle: "Étape", options: ETAPES_CONTACT.map((e) => ({ valeur: e, libelle: e })), largeur: "w-36" },
        ]}
        cases={[{ nom: "decideur", libelle: "Décideurs seulement" }]}
      />
      <Panneau sansMarge>
        {lignes.length === 0 ? (
          <EtatVide
            titre="Aucun contact"
            texte={contacts.length ? "Retirer un filtre ou modifier la recherche." : "Convertir un lead pour créer le premier contact."}
            action={
              <Link href={contacts.length ? "/contacts" : "/leads"} className="text-sm font-semibold underline">
                {contacts.length ? "Voir tous les contacts" : "Ouvrir les leads"}
              </Link>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-sm">
              <thead>
                <tr className="h-11 border-b border-filet text-left text-xs text-texte-3">
                  <th scope="col" className="pl-4 font-semibold">Contact</th>
                  <th scope="col" className="font-semibold">Société</th>
                  <th scope="col" className="w-16 font-semibold">Pays</th>
                  <th scope="col" className="font-semibold">Étape</th>
                  <th scope="col" className="font-semibold">Source</th>
                  <th scope="col" className="font-semibold">Dernière activité</th>
                  <th scope="col" className="pr-4 font-semibold">Email</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-filet">
                {lignes.map(({ c, societe, groupe }) => (
                  <tr key={c.contact_id} className="h-11 transition-colors duration-150 ease-out hover:bg-fond/60">
                    <td className="py-2 pl-4 pr-3">
                      <p className="flex items-center gap-1.5 font-semibold">
                        {c.is_decision_maker ? <Star role="img" aria-label="Décideur" size={14} className="shrink-0 fill-texte text-texte" /> : null}
                        {nomContact(c)}
                      </p>
                      <p className="text-xs text-texte-3">{c.job_title ?? "Fonction non renseignée"}</p>
                    </td>
                    <td className="pr-3">
                      {societe ? (
                        <Link href={`/comptes/${societe.id}`} className="hover:underline">
                          {societe.nom}
                        </Link>
                      ) : (
                        <span className="text-texte-2">Sans société</span>
                      )}
                      {groupe && societe && groupe.id !== societe.id ? <p className="text-xs text-texte-3">Groupe {groupe.nom}</p> : null}
                    </td>
                    <td className="pr-3 text-xs font-semibold text-texte-3">{societe?.pays ?? ""}</td>
                    <td className="pr-3">
                      <Badge ton={c.lifecycle_stage === "client" ? "realise" : "neutre"}>{c.lifecycle_stage}</Badge>
                    </td>
                    <td className="pr-3 text-texte-2">{c.source ?? ""}</td>
                    <td className="whitespace-nowrap pr-3 text-texte-2">{derniere.get(c.contact_id) ? formatDate(derniere.get(c.contact_id)) : "Aucune"}</td>
                    <td className="pr-4">
                      {c.email ? (
                        <a href={`mailto:${c.email}`} className="underline decoration-filet hover:decoration-texte">
                          {c.email}
                        </a>
                      ) : (
                        ""
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panneau>
    </>
  );
}
