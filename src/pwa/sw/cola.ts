// =====================================================================
// Cola de envíos con Background Sync (Diseno_PWA.md §2.7).
//
// Solo las 10 operaciones de ENCOLABLES (src/pwa/rutasApi.ts). Reglas:
//  - un solo reenvío a la vez y en orden (candado): el servidor queda con el
//    último toque de la persona;
//  - una operación nueva sobre un recurso que ya está en la cola no se
//    adelanta: va al final aunque haya red;
//  - al encolar, el cambio se refleja en las copias de la persona, para que
//    al recargar sin red se vea igual;
//  - los eventos de sesión descartan lo de personas con sesión, nunca lo de
//    visitantes (usuarioId null).
//
// La base es la de Workbox (IndexedDB workbox-background-sync, almacén
// requests). QueueStore da acceso por id a las mismas entradas que la Queue,
// sin sacarlas ni reordenarlas.
// =====================================================================
import { Queue } from 'workbox-background-sync';
import { QueueStore } from 'workbox-background-sync/lib/QueueStore.js';
import type { Encolable } from '../rutasApi';
import { leerJwt } from '../jwt';
import type { EstadoCola } from '../protocolo';
import { CACHE_PUBLICA, cachePrivada } from './nombres';
import { alargarEvento, difundir, respuestaEncolada } from './respuestas';
import { guardarUltimoEnvio, leerSesionGuardada } from './sesion';

declare const self: ServiceWorkerGlobalScope;

type OrigenReenvio = 'sync' | 'app' | 'arranque';

interface MetadatosEnvio {
  id: string;
  /** El del JWT o, sin token, el de la sesión guardada; null para visitantes */
  usuarioId: number | null;
  descripcion: string;
  silencioso: boolean;
  creado: number;
}

const NOMBRE_COLA = 'pier-envios';
/** 72 h: lo que pasa de ahí se tira y se avisa como vencido */
const RETENCION_MINUTOS = 72 * 60;
const RETENCION_MS = RETENCION_MINUTOS * 60 * 1000;
/** Un reenvío que no responde en 90 s cuenta como falla de red (Render dormido tarda de 30 a 60 s) */
const LIMITE_REENVIO_MS = 90_000;
const MOTIVO_SESION = 'Tu sesión terminó';

const FAVORITO = /^\/api\/favoritos\/(\d+)$/;
const AVISO_LEIDO = /^\/api\/notificaciones\/(\d+)\/leer$/;
const AVISOS_TODOS = /^\/api\/notificaciones\/leer-todas$/;
const CORAZON = /^\/api\/publicaciones\/(\d+)\/corazon$/;

/** Campos de una fila de GET /api/favoritos que también trae GET /api/productos */
const CAMPOS_FAVORITO = [
  'id', 'nombre', 'descripcion', 'precio_chico', 'precio_grande', 'imagen_url', 'sabor', 'tipo',
  'stock_online', 'es_nuevo', 'categoria', 'rating', 'reviews',
] as const;

// ---------------------------------------------------------------------
// Candado: reenvíos y descartes pasan de uno en uno, en orden de llegada.
// El _syncInProgress de Workbox solo cubre el evento sync; al volver la red
// llegan a la vez el sync de Chrome y el online de la app.
// ---------------------------------------------------------------------
let candado: Promise<unknown> = Promise.resolve();

function enTurno<T>(trabajo: () => Promise<T>): Promise<T> {
  const turno = candado.catch(() => undefined).then(trabajo);
  candado = turno;
  return turno;
}

/** La entrada que se está reenviando (ya salió del almacén) y cómo cortar su envío */
let enVuelo: { recurso: string; silencioso: boolean; usuarioId: number | null; control: AbortController } | null = null;
/**
 * Un cierre de sesión pidió cortar el reenvío: no se toma otra entrada
 * hasta el descarte que sigue en el candado (descartarEntradas lo quita)
 */
let cortePorSesion = false;

const almacen = new QueueStore(NOMBRE_COLA);
const haySync = 'sync' in self.registration;

/**
 * Reenvía la cola dentro del candado. En el evento sync el error se vuelve a
 * lanzar para que el navegador reintente; en los demás disparadores se atrapa.
 */
