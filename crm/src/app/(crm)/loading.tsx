import { Squelette, SqueletteTableau } from "@/components/ui";

export default function Chargement() {
  return (
    <div className="grid grid-cols-12 gap-6" aria-busy="true" aria-label="Chargement">
      <div className="col-span-12 space-y-3">
        <Squelette className="h-3 w-72" />
        <Squelette className="h-8 w-[min(640px,100%)]" />
      </div>
      <div className="col-span-12 rounded-panel border border-filet bg-surface lg:col-span-8">
        <div className="border-b border-filet px-4 py-4">
          <Squelette className="h-3 w-32" />
        </div>
        <SqueletteTableau lignes={7} />
      </div>
      <div className="col-span-12 space-y-4 rounded-panel border border-filet bg-surface p-4 lg:col-span-4">
        <Squelette className="h-3 w-40" />
        <Squelette className="h-6 w-32" />
        <Squelette className="h-2 w-full" />
        <Squelette className="h-2 w-2/3" />
      </div>
    </div>
  );
}
