"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { ETAPES, type Etape } from "@/lib/naboo";
import { echec, succes, type Resultat } from "@/lib/resultat";

/** Change l'étape d'un deal. Passer en « perdu » exige une raison. */
export async function changerEtape(dealId: number, etape: Etape, raison?: string): Promise<Resultat> {
  if (!Number.isInteger(dealId)) return echec("Deal introuvable.");
  if (!(ETAPES as readonly string[]).includes(etape)) return echec("Étape inconnue.");
  const raisonPropre = raison?.trim() ?? "";
  if (etape === "perdu" && !raisonPropre) return echec("Indiquer la raison de la perte.");

  const maj: { stage: Etape; lost_reason?: string | null; probability?: number } = { stage: etape };
  if (etape === "perdu") {
    maj.lost_reason = raisonPropre;
    maj.probability = 0;
  } else {
    maj.lost_reason = null;
    if (etape === "gagné") maj.probability = 1;
  }

  const supabase = await createClient();
  const { error } = await supabase.from("deals").update(maj).eq("deal_id", dealId);
  if (error) return echec(`Changement impossible : ${error.message}`);
  revalidatePath("/pipeline");
  revalidatePath("/comptes");
  revalidatePath("/comptes/[id]", "page");
  revalidatePath("/");
  return succes(`Deal passé en « ${etape} ».`);
}
