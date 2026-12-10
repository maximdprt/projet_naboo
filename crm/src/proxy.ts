import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const PAGES_PUBLIQUES = ["/connexion", "/auth/callback", "/presentation"];

/** Rafraîchit la session Supabase et exige une session sur toute page sauf /connexion. */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
          Object.entries(headers ?? {}).forEach(([key, value]) => response.headers.set(key, value));
        },
      },
    },
  );

  const { data } = await supabase.auth.getClaims();
  let connecte = Boolean(data?.claims?.sub);
  const { pathname } = request.nextUrl;

  // Mode dev : sans session, connexion automatique du compte de dev (pas d'écran de connexion).
  const devEmail = process.env.CRM_DEV_EMAIL;
  const devMotDePasse = process.env.CRM_DEV_PASSWORD;
  if (!connecte && devEmail && devMotDePasse && !pathname.startsWith("/auth/")) {
    const { error } = await supabase.auth.signInWithPassword({ email: devEmail, password: devMotDePasse });
    if (!error) {
      connecte = true;
      if (pathname === "/connexion") {
        const url = request.nextUrl.clone();
        url.pathname = "/";
        url.search = "";
        const redirection = NextResponse.redirect(url);
        response.cookies.getAll().forEach((c) => redirection.cookies.set(c));
        return redirection;
      }
      return response;
    }
    if (pathname !== "/connexion") {
      const url = request.nextUrl.clone();
      url.pathname = "/connexion";
      url.search = "?erreur=dev";
      return NextResponse.redirect(url);
    }
  }
  const publique = PAGES_PUBLIQUES.some((p) => pathname === p || pathname.startsWith(`${p}/`));

  if (!connecte && !publique) {
    const url = request.nextUrl.clone();
    url.pathname = "/connexion";
    url.search = "";
    if (pathname !== "/") url.searchParams.set("suite", pathname + request.nextUrl.search);
    return NextResponse.redirect(url);
  }
  if (connecte && pathname === "/connexion") {
    const url = request.nextUrl.clone();
    url.pathname = "/";
    url.search = "";
    return NextResponse.redirect(url);
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
