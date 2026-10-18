import { useId, useRef, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { enfocablesDentro, useCapaModal } from './useCapaModal';

export type TamanoDialogo = 'sm' | 'md' | 'lg' | 'xl';

const ANCHOS: Record<TamanoDialogo, string> = {
  sm: 'max-w-sm',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
};

interface DialogoProps {
  abierto: boolean;
  /** Escape, la X y tocar el velo llaman aquí */
  alCerrar: () => void;
  titulo: string;
  /** Línea gris bajo el título */
  descripcion?: ReactNode;
  children?: ReactNode;
  /** Botones al pie, a la derecha (p. ej. Cancelar + Guardar). Para enviar un
   *  formulario del cuerpo usa <Boton type="submit" form="id-del-form"> */
  pie?: ReactNode;
  /** Ancho máximo: sm 384 px, md 512 px (por defecto), lg 672 px, xl 896 px */
  tamano?: TamanoDialogo;
  /** Mientras guarda: Escape, el velo y la X no lo cierran */
  bloqueado?: boolean;
}

const primerEnfocable = (ref: RefObject<HTMLElement | null>): HTMLElement | null =>
  ref.current ? (enfocablesDentro(ref.current)[0] ?? null) : null;

// Diálogo del panel (contrato §1): rounded-2xl shadow-xl sobre un velo plano
// bg-stone-900/40 (sin blur ni animación). Escape lo cierra, el foco queda
// atrapado adentro y regresa al botón que lo abrió. Al abrir enfoca el primer
// campo del cuerpo; si no hay, el primer botón del pie (p. ej. Cancelar).
const Dialogo = ({
  abierto,
  alCerrar,
  titulo,
  descripcion,
  children,
  pie,
  tamano = 'md',
  bloqueado = false,
}: DialogoProps) => {
  const refPanel = useRef<HTMLDivElement>(null);
  const refCuerpo = useRef<HTMLDivElement>(null);
  const refPie = useRef<HTMLDivElement>(null);
  const idTitulo = useId();
  const idDescripcion = useId();

  useCapaModal(refPanel, abierto, {
    alEscape: bloqueado ? undefined : alCerrar,
    enfoqueInicial: () => primerEnfocable(refCuerpo) ?? primerEnfocable(refPie) ?? refPanel.current,
  });

  if (!abierto) return null;

  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-stone-900/40" aria-hidden="true" onClick={bloqueado ? undefined : alCerrar} />
      <div
        ref={refPanel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={idTitulo}
        aria-describedby={descripcion ? idDescripcion : undefined}
        tabIndex={-1}
        className={`relative flex max-h-[calc(100dvh-2rem)] w-full ${ANCHOS[tamano]} flex-col overflow-hidden rounded-2xl bg-white shadow-xl outline-none`}
      >
        <div className="flex items-start justify-between gap-4 border-b border-stone-200 px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <h2 id={idTitulo} className="text-base font-semibold text-stone-900">{titulo}</h2>
            {descripcion && <p id={idDescripcion} className="mt-1 text-sm text-stone-500">{descripcion}</p>}
          </div>
          <button
            type="button"
            onClick={alCerrar}
            disabled={bloqueado}
            aria-label="Cerrar"
            className="-mr-2 -mt-1 inline-flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg text-stone-500 transition-colors hover:bg-stone-100 hover:text-stone-900 disabled:opacity-50"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <div ref={refCuerpo} className="flex-1 overflow-y-auto px-5 py-5 text-sm text-stone-700 sm:px-6">
          {children}
        </div>
        {pie && (
          <div
            ref={refPie}
            className="flex flex-col-reverse gap-2 border-t border-stone-200 px-5 py-4 sm:flex-row sm:justify-end sm:px-6"
          >
            {pie}
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
};

export default Dialogo;
