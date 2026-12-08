import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

/** Retour du lien magique : échange le code (PKCE) ou le jeton contre une session. */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const suiteBrute = searchParams.get("suite") ?? "/";
  const suite = suiteBrute.startsWith("/") && !suiteBrute.startsWith("//") ? suiteBrute : "/";

  const supabase = await createClient();
  let erreur = true;
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    erreur = Boolean(error);
  } else if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
    erreur = Boolean(error);
  }

  if (erreur) return NextResponse.redirect(new URL("/connexion?erreur=lien", origin));
  return NextResponse.redirect(new URL(suite, origin));
}
