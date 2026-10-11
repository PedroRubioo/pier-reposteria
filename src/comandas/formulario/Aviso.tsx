import { createPortal } from 'react-dom';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import type { EstadoAviso, TipoAviso } from './useAviso';

const ESTILO: Record<TipoAviso, { caja: string; icono: typeof Info; colorIcono: string }> = {
  exito: { caja: 'border-green-200 bg-green-50 text-green-800', icono: CheckCircle2, colorIcono: 'text-green-600' },
  error: { caja: 'border-red-200 bg-red-50 text-red-800', icono: AlertCircle, colorIcono: 'text-red-600' },
  info: { caja: 'border-gray-200 bg-white text-gray-800', icono: Info, colorIcono: 'text-gray-500' },
};

interface AvisoProps {
  aviso: EstadoAviso | null;
  onCerrar: () => void;
}

// Aviso flotante. La región viva existe siempre (aunque esté vacía) para que
// los lectores de pantalla anuncien el mensaje en cuanto aparece. Se monta
// en <body> para quedar fijo abajo aunque la página tenga secciones animadas.
export default function Aviso({ aviso, onCerrar }: AvisoProps) {
  const estilo = aviso ? ESTILO[aviso.tipo] : null;
  const Icono = estilo?.icono ?? Info;

  return createPortal(
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-4 bottom-4 z-[60] flex justify-end sm:inset-x-auto sm:bottom-6 sm:right-6"
    >
      {aviso && estilo && (
        <div
          key={aviso.id}
          className={`pointer-events-auto flex w-full max-w-md items-start gap-3 rounded-xl border px-4 py-3 shadow-lg anim-pop ${estilo.caja}`}
        >
          <Icono size={18} className={`mt-0.5 flex-shrink-0 ${estilo.colorIcono}`} aria-hidden="true" />
          <p className="min-w-0 flex-1 text-sm font-medium">{aviso.mensaje}</p>
          {aviso.accion && (
            <button
              type="button"
              onClick={() => {
                aviso.accion?.alHacer();
                onCerrar();
              }}
              className="-my-1.5 min-h-[2.25rem] flex-shrink-0 rounded-lg px-2.5 text-sm font-bold underline-offset-2 hover:underline"
            >
              {aviso.accion.etiqueta}
            </button>
          )}
          <button
            type="button"
            onClick={onCerrar}
            aria-label="Cerrar aviso"
            className="-my-1.5 -mr-1.5 flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg opacity-60 transition-opacity hover:opacity-100"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>
      )}
    </div>,
    document.body,
  );
}
