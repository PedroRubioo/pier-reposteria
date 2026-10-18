import { useEffect, useId, useRef } from 'react';
import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

type AnchoModal = 'sm' | 'md' | 'lg';
type TonoModal = 'normal' | 'peligro' | 'aviso' | 'exito';

interface ModalProps {
  titulo: string;
  descripcion?: ReactNode;
  icono?: ReactNode;
  tono?: TonoModal;
  ancho?: AnchoModal;
  /** Mientras procesa: no se cierra con Escape, con clic fuera ni con la X */
  bloqueado?: boolean;
  onCerrar: () => void;
  /** Botones de abajo (en teléfono se apilan, el primero queda abajo) */
  pie?: ReactNode;
  children?: ReactNode;
}

const ANCHO: Record<AnchoModal, string> = {
  sm: 'sm:max-w-md',
  md: 'sm:max-w-lg',
  lg: 'sm:max-w-2xl',
};

// Solo el color del ícono, sin cuadrito de fondo (contrato §1)
const TONO_ICONO: Record<TonoModal, string> = {
  normal: 'text-stone-500',
  peligro: 'text-red-700',
  aviso: 'text-amber-700',
  exito: 'text-oliva-700',
};

const ENFOCABLES =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), ' +
  'textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

// Ventana modal accesible: role="dialog" con aria-modal, el foco entra al
// abrir, se queda dentro con Tab y regresa a donde estaba al cerrar. Se
// cierra con Escape o con clic fuera, salvo mientras está procesando. En
// teléfono sale desde abajo y ocupa todo el ancho. Se monta en <body>: ningún
// contenedor con transform de la página la desacomoda. Estilo del Dialogo del
// panel (contrato §1): rounded-2xl shadow-xl, velo bg-stone-900/40 sin blur ni
// animación.
export default function Modal({
  titulo,
  descripcion,
  icono,
  tono = 'normal',
  ancho = 'md',
  bloqueado = false,
  onCerrar,
  pie,
  children,
}: ModalProps) {
  const idTitulo = useId();
  const idDescripcion = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const pulsoEnFondo = useRef(false);
  const actual = useRef({ bloqueado, onCerrar });

  useEffect(() => {
    actual.current = { bloqueado, onCerrar };
  });

  useEffect(() => {
    const panel = panelRef.current;
    const previo = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    (panel?.querySelector<HTMLElement>('[data-autofocus]') ?? panel)?.focus();

    const overflowPrevio = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const alTeclear = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (!actual.current.bloqueado) {
          e.preventDefault();
          actual.current.onCerrar();
        }
        return;
      }
      if (e.key !== 'Tab' || !panel) return;
      const enfocables = Array.from(panel.querySelectorAll<HTMLElement>(ENFOCABLES)).filter(
        (el) => el.getClientRects().length > 0,
      );
      if (enfocables.length === 0) {
        e.preventDefault();
        panel.focus();
        return;
      }
      const primero = enfocables[0];
      const ultimo = enfocables[enfocables.length - 1];
      const activo = document.activeElement;
      const fuera = !panel.contains(activo) || activo === panel;
      if (e.shiftKey && (activo === primero || fuera)) {
        e.preventDefault();
        ultimo.focus();
      } else if (!e.shiftKey && (activo === ultimo || fuera)) {
        e.preventDefault();
        primero.focus();
      }
    };

    document.addEventListener('keydown', alTeclear);
    return () => {
      document.removeEventListener('keydown', alTeclear);
      document.body.style.overflow = overflowPrevio;
      previo?.focus();
    };
  }, []);

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-stone-900/40 sm:items-center sm:p-4"
      onMouseDown={(e) => {
        pulsoEnFondo.current = e.target === e.currentTarget;
      }}
      onClick={(e) => {
        if (pulsoEnFondo.current && e.target === e.currentTarget && !bloqueado) onCerrar();
        pulsoEnFondo.current = false;
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={idTitulo}
        aria-describedby={descripcion ? idDescripcion : undefined}
        tabIndex={-1}
        className={`flex max-h-[92dvh] w-full flex-col rounded-t-2xl bg-white shadow-xl outline-none sm:rounded-2xl ${ANCHO[ancho]}`}
      >
        <div className="flex items-start gap-3 border-b border-stone-200 px-5 py-4">
          {icono && <span className={`mt-1 flex-shrink-0 ${TONO_ICONO[tono]}`}>{icono}</span>}
          <div className="min-w-0 flex-1">
            <h2 id={idTitulo} className={`text-lg font-semibold leading-snug ${tono === 'peligro' ? 'text-red-700' : 'text-stone-900'}`}>
              {titulo}
            </h2>
            {descripcion && (
              <div id={idDescripcion} className="mt-0.5 text-sm text-stone-500">
                {descripcion}
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={onCerrar}
            disabled={bloqueado}
            aria-label="Cerrar"
            className="-mr-1.5 -mt-1 flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg text-stone-400 transition-colors hover:bg-stone-100 hover:text-stone-700 disabled:opacity-40"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>
        {children && <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>}
        {pie && (
          <div className="flex flex-col-reverse gap-2 border-t border-stone-100 px-5 py-4 sm:flex-row sm:justify-end">{pie}</div>
        )}
      </div>
    </div>,
    document.body,
  );
}
