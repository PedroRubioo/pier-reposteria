import { useEffect, useRef, type RefObject } from 'react';

// Capa modal (Dialogo y el cajón del menú en teléfono): mientras está activa
// el foco queda atrapado adentro, Escape la cierra, la página de atrás no se
// desplaza y, al cerrarse, el foco vuelve a donde estaba. Con capas
// encimadas (un diálogo dentro de otro) solo la de arriba atiende el teclado.

const SELECTOR_ENFOCABLE = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

const pila: object[] = [];

/** Elementos enfocables y visibles dentro del contenedor, en orden del documento */
export const enfocablesDentro = (contenedor: HTMLElement): HTMLElement[] =>
  Array.from(contenedor.querySelectorAll<HTMLElement>(SELECTOR_ENFOCABLE))
    .filter((elemento) => elemento.getClientRects().length > 0);

interface OpcionesCapaModal {
  /** Escape cierra la capa (sin esta opción Escape no hace nada, p. ej. mientras guarda) */
  alEscape?: () => void;
  /** Qué enfocar al abrir; por defecto el primer enfocable del contenedor */
  enfoqueInicial?: () => HTMLElement | null;
}

export function useCapaModal(
  contenedor: RefObject<HTMLElement | null>,
  activa: boolean,
  opciones: OpcionesCapaModal = {},
): void {
  // Siempre la última versión de las opciones, sin reiniciar la capa en cada render
  const refOpciones = useRef(opciones);
  useEffect(() => {
    refOpciones.current = opciones;
  });

  useEffect(() => {
    if (!activa) return;
    const capa = {};
    pila.push(capa);
    const previo = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const desplazamientoPrevio = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const raiz = contenedor.current;
    if (raiz) {
      const inicial = refOpciones.current.enfoqueInicial?.() ?? enfocablesDentro(raiz)[0] ?? raiz;
      inicial.focus();
    }

    const alTeclear = (evento: KeyboardEvent) => {
      if (pila[pila.length - 1] !== capa) return;
      const actual = contenedor.current;
      if (!actual) return;

      if (evento.key === 'Escape') {
        const alEscape = refOpciones.current.alEscape;
        if (alEscape) {
          evento.preventDefault();
          alEscape();
        }
        return;
      }
      if (evento.key !== 'Tab') return;

      const lista = enfocablesDentro(actual);
      if (lista.length === 0) {
        evento.preventDefault();
        actual.focus();
        return;
      }
      const primero = lista[0];
      const ultimo = lista[lista.length - 1];
      const enfocado = document.activeElement;
      if (!(enfocado instanceof Node) || !actual.contains(enfocado)) {
        evento.preventDefault();
        primero.focus();
      } else if (evento.shiftKey && (enfocado === primero || enfocado === actual)) {
        evento.preventDefault();
        ultimo.focus();
      } else if (!evento.shiftKey && enfocado === ultimo) {
        evento.preventDefault();
        primero.focus();
      }
    };

    document.addEventListener('keydown', alTeclear);
    return () => {
      document.removeEventListener('keydown', alTeclear);
      const indice = pila.indexOf(capa);
      if (indice >= 0) pila.splice(indice, 1);
      document.body.style.overflow = desplazamientoPrevio;
      if (previo && previo.isConnected) previo.focus();
    };
  }, [activa, contenedor]);
}
