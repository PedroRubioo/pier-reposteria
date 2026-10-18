import { useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import type { ReactNode } from 'react';
import { X } from 'lucide-react';
import { useDialogo } from './useDialogo';

interface ModalProps {
  titulo: string;
  /** Texto que explica la acción (lo lee el lector de pantalla al abrir) */
  descripcion?: ReactNode;
  /** Ancho en tableta y escritorio */
  ancho?: 'angosto' | 'amplio';
  children?: ReactNode;
  /** Parte fija de abajo: botones o un formulario corto */
  pie?: ReactNode;
  onCerrar: () => void;
  /** Mientras procesa no se cierra ni con Escape, ni con clic fuera, ni con la X */
  bloqueado?: boolean;
}

// Mismo aspecto que el Dialogo del panel (contrato §1): rounded-2xl,
// shadow-xl y velo plano bg-stone-900/40, sin blur ni animación. En teléfono
// sale desde abajo (más fácil de alcanzar con el pulgar); en tableta y
// escritorio, centrado. Se monta en <body> para que la transición de página
// (transform) no lo desacomode. Si el contenido es largo, solo el cuerpo se
// desplaza: el pie queda siempre a la vista.
const Modal = ({ titulo, descripcion, ancho = 'angosto', children, pie, onCerrar, bloqueado = false }: ModalProps) => {
  const idTitulo = useId();
  const idDescripcion = useId();
  const dialogo = useRef<HTMLDivElement>(null);
  // Solo cierra si el clic empezó Y terminó en el fondo: seleccionar texto
  // y soltar afuera no debe cerrarlo
  const pulsoEnFondo = useRef(false);

  useDialogo(dialogo, { onCerrar, bloqueado });

  return createPortal(
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-stone-900/40 sm:items-center sm:p-4"
      onPointerDown={(evento) => {
        pulsoEnFondo.current = evento.target === evento.currentTarget;
      }}
      onClick={(evento) => {
        const fuera = pulsoEnFondo.current && evento.target === evento.currentTarget;
        pulsoEnFondo.current = false;
        if (fuera && !bloqueado) onCerrar();
      }}
    >
      <div
        ref={dialogo}
        role="dialog"
        aria-modal="true"
        aria-labelledby={idTitulo}
        aria-describedby={descripcion ? idDescripcion : undefined}
        aria-busy={bloqueado}
        tabIndex={-1}
        className={`flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-2xl bg-white shadow-xl focus:outline-none sm:max-h-[calc(100dvh-2rem)] sm:rounded-2xl ${
          ancho === 'amplio' ? 'sm:max-w-2xl' : 'sm:max-w-lg'
        }`}
      >
        <div className="flex items-start justify-between gap-4 border-b border-stone-200 px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <h2 id={idTitulo} className="text-base font-semibold text-stone-900">
              {titulo}
            </h2>
            {descripcion && (
              <div id={idDescripcion} className="mt-1 text-sm text-stone-500">
                {descripcion}
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={onCerrar}
            disabled={bloqueado}
            aria-label="Cerrar"
            className="-mr-2 -mt-1 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-stone-500 transition-colors hover:bg-stone-100 hover:text-stone-900 disabled:opacity-50"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        {children && (
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5 text-sm text-stone-700 sm:px-6">{children}</div>
        )}
        {pie && (
          <div className="border-t border-stone-200 px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4 sm:px-6 sm:pb-4">{pie}</div>
        )}
      </div>
    </div>,
    document.body,
  );
};

export default Modal;
