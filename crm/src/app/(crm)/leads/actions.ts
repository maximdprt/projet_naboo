"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { echec, nombreSaisi, succes, texte, type Resultat } from "@/lib/resultat";

function revaliderLeads() {
  revalidatePath("/leads");
  revalidatePath("/");
}

export async function marquerContacte(leadId: number): Promise<Resultat> {
  const supabase = await createClient();
  const { data: lead, error: e1 } = await supabase.from("leads").select("first_response_at").eq("lead_id", leadId).maybeSingle();
  if (e1 || !lead) return echec("Lead introuvable. Recharger la page.");
  const { error } = await supabase
    .from("leads")
    .update({ status: "contacté", first_response_at: lead.first_response_at ?? new Date().toISOString() })
    .eq("lead_id", leadId);
  if (error) return echec(`Enregistrement impossible : ${error.message}`);
  revaliderLeads();
  return succes("Lead marqué comme contacté.");
}

export async function marquerPerdu(leadId: number): Promise<Resultat> {
  const supabase = await createClient();
  const { error } = await supabase.from("leads").update({ status: "perdu" }).eq("lead_id", leadId);
  if (error) return echec(`Enregistrement impossible : ${error.message}`);
  revaliderLeads();
  return succes("Lead marqué comme perdu.");
}

/** Crée (ou retrouve) le contact, le rattache à une company existante ou nouvelle, puis passe le lead en « converti ». */
export async function convertirLead(_prev: Resultat | null, formData: FormData): Promise<Resultat> {
  const leadId = nombreSaisi(formData, "lead_id");
  const choixCompany = texte(formData, "company_id");
  if (!leadId || Number.isNaN(leadId)) return echec("Lead introuvable.");
  if (!choixCompany) return echec("Choisir une company ou en créer une.");

  const supabase = await createClient();
  const { data: lead, error: e1 } = await supabase.from("leads").select("*").eq("lead_id", leadId).maybeSingle();
  if (e1 || !lead) return echec("Lead introuvable. Recharger la page.");
  if (lead.status === "converti") return echec("Ce lead est déjà converti.");
  if (!lead.email) return echec("Ce lead n'a pas d'email : impossible de créer le contact.");

  let companyId: number;
  if (choixCompany === "nouvelle") {
    const nom = texte(formData, "nouvelle_nom") ?? lead.company_name;
    if (!nom) return echec("Donner un nom à la nouvelle company.");
    const { data: cree, error } = await supabase
      .from("companies")
      .insert({ nom, pays: (texte(formData, "nouvelle_pays") ?? lead.country)?.toUpperCase() ?? null, statut: "prospect", owner_id: lead.owner_id })
      .select("id")
      .single();
    if (error || !cree) return echec(`Création de la company impossible : ${error?.message}`);
    companyId = cree.id;
  } else {
    companyId = Number(choixCompany);
    if (!Number.isInteger(companyId)) return echec("Company invalide.");
  }

  const { data: existant } = await supabase.from("contacts").select("contact_id").eq("email", lead.email).maybeSingle();
  let contactId: number;
  if (existant) {
    contactId = existant.contact_id;
  } else {
    const { data: contact, error } = await supabase
      .from("contacts")
      .insert({
        company_id: companyId,
        email: lead.email,
        first_name: texte(formData, "first_name"),
        last_name: texte(formData, "last_name"),
        job_title: texte(formData, "job_title"),
        is_decision_maker: formData.get("is_decision_maker") === "on",
        lifecycle_stage: "qualifié",
        source: lead.source,
      })
      .select("contact_id")
      .single();
    if (error || !contact) return echec(`Création du contact impossible : ${error?.message}`);
    contactId = contact.contact_id;
  }

  const { error: e3 } = await supabase
    .from("leads")
    .update({
      status: "converti",
      converted_contact_id: contactId,
      first_response_at: lead.first_response_at ?? new Date().toISOString(),
    })
    .eq("lead_id", leadId);
  if (e3) return echec(`Mise à jour du lead impossible : ${e3.message}`);

  revaliderLeads();
  revalidatePath("/comptes");
  revalidatePath("/comptes/[id]", "page");
  return succes(existant ? "Lead converti, rattaché au contact existant." : "Lead converti en contact.");
}
