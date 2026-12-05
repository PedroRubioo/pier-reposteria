// Formatos y comparaciones de texto compartidos por las pantallas de
// captura, opciones e impresión.

/** Minúsculas y sin acentos: para buscar sin que importe cómo se escribió */
export const normalizar = (texto: string): string =>
  texto.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('es-MX').trim();

/** Igualdad sin distinguir mayúsculas (como LOWER() en la base) */
export const mismoTexto = (a: string, b: string): boolean =>
  a.trim().toLocaleLowerCase('es-MX') === b.trim().toLocaleLowerCase('es-MX');

/** El teléfono sin espacios, guiones, puntos ni paréntesis */
export const digitosTelefono = (texto: string): string => texto.replace(/[\s\-.()]/g, '');

/** '771 123 4567' si son 10 dígitos; si no, tal cual */
export function telefonoLegible(texto: string): string {
  const d = digitosTelefono(texto);
  return /^\d{10}$/.test(d) ? `${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6)}` : texto;
}

const esMesa = (texto: string | null | undefined): boolean =>
  texto !== null && texto !== undefined && normalizar(texto) === 'mesa de postres';

/**
 * Los productos de mesa de postres hacen aparecer la sección de colores de la
 * mesa. Desde el 5-dic-2026 ya no hay categoría «Mesa de postres» (la clienta
 * dejó cinco categorías): esos productos llevan el tipo «Mesa de postres». La
 * categoría se sigue aceptando por si vuelve a existir.
 */
export const esMesaDePostres = (categoria: string | null | undefined, tipoProducto?: string | null): boolean =>
  esMesa(tipoProducto) || esMesa(categoria);

/** '1 imagen', '3 imágenes' */
export const plural = (n: number, singular: string, varios: string): string =>
  `${n.toLocaleString('es-MX')} ${n === 1 ? singular : varios}`;

/** '20', '12.5' */
export const formatoPct = (pct: number): string => pct.toLocaleString('es-MX', { maximumFractionDigits: 2 });

/** Primera letra en mayúscula */
export const conMayuscula = (texto: string): string => texto.charAt(0).toUpperCase() + texto.slice(1);
