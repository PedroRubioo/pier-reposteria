/// <reference lib="webworker" />
// =====================================================================
// SERVICE WORKER - Pier Repostería
//
// Vite-plugin-pwa compila este archivo (estrategia injectManifest) y en
// self.__WB_MANIFEST inyecta la lista de archivos a precargar, filtrada
// por los globPatterns/globIgnores de vite.config.ts.
//
// Reglas de diseño:
//  - Solo se guarda lo PÚBLICO. Pedidos, carrito, notificaciones,
//    autenticación y cualquier petición con token nunca pasan por la
//    caché: en un teléfono compartido otra persona podría verlos.
//  - Toda petición que no coincide con una ruta de abajo se deja pasar
//    a la red sin tocarla (Stripe, mapas, video, POST/PUT/DELETE).
// =====================================================================
import { clientsClaim } from 'workbox-core';
import type { WorkboxPlugin } from 'workbox-core/types';
import { precacheAndRoute, cleanupOutdatedCaches, matchPrecache } from 'workbox-precaching';
import { registerRoute, NavigationRoute } from 'workbox-routing';
import { NetworkFirst, NetworkOnly, CacheFirst, StaleWhileRevalidate } from 'workbox-strategies';
import { ExpirationPlugin } from 'workbox-expiration';
import { CacheableResponsePlugin } from 'workbox-cacheable-response';

declare let self: ServiceWorkerGlobalScope;

const DIA = 60 * 60 * 24;

// Origen de la API: el mismo VITE_API_URL que usa la app, resuelto en build
const API_ORIGIN = new URL(import.meta.env.VITE_API_URL || 'http://localhost:5000').origin;

// Endpoints públicos que la app consulta SIN token y que no cambian por
// usuario. Cualquier otro endpoint de la API queda fuera de la caché.
// Los paneles que editan estos mismos datos los piden CON token, así que
// nunca leen una copia guardada.
const API_PUBLICA = [
  /^\/api\/productos$/,
  /^\/api\/productos\/\d+$/,
  /^\/api\/categorias$/,
  /^\/api\/filtros$/,
  /^\/api\/resenas\/destacadas$/,
  /^\/api\/configuracion\/(inicio|personalizacion|contacto|faq|legales|nosotros)$/,
  // Contenido del sitio (textos, fotos y contacto de las páginas públicas):
  // el editor lo pide CON token, así que siempre ve lo recién publicado
  /^\/api\/contenido$/,
];

// ---------------------------------------------------------------------
// 1. Navegación: la app es de una sola página, así que cualquier ruta
//    (/productos, /cliente/pedidos...) se responde con un index.html y
//    React Router decide qué mostrar.
//    Primero se pide a la red: así, después de un despliegue, la página
//    siempre apunta a archivos que existen en el servidor, aunque la
//    versión nueva del service worker siga en espera. El index.html
//    precargado solo se usa sin conexión o si la red tarda más de 4 s.
//    Se registra ANTES que la precarga para que también atienda "/".
//    Se excluyen las rutas con extensión (politica-privacidad.html que
//    usa la skill de Alexa, robots.txt, sitemap.xml, imágenes) y /videos.
// ---------------------------------------------------------------------
const navegacionRed = new NetworkOnly({ networkTimeoutSeconds: 4 });

