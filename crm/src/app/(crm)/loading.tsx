import { Squelette, SqueletteTableau } from "@/components/ui";

/** Squelette calqué sur une page « Piloter » : question, phrase-réponse, tableau et panneau latéral. */
export default function Chargement() {
  return (
    <div className="grid grid-cols-12 gap-6" aria-busy="true">
      <p role="status" className="sr-only">
        Chargement de la page
      </p>
      <div className="col-span-12 max-w-[880px] space-y-3">
        <Squelette className="h-3.5 w-80" />
        <Squelette className="h-7 w-full xl:h-10" />
        <Squelette className="h-7 w-2/3 xl:h-10" />
      </div>
      <div className="col-span-12 rounded-panel border border-filet bg-surface xl:col-span-8">
        <div className="flex min-h-12 items-center border-b border-filet px-4">
          <Squelette className="h-3.5 w-32" />
        </div>
        <SqueletteTableau lignes={7} />
      </div>
      <div className="col-span-12 rounded-panel border border-filet bg-surface xl:col-span-4">
        <div className="flex min-h-12 items-center border-b border-filet px-4">
          <Squelette className="h-3.5 w-40" />
        </div>
        <div className="space-y-4 p-4">
          <Squelette className="h-7 w-36" />
          <Squelette className="h-3 w-48" />
          <Squelette className="h-2 w-full" />
          <Squelette className="h-2 w-2/3" />
        </div>
      </div>
    </div>
  );
}
