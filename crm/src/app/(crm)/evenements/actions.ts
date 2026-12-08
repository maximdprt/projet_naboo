"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { STATUTS_EVENT } from "@/lib/naboo";
import { echec, nombreSaisi, succes, texte, type Resultat } from "@/lib/resultat";

export async function ajouterEvenement(_prev: Resultat | null, formData: FormData): Promise<Resultat> {
  const companyId = nombreSaisi(formData, "company_id");
  const dealId = nombreSaisi(formData, "deal_id");
  const date = texte(formData, "event_date");
  const pays = texte(formData, "venue_country")?.toUpperCase() ?? null;
  const participants = nombreSaisi(formData, "participants");
  const montant = nombreSaisi(formData, "amount_booked");
  const statut = texte(formData, "status") ?? "devis";
  const csat = nombreSaisi(formData, "csat");

  if (!companyId || Number.isNaN(companyId)) return echec("Choisir la company.");
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return echec("Indiquer la date de l'événement.");
  if (pays !== null && !/^[A-Z]{2}$/.test(pays)) return echec("Pays du lieu : code à deux lettres (ex. FR).");
  if (montant === null || Number.isNaN(montant) || montant < 0) return echec("Indiquer le montant réservé.");
  if (participants !== null && (Number.isNaN(participants) || !Number.isInteger(participants) || participants <= 0))
    return echec("Participants : un nombre entier positif.");
  if (!(STATUTS_EVENT as readonly string[]).includes(statut)) return echec("Statut inconnu.");
  if (csat !== null && (Number.isNaN(csat) || csat < 0 || csat > 10)) return echec("Note client entre 0 et 10.");

  const supabase = await createClient();
  // revenue est calculée par la base (15 % du montant réservé) : on ne l'envoie pas.
  const { error } = await supabase.from("events").insert({
    company_id: companyId,
    deal_id: dealId && !Number.isNaN(dealId) ? dealId : null,
    event_date: date,
    venue_country: pays,
    participants,
    amount_booked: montant,
    status: statut,
    csat,
  });
  if (error) return echec(`Enregistrement impossible : ${error.message}`);
  revalidatePath("/evenements");
  revalidatePath("/comptes");
  revalidatePath("/comptes/[id]", "page");
  return succes("Événement ajouté.");
}
