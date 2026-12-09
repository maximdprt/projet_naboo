"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { REGLES, type Regle } from "@/lib/relances";
import { echec, succes, type Resultat } from "@/lib/resultat";

export type InfosRelance = {
  regle: Regle;
  companyId: number | null;
  contactId: number | null;
  dealId: number | null;
  leadId: number | null;
  email: string | null;
};

function dansJours(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
}

/**
 * Journalise une relance envoyée depuis la messagerie : activité « email » + prochaine action à 3 jours.
 * Pour un lead, l'email est la première réponse : le lead passe en « contacté ».
 */
export async function enregistrerRelance(infos: InfosRelance, mode: "envoyee" | "faite" = "envoyee"): Promise<Resultat> {
  if (!(infos.regle in REGLES)) return echec("Relance inconnue.");
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  const auteur = typeof auth?.claims?.email === "string" ? auth.claims.email : null;

  if (infos.leadId !== null) {
    const { data: lead } = await supabase.from("leads").select("first_response_at").eq("lead_id", infos.leadId).maybeSingle();
    const { error } = await supabase
      .from("leads")
      .update({ status: "contacté", first_response_at: lead?.first_response_at ?? new Date().toISOString() })
      .eq("lead_id", infos.leadId);
    if (error) return echec(`Mise à jour du lead impossible : ${error.message}`);
  }

  if (infos.companyId !== null) {
    const libelle = REGLES[infos.regle].libelle.toLowerCase();
    const { error } = await supabase.from("activities").insert({
      type: "email",
      company_id: infos.companyId,
      contact_id: infos.contactId,
      deal_id: infos.dealId,
      note: mode === "envoyee" ? `Relance (${libelle}) envoyée${infos.email ? ` à ${infos.email}` : ""}.` : `Relance (${libelle}) traitée.`,
      next_action_at: dansJours(3),
      done_by: auteur,
    });
    if (error) return echec(`Journalisation impossible : ${error.message}`);
  }

  revalidatePath("/relances");
  revalidatePath("/leads");
  revalidatePath("/");
  revalidatePath("/pipeline");
  revalidatePath("/comptes/[id]", "page");
  return succes(mode === "envoyee" ? "Relance journalisée. Prochaine action dans 3 jours." : "Relance marquée comme traitée.");
}
