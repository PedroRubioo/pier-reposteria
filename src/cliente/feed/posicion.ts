// Posición del feed al salir y al volver. Se guarda qué tarjeta estaba
// arriba de la pantalla y a qué distancia del borde (no solo el scroll):
// así la vuelta cae en el mismo lugar aunque lo de arriba cambie de alto,
// p. ej. si aparece o se va la tarjeta del pedido en curso.

/** Alto del encabezado fijo del área cliente (h-20) */
const ALTO_ENCABEZADO = 80;
/** Con menos scroll que esto se estaba "al inicio": se vuelve al mismo scroll */
const UMBRAL_ANCLA = 200;

export interface PosicionFeed {
  /** data-ancla de la tarjeta que estaba arriba de la pantalla */
  ancla: string | null;
  /** Px entre el borde superior de la ventana y esa tarjeta */
  desplazamiento: number;
  scroll_y: number;
}

/**
 * Distancia al inicio del documento sin contar transformaciones: mientras
 * entra la página, la transición la desplaza unos px y getBoundingClientRect
 * daría una posición que no es la final.
 */
function topDocumento(elemento: HTMLElement): number {
  let top = 0;
  let actual: HTMLElement | null = elemento;
  while (actual) {
    top += actual.offsetTop;
    actual = actual.offsetParent instanceof HTMLElement ? actual.offsetParent : null;
  }
  return top;
}

const tarjetasDe = (contenedor: HTMLElement): HTMLElement[] =>
  Array.from(contenedor.querySelectorAll<HTMLElement>('[data-ancla]'));

export function medirPosicion(contenedor: HTMLElement | null): PosicionFeed {
  const scrollY = window.scrollY;
  const soloScroll: PosicionFeed = { ancla: null, desplazamiento: 0, scroll_y: scrollY };
  if (!contenedor || scrollY < UMBRAL_ANCLA) return soloScroll;

  // La primera tarjeta que todavía asoma por debajo del encabezado
  const linea = scrollY + ALTO_ENCABEZADO;
  for (const tarjeta of tarjetasDe(contenedor)) {
    const top = topDocumento(tarjeta);
    if (top + tarjeta.offsetHeight > linea) {
      return { ancla: tarjeta.dataset.ancla ?? null, desplazamiento: top - scrollY, scroll_y: scrollY };
    }
  }
  return soloScroll;
}

/** Lleva la ventana a la posición guardada (de golpe, sin desplazamiento suave) */
export function aplicarPosicion(posicion: PosicionFeed, contenedor: HTMLElement | null): void {
  let destino = posicion.scroll_y;
  if (posicion.ancla && contenedor) {
    const tarjeta = tarjetasDe(contenedor).find((t) => t.dataset.ancla === posicion.ancla);
    if (tarjeta) destino = topDocumento(tarjeta) - posicion.desplazamiento;
  }
  destino = Math.max(0, Math.round(destino));
  if (Math.abs(window.scrollY - destino) > 1) window.scrollTo({ top: destino, behavior: 'instant' });
}
