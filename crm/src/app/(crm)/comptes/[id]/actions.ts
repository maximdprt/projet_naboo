"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { TYPES_ACTIVITE } from "@/lib/naboo";
import { echec, nombreSaisi, succes, texte, type Resultat } from "@/lib/resultat";

function revaliderCompte() {
  revalidatePath("/comptes/[id]", "page");
  revalidatePath("/comptes");
  revalidatePath("/pipeline");
  revalidatePath("/");
}

export async function ajouterActivite(_prev: Resultat | null, formData: FormData): Promise<Resultat> {
  const companyId = nombreSaisi(formData, "company_id");
  const type = texte(formData, "type");
  const note = texte(formData, "note");
  const prochaine = texte(formData, "next_action_at");
  const contactId = nombreSaisi(formData, "contact_id");
  const dealId = nombreSaisi(formData, "deal_id");

  if (!companyId || Number.isNaN(companyId)) return echec("Compte introuvable. Recharger la page.");
  if (!type || !(TYPES_ACTIVITE as readonly string[]).includes(type)) return echec("Choisir un type d'activité.");
  if (!note && !prochaine) return echec("Écrire une note ou fixer une prochaine action.");
  if (prochaine && !/^\d{4}-\d{2}-\d{2}$/.test(prochaine)) return echec("Date de prochaine action invalide.");

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  const auteur = typeof auth?.claims?.email === "string" ? auth.claims.email : null;

  const { error } = await supabase.from("activities").insert({
    company_id: companyId,
    type,
    note,
    next_action_at: prochaine,
    contact_id: contactId && !Number.isNaN(contactId) ? contactId : null,
    deal_id: dealId && !Number.isNaN(dealId) ? dealId : null,
    done_by: auteur,
  });
  if (error) return echec(`Enregistrement impossible : ${error.message}`);
  revaliderCompte();
  return succes("Activité ajoutée.");
}

export async function ouvrirPays(_prev: Resultat | null, formData: FormData): Promise<Resultat> {
  const companyId = nombreSaisi(formData, "company_id");
  const pays = (texte(formData, "pays") ?? texte(formData, "pays_libre") ?? "").toUpperCase();
  const montant = nombreSaisi(formData, "amount");
  const probabilitePct = nombreSaisi(formData, "probability");
  const echeance = texte(formData, "close_date");
  const contactId = nombreSaisi(formData, "contact_id");

  if (!companyId || Number.isNaN(companyId)) return echec("Compte introuvable. Recharger la page.");
  if (!/^[A-Z]{2}$/.test(pays)) return echec("Choisir un pays (code à deux lettres, ex. DE).");
  if (montant !== null && (Number.isNaN(montant) || montant < 0)) return echec("Montant invalide.");
  if (probabilitePct !== null && (Number.isNaN(probabilitePct) || probabilitePct < 0 || probabilitePct > 100))
    return echec("Probabilité entre 0 et 100 %.");
  if (echeance && !/^\d{4}-\d{2}-\d{2}$/.test(echeance)) return echec("Échéance invalide.");

  const supabase = await createClient();
  const { error } = await supabase.from("deals").insert({
    company_id: companyId,
    contact_id: contactId && !Number.isNaN(contactId) ? contactId : null,
    type: "extension",
    stage: "découverte",
    countries_covered: pays,
    amount: montant,
    probability: probabilitePct === null ? null : probabilitePct / 100,
    close_date: echeance,
  });
  if (error) return echec(`Création impossible : ${error.message}`);
  revaliderCompte();
  return succes(`Deal d'extension créé pour ${pays}.`);
}
