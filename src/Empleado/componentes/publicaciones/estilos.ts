// Clases compartidas de la página de publicaciones, con el sistema de diseño
// de los paneles (Diseno_Panel_Direccion.md §1): las mismas medidas que el
// Boton de components/admin y, como color de acción, el acento del panel que
// la muestra (empleado, gerencia o dirección). Los estados (errores, avisos,
// ocultos) llevan sus colores fijos.

const BASE_BOTON =
  'inline-flex h-9 items-center justify-center gap-2 whitespace-nowrap rounded-lg px-4 text-sm font-medium transition-colors ' +
  'disabled:cursor-not-allowed disabled:opacity-50';

export const BOTON_PRIMARIO = `${BASE_BOTON} bg-acento text-white hover:bg-acento/90`;

export const BOTON_SECUNDARIO = `${BASE_BOTON} border border-stone-300 bg-white text-stone-700 hover:bg-stone-50 hover:text-stone-900`;

export const BOTON_PELIGRO = `${BASE_BOTON} bg-red-700 text-white hover:bg-red-800`;

const BASE_ACCION =
  'inline-flex h-8 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border bg-white px-3 text-sm font-medium ' +
  'transition-colors disabled:cursor-not-allowed disabled:opacity-50';

/** Botón chico de las tarjetas de la lista (Comentarios, Editar, Eliminar) */
export const BOTON_ACCION = `${BASE_ACCION} border-stone-300 text-stone-700 hover:bg-stone-50 hover:text-stone-900`;

export const BOTON_ACCION_PELIGRO = `${BASE_ACCION} border-red-200 text-red-700 hover:bg-red-50`;

const BASE_ENTRADA =
  'block w-full rounded-lg border bg-white px-3 py-2.5 text-base text-stone-900 placeholder:text-stone-400 ' +
  'transition-colors focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:bg-stone-50 disabled:text-stone-500 sm:text-sm';

/**
 * Campo de texto (textarea); en rojo si se pasa del límite. text-base en
 * teléfono: con letra menor a 16 px iOS acerca la pantalla al escribir.
 */
export const claseEntrada = (error = false): string =>
  `${BASE_ENTRADA} ${
    error
      ? 'border-red-300 focus:border-red-400 focus:ring-red-100'
      : 'border-stone-300 focus:border-acento focus:ring-acento/15'
  }`;