export function reenviar(origen: OrigenReenvio): Promise<void> {
  const turno = enTurno(reenviarCola);
  return origen === 'sync' ? turno : turno.catch(() => undefined);
}

// Sin la API de sincronización (Safari, Firefox), Workbox llama a onSync al
// construirse, es decir, en cada arranque del SW
const cola = new Queue(NOMBRE_COLA, {
  maxRetentionTime: RETENCION_MINUTOS,
  onSync: () => reenviar(haySync ? 'sync' : 'arranque'),
});

// ---------------------------------------------------------------------
// Utilidades
// ---------------------------------------------------------------------
const esObjeto = (dato: unknown): dato is Record<string, unknown> =>
  typeof dato === 'object' && dato !== null && !Array.isArray(dato);

/** Array.isArray deja los elementos como any: aquí quedan como unknown */
const comoLista = (dato: unknown): unknown[] | null => (Array.isArray(dato) ? (dato as unknown[]) : null);

function leerMetadatos(dato: unknown): MetadatosEnvio {
  const meta = esObjeto(dato) ? dato : {};
  return {
    id: typeof meta.id === 'string' ? meta.id : '',
    usuarioId: typeof meta.usuarioId === 'number' ? meta.usuarioId : null,
    descripcion: typeof meta.descripcion === 'string' ? meta.descripcion : 'Cambio pendiente',
    silencioso: meta.silencioso === true,
    creado: typeof meta.creado === 'number' ? meta.creado : 0,
  };
}

const estaVencida = (timestamp: number, ahora: number): boolean => ahora - timestamp > RETENCION_MS;

/** El mismo recurso: la misma URL con cualquier método; en avisos, cualquier /api/notificaciones/… */
function claveRecurso(url: string): string {
  try {
    const u = new URL(url);
    if (u.pathname.startsWith('/api/notificaciones/')) return `${u.origin}/api/notificaciones/`;
    return `${u.origin}${u.pathname}${u.search}`;
  } catch {
    return url;
  }
}

async function fetchConLimite(peticion: Request, control: AbortController): Promise<Response> {
  const temporizador = setTimeout(() => control.abort(), LIMITE_REENVIO_MS);
  try {
    return await fetch(peticion, { signal: control.signal });
  } finally {
    clearTimeout(temporizador);
  }
}

async function motivoDe(respuesta: Response): Promise<string> {
  try {
    const datos: unknown = await respuesta.clone().json();
    if (esObjeto(datos) && typeof datos.message === 'string' && datos.message.trim()) return datos.message.trim();
  } catch {
    // sin JSON
  }
  return `El servidor lo rechazó (código ${respuesta.status})`;
}

function anotarRechazo(resumen: EstadoCola, meta: MetadatosEnvio, motivo: string, status: number): void {
  if (!meta.silencioso) resumen.rechazados.push({ id: meta.id, descripcion: meta.descripcion, motivo, status });
}

/** Pendientes que la persona ve (las estadísticas silenciosas no cuentan) */
export async function contarPendientes(): Promise<number> {
  const ahora = Date.now();
  let total = enVuelo && !enVuelo.silencioso ? 1 : 0;
  for (const entrada of await almacen.getAll()) {
    if (!estaVencida(entrada.timestamp, ahora) && !leerMetadatos(entrada.metadata).silencioso) total += 1;
  }
  return total;
}

async function hayPendienteSobre(url: string): Promise<boolean> {
  const recurso = claveRecurso(url);
  if (enVuelo?.recurso === recurso) return true;
  const ahora = Date.now();
  return (await almacen.getAll()).some(
    (entrada) => !estaVencida(entrada.timestamp, ahora) && claveRecurso(entrada.requestData.url) === recurso
  );
}

/** Borra del almacén las entradas que cumplen el criterio. Devuelve las que no estaban vencidas */
async function quitarEntradas(criterio: (usuarioId: number | null) => boolean): Promise<MetadatosEnvio[]> {
  const ahora = Date.now();
  const quitadas: MetadatosEnvio[] = [];
  for (const entrada of await almacen.getAll()) {
    const meta = leerMetadatos(entrada.metadata);
    if (!criterio(meta.usuarioId)) continue;
    await almacen.deleteEntry(entrada.id);
    if (!estaVencida(entrada.timestamp, ahora)) quitadas.push(meta);
  }
  return quitadas;
}

