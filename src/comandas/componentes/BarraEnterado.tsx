import { CircleCheck } from 'lucide-react';
import type { AreaProduccion } from '../tipos';
import { ESTILO_AREA, ETIQUETA_AREA } from '../utilidades';

interface BarraEnteradoProps {
  area: AreaProduccion;
  version: number;
  /** Su área ya había confirmado una versión anterior */
  refirma: boolean;
  /** Mientras se registra (y se recarga la comanda) no se puede volver a tocar */
  deshabilitado?: boolean;
  onEnterado: () => void;
}

// Va al final del detalle con posición "sticky": mientras se lee la
// comanda queda pegada abajo de la pantalla y al terminar de leer se
// asienta en su lugar. Botón grande para tableta o teléfono de cocina; en
// teléfono el texto se reduce a una línea para no tapar la comanda.
const BarraEnterado = ({ area, version, refirma, deshabilitado = false, onEnterado }: BarraEnteradoProps) => (
  <div className="sticky bottom-3 z-30">
    <div className="flex flex-col gap-2.5 rounded-xl border border-stone-200 bg-white p-2.5 shadow-lg sm:flex-row sm:items-center sm:gap-3 sm:p-4">
      <div className="min-w-0 flex-1 px-1.5">
        <p className="text-sm font-bold text-stone-800 sm:text-base">
          {refirma ? 'Cambió: revisa los cambios y vuelve a confirmar' : 'Al terminar de leerla, confirma'}
          <span className="font-semibold text-stone-500"> · versión {version}</span>
        </p>
        <p className="hidden text-sm text-stone-500 sm:block">Quedará registrado a tu nombre como {ETIQUETA_AREA[area]}</p>
      </div>
      <button
        type="button"
        onClick={onEnterado}
        disabled={deshabilitado}
        className={`inline-flex min-h-[56px] w-full items-center justify-center gap-2 rounded-xl px-8 text-lg font-bold transition-colors presionable disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto ${ESTILO_AREA[area].boton}`}
      >
        <CircleCheck size={24} aria-hidden="true" /> Enterado
      </button>
    </div>
  </div>
);

export default BarraEnterado;
