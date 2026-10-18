// Clases compartidas de las pantallas de captura y opciones (contrato §1):
// el acento del panel marca el botón principal y el enfoque; los estados
// (errores, avisos) llevan colores fijos y los neutros son stone.

const BASE_ENTRADA =
  'block w-full rounded-xl border bg-white py-2.5 text-base text-stone-800 placeholder:text-stone-400 ' +
  'transition-colors focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:bg-stone-50 disabled:text-stone-500 sm:text-sm';

/**
 * Clase de un input, select o textarea. `relleno` cambia el padding
 * horizontal cuando hay un adorno ($ a la izquierda, flecha a la derecha).
 * text-base en teléfono: con letra menor a 16 px iOS acerca la pantalla al escribir.
 */
export const claseEntrada = (error: boolean, relleno = 'px-3.5'): string =>
  `${BASE_ENTRADA} ${relleno} ${
    error
      ? 'border-red-300 focus:border-red-400 focus:ring-red-100'
      : 'border-stone-200 focus:border-acento focus:ring-acento/20'
  }`;

/** aria-describedby del control: su error si lo tiene, si no su ayuda */
export const describir = (id: string, error: string | undefined, conAyuda: boolean): string | undefined =>
  error ? `${id}-error` : conAyuda ? `${id}-ayuda` : undefined;

export const BOTON_PRIMARIO =
  'inline-flex items-center justify-center gap-2 rounded-lg bg-acento px-5 py-2.5 text-sm font-medium text-white ' +
  'transition-colors hover:bg-acento/90 disabled:cursor-not-allowed disabled:opacity-60 presionable';

export const BOTON_SECUNDARIO =
  'inline-flex items-center justify-center gap-2 rounded-lg border border-stone-300 bg-white px-4 py-2.5 text-sm font-medium ' +
  'text-stone-700 transition-colors hover:bg-stone-50 hover:text-stone-900 disabled:cursor-not-allowed disabled:opacity-60 presionable';

export const BOTON_PELIGRO =
  'inline-flex items-center justify-center gap-2 rounded-lg border border-red-200 bg-white px-4 py-2.5 text-sm font-medium ' +
  'text-red-700 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60 presionable';

const BASE_ICONO =
  'inline-flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg border bg-white transition-colors ' +
  'disabled:cursor-not-allowed disabled:opacity-40 presionable';

/** Botón cuadrado de solo ícono (40 px: cómodo de tocar) */
export const BOTON_ICONO = `${BASE_ICONO} border-stone-200 text-stone-500 hover:bg-stone-50 hover:text-stone-800`;

export const BOTON_ICONO_PELIGRO = `${BASE_ICONO} border-stone-200 text-stone-500 hover:border-red-200 hover:bg-red-50 hover:text-red-600`;
