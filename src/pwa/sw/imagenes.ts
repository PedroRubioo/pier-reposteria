// =====================================================================
// Imágenes (Diseno_PWA.md §2.3, rutas 11 a 15).
//
// Las de Cloudinary y Unsplash se piden con CORS (requestWillFetch): la
// respuesta deja de ser opaca, no infla la cuota y un 404 ya no se guarda.
// Las fotos privadas de Cloudinary (comandas, perfil, reembolso, entregas)
// nunca entran a una caché compartida: sin red se ve la imagen sustituta.
// =====================================================================
import { registerRoute } from 'workbox-routing';
import { CacheFirst, NetworkOnly } from 'workbox-strategies';
import { CacheableResponsePlugin } from 'workbox-cacheable-response';
import { ExpirationPlugin } from 'workbox-expiration';
import type { WorkboxPlugin } from 'workbox-core/types';
import { CACHE_IMAGENES, CACHE_IMAGENES_FEED, CACHE_IMAGENES_LOCALES, DIA } from './nombres';

declare const self: ServiceWorkerGlobalScope;

const CLOUDINARY = 'https://res.cloudinary.com';
const UNSPLASH = 'https://images.unsplash.com';
const CARPETA_FEED = '/pier-reposteria/feed/';
const CARPETAS_PRIVADAS = ['comandas', 'perfil', 'reembolso', 'entregas'].map((carpeta) => `/pier-reposteria/${carpeta}/`);

const esPrivada = (url: URL): boolean => CARPETAS_PRIVADAS.some((carpeta) => url.pathname.includes(carpeta));

/** La petición a la red va con CORS y sin credenciales; la clave de la caché sigue siendo la URL */
const pedirConCors: WorkboxPlugin = {
  requestWillFetch: async ({ request }) => new Request(request.url, { mode: 'cors', credentials: 'omit' }),
};

function cacheDeFotos(cacheName: string, maxEntries: number, dias: number): CacheFirst {
  return new CacheFirst({
    cacheName,
    plugins: [
      pedirConCors,
      new CacheableResponsePlugin({ statuses: [200] }),
      new ExpirationPlugin({ maxEntries, maxAgeSeconds: dias * DIA, purgeOnQuotaError: true }),
    ],
  });
}

export function registrarImagenes(): void {
  const fotos = cacheDeFotos(CACHE_IMAGENES, 150, 30);

  // 11. Cloudinary: productos, sitio y demás carpetas públicas
  registerRoute(
    ({ url, request }) =>
      url.origin === CLOUDINARY && request.destination === 'image' && !url.pathname.includes(CARPETA_FEED) && !esPrivada(url),
    fotos
  );

  // 12. Unsplash, todo GET: la precarga pública las pide con fetch() (destination vacío)
  registerRoute(({ url }) => url.origin === UNSPLASH, fotos);

  // 13. Fotos del feed: aparte, para que no desplacen al catálogo
  registerRoute(
    ({ url, request }) => url.origin === CLOUDINARY && request.destination === 'image' && url.pathname.includes(CARPETA_FEED),
    cacheDeFotos(CACHE_IMAGENES_FEED, 60, 14)
  );

  // 14. Fotos privadas: solo red (sin red, la sustituta de setCatchHandler)
  registerRoute(
    ({ url, request }) => url.origin === CLOUDINARY && request.destination === 'image' && esPrivada(url),
    new NetworkOnly()
  );

  // 15. Imágenes del propio sitio que no se precargan (/assets/producto1-*.jpg…)
  registerRoute(
    ({ url, request }) => url.origin === self.location.origin && request.destination === 'image',
    new CacheFirst({
      cacheName: CACHE_IMAGENES_LOCALES,
      plugins: [
        new CacheableResponsePlugin({ statuses: [200] }),
        new ExpirationPlugin({ maxEntries: 40, maxAgeSeconds: 365 * DIA }),
      ],
    })
  );
}
