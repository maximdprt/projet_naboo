"use client";

import { AlertTriangle } from "lucide-react";
import { classeBouton, classeBoutonSecondaire } from "@/components/ui";

export default function Erreur({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  const session = /JWT|auth|permission|policy/i.test(error.message);
  return (
    <div role="alert" className="max-w-[560px] rounded-panel border border-filet bg-surface">
      <div className="flex items-start gap-3 border-b border-filet px-6 py-4">
        <AlertTriangle aria-hidden size={18} strokeWidth={1.75} className="mt-0.5 shrink-0 text-alerte" />
        <h1 className="text-lg font-semibold">Cette page n&apos;a pas pu se charger</h1>
      </div>
      <div className="px-6 py-4">
        <p className="text-sm text-texte">
          {session
            ? "Votre session a peut-être expiré. Se reconnecter, puis réessayer."
            : "La base de données n'a pas répondu. Vérifier la connexion internet, puis réessayer."}
        </p>
        {error.message || error.digest ? (
          <p className="mt-3 break-words rounded-ctl bg-fond px-3 py-2 text-xs text-texte-3">
            Détail : {error.message || `erreur ${error.digest}`}
          </p>
        ) : null}
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" onClick={() => retry()} className={classeBouton}>
            Réessayer
          </button>
          {session ? (
            <a href="/connexion" className={classeBoutonSecondaire}>
              Se reconnecter
            </a>
          ) : null}
        </div>
      </div>
    </div>
  );
}