registerRoute(
  new NavigationRoute(
    async (opciones) => {
      try {
        return await navegacionRed.handle(opciones);
      } catch {
        return (await matchPrecache('/index.html')) ?? Response.error();
      }
    },
    { denylist: [/\/[^/?]+\.[^/?]+$/, /^\/videos\//] }
  )
);

// ---------------------------------------------------------------------
// 2. Precarga (app shell): HTML, CSS, JS público e imágenes de la portada
// ---------------------------------------------------------------------
precacheAndRoute(self.__WB_MANIFEST);
cleanupOutdatedCaches();

// ---------------------------------------------------------------------
// 3. API pública: primero la red; si tarda más de 6 s (el servidor de
//    Render se suspende por inactividad) o no hay conexión, se responde
//    con la última copia guardada. La petición a la red continúa y
//    actualiza la copia cuando llega.
// ---------------------------------------------------------------------
registerRoute(
  ({ url, request }) =>
    url.origin === API_ORIGIN &&
    request.method === 'GET' &&
    !request.headers.has('Authorization') &&
    // Variante del panel de productos (incluye inactivos): nunca a la caché
    !url.searchParams.has('incluir_inactivos') &&
    API_PUBLICA.some((ruta) => ruta.test(url.pathname)),
  new NetworkFirst({
    cacheName: 'pier-api-publica',
    networkTimeoutSeconds: 6,
    plugins: [
      new CacheableResponsePlugin({ statuses: [200] }),
      new ExpirationPlugin({ maxEntries: 80, maxAgeSeconds: 7 * DIA }),
    ],
  })
);

// Promociones: cambian el precio y vencen por fecha, así que con conexión
// siempre se espera la respuesta real (sin límite de tiempo, aunque el
// servidor esté despertando). La copia solo se usa sin conexión y dura un día.
registerRoute(
  ({ url, request }) =>
    url.origin === API_ORIGIN &&
    request.method === 'GET' &&
    !request.headers.has('Authorization') &&
    url.pathname === '/api/promociones/activas',
  new NetworkFirst({
    cacheName: 'pier-api-promociones',
    plugins: [
      new CacheableResponsePlugin({ statuses: [200] }),
      new ExpirationPlugin({ maxEntries: 5, maxAgeSeconds: DIA }),
    ],
  })
);

// ---------------------------------------------------------------------
// 4. Fotos de productos (Cloudinary): no cambian una vez subidas, así que
//    se sirven desde la caché. Son respuestas opacas (status 0) porque las
//    <img> no piden CORS; el navegador les asigna un tamaño inflado en la
//    cuota, de ahí el límite de entradas y purgeOnQuotaError.
//    Solo se atienden las peticiones sin CORS: una respuesta opaca no
//    sirve para una imagen pedida con crossOrigin (la galería 3D de
//    Conócenos), y esas se dejan pasar a la red.
//    Las fotos del feed y las de comandas tampoco se guardan: las del feed
//    desplazarían al catálogo que se consulta sin conexión y las de
//    comandas son privadas.
// ---------------------------------------------------------------------
const CARPETAS_SIN_CACHE = ['/pier-reposteria/feed/', '/pier-reposteria/comandas/'];

registerRoute(
  ({ url, request }) =>
    url.origin === 'https://res.cloudinary.com' &&
    request.destination === 'image' &&
    request.mode === 'no-cors' &&
    !CARPETAS_SIN_CACHE.some((carpeta) => url.pathname.includes(carpeta)),
  new CacheFirst({
    cacheName: 'pier-imagenes',
    plugins: [
      new CacheableResponsePlugin({ statuses: [0, 200] }),
      new ExpirationPlugin({ maxEntries: 60, maxAgeSeconds: 30 * DIA, purgeOnQuotaError: true }),
    ],
  })
);

// ---------------------------------------------------------------------
// 5. Tipografías de Google Fonts: la hoja de estilos se revalida en segundo
//    plano; los archivos de fuente son inmutables y se guardan un año.
// ---------------------------------------------------------------------
registerRoute(
  ({ url }) => url.origin === 'https://fonts.googleapis.com',
  new StaleWhileRevalidate({
    cacheName: 'pier-fuentes-css',
    plugins: [new CacheableResponsePlugin({ statuses: [0, 200] })],
  })
);

registerRoute(
  ({ url }) => url.origin === 'https://fonts.gstatic.com',
  new CacheFirst({
    cacheName: 'pier-fuentes',
    plugins: [
      new CacheableResponsePlugin({ statuses: [0, 200] }),
      new ExpirationPlugin({ maxEntries: 30, maxAgeSeconds: 365 * DIA }),
    ],
  })
);

// ---------------------------------------------------------------------
// 6. Módulos que no se precargan (paneles de los roles y librerías pesadas:
//    gráficas, mapas, 3D): se guardan la primera vez que se visitan.
//    Llevan hash en el nombre, así que nunca cambian de contenido.
//    Solo se guarda lo que de verdad es JS o CSS: si un servidor responde
//    un archivo que ya no existe con una página HTML, esa respuesta no
//    debe quedar guardada con el nombre del módulo.
// ---------------------------------------------------------------------
const soloCodigo: WorkboxPlugin = {
  cacheWillUpdate: async ({ response }) => {
    const tipo = response.headers.get('content-type') ?? '';
    return tipo.includes('javascript') || tipo.includes('css') ? response : null;
  },
};

registerRoute(
  ({ url, request }) =>
    url.origin === self.location.origin &&
    url.pathname.startsWith('/assets/') &&
    (request.destination === 'script' || request.destination === 'style'),
  new CacheFirst({
    cacheName: 'pier-modulos',
    plugins: [
      new CacheableResponsePlugin({ statuses: [200] }),
      soloCodigo,
      new ExpirationPlugin({ maxEntries: 100, maxAgeSeconds: 30 * DIA }),
    ],
  })
);

// ---------------------------------------------------------------------
// Ciclo de vida
// ---------------------------------------------------------------------

// La versión nueva espera hasta que el usuario acepte el aviso
// "Hay una nueva versión" (AvisoActualizacion.tsx envía este mensaje).
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    void self.skipWaiting();
  }
});

// Desde la primera instalación el service worker controla la página
// abierta, para que el catálogo visitado ya quede disponible sin conexión.
clientsClaim();
