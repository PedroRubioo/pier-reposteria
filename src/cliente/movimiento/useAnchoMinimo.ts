import { useCallback, useSyncExternalStore } from 'react';

// true si la ventana mide al menos `px` de ancho. Lee matchMedia de forma
// síncrona en el primer render (sin parpadeo de una versión a la otra) y se
// actualiza al girar el teléfono o cambiar el tamaño de la ventana.

const listas = new Map<string, MediaQueryList>();

const listaDe = (consulta: string): MediaQueryList | null => {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return null;
  let lista = listas.get(consulta);
  if (!lista) {
    lista = window.matchMedia(consulta);
    listas.set(consulta, lista);
  }
  return lista;
};

export function useAnchoMinimo(px: number): boolean {
  const consulta = `(min-width: ${px}px)`;

  const suscribir = useCallback(
    (alCambiar: () => void) => {
      const lista = listaDe(consulta);
      if (!lista) return () => undefined;
      lista.addEventListener('change', alCambiar);
      return () => lista.removeEventListener('change', alCambiar);
    },
    [consulta],
  );

  const leer = useCallback(() => listaDe(consulta)?.matches ?? false, [consulta]);

  return useSyncExternalStore(suscribir, leer, () => false);
}
