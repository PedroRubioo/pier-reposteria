// Clases de Tailwind del área cliente (Diseno_Panel_Cliente.md §1.2 y §2.3).
// Solo constantes: nada se ejecuta. index.css no cambia porque lo usan los
// otros roles; lo propio del cliente vive aquí.
//
// No se combina PRESIONABLE con otras utilidades transition-*: Tailwind arma
// una sola propiedad transition y la última clase gana.

/** Botones y controles: colores suaves y compresión al presionar. Compone con translate-* (Tailwind 3 arma un solo transform) */
export const PRESIONABLE =
  'transition-[color,background-color,border-color,box-shadow,opacity,transform] duration-150 ease-out motion-safe:active:scale-[0.97]';
/** Tarjetas que son enlace: se elevan solo con puntero real */
export const ELEVABLE =
  'transition-[transform,box-shadow] duration-200 ease-out [@media(hover:hover)]:hover:shadow-md motion-safe:[@media(hover:hover)]:hover:-translate-y-0.5';
/** Foto dentro de una tarjeta elevable (el padre lleva `group`) */
export const FOTO_ZOOM =
  'transition-transform duration-500 ease-out motion-safe:[@media(hover:hover)]:group-hover:scale-[1.04]';
export const TARJETA = 'rounded-2xl bg-white shadow-sm ring-1 ring-black/5';

// ── Piezas de base de §1.2, para lo que no es un <button> de BotonMovimiento
//    (enlaces con forma de botón, campos y títulos) ──

const BASE_BOTON =
  'inline-flex h-11 items-center justify-center gap-2 rounded-xl text-[15px] font-semibold disabled:cursor-not-allowed disabled:opacity-60';

/** Botón (o enlace) primario, h-11 */
export const BOTON_PRIMARIO = `${BASE_BOTON} bg-pier-verde px-5 text-white hover:bg-pier-verde-oscuro ${PRESIONABLE}`;
/** Botón (o enlace) secundario, h-11 */
export const BOTON_SECUNDARIO = `${BASE_BOTON} bg-white px-5 text-pier-verde-oscuro ring-1 ring-pier-verde/30 hover:bg-pier-verde/5 ${PRESIONABLE}`;
/** Botón (o enlace) fantasma, h-11 */
export const BOTON_FANTASMA = `${BASE_BOTON} px-3 text-pier-verde-oscuro hover:bg-pier-verde/10 ${PRESIONABLE}`;
/** Botón de peligro (solo en confirmaciones), h-11 */
export const BOTON_PELIGRO = `${BASE_BOTON} bg-red-700 px-5 text-white hover:bg-red-800 ${PRESIONABLE}`;

/** Campo de texto o select (h-11). Con error, agrega CAMPO_ERROR */
export const CAMPO =
  'h-11 w-full rounded-xl border border-gray-300 bg-white px-3.5 text-[15px] text-gray-900 focus:border-pier-verde focus:outline-none focus:ring-2 focus:ring-pier-verde/30';
/** textarea: como CAMPO sin el alto fijo */
export const CAMPO_AREA =
  'w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 text-[15px] text-gray-900 focus:border-pier-verde focus:outline-none focus:ring-2 focus:ring-pier-verde/30';
/** Borde rojo de un campo con error (va junto a CAMPO o CAMPO_AREA) */
export const CAMPO_ERROR = 'border-red-600 focus:border-red-600 focus:ring-red-600/20';
/** Etiqueta de campo, sin ícono */
export const ETIQUETA_CAMPO = 'mb-1.5 block text-[13px] font-semibold text-gray-700';
/** Error debajo del campo (enlazado con aria-describedby) */
export const ERROR_CAMPO = 'mt-1 text-[13px] text-red-700';

/** h1 de página (EncabezadoPagina ya lo usa) */
export const TITULO_PAGINA = 'font-heading text-[28px] leading-tight text-pier-verde-oscuro sm:text-4xl lg:text-[40px]';
/** h2 de sección */
export const TITULO_SECCION = 'font-heading text-xl font-semibold text-gray-900 sm:text-[22px]';
/** Título de tarjeta */
export const TITULO_TARJETA = 'text-[15px] font-semibold text-gray-900';
