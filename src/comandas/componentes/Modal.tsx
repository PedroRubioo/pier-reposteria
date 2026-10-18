import { useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import type { ReactNode, RefObject } from 'react';
import type { LucideIcon } from 'lucide-react';
import { X } from 'lucide-react';
import { useDialogo } from './useDialogo';

interface ModalProps {
  titulo: string;
  /** Ícono junto al título, en gris (sin cuadrito de color: contrato §1) */
  icono: LucideIcon;
  /** Texto que explica la acción (lo lee el lector de pantalla al abrir) */
  descripcion?: ReactNode;
  /** Campos del formulario, avisos, errores */
  children?: ReactNode;
  /** Botones de abajo */
  pie: ReactNode;
  onCerrar: () => void;
  /** Mientras procesa no se cierra ni con Escape, ni con clic fuera, ni con la X */
  bloqueado?: boolean;
  /** Elemento que recibe el foco al abrir (si no, el primero enfocable) */
  enfoqueInicial?: RefObject<HTMLElement | null>;
}

// En teléfono sale desde abajo (más fácil de alcanzar con el pulgar); en
// tableta y escritorio, centrado. Se monta en <body> para que ningún
// contenedor con transformación o recorte lo desacomode. Si el contenido es
// largo, solo el cuerpo se desplaza: los botones quedan siempre a la vista.
// Estilo del Dialogo del panel (contrato §1): rounded-2xl shadow-xl sobre un
// velo plano bg-stone-900/40, sin blur ni animación de entrada.
const Modal = ({
  titulo,
  icono: Icono,
  descripcion,
  children,
  pie,
  onCerrar,
  bloqueado = false,
  enfoqueInicial,
}: ModalProps) => {
  const idTitulo = useId();
  const idDescripcion = useId();
  const dialogo = useRef<HTMLDivElement>(null);
  // Solo cierra si el clic empezó Y terminó en el fondo: arrastrar para
  // seleccionar texto del motivo y soltar afuera no debe cerrarlo
  const pulsoEnFondo = useRef(false);

  useDialogo(dialogo, { onCerrar, bloqueado, enfoqueInicial });

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-stone-900/40 sm:items-center sm:p-4"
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
        className="flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-2xl bg-white shadow-xl focus:outline-none sm:max-w-md sm:rounded-2xl"
      >
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-5 sm:p-6">
          <div className="flex items-start gap-3">
            <Icono size={20} className="mt-3 shrink-0 text-stone-500" aria-hidden="true" />
            <h2 id={idTitulo} className="min-w-0 flex-1 pt-2 text-lg font-semibold leading-snug text-stone-900">
              {titulo}
            </h2>
            <button
              type="button"
              onClick={onCerrar}
              disabled={bloqueado}
              aria-label="Cerrar"
              className="-mr-2 -mt-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-stone-400 transition-colors hover:bg-stone-100 hover:text-stone-700 disabled:opacity-40"
            >
              <X size={20} aria-hidden="true" />
            </button>
          </div>
          {descripcion && (
            <div id={idDescripcion} className="mt-4 space-y-2 text-sm leading-relaxed text-stone-600">
              {descripcion}
            </div>
          )}
          {children && <div className="mt-4">{children}</div>}
        </div>
        <div className="flex flex-col-reverse gap-2 border-t border-stone-100 px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4 sm:flex-row sm:justify-end sm:px-6 sm:pb-5">
          {pie}
        </div>
      </div>
    </div>,
    document.body,
  );
};

export default Modal;
