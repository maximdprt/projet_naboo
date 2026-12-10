import type { Metadata } from "next";
import { FormulaireConnexion } from "./formulaire-connexion";

export const metadata: Metadata = { title: "Connexion | Naboo CRM" };

export default async function PageConnexion({ searchParams }: PageProps<"/connexion">) {
  const sp = await searchParams;
  const suite = typeof sp.suite === "string" ? sp.suite : "/";
  const erreurLien = sp.erreur === "lien";
  const erreurDev = sp.erreur === "dev";

  return (
    <main className="flex min-h-dvh items-center justify-center px-6 py-12">
      <div className="verre verre-dense w-full max-w-[440px] rounded-[20px] p-8">
        <p className="text-lg font-semibold leading-none">naboo</p>
        <p className="mt-1.5 text-xs text-texte-3">Tour de contrôle commerciale</p>
        <h1 className="mt-10 text-xl font-semibold">Se connecter</h1>
        <p className="mt-2 text-sm text-texte-2">
          Saisir votre email professionnel. Vous recevez un lien de connexion, sans mot de passe.
        </p>
        {erreurLien ? (
          <p role="alert" className="mt-4 rounded-ctl border border-alerte bg-alerte-clair px-3 py-2 text-sm text-alerte">
            Ce lien a expiré ou a déjà servi. Demander un nouveau lien.
          </p>
        ) : null}
        {erreurDev ? (
          <p role="alert" className="mt-4 rounded-ctl border border-alerte bg-alerte-clair px-3 py-2 text-sm text-alerte">
            La connexion automatique du compte de dev a échoué. Créer ce compte dans Supabase (Authentication, Users, Add user, avec
            « Auto Confirm User ») avec l&apos;email et le mot de passe de CRM_DEV_EMAIL et CRM_DEV_PASSWORD dans .env.local, puis
            recharger la page.
          </p>
        ) : null}
        <FormulaireConnexion suite={suite} />
      </div>
    </main>
  );
}