/** Tira las que pasaron de 72 h y devuelve cuántas veía la persona */
async function quitarVencidas(): Promise<number> {
  const ahora = Date.now();
  let vencidas = 0;
  for (const entrada of await almacen.getAll()) {
    if (!estaVencida(entrada.timestamp, ahora)) continue;
    await almacen.deleteEntry(entrada.id);
    if (!leerMetadatos(entrada.metadata).silencioso) vencidas += 1;
  }
  return vencidas;
}

async function avisarPendientes(): Promise<void> {
  await difundir({ type: 'PIER_COLA', pendientes: await contarPendientes(), enviados: [], rechazados: [], descartados: 0, vencidos: 0 });
}

/**
 * Difunde el resumen a todas las ventanas. Si no había ninguna (la app
 * estaba cerrada, p. ej. el sync del navegador), lo guarda para avisarlo en
 * el siguiente arranque (PIER_ESTADO → ultimoEnvio).
 */
async function informar(resumen: EstadoCola): Promise<void> {
  const ventanas = await difundir({ type: 'PIER_COLA', ...resumen });
  const huboAlgo =
    resumen.enviados.length > 0 || resumen.rechazados.length > 0 || resumen.descartados > 0 || resumen.vencidos > 0;
  if (huboAlgo && ventanas === 0) {
    try {
      await guardarUltimoEnvio(resumen);
    } catch {
      // sin espacio: el aviso se pierde, el envío no
    }
  }
}

// ---------------------------------------------------------------------
// Reenvío (siempre dentro del candado, en orden, de uno en uno)
// ---------------------------------------------------------------------
async function reenviarCola(): Promise<void> {
  const resumen: EstadoCola = { pendientes: 0, enviados: [], rechazados: [], descartados: 0, vencidos: 0 };
  try {
    resumen.vencidos = await quitarVencidas();
    for (;;) {
      // Un cierre de sesión pidió parar: lo de esa persona lo tira el descarte que sigue
      if (cortePorSesion) break;
      const entrada = await cola.shiftRequest();
      if (!entrada) break;
      const meta = leerMetadatos(entrada.metadata);
      const control = new AbortController();
      enVuelo = { recurso: claveRecurso(entrada.request.url), silencioso: meta.silencioso, usuarioId: meta.usuarioId, control };
      try {
        let respuesta: Response;
        try {
          respuesta = await fetchConLimite(entrada.request.clone(), control);
        } catch (error) {
          // Falla de red (o corte por cierre de sesión): vuelve a la cabeza y
          // el navegador reintenta después; tras un cierre, el descarte la tira
          await cola.unshiftRequest(entrada);
          throw error;
        }
        if (respuesta.ok || (respuesta.status === 404 && entrada.request.method === 'DELETE')) {
          // 404 de un DELETE: el estado ya es el buscado
          if (!meta.silencioso) resumen.enviados.push(meta.id);
        } else if (respuesta.status === 429 || respuesta.status >= 500) {
          await cola.unshiftRequest(entrada);
          throw new Error(`El servidor respondió ${respuesta.status}; se reintentará`);
        } else if (respuesta.status === 401) {
          // Sesión terminada: se descarta todo lo de esa persona
          anotarRechazo(resumen, meta, MOTIVO_SESION, 401);
          if (meta.usuarioId !== null) {
            const deLaPersona = meta.usuarioId;
            for (const otra of await quitarEntradas((usuarioId) => usuarioId === deLaPersona)) {
              anotarRechazo(resumen, otra, MOTIVO_SESION, 401);
            }
          }
        } else {
          anotarRechazo(resumen, meta, await motivoDe(respuesta), respuesta.status);
        }
      } finally {
        enVuelo = null;
      }
    }
  } finally {
    resumen.pendientes = await contarPendientes();
    await informar(resumen);
  }
}

/**
 * Cierre de sesión con una sesión guardada: corta ya el envío en curso si
 * es de una persona con sesión (el de un visitante sigue) y el reenvío no
 * toma otra entrada hasta el descarte que sigue en el candado. Sin esto, el
 * descarte esperaba a que el servidor respondiera (hasta 90 s) y el cambio
 * llegaba aunque la persona eligiera «Salir sin enviarlos».
 */
