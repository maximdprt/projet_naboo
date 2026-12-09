import { createClient, verifier } from "@/lib/supabase/server";
import { SEUIL_SCORE } from "@/lib/naboo";
import { detailScore } from "@/lib/leads";
import { EnTete, EtatVide, Panneau } from "@/components/ui";
import { BoutonRecalcul, TableauRegles } from "./tableau-regles";

export const metadata = { title: "Réglages du scoring | Naboo CRM" };

const BLOCS = [
  { categorie: "job_title", titre: "Postes", axe: "fit", critere: "poste", ajout: "Ajouter un poste" },
  { categorie: "source", titre: "Sources", axe: "intent", critere: "source", ajout: "Ajouter une source" },
  { categorie: "industry", titre: "Secteurs", axe: "fit", critere: "secteur", ajout: "Ajouter un secteur" },
] as const;

export default async function PageReglagesScoring() {
  const supabase = await createClient();
  const [rr, rl] = await Promise.all([
    supabase.from("scoring_rules").select("*").order("points", { ascending: false }).order("value"),
    supabase.from("leads").select("score_breakdown").not("score_breakdown", "is", null).limit(1),
  ]);
  const regles = verifier(rr, "règles de scoring");
  // Plafond de points compté par la base pour chaque critère, lu dans le détail d'un lead scoré.
  const exemple = detailScore(verifier(rl, "leads")[0]?.score_breakdown ?? null, null);
  const plafond = (critere: string) => exemple.find((e) => e.critere === critere)?.max ?? null;

  return (
    <>
      <EnTete
        titre="Réglages du scoring"
        question={`Combien de points vaut chaque poste et chaque source ? Fit et intent à ${SEUIL_SCORE} ou plus : à appeler cette semaine.`}
        actions={<BoutonRecalcul />}
      />
      <p className="mb-6 max-w-[760px] text-sm text-texte-2">
        La base recalcule seule le score d&apos;un lead à chaque arrivée ou modification. Après un changement de règle, recalculer pour l&apos;appliquer aux leads
        déjà présents. Les valeurs sont comparées en minuscules au poste, à la source ou au secteur du lead.
      </p>
      <div className="grid grid-cols-12 gap-6">
        {BLOCS.map((b) => {
          const lignes = regles.filter((r) => r.category === b.categorie);
          const max = plafond(b.critere);
          return (
            <Panneau
              key={b.categorie}
              titre={`${b.titre} (${b.axe}${max ? `, ${max} points comptés au plus` : ""})`}
              className={b.categorie === "industry" ? "col-span-12" : "col-span-12 2xl:col-span-6"}
              sansMarge
            >
              {lignes.length === 0 ? <EtatVide titre="Aucune règle" texte={`${b.ajout} ci-dessous.`} /> : null}
              <TableauRegles categorie={b.categorie} regles={lignes} libelleAjout={b.ajout} avecPersona={b.categorie === "job_title"} />
            </Panneau>
          );
        })}
      </div>
    </>
  );
}
