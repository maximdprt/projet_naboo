import { Squelette } from "@/components/ui";

/** Chargement de la liste des comptes : phrase-réponse, filtres, puis le tableau avec sa bande pays. */
export default function ChargementComptes() {
  return (
    <div aria-busy="true" aria-label="Chargement des comptes">
      <div className="mb-6 space-y-3">
        <Squelette className="h-3 w-80 max-w-full" />
        <Squelette className="h-9 w-[min(640px,100%)]" />
      </div>
      <div className="mb-4 flex flex-wrap gap-3">
        <Squelette className="h-9 w-64" />
        <Squelette className="h-9 w-36" />
        <Squelette className="h-9 w-36" />
        <Squelette className="h-9 w-40" />
      </div>
      <div className="rounded-panel border border-filet bg-surface">
        <div className="h-11 border-b border-filet" />
        <div className="divide-y divide-filet">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="flex h-11 items-center gap-6 px-4">
              <Squelette className={`h-3 ${i % 3 === 1 ? "w-44" : "w-32"}`} />
              <Squelette className="h-3 w-16" />
              <Squelette className="h-5 w-20" />
              <div className="flex gap-1">
                <Squelette className="h-[22px] w-8" />
                <Squelette className="h-[22px] w-8" />
                {i % 2 ? <Squelette className="h-[22px] w-8" /> : null}
              </div>
              <Squelette className="ml-auto h-3 w-16" />
              <Squelette className="h-3 w-16" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
