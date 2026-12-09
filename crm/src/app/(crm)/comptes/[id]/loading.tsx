import { Squelette, SqueletteTableau } from "@/components/ui";

/** Chargement de la fiche compte : en-tête avec le plan multinational et la bande pays, puis les panneaux. */
export default function ChargementFicheCompte() {
  return (
    <div className="grid grid-cols-12 items-start gap-6" aria-busy="true" aria-label="Chargement de la fiche compte">
      <div className="col-span-12 space-y-4 rounded-panel border border-filet bg-surface p-6">
        <Squelette className="h-8 w-56" />
        <Squelette className="h-3 w-80 max-w-full" />
        <div className="space-y-2 border-t border-filet pt-5">
          <Squelette className="h-3 w-32" />
          <Squelette className="h-5 w-[min(640px,100%)]" />
        </div>
        <div className="flex gap-1">
          <Squelette className="h-7 w-10" />
          <Squelette className="h-7 w-10" />
          <Squelette className="h-7 w-10" />
        </div>
      </div>
      <div className="col-span-12 rounded-panel border border-filet bg-surface xl:col-span-5">
        <div className="border-b border-filet px-4 py-4">
          <Squelette className="h-3 w-24" />
        </div>
        <SqueletteTableau lignes={3} />
      </div>
      <div className="col-span-12 rounded-panel border border-filet bg-surface xl:col-span-7">
        <div className="border-b border-filet px-4 py-4">
          <Squelette className="h-3 w-32" />
        </div>
        <SqueletteTableau lignes={3} />
      </div>
    </div>
  );
}
