import { Navigation } from "@/components/navigation";
import { seDeconnecter } from "@/app/connexion/actions";
import { createClient } from "@/lib/supabase/server";
import { classeBoutonSecondaire } from "@/components/ui";

export default async function LayoutCrm({ children }: LayoutProps<"/">) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const email = typeof data?.claims?.email === "string" ? data.claims.email : "";

  // La RLS ne montre team_members qu'aux membres : aucune ligne = pas membre. On n'interroge rien d'autre.
  const { data: membre } = email
    ? await supabase.from("team_members").select("full_name, role, active").ilike("email", email).maybeSingle()
    : { data: null };

  if (!membre || !membre.active) return <AccesEnAttente email={email} />;

  const ilYaUneHeure = new Date(new Date().getTime() - 60 * 60_000).toISOString();
  const { count: p1EnAttente } = await supabase
    .from("leads")
    .select("lead_id", { count: "exact", head: true })
    .eq("priority", "P1")
    .eq("status", "nouveau")
    .is("first_response_at", null)
    .lt("created_at", ilYaUneHeure);
  const { count: agentsAValider } = await supabase
    .from("agent_actions")
    .select("action_id", { count: "exact", head: true })
    .eq("status", "à valider");

  return (
    <div className="min-h-dvh">
      <a
        href="#contenu"
        className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:rounded-ctl focus:border focus:border-filet focus:bg-surface-pleine focus:px-3 focus:py-2 focus:text-sm focus:font-semibold"
      >
        Aller au contenu
      </a>
      <aside className="verre verre-dense fixed inset-y-3 left-3 flex w-[248px] flex-col overflow-y-auto rounded-[20px] px-3 py-5 [scrollbar-width:thin] print:hidden">
        <div className="flex items-baseline gap-2 px-2.5 pb-7">
          <p className="text-lg font-semibold leading-none tracking-[-0.01em]">naboo</p>
          <p className="text-xs text-texte-2">CRM</p>
        </div>
        <Navigation compteurs={{ "/leads": p1EnAttente ?? 0, "/agents": agentsAValider ?? 0 }} />
        <div className="mt-auto pt-4">
          <Navigation bas />
          <div className="mt-3 border-t border-filet px-2.5 pt-4">
            <p className="truncate text-sm font-semibold" title={email}>
              {membre.full_name ?? email}
            </p>
            <p className="text-xs text-texte-3">{membre.role}</p>
            {process.env.CRM_DEV_EMAIL ? (
              <p className="mt-1 text-xs text-texte-3">Mode dev : connexion automatique</p>
            ) : (
              <form action={seDeconnecter}>
                <button type="submit" className="mt-1 text-xs font-semibold text-texte-3 underline-offset-2 hover:text-texte hover:underline">
                  Se déconnecter
                </button>
              </form>
            )}
          </div>
        </div>
      </aside>
      <main id="contenu" className="relative ml-[260px] px-6 py-6 xl:px-8 xl:py-8 print:ml-0 print:p-0">
        <div className="mx-auto max-w-[1560px]">{children}</div>
      </main>
    </div>
  );
}

function AccesEnAttente({ email }: { email: string }) {
  return (
    <main id="contenu" className="flex min-h-dvh items-center justify-center px-6">
      <div className="verre max-w-[480px] rounded-panel p-8">
        <p className="text-lg font-semibold">naboo</p>
        <h1 className="mt-6 text-xl font-semibold">Accès en attente</h1>
        <p className="mt-3 text-base text-texte-3">
          Ton compte {email || "actuel"} n&apos;est pas encore dans l&apos;équipe Naboo. Demande à un admin d&apos;ajouter ton email.
        </p>
        <form action={seDeconnecter} className="mt-6">
          <button type="submit" className={classeBoutonSecondaire}>
            Se déconnecter
          </button>
        </form>
      </div>
    </main>
  );
}