export function cortarReenvioPorSesion(): void {
  cortePorSesion = true;
  if (enVuelo && enVuelo.usuarioId !== null) enVuelo.control.abort();
}

/**
 * Descarta, dentro del candado, las entradas cuyo usuarioId cumple el
 * criterio (eventos de sesión). Devuelve cuántas veía la persona.
 */
export function descartarEntradas(criterio: (usuarioId: number | null) => boolean): Promise<number> {
  return enTurno(async () => {
    try {
      const quitadas = await quitarEntradas(criterio);
      const descartados = quitadas.filter((meta) => !meta.silencioso).length;
      if (quitadas.length > 0) await avisarPendientes();
      return descartados;
    } finally {
      // Lo de personas con sesión ya salió de la cola: los reenvíos siguen
      cortePorSesion = false;
    }
  });
}

// ---------------------------------------------------------------------
// Reflejo en las copias de la persona (con el mismo X-Pier-Guardado)
// ---------------------------------------------------------------------
async function modificarCopia(cache: Cache, clave: Request, cambiar: (datos: Record<string, unknown>) => boolean): Promise<void> {
  const copia = await cache.match(clave);
  if (!copia) return;
  let datos: unknown;
  try {
    datos = await copia.clone().json();
  } catch {
    return;
  }
  if (!esObjeto(datos) || !cambiar(datos)) return;
  await cache.put(
    clave,
    new Response(JSON.stringify(datos), { status: copia.status, statusText: copia.statusText, headers: copia.headers })
  );
}

/** La fila del producto en la copia de /api/productos (la de la persona o la pública) */
async function buscarProducto(propia: Cache, clavesPropias: readonly Request[], productoId: number): Promise<Record<string, unknown> | null> {
  const lugares: { cache: Cache; clave: Request }[] = clavesPropias
    .filter((clave) => new URL(clave.url).pathname === '/api/productos')
    .map((clave) => ({ cache: propia, clave }));
  if (await caches.has(CACHE_PUBLICA)) {
    const publica = await caches.open(CACHE_PUBLICA);
    for (const clave of await publica.keys()) {
      if (new URL(clave.url).pathname === '/api/productos') lugares.push({ cache: publica, clave });
    }
  }
  for (const { cache, clave } of lugares) {
    const copia = await cache.match(clave);
    if (!copia) continue;
    try {
      const datos: unknown = await copia.json();
      const productos = esObjeto(datos) ? comoLista(datos.productos) : null;
      const fila = productos?.find((producto) => esObjeto(producto) && Number(producto.id) === productoId);
      if (esObjeto(fila)) return fila;
    } catch {
      // copia ilegible: se sigue con la siguiente
    }
  }
  return null;
}

async function reflejarFavorito(cache: Cache, claves: readonly Request[], productoId: number, guardar: boolean): Promise<void> {
  const producto = guardar ? await buscarProducto(cache, claves, productoId) : null;
  for (const clave of claves) {
    const ruta = new URL(clave.url).pathname;
    if (ruta === '/api/favoritos/ids') {
      await modificarCopia(cache, clave, (datos) => {
        const actuales = comoLista(datos.ids);
        if (!actuales) return false;
        const ids = actuales.filter((id) => Number(id) !== productoId);
        datos.ids = guardar ? [...ids, productoId] : ids;
        return true;
      });
    } else if (ruta === '/api/favoritos') {
      await modificarCopia(cache, clave, (datos) => {
        const favoritos = comoLista(datos.favoritos);
        if (!favoritos) return false;
        const resto = favoritos.filter((fila) => !(esObjeto(fila) && Number(fila.id) === productoId));
        if (!guardar) {
          datos.favoritos = resto;
          return true;
        }
        // Sin el producto en la copia del catálogo, solo cambian los ids
        if (!producto) return false;
        const fila: Record<string, unknown> = { favorito_id: 0, agregado_el: new Date().toISOString() };
        for (const campo of CAMPOS_FAVORITO) fila[campo] = producto[campo] ?? null;
        datos.favoritos = [fila, ...resto];
        return true;
      });
    }
  }
}

