// =====================================================================
// GET de la API (Diseno_PWA.md §2.3, rutas 4 a 7b):
//  4. públicas de uso diario  → pier-api-publica-v2, red primero, 6 s
//  5. públicas por producto   → pier-api-detalles, red primero, 6 s
//  6. promociones activas     → pier-api-promociones-v2, red primero, 6 s
//  7. propias de la persona   → pier-privado-u{id}: 8 s si solo se leen,
//     sin tiempo límite si las edita un panel (con red, nunca una copia)
//  7b. de terceros, en vivo, o con un JWT ilegible o vencido → solo red
// Sin red y sin copia, un JSON 503 propio con el motivo. Además avisa a la
// página de dónde salió cada respuesta (PIER_DATOS) y de las esperas de
// más de 10 s (PIER_ESPERA).
// Cuando ya se sabe que la red no responde, lo que tiene copia espera solo
// 2 s (red.ts): así las esperas de la navegación y de las peticiones
// encadenadas no se suman.
// =====================================================================
import { registerRoute } from 'workbox-routing';
import { NetworkFirst, NetworkOnly, type Strategy } from 'workbox-strategies';
import { CacheableResponsePlugin } from 'workbox-cacheable-response';
import { ExpirationPlugin } from 'workbox-expiration';
import type { RouteHandlerCallbackOptions, WorkboxPlugin } from 'workbox-core/types';
import { clasificarGet, pasaDeLargo } from '../rutasApi';
import { jwtVencido, leerJwt } from '../jwt';
import type { CodigoSinConexion, MensajeDelSw } from '../protocolo';
import { API_ORIGIN, CACHE_DETALLES, CACHE_PROMOCIONES, CACHE_PUBLICA, DIA, cachePrivada } from './nombres';
import {
  alargarEvento,
  avisarCliente,
  esSintetica,
  guardadoEn,
  limitePrivado,
  respuestaSinConexion,
  sellarCopia,
} from './respuestas';
import { ESPERA_RED_SIN_RESPUESTA_S, UMBRAL_SIN_RESPUESTA_MS, marcarRedSinRespuesta, redSinRespuesta, vigilarRed } from './red';
import { soloSesionVigente } from './sesion';

/** A los 10 s sin respuesta, la página dice que la conexión está lenta */
const ESPERA_LARGA_MS = 10_000;

const solo200 = (): CacheableResponsePlugin => new CacheableResponsePlugin({ statuses: [200] });

/** La misma caché y los mismos plugins con dos esperas: la normal y la corta (red que no responde) */
interface DosEsperas {
  normal: NetworkFirst;
  corta: NetworkFirst;
}

function conDosEsperas(cacheName: string, segundos: number, plugins: WorkboxPlugin[]): DosEsperas {
  return {
    normal: new NetworkFirst({ cacheName, networkTimeoutSeconds: segundos, plugins }),
    corta: new NetworkFirst({ cacheName, networkTimeoutSeconds: ESPERA_RED_SIN_RESPUESTA_S, plugins }),
  };
}

const segunLaRed = (estrategias: DosEsperas): NetworkFirst => (redSinRespuesta() ? estrategias.corta : estrategias.normal);

// 4. Sin tope de entradas (son ≈12 URL). 30 días: sin red vale más una copia fechada que nada
const publica = conDosEsperas(CACHE_PUBLICA, 6, [
  solo200(),
  sellarCopia,
  new ExpirationPlugin({ maxAgeSeconds: 30 * DIA }),
  vigilarRed,
]);

// 5. Detalle de cada producto
const detalles = conDosEsperas(CACHE_DETALLES, 6, [
  solo200(),
  sellarCopia,
  new ExpirationPlugin({ maxEntries: 200, maxAgeSeconds: 7 * DIA }),
  vigilarRed,
]);

// 6. Promociones vigentes: la copia dice su fecha y el cobro lo recalcula el
// servidor (pagosRoutes.js:8 y :80), así que también esperan solo 6 s
const promociones = conDosEsperas(CACHE_PROMOCIONES, 6, [
  solo200(),
  sellarCopia,
  new ExpirationPlugin({ maxEntries: 5, maxAgeSeconds: DIA }),
  vigilarRed,
]);

// 7. Una estrategia por persona y clase (la caché lleva el id del token)
const privadas = new Map<string, DosEsperas>();

