import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { Database } from "@/lib/database.types";

/**
 * Client Supabase côté serveur, authentifié par la session de l'utilisateur (cookies).
 * Clé publique uniquement : les droits viennent des policies `authenticated`.
 * Un client par requête.
 */
export async function createClient() {
  const cookieStore = await cookies();
  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
          } catch {
            // Appelé depuis un Server Component : le proxy rafraîchit la session.
          }
        },
      },
    },
  );
}

/** Erreur lisible quand une requête échoue (affichée par error.tsx). */
export function verifier<T>(res: { data: T | null; error: { message: string } | null }, quoi: string): T {
  if (res.error) throw new Error(`Lecture impossible (${quoi}) : ${res.error.message}`);
  return res.data as T;
}
