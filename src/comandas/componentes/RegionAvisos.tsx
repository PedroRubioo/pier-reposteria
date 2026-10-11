import { createPortal } from 'react-dom';
import { CircleAlert, CircleCheck, Info, X } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { Aviso, TipoAviso } from './useAvisos';

const ESTILO: Record<TipoAviso, { caja: string; icono: LucideIcon; color: string }> = {
  exito: { caja: 'border-green-200 bg-green-50 text-green-800', icono: CircleCheck, color: 'text-green-600' },
  error: { caja: 'border-red-200 bg-red-50 text-red-800', icono: CircleAlert, color: 'text-red-600' },
  info: { caja: 'border-amber-200 bg-amber-50 text-amber-900', icono: Info, color: 'text-amber-600' },
};

interface RegionAvisosProps {
  aviso: Aviso | null;
  onCerrar: () => void;
  /** Sube los avisos para no tapar la barra fija del botón Enterado */
  elevado?: boolean;
}

// La región viva existe siempre (aunque esté vacía) para que el lector de
// pantalla anuncie el aviso en cuanto aparece el texto.
const RegionAvisos = ({ aviso, onCerrar, elevado = false }: RegionAvisosProps) => {
  const estilo = aviso ? ESTILO[aviso.tipo] : null;
  const Icono = estilo?.icono;

  return createPortal(
    <div
      role="status"
      aria-live="polite"
      className={`pointer-events-none fixed inset-x-4 z-[70] sm:inset-x-auto sm:right-6 sm:w-96 ${
        elevado ? 'bottom-40 sm:bottom-28' : 'bottom-4 sm:bottom-6'
      }`}
    >
      {aviso && estilo && Icono && (
        <div
          key={aviso.id}
          className={`pointer-events-auto flex items-start gap-3 rounded-xl border px-4 py-3 shadow-lg anim-pop ${estilo.caja}`}
        >
          <Icono size={19} className={`mt-0.5 shrink-0 ${estilo.color}`} aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold">{aviso.mensaje}</p>
            {aviso.detalles.length > 0 && (
              <ul className="mt-1 list-disc space-y-0.5 pl-4 text-xs">
                {aviso.detalles.map((detalle, i) => (
                  <li key={i}>{detalle}</li>
                ))}
              </ul>
            )}
          </div>
          <button
            type="button"
            onClick={onCerrar}
            aria-label="Cerrar aviso"
            className="-mr-2 -my-1.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg transition-colors hover:bg-black/5"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>
      )}
    </div>,
    document.body,
  );
};

export default RegionAvisos;
