import { Squelette } from "@/components/ui";

/** Chargement de la salle de tri : phrase-réponse, onglets des régions, quadrant et liste de lignes de 52 px. */
export default function ChargementLeads() {
  return (
    <div className="grid grid-cols-12 gap-6" aria-busy="true" aria-label="Chargement des leads">
      <div className="col-span-12 space-y-3">
        <Squelette className="h-3 w-72" />
        <Squelette className="h-9 w-[min(720px,100%)]" />
        <Squelette className="h-3 w-96 max-w-full" />
      </div>
      <div className="col-span-12 flex h-10 items-end gap-6 border-b border-filet pb-3">
        <Squelette className="h-3 w-16" />
        <Squelette className="h-3 w-24" />
        <Squelette className="h-3 w-20" />
        <Squelette className="h-3 w-20" />
      </div>
      <div className="col-span-12 rounded-panel border border-filet bg-surface xl:col-span-4">
        <div className="border-b border-filet px-4 py-4">
          <Squelette className="h-3 w-24" />
        </div>
        <div className="p-4">
          <Squelette className="mx-auto aspect-square w-full max-w-[320px]" />
        </div>
      </div>
      <div className="col-span-12 rounded-panel border border-filet bg-surface xl:col-span-8">
        <div className="border-b border-filet px-4 py-4">
          <Squelette className="h-3 w-36" />
        </div>
        <div className="divide-y divide-filet">
          {Array.from({ length: 7 }).map((_, i) => (
            <div key={i} className="flex h-[52px] items-center gap-4 px-4">
              <div className="w-40 space-y-1.5">
                <Squelette className={`h-3 ${i % 2 ? "w-32" : "w-36"}`} />
                <Squelette className="h-2 w-24" />
              </div>
              <Squelette className="h-3 w-28" />
              <Squelette className="h-2 w-12" />
              <Squelette className="h-2 w-12" />
              <Squelette className="ml-auto h-3 w-12" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
