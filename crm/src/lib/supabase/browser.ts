import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "@/lib/database.types";

let client: ReturnType<typeof createBrowserClient<Database>> | null = null;

/**
 * Client Supabase navigateur : clé publique, session lue dans les cookies.
 * Sert uniquement au temps réel. Toutes les lectures et écritures passent par le client serveur.
 */
export function clientNavigateur() {
  client ??= createBrowserClient<Database>(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
  return client;
}
