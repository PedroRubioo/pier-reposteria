// =====================================================================
// Nombres de las cachés y constantes del service worker (Diseno_PWA.md §2.9)
// =====================================================================

/** Origen de la API: el mismo VITE_API_URL que usa la app, resuelto en el build */
export const API_ORIGIN = new URL(import.meta.env.VITE_API_URL || 'http://localhost:5000').origin;

export const DIA = 60 * 60 * 24;

// Datos públicos (compartidos entre personas del mismo dispositivo). Las de
// nombre -v2 son nuevas porque las copias del SW anterior no llevan
// X-Pier-Guardado y se reportarían como «red»
export const CACHE_PUBLICA = 'pier-api-publica-v2';
export const CACHE_DETALLES = 'pier-api-detalles';
export const CACHE_PROMOCIONES = 'pier-api-promociones-v2';

// Datos de cada persona: pier-privado-u{id}
export const PREFIJO_PRIVADO = 'pier-privado-u';
export const cachePrivada = (usuarioId: number): string => `${PREFIJO_PRIVADO}${usuarioId}`;

// Imágenes
export const CACHE_IMAGENES = 'pier-imagenes-v2';
export const CACHE_IMAGENES_FEED = 'pier-imagenes-feed';
export const CACHE_IMAGENES_LOCALES = 'pier-imagenes-locales';

// Código de las pantallas de los roles (fuera de la precarga)
export const CACHE_MODULOS = 'pier-modulos';

// Estado del SW: la sesión guardada y el último resumen de envíos
export const CACHE_ESTADO = 'pier-estado';
export const URL_SESION = '/__pier/sesion';
export const URL_ULTIMO_ENVIO = '/__pier/ultimo-envio';

/** Cachés propias vigentes (además de pier-privado-u{id} y de la precarga de Workbox) */
export const CACHES_VIGENTES: readonly string[] = [
  CACHE_PUBLICA,
  CACHE_DETALLES,
  CACHE_PROMOCIONES,
  CACHE_IMAGENES,
  CACHE_IMAGENES_FEED,
  CACHE_IMAGENES_LOCALES,
  CACHE_MODULOS,
  CACHE_ESTADO,
];

/** Del SW anterior: fuentes de Google (ahora alojadas) e imágenes opacas que inflaban la cuota */
export const CACHES_VIEJAS: readonly string[] = ['pier-fuentes-css', 'pier-fuentes', 'pier-imagenes'];

// Páginas propias del SW (precargadas)
export const URL_OFFLINE = '/offline.html';
export const URL_SIN_FOTO = '/pwa/sin-foto.svg';
