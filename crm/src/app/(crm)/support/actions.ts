"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { echec, succes, type Resultat } from "@/lib/resultat";

async function emailConnecte() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const email = typeof data?.claims?.email === "string" ? data.claims.email : null;
  return { supabase, email };
}

/**
 * Le oui humain : la personne connectée valide ou refuse une action d'argent proposée par l'agent.
 * La base refuse toute validation sans email d'un membre de l'équipe ou de l'astreinte (trigger agent_action_oui_humain).
 */
export async function deciderAction(actionId: number, decision: "validée" | "refusée"): Promise<Resultat> {
  if (!Number.isInteger(actionId)) return echec("Action inconnue.");
  if (decision !== "validée" && decision !== "refusée") return echec("Décision inconnue.");
  const { supabase, email } = await emailConnecte();
  if (!email) return echec("Connexion requise pour valider.");
  const { error } = await supabase
    .from("agent_actions")
    .update({ status: decision, validated_by: email, validated_at: new Date().toISOString() })
    .eq("action_id", actionId)
    .eq("status", "à valider");
  if (error) return echec(`Décision impossible : ${error.message}`);
  revalidatePath("/support");
  return succes(decision === "validée" ? "Action validée. Prévenir le client." : "Action refusée.");
}

/** Marque une réclamation comme résolue : n8n demandera ensuite la note de satisfaction au client. */
export async function resoudreTicket(ticketId: number, note: string): Promise<Resultat> {
  if (!Number.isInteger(ticketId)) return echec("Réclamation inconnue.");
  const { supabase, email } = await emailConnecte();
  if (!email) return echec("Connexion requise.");
  const { error } = await supabase
    .from("support_tickets")
    .update({ resolved_at: new Date().toISOString(), resolution_note: note.trim() ? `${note.trim()} (${email})` : `Résolu par ${email}` })
    .eq("ticket_id", ticketId)
    .is("resolved_at", null);
  if (error) return echec(`Mise à jour impossible : ${error.message}`);
  revalidatePath("/support");
  return succes("Réclamation résolue. La note sera demandée au client.");
}
