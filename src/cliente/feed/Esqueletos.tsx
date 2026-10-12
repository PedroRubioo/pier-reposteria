// Esqueletos de carga del feed con la misma silueta que las tarjetas reales
// (el brillo se apaga solo con prefers-reduced-motion, ver index.css). El
// "!" en rounded-full gana al radio fijo de .esqueleto.

export function EsqueletoPublicacion() {
  return (
    <div aria-hidden="true" className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-black/5">
      <div className="flex items-center gap-3 px-4 pt-4">
        <div className="esqueleto h-10 w-10 !rounded-full" />
        <div className="flex-1 space-y-2">
          <div className="esqueleto h-3.5 w-32" />
          <div className="esqueleto h-3 w-20" />
        </div>
      </div>
      <div className="space-y-2 px-4 pt-4">
        <div className="esqueleto h-3.5 w-full" />
        <div className="esqueleto h-3.5 w-4/5" />
      </div>
      <div className="esqueleto mt-4 aspect-[4/3] w-full !rounded-none" />
      <div className="grid grid-cols-2 gap-2 px-4 py-3">
        <div className="esqueleto h-8" />
        <div className="esqueleto h-8" />
      </div>
    </div>
  );
}

export function EsqueletoSugerencias() {
  return (
    <div aria-hidden="true" className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {[0, 1, 2].map((i) => (
        <div key={i} className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-black/5">
          <div className="esqueleto aspect-square w-full !rounded-none" />
          <div className="space-y-2 p-3">
            <div className="esqueleto h-3 w-3/4" />
            <div className="esqueleto h-3.5 w-full" />
            <div className="esqueleto h-8" />
          </div>
        </div>
      ))}
    </div>
  );
}
