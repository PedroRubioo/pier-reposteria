import { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import type { LucideIcon } from 'lucide-react';

// Confirmación del editor del sitio (descartar, salir sin publicar):
// role="alertdialog" con aria-modal, el foco entra en la opción segura, se
// queda dentro con Tab y regresa a donde estaba al cerrar. Escape y clic
// fuera cancelan. Se monta en <body> para que la transición de página
// (transform) no la desacomode.

interface PropsDialogoEditor {
  titulo: string;
  descripcion: string;
  icono: LucideIcon;
  textoConfirmar: string;
  textoCancelar?: string;
  /** Rojo: la acción borra algo */
  peligro?: boolean;
  alConfirmar: () => void;
  alCancelar: () => void;
}

const ENFOCABLES = 'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled])';

export default function DialogoEditor({
  titulo,
  descripcion,
  icono: Icono,
  textoConfirmar,
  textoCancelar = 'Cancelar',
  peligro = false,
  alConfirmar,
  alCancelar,
}: PropsDialogoEditor) {
  const idTitulo = useId();
  const idDescripcion = useId();
  const panel = useRef<HTMLDivElement>(null);
  const cancelar = useRef<HTMLButtonElement>(null);
  const alCancelarActual = useRef(alCancelar);

  useEffect(() => {
    alCancelarActual.current = alCancelar;
  });

  useEffect(() => {
    const previo = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    cancelar.current?.focus();
    const alTeclear = (evento: KeyboardEvent) => {
      if (evento.key === 'Escape') {
        evento.preventDefault();
        alCancelarActual.current();
        return;
      }
      if (evento.key !== 'Tab' || !panel.current) return;
      const enfocables = Array.from(panel.current.querySelectorAll<HTMLElement>(ENFOCABLES));
      if (enfocables.length === 0) return;
      const primero = enfocables[0];
      const ultimo = enfocables[enfocables.length - 1];
      const fuera = !panel.current.contains(document.activeElement);
      if (evento.shiftKey && (document.activeElement === primero || fuera)) {
        evento.preventDefault();
        ultimo.focus();
      } else if (!evento.shiftKey && (document.activeElement === ultimo || fuera)) {
        evento.preventDefault();
        primero.focus();
      }
    };
    document.addEventListener('keydown', alTeclear);
    return () => {
      document.removeEventListener('keydown', alTeclear);
      if (previo?.isConnected) previo.focus();
    };
  }, []);

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 anim-velo sm:items-center sm:p-4"
      onMouseDown={(evento) => {
        if (evento.target === evento.currentTarget) alCancelar();
      }}
    >
      <div
        ref={panel}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={idTitulo}
        aria-describedby={idDescripcion}
        className="w-full rounded-t-2xl bg-white p-5 shadow-2xl anim-pop sm:max-w-md sm:rounded-2xl"
      >
        <div className="flex items-start gap-3">
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
              peligro ? 'bg-red-100 text-red-600' : 'bg-amber-100 text-amber-700'
            }`}
          >
            <Icono size={20} aria-hidden="true" />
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
        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            ref={cancelar}
            type="button"
            onClick={alCancelar}
            className="presionable rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50"
          >
            {textoCancelar}
          </button>
          <button
            type="button"
            onClick={alConfirmar}
            className={`presionable rounded-xl px-4 py-2.5 text-sm font-semibold text-white ${
              peligro ? 'bg-red-600 hover:bg-red-700' : 'bg-[#2d1b4e] hover:bg-[#3a2260]'
            }`}
          >
            {textoConfirmar}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
