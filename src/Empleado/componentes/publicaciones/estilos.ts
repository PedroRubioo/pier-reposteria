// Clases compartidas de la página de publicaciones. Los colores pier-* se
// usan solo como marca (botón principal, enfoque); los estados (errores,
// avisos, ocultos) llevan colores fijos de Tailwind.

export const BOTON_PRIMARIO =
  'inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-pier-verde px-5 py-2.5 text-sm font-semibold text-white ' +
  'shadow-sm transition-colors hover:bg-pier-verde-oscuro disabled:cursor-not-allowed disabled:opacity-60 presionable';

export const BOTON_SECUNDARIO =
  'inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold ' +
  'text-gray-700 transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60 presionable';

export const BOTON_PELIGRO =
  'inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white ' +
  'shadow-sm transition-colors hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60 presionable';

/** Botón chico de las tarjetas de la lista (Comentarios, Editar, Eliminar) */
export const BOTON_ACCION =
  'inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-semibold ' +
  'text-gray-700 transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60 presionable';

export const BOTON_ACCION_PELIGRO =
  'inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-2 text-xs font-semibold ' +
  'text-red-600 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60 presionable';

const BASE_ENTRADA =
  'block w-full rounded-xl border bg-white px-3.5 py-3 text-base text-gray-800 placeholder:text-gray-400 shadow-sm ' +
  'transition-colors focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:bg-gray-50 disabled:text-gray-500 sm:text-sm';

/**
 * Campo de texto (textarea); en rojo si se pasa del límite. text-base en
 * teléfono: con letra menor a 16 px iOS acerca la pantalla al escribir.
 */
export const claseEntrada = (error = false): string =>
  `${BASE_ENTRADA} ${
    error
      ? 'border-red-300 focus:border-red-400 focus:ring-red-100'
      : 'border-gray-200 focus:border-pier-verde focus:ring-pier-verde/20'
  }`;
