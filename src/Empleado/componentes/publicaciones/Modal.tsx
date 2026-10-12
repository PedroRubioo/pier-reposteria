import { useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { X } from 'lucide-react';
import { useDialogo } from './useDialogo';

type TonoModal = 'normal' | 'peligro' | 'aviso';

const TONO_ICONO: Record<TonoModal, string> = {
  normal: 'bg-pier-verde/10 text-pier-verde-oscuro',
  peligro: 'bg-red-100 text-red-600',
  aviso: 'bg-amber-100 text-amber-700',
};

interface ModalProps {
  titulo: string;
  icono: LucideIcon;
  tono?: TonoModal;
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

// En teléfono sale desde abajo (más fácil de alcanzar con el pulgar); en
// tableta y escritorio, centrado. Se monta en <body> para que la
// transición de página (transform) no lo desacomode. Si el contenido es
// largo, solo el cuerpo se desplaza: el pie queda siempre a la vista.
const Modal = ({
  titulo,
  icono: Icono,
  tono = 'normal',
  descripcion,
  ancho = 'angosto',
  children,
  pie,
  onCerrar,
  bloqueado = false,
}: ModalProps) => {
  const idTitulo = useId();
  const idDescripcion = useId();
  const dialogo = useRef<HTMLDivElement>(null);
  // Solo cierra si el clic empezó Y terminó en el fondo: seleccionar texto
  // y soltar afuera no debe cerrarlo
  const pulsoEnFondo = useRef(false);

  useDialogo(dialogo, { onCerrar, bloqueado });

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 anim-velo sm:items-center sm:p-4"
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
        className={`anim-pop flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl focus:outline-none sm:rounded-2xl ${
          ancho === 'amplio' ? 'sm:max-w-2xl' : 'sm:max-w-md'
        }`}
      >
        <div className="flex items-start gap-3 border-b border-gray-100 px-5 py-4">
          <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${TONO_ICONO[tono]}`}>
            <Icono size={20} aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1 pt-0.5">
            <h2 id={idTitulo} className="text-lg font-bold leading-snug text-gray-800">
              {titulo}
            </h2>
            {descripcion && (
              <div id={idDescripcion} className="mt-1 text-sm leading-relaxed text-gray-500">
                {descripcion}
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={onCerrar}
            disabled={bloqueado}
            aria-label="Cerrar"
            className="-mr-2 -mt-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-700 disabled:opacity-40"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>
        {children && <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-4">{children}</div>}
        {pie && (
          <div className="border-t border-gray-100 px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4 sm:pb-4">{pie}</div>
        )}
      </div>
    </div>,
    document.body,
  );
};

export default Modal;
