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
import { classeBouton, Panneau, EnTetePage } from "@/components/ui";

export const metadata = { title: "Objectif 2027 | Naboo CRM" };

/** Position en % sur une échelle de 0 à max, bornée à 100. */
const pctSur = (v: number, max: number) => Math.max(0, Math.min(100, (v / max) * 100));

export default async function PageObjectif() {
  const supabase = await createClient();
  const [rc, rd, re] = await Promise.all([supabase.from("companies").select("*"), supabase.from("deals").select("*"), supabase.from("events").select("*")]);
  const companies = verifier(rc, "comptes");
  const o = calculerObjectif(companies, verifier(rd, "deals"), verifier(re, "événements"));
  const nbGroupes = companies.filter((c) => c.filiale === null).length;
  const tropPetit = o.part < 0.03;
  const parMois = Math.round(o.rythme.parMois);

  return (
    <div className="grid grid-cols-12 gap-6">
      <EnTetePage
        className="col-span-12"
        titre={`Objectif ${ANNEE_OBJECTIF}`}
        description="Où on en est du ×10, et d'où viendra la suite."
        chiffres={[
          { libelle: "Objectif de chiffre d'affaires", valeur: formatEur(OBJECTIF_CA) },
          { libelle: "Signé (annuel)", valeur: formatEur(o.signeAnnuel) },
          { libelle: "En négociation (pondéré)", valeur: formatEur(o.pondereNego) },
          { libelle: "Chemin parcouru", valeur: formatPourcentFin(o.part) },
        ]}
      />

      <Panneau titre="La barre du ×10" className="col-span-12">
        {/* Deux séries : une légende directe, au-dessus des barres, avec les montants. */}
        <ul className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
          <li className="inline-flex items-center gap-2">
            <span aria-hidden className="h-3 w-4 rounded-[2px] bg-texte" />
            <span>
              Signé, annuel : <span className="nums font-semibold">{formatEur(o.signeAnnuel)}</span>
            </span>
          </li>
          <li className="inline-flex items-center gap-2">
            <span aria-hidden className="h-3 w-4 rounded-[2px] bg-cours" />
            <span>
              Pondéré en négociation : <span className="nums font-semibold">{formatEur(o.pondereNego)}</span>
            </span>
          </li>
        </ul>

        <BarreEchelle
          className="mt-6"
          max={OBJECTIF_CA}
          signe={o.signeAnnuel}
          pondere={o.pondereNego}
          repere={CA_2025}
          libelleFin={`Objectif ${ANNEE_OBJECTIF} : ${montantEnLettres(OBJECTIF_CA)}`}
          description={`Échelle de 0 à ${montantEnLettres(OBJECTIF_CA)} : chiffre d'affaires 2025 ${montantEnLettres(CA_2025)}, signé ${formatEur(o.signeAnnuel)}, pondéré ${formatEur(o.pondereNego)}.`}
        />

        {tropPetit ? (
          <div className="mt-8 border-t border-filet pt-4">
            <p className="text-sm text-texte-3">
              Le CRM ne contient pour l&apos;instant que {formatNombre(nbGroupes)} groupes : ils représentent {formatPourcentFin(o.part)} de l&apos;objectif.
              L&apos;échelle reste vraie, d&apos;où des segments à peine visibles. La même barre, zoomée sur les {montantEnLettres(CA_2025)} de 2025 :
            </p>
            <BarreEchelle
              className="mt-4"
              max={CA_2025}
              signe={o.signeAnnuel}
              pondere={o.pondereNego}
              libelleFin={`2025 : ${montantEnLettres(CA_2025)}`}
              description={`Zoom de 0 à ${montantEnLettres(CA_2025)} : signé ${formatEur(o.signeAnnuel)}, pondéré ${formatEur(o.pondereNego)}.`}
            />
          </div>
        ) : null}
      </Panneau>

      <Panneau titre="D'où viendra la suite : trois leviers" className="col-span-12" sansMarge>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-sm">
            <thead>
              <tr className="h-11 border-b border-filet text-left text-xs text-texte-3">
                <th scope="col" className="w-[22%] pl-4 font-semibold">Levier</th>
                <th scope="col" className="w-[30%] font-semibold">Ce que dit le plan</th>
                <th scope="col" className="pr-4 font-semibold">Ce que montre le CRM</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-filet align-top">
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
        <p className="text-lg font-semibold">
          Pour gagner {formatNombre(GROUPES_A_GAGNER)} groupes d&apos;ici fin {ANNEE_OBJECTIF}, il faut signer environ {formatNombre(parMois)}{" "}
          {parMois > 1 ? "groupes" : "groupe"} par mois. Signés depuis le 1er janvier : {formatNombre(o.rythme.signesCetteAnnee)}.
        </p>
        <p className="mt-2 text-sm text-texte-2">
          {formatNombre(o.rythme.restants)} groupes restent à signer en contrat multinational (CAC 40 ou S&amp;P 500, deal multinational gagné).
        </p>
      </Panneau>

      <Panneau titre="Le réservoir de l'expansion" className="col-span-12 lg:col-span-4">
        <p className="text-sm text-texte-3">Où ouvrir ensuite, groupe par groupe, et qui décide.</p>
        <Link href="/comptes?vue=carte" className={`${classeBouton} mt-4`}>
          Ouvrir la carte des pays à ouvrir
        </Link>
      </Panneau>
    </div>
  );
}

/**
 * Barre horizontale à échelle vraie, de 0 à max : signé (encre) puis pondéré (violet), séparés par un filet blanc
 * de 2 px. Repère facultatif (sauge) avec son étiquette, partant du trait et alignée à gauche pour ne jamais
 * chevaucher le zéro.
 */
function BarreEchelle({
  max,
  signe,
  pondere,
  repere,
  libelleFin,
  description,
  className = "",
}: {
  max: number;
  signe: number;
  pondere: number;
  repere?: number;
  libelleFin: string;
  description: string;
  className?: string;
}) {
  const lSigne = pctSur(signe, max);
  const lPondere = Math.min(pctSur(pondere, max), 100 - lSigne);
  const lRepere = repere !== undefined ? pctSur(repere, max) : null;
  return (
    <div role="img" aria-label={description} className={className}>
      <div className="relative">
        <div className="flex h-6 overflow-hidden rounded-ctl border border-filet bg-fond">
          {lSigne > 0 ? <div className="h-full bg-texte" style={{ width: `${lSigne}%` }} /> : null}
          {lPondere > 0 ? <div className="h-full border-l-2 border-surface bg-cours" style={{ width: `${lPondere}%` }} /> : null}
        </div>
        {lRepere !== null ? <div aria-hidden className="absolute -bottom-2 -top-1 w-0.5 bg-realise-texte" style={{ left: `${lRepere}%` }} /> : null}
      </div>
      <div className="relative mt-3 flex h-4 items-start justify-between text-xs">
        <span className="nums text-texte-3">0</span>
        {lRepere !== null ? (
          <span className="absolute top-0 whitespace-nowrap pl-2 font-semibold text-realise-texte" style={{ left: `${lRepere}%` }}>
            2025 : {montantEnLettres(repere ?? 0)}
          </span>
        ) : null}
        <span className="whitespace-nowrap font-semibold text-texte">{libelleFin}</span>
      </div>
    </div>
  );
}
