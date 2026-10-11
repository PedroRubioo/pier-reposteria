import { useId } from 'react';
import { ArrowRight, RotateCw, X } from 'lucide-react';
import type { CambioCampo } from '../tipos';

/** Lista "campo: antes → después". Lo agregado va en verde y lo quitado tachado */
export function CambiosLista({ cambios }: { cambios: CambioCampo[] }) {
  if (cambios.length === 0) {
    return <p className="text-sm text-gray-500">No hay detalle de los cambios.</p>;
  }
  return (
    <ul className="divide-y divide-gray-100">
      {cambios.map((cambio, i) => (
        <li key={`${cambio.campo}-${i}`} className="py-2.5 first:pt-0 last:pb-0">
          <p className="text-xs font-semibold text-gray-500">{cambio.campo}</p>
          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
            {cambio.antes !== null && (
              <span
                className={`whitespace-pre-wrap rounded-md px-1.5 py-0.5 line-through [overflow-wrap:anywhere] ${
                  cambio.despues === null ? 'bg-red-50 text-red-700' : 'bg-gray-100 text-gray-500'
                }`}
              >
                <span className="sr-only">{cambio.despues === null ? 'Se quitó: ' : 'Antes: '}</span>
                {cambio.antes}
              </span>
            )}
            {cambio.antes !== null && cambio.despues !== null && (
              <ArrowRight size={14} className="shrink-0 text-gray-400" aria-hidden="true" />
            )}
            {cambio.despues !== null && (
              <span className="whitespace-pre-wrap rounded-md bg-green-50 px-1.5 py-0.5 font-semibold text-green-800 [overflow-wrap:anywhere]">
                <span className="sr-only">Ahora: </span>
                {cambio.despues}
              </span>
            )}
            {cambio.antes === null && cambio.despues === null && <span className="text-gray-400">(sin valor)</span>}
          </div>
        </li>
      ))}
    </ul>
  );
}

interface CajaCambiosProps {
  titulo: string;
  texto: string;
  cambios: CambioCampo[];
  /** Si se puede ocultar (los cambios vistos en vivo); la de re-firma no se oculta */
  onCerrar?: () => void;
}

/** Recuadro destacado con lo que cambió: re-firma de producción o cambio en vivo */
const CajaCambios = ({ titulo, texto, cambios, onCerrar }: CajaCambiosProps) => {
  const idTitulo = useId();
  return (
    <section aria-labelledby={idTitulo} className="rounded-2xl border-2 border-amber-300 bg-amber-50 p-4 anim-pop sm:p-5">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
          <RotateCw size={20} aria-hidden="true" />
        </div>
        <div className="min-w-0 flex-1">
          <h3 id={idTitulo} className="font-bold text-amber-900">
            {titulo}
          </h3>
          <p className="mt-0.5 text-sm text-amber-800">{texto}</p>
        </div>
        {onCerrar && (
          <button
            type="button"
            onClick={onCerrar}
            aria-label="Ocultar cambios"
            className="-mr-1.5 -mt-1.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-amber-800 transition-colors hover:bg-amber-100"
          >
            <X size={18} aria-hidden="true" />
          </button>
        )}
      </div>
      <div className="mt-3 rounded-xl bg-white p-3 ring-1 ring-inset ring-amber-200 sm:p-4">
        <CambiosLista cambios={cambios} />
      </div>
    </section>
  );
};

export default CajaCambios;
