// Clases compartidas de las pantallas de captura y opciones. Los colores
// pier-* se usan solo como marca (botón principal, enfoque); los estados
// (errores, avisos) llevan colores fijos de Tailwind.

const BASE_ENTRADA =
  'block w-full rounded-xl border bg-white py-2.5 text-base text-gray-800 placeholder:text-gray-400 shadow-sm ' +
  'transition-colors focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:bg-gray-50 disabled:text-gray-500 sm:text-sm';

/**
 * Clase de un input, select o textarea. `relleno` cambia el padding
 * horizontal cuando hay un adorno ($ a la izquierda, flecha a la derecha).
 * text-base en teléfono: con letra menor a 16 px iOS acerca la pantalla al escribir.
 */
export const claseEntrada = (error: boolean, relleno = 'px-3.5'): string =>
  `${BASE_ENTRADA} ${relleno} ${
    error
      ? 'border-red-300 focus:border-red-400 focus:ring-red-100'
      : 'border-gray-200 focus:border-pier-verde focus:ring-pier-verde/20'
  }`;

/** aria-describedby del control: su error si lo tiene, si no su ayuda */
export const describir = (id: string, error: string | undefined, conAyuda: boolean): string | undefined =>
  error ? `${id}-error` : conAyuda ? `${id}-ayuda` : undefined;

export const BOTON_PRIMARIO =
  'inline-flex items-center justify-center gap-2 rounded-xl bg-pier-verde px-5 py-2.5 text-sm font-semibold text-white ' +
  'shadow-sm transition-colors hover:bg-pier-verde-oscuro disabled:cursor-not-allowed disabled:opacity-60 presionable';

export const BOTON_SECUNDARIO =
  'inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold ' +
  'text-gray-700 transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60 presionable';

export const BOTON_PELIGRO =
  'inline-flex items-center justify-center gap-2 rounded-xl border border-red-200 bg-white px-4 py-2.5 text-sm font-semibold ' +
  'text-red-600 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60 presionable';

const BASE_ICONO =
  'inline-flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg border bg-white transition-colors ' +
  'disabled:cursor-not-allowed disabled:opacity-40 presionable';

/** Botón cuadrado de solo ícono (40 px: cómodo de tocar) */
export const BOTON_ICONO = `${BASE_ICONO} border-gray-200 text-gray-500 hover:bg-gray-50 hover:text-gray-800`;

export const BOTON_ICONO_PELIGRO = `${BASE_ICONO} border-gray-200 text-gray-500 hover:border-red-200 hover:bg-red-50 hover:text-red-600`;
