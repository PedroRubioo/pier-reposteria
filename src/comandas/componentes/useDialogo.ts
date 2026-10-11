import { useEffect, useRef } from 'react';
import type { RefObject } from 'react';

// Comportamiento común de los diálogos del módulo (modales y visor de
// imágenes): el foco entra al diálogo y no se escapa con Tab, Escape
// cierra (salvo mientras se procesa algo), la página de atrás no se
// desplaza y, al cerrar, el foco regresa al botón que lo abrió.

const ENFOCABLES = [
  'a[href]',
  'button:not([disabled])',
  'textarea:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

/** Enfocables visibles, en orden del documento */
const enfocablesDe = (nodo: HTMLElement): HTMLElement[] =>
  Array.from(nodo.querySelectorAll<HTMLElement>(ENFOCABLES)).filter((el) => el.getClientRects().length > 0);

interface OpcionesDialogo {
  onCerrar: () => void;
  /** true mientras se procesa: Escape no cierra */
  bloqueado?: boolean;
  /** Elemento que recibe el foco al abrir; si no, el primero enfocable */
  enfoqueInicial?: RefObject<HTMLElement | null>;
}

export function useDialogo(
  contenedor: RefObject<HTMLElement | null>,
  { onCerrar, bloqueado = false, enfoqueInicial }: OpcionesDialogo,
): void {
  const cerrarRef = useRef(onCerrar);
  const bloqueadoRef = useRef(bloqueado);

  useEffect(() => {
    cerrarRef.current = onCerrar;
    bloqueadoRef.current = bloqueado;
  }, [onCerrar, bloqueado]);

  useEffect(() => {
    const nodo = contenedor.current;
    const previo = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const inicial = enfoqueInicial?.current ?? (nodo ? enfocablesDe(nodo)[0] : null) ?? nodo;
    inicial?.focus({ preventScroll: true });

    const overflowPrevio = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const alTeclear = (evento: KeyboardEvent) => {
      if (evento.key === 'Escape') {
        if (!bloqueadoRef.current) {
          evento.preventDefault();
          cerrarRef.current();
        }
        return;
      }
      if (evento.key !== 'Tab' || !nodo) return;
      const enfocables = enfocablesDe(nodo);
      if (enfocables.length === 0) {
        evento.preventDefault();
        nodo.focus();
        return;
      }
      const primero = enfocables[0];
      const ultimo = enfocables[enfocables.length - 1];
      const activo = document.activeElement;
      const fuera = !nodo.contains(activo) || activo === nodo;
      if (evento.shiftKey && (activo === primero || fuera)) {
        evento.preventDefault();
        ultimo.focus();
      } else if (!evento.shiftKey && (activo === ultimo || fuera)) {
        evento.preventDefault();
        primero.focus();
      }
    };

    document.addEventListener('keydown', alTeclear);
    return () => {
      document.removeEventListener('keydown', alTeclear);
      document.body.style.overflow = overflowPrevio;
      previo?.focus({ preventScroll: true });
    };
  }, [contenedor, enfoqueInicial]);
}
