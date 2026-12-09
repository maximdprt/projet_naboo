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

export async function attribuerLead(leadId: number, responsable: string): Promise<Resultat> {
  const r = responsable.trim();
  if (!r) return echec("Choisir un responsable.");
  const supabase = await createClient();
  const { error } = await supabase.from("leads").update({ owner_id: r }).eq("lead_id", leadId);
  if (error) return echec(`Attribution impossible : ${error.message}`);
  revaliderLeads();
  revalidatePath("/relances");
  return succes(`Lead attribué à ${r}.`);
}

/**
 * Routage automatique des leads sans responsable : le responsable le plus fréquent des comptes du même pays,
 * sinon celui qui a le moins de leads ouverts (répartition de charge).
 */
export async function routerLeads(): Promise<Resultat> {
  const supabase = await createClient();
  const [{ data: leads, error: e1 }, { data: companies, error: e2 }] = await Promise.all([
    supabase.from("leads").select("lead_id, country, owner_id, status"),
    supabase.from("companies").select("pays, owner_id"),
  ]);
  if (e1 || e2 || !leads || !companies) return echec("Lecture impossible. Réessayer.");

  const parPays = new Map<string, Map<string, number>>();
  for (const c of companies) {
    if (!c.pays || !c.owner_id) continue;
    const m = parPays.get(c.pays) ?? new Map<string, number>();
    m.set(c.owner_id, (m.get(c.owner_id) ?? 0) + 1);
    parPays.set(c.pays, m);
  }
  const responsables = Array.from(new Set(companies.map((c) => c.owner_id).filter((o): o is string => Boolean(o))));
  if (responsables.length === 0) return echec("Aucun responsable connu dans les comptes.");
  const charge = new Map(responsables.map((r) => [r, 0]));
  for (const l of leads) if (l.owner_id && charge.has(l.owner_id) && l.status !== "converti" && l.status !== "perdu") charge.set(l.owner_id, charge.get(l.owner_id)! + 1);

  const aRouter = leads.filter((l) => !l.owner_id);
  if (aRouter.length === 0) return succes("Tous les leads ont déjà un responsable.");
  const attributions = new Map<string, number[]>();
  for (const l of aRouter) {
    const local = l.country ? parPays.get(l.country.toUpperCase()) : undefined;
    const choix = local
      ? [...local.entries()].sort((a, b) => b[1] - a[1])[0][0]
      : [...charge.entries()].sort((a, b) => a[1] - b[1])[0][0];
    charge.set(choix, (charge.get(choix) ?? 0) + 1);
    attributions.set(choix, [...(attributions.get(choix) ?? []), l.lead_id]);
  }
  for (const [responsable, ids] of attributions) {
    const { error } = await supabase.from("leads").update({ owner_id: responsable }).in("lead_id", ids);
    if (error) return echec(`Routage interrompu : ${error.message}`);
  }
  revaliderLeads();
  revalidatePath("/relances");
  const detail = [...attributions.entries()].map(([r, ids]) => `${ids.length} à ${r}`).join(", ");
  return succes(`${aRouter.length} leads attribués : ${detail}.`);
}
