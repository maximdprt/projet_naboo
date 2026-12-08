import { Navigation } from "@/components/navigation";
import { seDeconnecter } from "@/app/connexion/actions";
import { createClient } from "@/lib/supabase/server";

export default async function LayoutCrm({ children }: LayoutProps<"/">) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const email = typeof data?.claims?.email === "string" ? data.claims.email : "";

  return (
    <div className="min-h-screen">
      <a
        href="#contenu"
        className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:rounded-ctl focus:bg-surface focus:px-3 focus:py-2"
      >
        Aller au contenu
      </a>
      <aside className="fixed inset-y-0 left-0 flex w-[232px] flex-col border-r border-filet bg-surface px-3 py-4">
        <div className="px-2.5 pb-6">
          <p className="text-base font-semibold">Naboo CRM</p>
          <p className="text-xs text-texte-2">Tour de contrôle commerciale</p>
        </div>
        <Navigation />
        <div className="mt-auto border-t border-filet px-2.5 pt-3">
          <p className="truncate text-xs text-texte-2" title={email}>
            {email}
          </p>
          {process.env.CRM_DEV_EMAIL ? (
            <p className="mt-1 text-xs text-texte-2">Mode dev : connexion automatique</p>
          ) : (
            <form action={seDeconnecter}>
              <button type="submit" className="mt-1 text-xs font-semibold text-texte-2 hover:text-texte">
                Se déconnecter
              </button>
            </form>
          )}
        </div>
      </aside>
      <main id="contenu" className="ml-[232px] px-6 py-6 xl:px-8 xl:py-8">
        {children}
      </main>
    </div>
  );
}
