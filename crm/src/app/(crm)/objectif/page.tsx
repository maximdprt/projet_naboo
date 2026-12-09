import Link from "next/link";
import { createClient, verifier } from "@/lib/supabase/server";
import {
  ANNEE_OBJECTIF,
  CA_2025,
  formatDate,
  formatEur,
  formatNombre,
  formatPourcentFin,
  GROUPES_A_GAGNER,
  GROUPES_CIBLES,
  montantEnLettres,
  OBJECTIF_CA,
  PLAN_CONQUETE_CA,
  PLAN_EXPANSION_CA,
} from "@/lib/naboo";
import { calculerObjectif } from "@/lib/objectif";
import { classeBouton, Panneau } from "@/components/ui";

export const metadata = { title: "Objectif 2027 | Naboo CRM" };

const pct = (v: number) => `${Math.min(100, (v / OBJECTIF_CA) * 100)}%`;

export default async function PageObjectif() {
  const supabase = await createClient();
  const [rc, rd, re] = await Promise.all([supabase.from("companies").select("*"), supabase.from("deals").select("*"), supabase.from("events").select("*")]);
  const companies = verifier(rc, "comptes");
  const o = calculerObjectif(companies, verifier(rd, "deals"), verifier(re, "événements"));
  const nbGroupes = companies.filter((c) => c.filiale === null).length;
  const suivi = o.signeAnnuel + o.pondereNego;
  const tropPetit = o.part < 0.03;
  const parMois = Math.round(o.rythme.parMois);

  return (
    <div className="grid grid-cols-12 gap-6">
      <header className="col-span-12 max-w-[920px]">
        <p className="text-sm text-texte-2">Où en est-on du ×10, et d&apos;où viendra la suite ?</p>
        <h1 className="nums mt-2 text-xl font-semibold xl:text-2xl">
          Objectif {ANNEE_OBJECTIF} : {montantEnLettres(OBJECTIF_CA)} de chiffre d&apos;affaires. Le CRM suit aujourd&apos;hui {formatEur(o.signeAnnuel)} de
          chiffre d&apos;affaires annuel signé et {formatEur(o.pondereNego)} pondérés en négociation.
        </h1>
      </header>

      <Panneau titre="La barre du ×10" className="col-span-12">
        <div className="nums relative pb-14 pt-10" role="img" aria-label={`De 0 à ${montantEnLettres(OBJECTIF_CA)} : 2025 à ${montantEnLettres(CA_2025)}, signé ${formatEur(o.signeAnnuel)}, pondéré ${formatEur(o.pondereNego)}.`}>
          {/* Étiquettes des segments du CRM, au-dessus de leur fin. */}
          <div className="absolute left-0 top-0 text-xs" style={{ left: pct(o.signeAnnuel) }}>
            <p className="whitespace-nowrap font-semibold text-texte">Signé : {formatEur(o.signeAnnuel)}</p>
          </div>
          <div className="absolute top-5 text-xs" style={{ left: pct(suivi) }}>
            <p className="whitespace-nowrap font-semibold text-cours">+ pondéré : {formatEur(o.pondereNego)}</p>
          </div>
          <div className="relative h-5 rounded-ctl border border-filet bg-surface">
            <div className="absolute inset-y-0 left-0 rounded-l-ctl bg-texte" style={{ width: pct(o.signeAnnuel) }} />
            <div className="absolute inset-y-0 bg-cours" style={{ left: pct(o.signeAnnuel), width: pct(o.pondereNego) }} />
            {/* Repère 2025. */}
            <div className="absolute -bottom-2 -top-2 w-0.5 bg-realise-texte" style={{ left: pct(CA_2025) }} />
          </div>
          <div className="absolute bottom-0 left-0 right-0 text-xs">
            <span className="absolute left-0 top-0 text-texte-3">0</span>
            <span className="absolute top-0 -translate-x-1/2 whitespace-nowrap text-center font-semibold text-realise-texte" style={{ left: pct(CA_2025) }}>
              2025 : {montantEnLettres(CA_2025)}
            </span>
            <span className="absolute right-0 top-0 whitespace-nowrap font-semibold text-texte">Objectif {ANNEE_OBJECTIF} : {montantEnLettres(OBJECTIF_CA)}</span>
          </div>
        </div>
        {tropPetit ? (
          <p className="nums mt-2 text-sm text-texte-3">
            Le CRM ne contient pour l&apos;instant que {formatNombre(nbGroupes)} groupes : ils représentent {formatPourcentFin(o.part)} de l&apos;objectif. L&apos;échelle reste
            vraie, d&apos;où des segments à peine visibles.
          </p>
        ) : null}
      </Panneau>

      <Panneau titre="D'où viendra la suite : trois leviers" className="col-span-12" sansMarge>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead>
              <tr className="h-11 border-b border-filet text-left text-xs text-texte-3">
                <th scope="col" className="w-[22%] pl-4 font-semibold">Levier</th>
                <th scope="col" className="w-[30%] font-semibold">Ce que dit le plan</th>
                <th scope="col" className="pr-4 font-semibold">Ce que montre le CRM</th>
              </tr>
            </thead>
            <tbody className="nums divide-y divide-filet align-top">
              <tr>
                <th scope="row" className="py-3 pl-4 pr-3 text-left font-semibold">Conquête : contrats multinationaux</th>
                <td className="py-3 pr-3 text-texte-3">
                  {formatNombre(GROUPES_A_GAGNER)} groupes sur {formatNombre(GROUPES_CIBLES)} à environ 2,5 millions d&apos;euros de volume, soit environ{" "}
                  {montantEnLettres(PLAN_CONQUETE_CA)}
                </td>
                <td className="py-3 pr-4">
                  <p>
                    <span className="font-semibold">
                      {formatNombre(o.conquete.signes.length)} {o.conquete.signes.length > 1 ? "groupes signés" : "groupe signé"} sur {formatNombre(GROUPES_A_GAGNER)}
                    </span>
                    {o.conquete.signes.length ? ` : ${o.conquete.signes.map((g) => g.nom).join(", ")}` : ""}.
                  </p>
                  <p className="text-texte-3">
                    {formatNombre(o.conquete.ouverts)} {o.conquete.ouverts > 1 ? "deals multinationaux ouverts" : "deal multinational ouvert"} :{" "}
                    {formatEur(o.conquete.pondere)} pondérés.
                  </p>
                </td>
              </tr>
              <tr>
                <th scope="row" className="py-3 pl-4 pr-3 text-left font-semibold">Ouverture de pays</th>
                <td className="py-3 pr-3 text-texte-3">Une part des {montantEnLettres(PLAN_EXPANSION_CA)} d&apos;expansion des comptes signés</td>
                <td className="py-3 pr-4">
                  <p>
                    <Link href="/comptes?vue=carte" className="font-semibold underline decoration-filet underline-offset-2 hover:decoration-texte">
                      {formatNombre(o.ouverture.paysAOuvrir)} pays à ouvrir chez {formatNombre(o.ouverture.groupes)} groupes signés
                    </Link>
                    .
                  </p>
                  <p className="text-texte-3">
                    {formatNombre(o.ouverture.ouverts)} {o.ouverture.ouverts > 1 ? "deals d'extension ou pays ouverts" : "deal d'extension ou pays ouvert"} : {formatEur(o.ouverture.pondere)} pondérés.
                  </p>
                </td>
              </tr>
              <tr>
                <th scope="row" className="py-3 pl-4 pr-3 text-left font-semibold">Rétention et récurrence</th>
                <td className="py-3 pr-3 text-texte-3">L&apos;autre part des {montantEnLettres(PLAN_EXPANSION_CA)}</td>
                <td className="py-3 pr-4">
                  <p>
                    {formatNombre(o.retention.ouverts)} {o.retention.ouverts > 1 ? "renouvellements ouverts" : "renouvellement ouvert"} : {formatEur(o.retention.pondere)}{" "}
                    pondérés.
                  </p>
                  {o.retention.sansReservation.length ? (
                    <p className="font-semibold text-alerte">
                      Sans nouvelle réservation depuis 10 mois :{" "}
                      {o.retention.sansReservation.map((g, i) => (
                        <span key={g.id}>
                          {i ? ", " : ""}
                          <Link href={`/comptes/${g.id}`} className="underline underline-offset-2">
                            {g.nom}
                          </Link>{" "}
                          (dernier le {formatDate(g.detail)})
                        </span>
                      ))}
                      .
                    </p>
                  ) : (
                    <p className="text-texte-3">Tous les comptes ont réservé dans les 10 derniers mois.</p>
                  )}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="border-t border-filet px-4 py-3 text-sm text-texte-3">
          Le plan attend environ {montantEnLettres(PLAN_CONQUETE_CA)} de la conquête et {montantEnLettres(PLAN_EXPANSION_CA)} de l&apos;expansion : le ×10 se joue
          autant chez les groupes déjà signés que chez les nouveaux.
        </p>
      </Panneau>

      <Panneau titre="Le rythme" className="col-span-12 lg:col-span-8">
        <p className="nums text-lg font-semibold">
          Pour gagner {formatNombre(GROUPES_A_GAGNER)} groupes d&apos;ici fin {ANNEE_OBJECTIF}, il faut signer environ {formatNombre(parMois)}{" "}
          {parMois > 1 ? "groupes" : "groupe"} par mois. Signés depuis le 1er janvier : {formatNombre(o.rythme.signesCetteAnnee)}.
        </p>
        <p className="mt-2 text-sm text-texte-2">
          {formatNombre(o.rythme.restants)} groupes restent à signer en contrat multinational (CAC 40 ou S&amp;P 500, deal multinational gagné).
        </p>
      </Panneau>

      <Panneau titre="Le réservoir de l'expansion" className="col-span-12 lg:col-span-4">
        <p className="text-sm text-texte-3">
          Où ouvrir ensuite, groupe par groupe, et qui décide.
        </p>
        <Link href="/comptes?vue=carte" className={`${classeBouton} mt-4`}>
          Ouvrir la carte des pays à ouvrir
        </Link>
      </Panneau>
    </div>
  );
}
