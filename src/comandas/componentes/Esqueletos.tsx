// Esqueletos con la forma final de cada bloque: al llegar los datos nada
// brinca de lugar.

/** Grupos por día con sus tarjetas */
export function EsqueletoTarjetas() {
  return (
    <div role="status" aria-label="Cargando comandas" className="space-y-8">
      {[0, 1].map((grupo) => (
        <div key={grupo} className="space-y-3" aria-hidden="true">
          <div className="flex items-center justify-between gap-3 border-b border-stone-200/70 pb-2">
            <div className="h-5 w-56 max-w-[70%] esqueleto" />
            <div className="h-4 w-20 esqueleto" />
          </div>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {[0, 1, 2].map((tarjeta) => (
              <div key={tarjeta} className="tarjeta-admin space-y-3 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-2">
                    <div className="h-5 w-32 esqueleto" />
                    <div className="h-4 w-40 esqueleto" />
                  </div>
                  <div className="h-6 w-20 rounded-full esqueleto" />
                </div>
                <div className="h-4 w-full esqueleto" />
                <div className="h-4 w-2/3 esqueleto" />
                <div className="flex gap-2 border-t border-stone-100 pt-3">
                  <div className="h-5 w-20 rounded-full esqueleto" />
                  <div className="h-5 w-24 rounded-full esqueleto" />
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

/** Filas de "Pendientes de tu confirmación" */
export function EsqueletoPendientes() {
  return (
    <div role="status" aria-label="Cargando tus pendientes" className="mt-4 space-y-2">
      {[0, 1, 2].map((fila) => (
        <div key={fila} className="h-[4.5rem] esqueleto" aria-hidden="true" />
      ))}
    </div>
  );
}

/** Detalle: encabezado grande, secciones y columna lateral (el cobro, solo para quien lo verá) */
export function EsqueletoDetalle({ conCobro }: { conCobro: boolean }) {
  return (
    <div role="status" aria-label="Cargando la comanda" className="space-y-6">
      <div className="tarjeta-admin overflow-hidden" aria-hidden="true">
        <div className="h-2 bg-stone-100" />
        <div className="flex flex-col gap-5 p-5 sm:p-6 md:flex-row md:justify-between">
          <div className="space-y-3">
            <div className="h-3 w-20 esqueleto" />
            <div className="h-12 w-40 esqueleto" />
            <div className="h-5 w-48 esqueleto" />
            <div className="flex gap-2">
              <div className="h-7 w-20 rounded-full esqueleto" />
              <div className="h-7 w-36 rounded-full esqueleto" />
            </div>
          </div>
          <div className="h-32 w-full esqueleto md:w-72" />
        </div>
      </div>
      <div className="grid items-start gap-6 xl:grid-cols-3" aria-hidden="true">
        <div className="space-y-6 xl:col-span-2">
          <div className="tarjeta-admin space-y-4 p-5">
            <div className="h-6 w-36 esqueleto" />
            <div className="h-56 esqueleto" />
          </div>
          <div className="tarjeta-admin space-y-3 p-5">
            <div className="h-6 w-40 esqueleto" />
            <div className="h-14 esqueleto" />
            <div className="h-14 esqueleto" />
          </div>
        </div>
        <div className="space-y-6">
          <div className="tarjeta-admin space-y-3 p-5">
            <div className="h-6 w-24 esqueleto" />
            <div className="h-5 w-40 esqueleto" />
            <div className="h-11 w-44 esqueleto" />
          </div>
          {conCobro && (
            <div className="tarjeta-admin space-y-3 p-5">
              <div className="h-6 w-24 esqueleto" />
              <div className="h-28 esqueleto" />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
