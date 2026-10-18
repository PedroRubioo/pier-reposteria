import { RefreshCw, WifiOff } from 'lucide-react';
import { haceCuanto } from '../utilidades';
import { useAhora } from './useAhora';

interface EstadoActualizacionProps {
  /** ISO de la última carga correcta */
  actualizado: string | null;
  /** Mensaje si la última recarga automática falló */
  error: string | null;
  recargando: boolean;
  onRecargar: () => void;
}

/** "Actualizado hace X" + botón para recargar + aviso si la última recarga falló */
const EstadoActualizacion = ({ actualizado, error, recargando, onRecargar }: EstadoActualizacionProps) => {
  const ahora = useAhora();
  if (!actualizado) return null;

  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 text-xs">
      <span className="inline-flex items-center gap-1.5 text-stone-500">
        <span className={`h-2 w-2 rounded-full ${error ? 'bg-amber-500' : 'bg-oliva-600'}`} aria-hidden="true" />
        Actualizado {haceCuanto(actualizado, ahora)}
      </span>
      <button
        type="button"
        onClick={onRecargar}
        disabled={recargando}
        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-2.5 font-semibold text-stone-600 transition-colors hover:bg-white hover:text-stone-800 presionable disabled:opacity-60"
      >
        <RefreshCw size={14} className={recargando ? 'animate-spin' : ''} aria-hidden="true" />
        {recargando ? 'Actualizando…' : 'Actualizar'}
      </button>
      {error && (
        <p className="flex w-full items-start gap-1.5 rounded-lg bg-amber-50 px-2.5 py-1.5 text-amber-900 ring-1 ring-inset ring-amber-200 sm:w-auto">
          <WifiOff size={13} className="mt-0.5 shrink-0" aria-hidden="true" />
          <span>
            <span className="font-semibold">No se pudo actualizar.</span> {error} Lo que ves puede no estar al día.
          </span>
        </p>
      )}
    </div>
  );
};

export default EstadoActualizacion;
