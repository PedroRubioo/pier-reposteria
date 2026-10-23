// =====================================================================
// Respuestas propias del service worker y avisos a la página
// (Diseno_PWA.md §2.4):
//  - JSON 503 sin conexión y JSON 202 en cola, con su código y mensaje;
//  - plugins sellarCopia (X-Pier-Guardado en cada copia guardada) y
//    limitePrivado (7 días y 200 entradas en pier-privado-u{id});
//  - postMessage a una ventana o a todas.
// =====================================================================
import type { WorkboxPlugin } from 'workbox-core/types';
import {
  CABECERA_GUARDADO,
  CABECERA_SIN_CONEXION,
  type CodigoSinConexion,
  type MensajeDelSw,
  type RespuestaEncolada,
} from '../protocolo';

declare const self: ServiceWorkerGlobalScope;

const MENSAJES: Readonly<Record<CodigoSinConexion, string>> = {
  SIN_CONEXION_SIN_COPIA:
    'Sin conexión. Esta información todavía no se ha guardado en este dispositivo; aparecerá cuando vuelva la conexión.',
  SIN_CONEXION_PRIVADO:
    'Sin conexión. Por privacidad, esta información no se guarda en el dispositivo porque contiene datos de otras personas. Se cargará cuando vuelva la conexión.',
  SIN_CONEXION_SENSIBLE: 'Sin conexión. Esta sección consulta el servidor en el momento y no se guarda en el dispositivo.',
  SIN_CONEXION_SESION: 'Sin conexión y tu sesión ya venció. Conéctate e inicia sesión para ver tu información.',
  SIN_CONEXION_ACCION:
    'Sin conexión. Esta acción necesita internet y no se guardó; inténtalo de nuevo cuando vuelva la conexión.',
};

const MENSAJE_ENCOLADO = 'Sin conexión. Lo enviaremos automáticamente en cuanto vuelva la conexión.';

/** Una copia privada vale 7 días; después se borra al leerla */
const VIGENCIA_PRIVADA_MS = 7 * 24 * 60 * 60 * 1000;
const TOPE_PRIVADO = 220;
const ENTRADAS_PRIVADAS = 200;

const cabecerasPropias = (): Headers =>
  new Headers({
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    [CABECERA_SIN_CONEXION]: '1',
    'Access-Control-Expose-Headers': CABECERA_SIN_CONEXION,
    'Access-Control-Allow-Origin': self.location.origin,
  });

/** JSON 503 con el código y el mensaje exacto de §2.4 */
export function respuestaSinConexion(codigo: CodigoSinConexion): Response {
  const cuerpo = { success: false, codigo, message: MENSAJES[codigo], sin_conexion: true };
  return new Response(JSON.stringify(cuerpo), { status: 503, statusText: 'Sin conexion', headers: cabecerasPropias() });
}

/** JSON 202: la acción quedó en la cola. meEncanta solo para el corazón (PUT → true, DELETE → false) */
export function respuestaEncolada(idEnvio: string, meEncanta: boolean | null): Response {
  const cuerpo: RespuestaEncolada = {
    success: true,
    encolado: true,
    codigo: 'ENCOLADO',
    id_envio: idEnvio,
    message: MENSAJE_ENCOLADO,
    ...(meEncanta === null ? {} : { me_encanta: meEncanta }),
  };
  return new Response(JSON.stringify(cuerpo), { status: 202, statusText: 'Accepted', headers: cabecerasPropias() });
}

/** Momento (epoch ms) en que se guardó la copia, o null si la respuesta no es una copia */
export function guardadoEn(respuesta: Response): number | null {
  const valor = respuesta.headers.get(CABECERA_GUARDADO);
  if (!valor) return null;
  const ms = Number(valor);
  return Number.isFinite(ms) && ms > 0 ? ms : null;
}

/** true si la respuesta la armó el SW (503 sin conexión o 202 en cola) */
export const esSintetica = (respuesta: Response): boolean => respuesta.headers.has(CABECERA_SIN_CONEXION);

/**
 * cacheWillUpdate, después de CacheableResponsePlugin: la copia que se guarda
 * lleva X-Pier-Guardado y lo expone. A la página le llega la respuesta de red
 * sin cambios; solo cambia la copia.
 */
export const sellarCopia: WorkboxPlugin = {
  cacheWillUpdate: async ({ response }) =>
    new Response(await response.arrayBuffer(), {
      status: 200,
      statusText: 'OK',
      headers: {
        'Content-Type': response.headers.get('Content-Type') ?? 'application/json; charset=utf-8',
        [CABECERA_GUARDADO]: String(Date.now()),
        'Access-Control-Expose-Headers': `${CABECERA_GUARDADO}, ${CABECERA_SIN_CONEXION}`,
        'Access-Control-Allow-Origin': self.location.origin,
      },
    }),
};

/**
 * Vigencia de pier-privado-u{id} (§2.5). Sin ExpirationPlugin a propósito:
 * no deja URL privadas en la base workbox-expiration.
 */
export const limitePrivado: WorkboxPlugin = {
  cachedResponseWillBeUsed: async ({ cacheName, cachedResponse, request }) => {
    if (!cachedResponse) return null;
    const guardado = guardadoEn(cachedResponse);
    if (guardado !== null && Date.now() - guardado <= VIGENCIA_PRIVADA_MS) return cachedResponse;
    try {
      const cache = await caches.open(cacheName);
      await cache.delete(request);
    } catch {
      // si no se pudo borrar, igual no se usa
    }
    return null;
  },
  cacheDidUpdate: async ({ cacheName }) => {
    const cache = await caches.open(cacheName);
    const claves = await cache.keys();
    if (claves.length <= TOPE_PRIVADO) return;
    // keys() va del más viejo al más nuevo (cada put agrega al final)
    for (const clave of claves.slice(0, claves.length - ENTRADAS_PRIVADAS)) await cache.delete(clave);
  },
};

/** postMessage a la ventana que hizo la petición (event.clientId) */
export async function avisarCliente(clienteId: string, mensaje: MensajeDelSw): Promise<void> {
  if (!clienteId) return;
  try {
    const cliente = await self.clients.get(clienteId);
    cliente?.postMessage(mensaje);
  } catch {
    // la ventana ya se cerró
  }
}

/** postMessage a todas las ventanas del sitio. Devuelve cuántas había */
export async function difundir(mensaje: MensajeDelSw): Promise<number> {
  try {
    const ventanas = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const ventana of ventanas) ventana.postMessage(mensaje);
    return ventanas.length;
  } catch {
    return 0;
  }
}

/** event.waitUntil sin lanzar (el evento puede haber terminado ya) */
export function alargarEvento(evento: ExtendableEvent, trabajo: Promise<unknown>): void {
  try {
    evento.waitUntil(trabajo);
  } catch {
    void trabajo;
  }
}
