// =====================================================================
// Navegación (Diseno_PWA.md §2.3, rutas 1 y 2) y respaldo final
// (setCatchHandler).
//
// 1. La app es de una sola página: cualquier ruta sin extensión se pide
//    primero a la red (así, después de un despliegue, la página siempre
//    apunta a archivos que existen) con 4 s y navigation preload. Sin red:
//    el index.html precargado; si faltara, offline.html.
// 2. Cualquier otra navegación (politica-privacidad.html de Alexa, /videos,
//    robots.txt abiertos como página): red; sin red, offline.html. Así
//    ninguna navegación acaba en la página de error del navegador.
// =====================================================================
import { NavigationRoute, registerRoute } from 'workbox-routing';
import { NetworkOnly } from 'workbox-strategies';
import { matchPrecache } from 'workbox-precaching';
import type { RouteHandlerCallbackOptions } from 'workbox-core/types';
import { URL_OFFLINE, URL_SIN_FOTO } from './nombres';
import { marcarRedRespondio, marcarRedSinRespuesta } from './red';

const navegacionApp = new NetworkOnly({ networkTimeoutSeconds: 4 });
const navegacionOtra = new NetworkOnly();

const paginaSinConexion = async (): Promise<Response> => (await matchPrecache(URL_OFFLINE)) ?? Response.error();

export function registrarNavegacion(): void {
  // 1. Se registra ANTES que la precarga para que también atienda "/"
  registerRoute(
    new NavigationRoute(
      async (opciones) => {
        try {
          const respuesta = await navegacionApp.handle(opciones);
          // Con navigation preload la respuesta no pasa por los plugins: se anota aquí
          marcarRedRespondio();
          return respuesta;
        } catch {
          // Sin respuesta en 4 s (o sin red): los GET con copia ya no esperan
          // 6 u 8 s más, así la pantalla no suma las dos esperas (red.ts)
          marcarRedSinRespuesta();
          return (await matchPrecache('/index.html')) ?? (await paginaSinConexion());
        }
      },
      // Las rutas con extensión y /videos no son de la app (denylist de siempre)
      { denylist: [/\/[^/?]+\.[^/?]+$/, /^\/videos\//] }
    )
  );

  // 2. Las demás navegaciones
  registerRoute(
    ({ request }) => request.mode === 'navigate',
    async (opciones) => {
      try {
        return await navegacionOtra.handle(opciones);
      } catch {
        return paginaSinConexion();
      }
    }
  );
}

/** setCatchHandler: documento → offline.html; imagen → sin-foto.svg; lo demás → error de red */
export async function manejarFallo({ request }: RouteHandlerCallbackOptions): Promise<Response> {
  if (request.destination === 'document') return paginaSinConexion();
  if (request.destination === 'image') return (await matchPrecache(URL_SIN_FOTO)) ?? Response.error();
  return Response.error();
}
