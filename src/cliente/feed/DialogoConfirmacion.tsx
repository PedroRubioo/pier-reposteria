import { useEffect, useId, useRef } from 'react';
import type { RefObject } from 'react';
import { createPortal } from 'react-dom';
import { Loader2, Trash2 } from 'lucide-react';

interface Props {
  titulo: string;
  descripcion: string;
  textoConfirmar: string;
  procesando: boolean;
  /** Error de la última vez que se intentó confirmar */
  error?: string | null;
  onConfirmar: () => void;
  onCancelar: () => void;
  /** A dónde regresar el foco si el botón que abrió el diálogo ya no existe */
  focoAlternativo?: RefObject<HTMLElement | null>;
}

const ENFOCABLES = 'button:not([disabled]), [href], textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

// Confirmación accesible (p. ej. eliminar un comentario propio): role
// "dialog" con aria-modal, el foco entra en "Cancelar", se queda dentro con
// Tab y regresa a donde estaba al cerrar. Escape y clic fuera cancelan,
// salvo mientras se procesa. En teléfono sale desde abajo. Se monta en
// <body> para que la transición de página (transform) no la desacomode.
export default function DialogoConfirmacion({
  titulo,
  descripcion,
  textoConfirmar,
  procesando,
  error = null,
  onConfirmar,
  onCancelar,
  focoAlternativo,
}: Props) {
  const idTitulo = useId();
  const idDescripcion = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const cancelarRef = useRef<HTMLButtonElement>(null);
  const pulsoEnFondo = useRef(false);
  const actual = useRef({ procesando, onCancelar, focoAlternativo });

  useEffect(() => {
    actual.current = { procesando, onCancelar, focoAlternativo };
  });

  useEffect(() => {
    const panel = panelRef.current;
    const previo = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    cancelarRef.current?.focus();

    const overflowPrevio = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const alTeclear = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (!actual.current.procesando) {
          e.preventDefault();
          actual.current.onCancelar();
        }
        return;
      }
      if (e.key !== 'Tab' || !panel) return;
      const enfocables = Array.from(panel.querySelectorAll<HTMLElement>(ENFOCABLES));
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
      // Si lo que abrió el diálogo desapareció (el comentario se eliminó),
      // el foco va al lugar alternativo en vez de perderse en <body>
      if (previo?.isConnected) previo.focus();
      else actual.current.focoAlternativo?.current?.focus();
    };
  }, []);

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 anim-velo sm:items-center sm:p-4"
      onMouseDown={(e) => {
        pulsoEnFondo.current = e.target === e.currentTarget;
      }}
      onClick={(e) => {
        if (pulsoEnFondo.current && e.target === e.currentTarget && !procesando) onCancelar();
        pulsoEnFondo.current = false;
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={idTitulo}
        aria-describedby={idDescripcion}
        tabIndex={-1}
        className="w-full rounded-t-2xl bg-white p-5 shadow-2xl outline-none anim-pop sm:max-w-sm sm:rounded-2xl"
      >
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-100 text-red-600">
            <Trash2 size={20} aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h2 id={idTitulo} className="text-lg font-bold leading-snug text-gray-900">
              {titulo}
            </h2>
            <p id={idDescripcion} className="mt-1 text-sm text-gray-600">
              {descripcion}
            </p>
          </div>
        </div>
        {error && (
          <p role="alert" className="mt-4 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        )}
        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            ref={cancelarRef}
            type="button"
            onClick={onCancelar}
            disabled={procesando}
            className="presionable rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={onConfirmar}
            disabled={procesando}
            className="presionable inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
          >
            {procesando && <Loader2 size={16} className="motion-safe:animate-spin" aria-hidden="true" />}
            {textoConfirmar}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
