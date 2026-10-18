import producto1Tarjeta from '../publico/assets/imgStatic/productos/producto1-tarjeta.webp';
import producto1Jpg from '../publico/assets/imgStatic/productos/producto1.jpg';
import producto1Webp from '../publico/assets/imgStatic/productos/producto1.webp';
import producto2Tarjeta from '../publico/assets/imgStatic/productos/producto2-tarjeta.webp';
import producto2Jpg from '../publico/assets/imgStatic/productos/producto2.jpg';
import producto2Webp from '../publico/assets/imgStatic/productos/producto2.webp';
import producto3Tarjeta from '../publico/assets/imgStatic/productos/producto3-tarjeta.webp';
import producto3Jpg from '../publico/assets/imgStatic/productos/producto3.jpg';
import producto3Webp from '../publico/assets/imgStatic/productos/producto3.webp';
import producto4Tarjeta from '../publico/assets/imgStatic/productos/producto4-tarjeta.webp';
import producto4Jpg from '../publico/assets/imgStatic/productos/producto4.jpg';
import producto4Webp from '../publico/assets/imgStatic/productos/producto4.webp';
import producto5Tarjeta from '../publico/assets/imgStatic/productos/producto5-tarjeta.webp';
import producto5Jpg from '../publico/assets/imgStatic/productos/producto5.jpg';
import producto5Webp from '../publico/assets/imgStatic/productos/producto5.webp';
import producto6Tarjeta from '../publico/assets/imgStatic/productos/producto6-tarjeta.webp';
import producto6Jpg from '../publico/assets/imgStatic/productos/producto6.jpg';

// Fotos que ya vienen con el sitio: TODOS los archivos de
// src/publico/assets/imgStatic/productos/. Un campo de imagen guarda
// "local:<archivo>" para usar una de estas o la URL de Cloudinary de una
// foto subida desde el editor. La lista es cerrada y es LA MISMA en el
// backend (utils/contenidoSitio.js): si se agrega un archivo aquí, se agrega
// allá, o el backend rechazará esa clave al publicar.
export const IMAGENES_LOCALES = {
  'local:producto1-tarjeta.webp': producto1Tarjeta,
  'local:producto1.jpg': producto1Jpg,
  'local:producto1.webp': producto1Webp,
  'local:producto2-tarjeta.webp': producto2Tarjeta,
  'local:producto2.jpg': producto2Jpg,
  'local:producto2.webp': producto2Webp,
  'local:producto3-tarjeta.webp': producto3Tarjeta,
  'local:producto3.jpg': producto3Jpg,
  'local:producto3.webp': producto3Webp,
  'local:producto4-tarjeta.webp': producto4Tarjeta,
  'local:producto4.jpg': producto4Jpg,
  'local:producto4.webp': producto4Webp,
  'local:producto5-tarjeta.webp': producto5Tarjeta,
  'local:producto5.jpg': producto5Jpg,
  'local:producto5.webp': producto5Webp,
  'local:producto6-tarjeta.webp': producto6Tarjeta,
  'local:producto6.jpg': producto6Jpg,
} as const satisfies Record<string, string>;

export type ClaveImagenLocal = keyof typeof IMAGENES_LOCALES;

export const CLAVES_IMAGENES_LOCALES = Object.keys(IMAGENES_LOCALES) as ClaveImagenLocal[];

export const esImagenLocal = (valor: string): valor is ClaveImagenLocal =>
  Object.prototype.hasOwnProperty.call(IMAGENES_LOCALES, valor);

const PREFIJO_CLOUDINARY = 'https://res.cloudinary.com/';
const MARCA_SUBIDA = '/image/upload/';

/**
 * URL de una foto subida a Cloudinary. La nube exacta (CLOUDINARY_CLOUD_NAME)
 * solo la conoce el backend y la revisa al publicar.
 */
export const esUrlCloudinary = (valor: string): boolean =>
  valor.startsWith(PREFIJO_CLOUDINARY) && valor.includes(MARCA_SUBIDA) && !valor.includes('..');

/**
 * URL que se pinta para el valor de un campo de imagen:
 *  - "local:<archivo>" → el archivo del sitio (import de Vite).
 *  - URL de Cloudinary → la misma; con `ancho`, la versión reducida a ese
 *    ancho (w_<ancho>,c_limit,q_auto,f_auto), para no bajar la de 2000 px
 *    donde se ve a 400.
 *  - Cualquier otra cosa (vacío, clave desconocida, otra nube, javascript:…)
 *    → '' y la página no pinta la foto.
 */
export function urlImagen(valor: string | null | undefined, ancho?: number): string {
  if (!valor) return '';
  if (valor.startsWith('local:')) return esImagenLocal(valor) ? IMAGENES_LOCALES[valor] : '';
  if (!esUrlCloudinary(valor)) return '';
  if (!ancho) return valor;
  const corte = valor.indexOf(MARCA_SUBIDA) + MARCA_SUBIDA.length;
  return `${valor.slice(0, corte)}w_${Math.round(ancho)},c_limit,q_auto,f_auto/${valor.slice(corte)}`;
}
