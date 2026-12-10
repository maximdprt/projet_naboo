import { createClient, verifier } from "@/lib/supabase/server";
import { SEUIL_SCORE } from "@/lib/naboo";
import { EtatVide, Panneau, PhraseReponse } from "@/components/ui";
import { BoutonRecalcul, TableauRegles } from "./tableau-regles";

export const metadata = { title: "Réglages du scoring | Naboo CRM" };

const BLOCS = [
  { categorie: "job_title", titre: "Postes", axe: "fit", critere: "poste", ajout: "Ajouter un poste" },
  { categorie: "source", titre: "Sources", axe: "intent", critere: "source", ajout: "Ajouter une source" },
  { categorie: "industry", titre: "Secteurs", axe: "fit", critere: "secteur", ajout: "Ajouter un secteur" },
] as const;

export default async function PageReglagesScoring() {
  const supabase = await createClient();
  const regles = verifier(await supabase.from("scoring_rules").select("*").order("points", { ascending: false }).order("value"), "règles de scoring");
  // Plafond de points de chaque critère, fixé par le barème du README (agents/scoring/scoring-leads.js).
  const PLAFONDS: Record<string, number> = { poste: 35, source: 50, secteur: 10 };
  const plafond = (critere: string) => PLAFONDS[critere] ?? null;

  return (
    <>
      <PhraseReponse
        className="mb-6"
        question="Combien de points vaut chaque poste et chaque source ?"
        complement={
          <p className="max-w-[760px]">
            Fit et intent à {SEUIL_SCORE} ou plus : le lead est à appeler cette semaine. n8n note chaque lead à son arrivée avec ces règles. Après un
            changement, « Recalculer les scores » efface les notes : n8n les réécrit dans les 15 minutes. Les valeurs sont comparées en minuscules au
            poste, à la source ou au secteur du lead.
          </p>
        }
        actions={<BoutonRecalcul />}
      >
        Un poste vaut jusqu&apos;à {PLAFONDS.poste} points, une source jusqu&apos;à {PLAFONDS.source}, un secteur jusqu&apos;à {PLAFONDS.secteur}.
      </PhraseReponse>
      <div className="grid grid-cols-12 gap-6">
        {BLOCS.map((b) => {
          const lignes = regles.filter((r) => r.category === b.categorie);
          const max = plafond(b.critere);
          return (
            <Panneau
              key={b.categorie}
              titre={
                <>
                  {b.titre}
                  <span className="ml-2 text-sm font-normal text-texte-3">
                    {b.axe}
                    {max ? `, ${max} points comptés au plus` : ""}, {lignes.length} {lignes.length > 1 ? "règles" : "règle"}
                  </span>
                </>
              }
              className="col-span-12"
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
