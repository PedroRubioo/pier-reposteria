// Esqueletos de carga del feed con la misma silueta que las tarjetas reales
// (el brillo se apaga solo con prefers-reduced-motion, ver index.css). El
// "!" en los radios gana al radio fijo de .esqueleto.
import { Esqueleto } from '../componentes/Esqueleto';
import { TARJETA } from '../movimiento/clases';

export function EsqueletoPublicacion() {
  return (
    <div aria-hidden="true" className={`overflow-hidden ${TARJETA}`}>
      <div className="flex items-center gap-3 px-4 pt-4">
        <Esqueleto className="h-10 w-10 !rounded-full" />
        <div className="flex-1 space-y-2">
          <Esqueleto className="h-3.5 w-32" />
          <Esqueleto className="h-3 w-20" />
        </div>
      </div>
      <div className="space-y-2 px-4 pt-4">
        <Esqueleto className="h-3.5 w-full" />
        <Esqueleto className="h-3.5 w-4/5" />
      </div>
      <Esqueleto className="mt-4 aspect-[4/3] w-full !rounded-none" />
      <div className="grid grid-cols-2 gap-2 px-4 py-3">
        <Esqueleto className="h-8" />
        <Esqueleto className="h-8" />
      </div>
    </div>
  );
}

/** La rejilla de sugerencias: foto cuadrada, motivo, nombre, precio y el botón redondo de «Agregar» */
export function EsqueletoSugerencias() {
  return (
    <div aria-hidden="true" className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {[0, 1, 2].map((i) => (
        <div key={i} className={`overflow-hidden ${TARJETA}`}>
          <Esqueleto className="aspect-square w-full !rounded-none" />
          <div className="space-y-2 p-3">
            <Esqueleto className="h-3 w-3/4" />
            <Esqueleto className="h-3.5 w-full" />
            <div className="flex items-end justify-between gap-2 pt-1">
              <Esqueleto className="h-3.5 w-12" />
              <Esqueleto className="h-11 w-11 !rounded-full" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
