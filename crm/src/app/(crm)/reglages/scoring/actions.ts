"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { echec, nombreSaisi, succes, texte, type Resultat } from "@/lib/resultat";

const CATEGORIES = ["job_title", "source", "industry"] as const;
const PERSONAS = ["décideur", "organisateur", "influenceur", "hors persona"] as const;

function lire(formData: FormData) {
  const categorie = texte(formData, "category");
  const valeur = texte(formData, "value")?.toLowerCase() ?? null;
  const points = nombreSaisi(formData, "points");
  const libelle = texte(formData, "label");
  const persona = texte(formData, "persona");
  if (!categorie || !(CATEGORIES as readonly string[]).includes(categorie)) return { erreur: "Catégorie inconnue." } as const;
  if (!valeur) return { erreur: "Écrire une valeur." } as const;
  if (points === null || Number.isNaN(points) || !Number.isInteger(points) || points < 0 || points > 60)
    return { erreur: "Les points vont de 0 à 60 (nombre entier)." } as const;
  if (persona && !(PERSONAS as readonly string[]).includes(persona)) return { erreur: "Persona inconnu." } as const;
  return { categorie, valeur, points, libelle, persona: categorie === "job_title" ? persona : null } as const;
}

function revalider() {
  revalidatePath("/reglages/scoring");
  revalidatePath("/leads");
  revalidatePath("/");
}

export async function modifierRegle(_prev: Resultat | null, formData: FormData): Promise<Resultat> {
  const id = nombreSaisi(formData, "rule_id");
  if (!id || Number.isNaN(id)) return echec("Règle introuvable. Recharger la page.");
  const r = lire(formData);
  if ("erreur" in r) return echec(r.erreur ?? "Saisie invalide.");
  const supabase = await createClient();
  const { error } = await supabase
    .from("scoring_rules")
    .update({ value: r.valeur, points: r.points, label: r.libelle, persona: r.persona })
    .eq("rule_id", id);
  if (error) return echec(error.code === "23505" ? "Cette valeur existe déjà." : `Enregistrement impossible : ${error.message}`);
  revalider();
  return succes("Règle enregistrée. Recalculer les scores pour l'appliquer à tous les leads.");
}

export async function ajouterRegle(_prev: Resultat | null, formData: FormData): Promise<Resultat> {
  const r = lire(formData);
  if ("erreur" in r) return echec(r.erreur ?? "Saisie invalide.");
  const supabase = await createClient();
  const { error } = await supabase.from("scoring_rules").insert({ category: r.categorie, value: r.valeur, points: r.points, label: r.libelle, persona: r.persona });
  if (error) return echec(error.code === "23505" ? "Cette valeur existe déjà." : `Ajout impossible : ${error.message}`);
  revalider();
  return succes(`« ${r.valeur} » ajouté.`);
}

export async function recalculerScores(): Promise<Resultat> {
  const supabase = await createClient();
  // Depuis le fichier 11, le scoring est fait par n8n : on vide les notes, le workflow de scoring les recalcule dans les 15 minutes.
  const { data, error } = await supabase.from("leads").update({ lead_score: null, priority: null, score_reason: null }).not("lead_id", "is", null).select("lead_id");
  if (error) return echec(`Recalcul impossible : ${error.message}`);
  revalider();
  const n = data?.length ?? 0;
  return succes(`${n} ${n > 1 ? "leads seront recalculés" : "lead sera recalculé"} par n8n dans les 15 minutes.`);
}
