"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type EtatConnexion = { ok: boolean; message: string } | null;

export async function envoyerLienMagique(_prev: EtatConnexion, formData: FormData): Promise<EtatConnexion> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const suite = String(formData.get("suite") ?? "/");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, message: "Saisir une adresse email valide." };
  }

  const h = await headers();
  const origine = h.get("origin") ?? `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}`;
  const retour = new URL("/auth/callback", origine);
  if (suite.startsWith("/") && !suite.startsWith("//")) retour.searchParams.set("suite", suite);

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: {
      emailRedirectTo: retour.toString(),
      // Accès sur invitation : pas de création de compte depuis cette page.
      shouldCreateUser: false,
    },
  });

  if (error) {
    const inconnu = /signups not allowed|not found|otp_disabled/i.test(error.message);
    return {
      ok: false,
      message: inconnu
        ? "Cette adresse n'a pas d'accès au CRM. Demander une invitation à un administrateur."
        : `Envoi impossible : ${error.message}. Réessayer dans une minute.`,
    };
  }
  return { ok: true, message: `Lien envoyé à ${email}. Ouvrir l'email sur cet ordinateur pour se connecter.` };
}

export async function seDeconnecter() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/connexion");
}
