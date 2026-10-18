import type { ErroresCampo, Segmento } from './borrador';

// Piezas comunes de los campos del formulario del editor del sitio (el
// formulario se genera desde el esquema de cada bloque en src/sitio).

/** Lo que cada campo necesita de su bloque */
export interface EdicionBloque {
  /**
   * Cambia el valor en `ruta` a partir del valor ACTUAL del borrador (así
   * una foto que termina de subir no pisa lo que se escribió mientras
   * tanto). `estructura`: se agregaron, quitaron o movieron elementos de
   * una lista, y los errores de adentro dejan de corresponder.
   */
  actualizar: (ruta: readonly Segmento[], cambio: (actual: unknown) => unknown, estructura?: boolean) => void;
  /** Errores del backend de este bloque, por ruta del campo */
  errores: ErroresCampo;
}

export const aTexto = (valor: unknown): string => {
  if (typeof valor === 'string') return valor;
  if (typeof valor === 'number' && Number.isFinite(valor)) return String(valor);
  return '';
};

export const conMayuscula = (texto: string): string => texto.charAt(0).toUpperCase() + texto.slice(1);

/** ¿Hay un error en esa ruta o dentro de ella? */
export const hayErrorEn = (errores: ErroresCampo, ruta: string): boolean =>
  Object.keys(errores).some((campo) => ruta === '' || campo === ruta || campo.startsWith(`${ruta}.`));

/** Caja de texto del panel de dirección (acento del panel al enfocar, rojo con error) */
export const claseEntrada = (conError: boolean): string =>
  `w-full rounded-lg border bg-white px-3 py-2 text-sm text-stone-800 placeholder:text-stone-400 transition-colors focus:outline-none focus:ring-2 ${
    conError
      ? 'border-red-300 focus:border-red-400 focus:ring-red-100'
      : 'border-stone-300 focus:border-acento focus:ring-acento/20'
  }`;

/** Ids de las ayudas de un control (los pinta EnvolturaCampo) para aria-describedby */
export function describir(id: string, partes: { ayuda?: string; contador?: boolean; error?: string | null }): string | undefined {
  const ids: string[] = [];
  if (partes.contador) ids.push(`${id}-contador`);
  if (partes.ayuda) ids.push(`${id}-ayuda`);
  if (partes.error) ids.push(`${id}-error`);
  return ids.length > 0 ? ids.join(' ') : undefined;
}