function estrategiaPrivada(usuarioId: number, clase: 'propia' | 'propia-editor'): NetworkFirst {
  const clave = `${usuarioId}:${clase}`;
  let estrategias = privadas.get(clave);
  if (!estrategias) {
    // soloSesionVigente va al final: su cacheDidUpdate corre después del de limitePrivado
    const plugins = [solo200(), sellarCopia, limitePrivado, vigilarRed, soloSesionVigente(usuarioId)];
    if (clase === 'propia') {
      estrategias = conDosEsperas(cachePrivada(usuarioId), 8, plugins);
    } else {
      // Lo que edita un panel espera a la red sin límite: un editor nunca ve una copia mientras haya red
      const sinLimite = new NetworkFirst({ cacheName: cachePrivada(usuarioId), plugins });
      estrategias = { normal: sinLimite, corta: sinLimite };
    }
    privadas.set(clave, estrategias);
  }
  return segunLaRed(estrategias);
}

// 7b. Lo que nunca se guarda
const soloRed = new NetworkOnly({ plugins: [vigilarRed] });

async function conCopia(estrategia: Strategy, opciones: RouteHandlerCallbackOptions): Promise<Response> {
  try {
    return await estrategia.handle(opciones);
  } catch {
    return respuestaSinConexion('SIN_CONEXION_SIN_COPIA');
  }
}

async function enVivo(opciones: RouteHandlerCallbackOptions, codigo: CodigoSinConexion): Promise<Response> {
  try {
    return await soloRed.handle(opciones);
  } catch {
    return respuestaSinConexion(codigo);
  }
}

function resolver(opciones: RouteHandlerCallbackOptions): Promise<Response> {
  const { request, url } = opciones;
  const autorizacion = request.headers.get('Authorization');
  const jwt = autorizacion ? leerJwt(autorizacion) : null;
  // Con token ilegible o vencido nunca se usa una copia
  if (autorizacion !== null && (!jwt || jwtVencido(jwt))) return enVivo(opciones, 'SIN_CONEXION_SESION');

  const clase = clasificarGet(url.pathname, url.searchParams, jwt);
  switch (clase) {
    case 'publica-nucleo':
      return conCopia(segunLaRed(publica), opciones);
    case 'publica-detalle':
      return conCopia(segunLaRed(detalles), opciones);
    case 'promociones':
      return conCopia(segunLaRed(promociones), opciones);
    case 'propia':
    case 'propia-editor':
      return jwt ? conCopia(estrategiaPrivada(jwt.usuarioId, clase), opciones) : enVivo(opciones, 'SIN_CONEXION_SESION');
    case 'terceros':
      return enVivo(opciones, 'SIN_CONEXION_PRIVADO');
    case 'en-vivo':
      return enVivo(opciones, 'SIN_CONEXION_SENSIBLE');
  }
}

async function manejarGet(opciones: RouteHandlerCallbackOptions): Promise<Response> {
  const { event, request } = opciones;
  const clienteId = event instanceof FetchEvent ? event.clientId : '';
  const avisar = (mensaje: MensajeDelSw): void => alargarEvento(event, avisarCliente(clienteId, mensaje));

  let avisoEspera = false;
  const temporizador = setTimeout(() => {
    avisoEspera = true;
    avisar({ type: 'PIER_ESPERA', url: request.url, esperando: true });
  }, ESPERA_LARGA_MS);
  // Una espera así de larga indica que la red no responde: lo que siga con copia espera menos (red.ts)
  const sinRespuesta = setTimeout(marcarRedSinRespuesta, UMBRAL_SIN_RESPUESTA_MS);

  let respuesta: Response;
  try {
    respuesta = await resolver(opciones);
  } finally {
    clearTimeout(temporizador);
    clearTimeout(sinRespuesta);
  }

  if (avisoEspera) avisar({ type: 'PIER_ESPERA', url: request.url, esperando: false });
  // De dónde salió: copia (con su fecha) o red. Las respuestas propias del SW no se avisan
  if (!esSintetica(respuesta)) {
    const guardado = guardadoEn(respuesta);
    avisar({ type: 'PIER_DATOS', url: request.url, origen: guardado === null ? 'red' : 'copia', guardadoEn: guardado });
  }
  return respuesta;
}

/** Rutas 4 a 7b: todo GET a la API salvo autenticación, pagos, subidas y descargas */
export function registrarApi(): void {
  registerRoute(({ url }) => url.origin === API_ORIGIN && !pasaDeLargo(url.pathname), manejarGet, 'GET');
}
