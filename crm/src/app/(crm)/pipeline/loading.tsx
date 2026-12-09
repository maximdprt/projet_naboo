import { Squelette } from "@/components/ui";

/** Chargement du pipeline : phrase-réponse, filtres, puis les cinq colonnes d'étapes. */
export default function ChargementPipeline() {
  return (
    <div aria-busy="true" aria-label="Chargement du pipeline">
      <div className="mb-6 space-y-3">
        <Squelette className="h-3 w-72" />
        <Squelette className="h-9 w-[min(600px,100%)]" />
      </div>
      <div className="mb-4 flex flex-wrap gap-3">
        <Squelette className="h-9 w-64" />
        <Squelette className="h-9 w-40" />
        <Squelette className="h-9 w-40" />
      </div>
      <div className="overflow-hidden">
        <div className="grid min-w-[1100px] grid-cols-5 gap-3">
          {[2, 3, 2, 1, 1].map((n, i) => (
            <div key={i} className="min-h-[420px] rounded-panel border border-filet bg-surface">
              <div className="space-y-2 border-b border-filet px-3 py-3">
                <Squelette className="h-3 w-24" />
                <Squelette className="h-3 w-20" />
              </div>
              <div className="space-y-2 p-2">
                {Array.from({ length: n }).map((_, j) => (
                  <div key={j} className="space-y-2 rounded-ctl border border-filet p-3">
                    <Squelette className="h-3 w-28" />
                    <Squelette className="h-[18px] w-16" />
                    <Squelette className="h-3 w-20" />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