async function reflejarAvisos(cache: Cache, claves: readonly Request[], avisoId: number | null): Promise<void> {
  for (const clave of claves) {
    if (new URL(clave.url).pathname !== '/api/notificaciones') continue;
    await modificarCopia(cache, clave, (datos) => {
      const avisos = comoLista(datos.notificaciones);
      if (!avisos) return false;
      if (avisoId === null) {
        for (const aviso of avisos) if (esObjeto(aviso)) aviso.leida = true;
        datos.no_leidas = 0;
        return true;
      }
      const aviso = avisos.find((n) => esObjeto(n) && Number(n.id) === avisoId);
      if (!esObjeto(aviso)) return false;
      const yaLeido = aviso.leida === true;
      aviso.leida = true;
      if (!yaLeido && typeof datos.no_leidas === 'number') datos.no_leidas = Math.max(0, datos.no_leidas - 1);
      return true;
    });
  }
}

async function reflejarCorazon(cache: Cache, claves: readonly Request[], publicacionId: number, meEncanta: boolean): Promise<void> {
  for (const clave of claves) {
    if (new URL(clave.url).pathname !== '/api/publicaciones/feed') continue;
    await modificarCopia(cache, clave, (datos) => {
      const publicaciones = comoLista(datos.publicaciones);
      const publicacion = publicaciones?.find((p) => esObjeto(p) && Number(p.id) === publicacionId);
      if (!esObjeto(publicacion) || publicacion.me_encanta === meEncanta) return false;
      publicacion.me_encanta = meEncanta;
      const corazones = typeof publicacion.corazones === 'number' ? publicacion.corazones : 0;
      publicacion.corazones = Math.max(0, corazones + (meEncanta ? 1 : -1));
      return true;
    });
  }
}

async function reflejarEnCopias(usuarioId: number, metodo: string, pathname: string): Promise<void> {
  const nombre = cachePrivada(usuarioId);
  if (!(await caches.has(nombre))) return;
  const cache = await caches.open(nombre);
  const claves = await cache.keys();

  const favorito = FAVORITO.exec(pathname);
  if (favorito) return reflejarFavorito(cache, claves, Number(favorito[1]), metodo === 'POST');
  const aviso = AVISO_LEIDO.exec(pathname);
  if (aviso) return reflejarAvisos(cache, claves, Number(aviso[1]));
  if (AVISOS_TODOS.test(pathname)) return reflejarAvisos(cache, claves, null);
  const corazon = CORAZON.exec(pathname);
  if (corazon) return reflejarCorazon(cache, claves, Number(corazon[1]), metodo === 'PUT');
  // Comentarios, contacto, búsquedas y clics no tienen copia que cambiar
}

// ---------------------------------------------------------------------
// Ruta 8
// ---------------------------------------------------------------------
async function encolar(peticion: Request, encolable: Encolable, evento: ExtendableEvent): Promise<Response> {
  const id = crypto.randomUUID();
  const usuarioId = leerJwt(peticion.headers.get('Authorization'))?.usuarioId ?? (await leerSesionGuardada())?.usuarioId ?? null;
  const metadatos: MetadatosEnvio = {
    id,
    usuarioId,
    descripcion: encolable.descripcion,
    silencioso: encolable.silencioso,
    creado: Date.now(),
  };
  const { pathname } = new URL(peticion.url);
  await cola.pushRequest({ request: peticion, metadata: metadatos });
  if (usuarioId !== null) {
    try {
      await reflejarEnCopias(usuarioId, peticion.method, pathname);
    } catch {
      // sin copia que cambiar: el envío sigue en la cola
    }
  }
  alargarEvento(evento, avisarPendientes());
  return respuestaEncolada(id, CORAZON.test(pathname) ? peticion.method === 'PUT' : null);
}

/**
 * Una operación de ENCOLABLES: si la cola ya tiene algo sobre el mismo
 * recurso, va al final sin intentar la red (y se lanza el reenvío); si no,
 * a la red, y si falla, a la cola. En los dos casos responde 202.
 */
export async function encolarOEnviar(peticion: Request, encolable: Encolable, evento: ExtendableEvent): Promise<Response> {
  // La copia va antes de enviar: el cuerpo se consume al enviarlo
  const copia = peticion.clone();
  if (await hayPendienteSobre(peticion.url)) {
    const respuesta = await encolar(copia, encolable, evento);
    alargarEvento(evento, reenviar('app'));
    return respuesta;
  }
  try {
    return await fetch(peticion);
  } catch {
    return encolar(copia, encolable, evento);
  }
}
