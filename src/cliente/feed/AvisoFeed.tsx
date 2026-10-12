import { createPortal } from 'react-dom';
import { AlertCircle, Check } from 'lucide-react';
import type { Aviso } from './estado';

// Aviso flotante del feed (agregado al carrito, comentario eliminado,
// errores). La región aria-live existe siempre para que el lector de
// pantalla anuncie cada aviso nuevo. Se monta en <body>: la transición de
// página aplica transform y desacomodaría el position: fixed.
export default function AvisoFeed({ aviso }: { aviso: Aviso | null }) {
  return createPortal(
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-4 bottom-6 z-50 flex justify-center sm:inset-x-auto sm:right-6 sm:justify-end"
    >
      {aviso && (
        <div
          key={aviso.id}
          className={`anim-aparicion pointer-events-auto flex max-w-sm items-center gap-3 rounded-xl border px-5 py-3 shadow-lg ${
            aviso.tipo === 'exito' ? 'border-green-200 bg-green-50 text-green-800' : 'border-red-200 bg-red-50 text-red-800'
          }`}
        >
          {aviso.tipo === 'exito' ? (
            <Check size={18} className="shrink-0 text-green-600" aria-hidden="true" />
          ) : (
            <AlertCircle size={18} className="shrink-0 text-red-600" aria-hidden="true" />
          )}
          <p className="text-sm font-medium">{aviso.texto}</p>
        </div>
      )}
    </div>,
    document.body,
  );
}
