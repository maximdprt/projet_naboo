"use client";

import { classeBouton } from "@/components/ui";

export default function Erreur({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  const session = /JWT|auth|permission|policy/i.test(error.message);
  return (
    <div role="alert" className="max-w-[560px] rounded-panel border border-alerte bg-surface p-6">
      <h1 className="text-lg font-semibold text-alerte">Cette page n&apos;a pas pu se charger</h1>
      <p className="mt-2 text-sm text-texte">
        {session
          ? "Votre session a peut-être expiré. Se reconnecter, puis réessayer."
          : "La base de données n'a pas répondu. Vérifier la connexion internet, puis réessayer."}
      </p>
      {error.message ? <p className="mt-2 text-xs text-texte-2">Détail : {error.message}</p> : null}
      <div className="mt-4 flex gap-2">
        <button type="button" onClick={() => retry()} className={classeBouton}>
          Réessayer
        </button>
        {session ? (
          <a href="/connexion" className="inline-flex h-9 items-center rounded-ctl border border-filet px-3 text-sm font-semibold">
            Se reconnecter
          </a>
        ) : null}
      </div>
    </div>
  );
}
