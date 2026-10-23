// =====================================================================
// Sesión en el service worker (Diseno_PWA.md §2.5 y §2.8):
//  - la sesión guardada en pier-estado (/__pier/sesion), que usan la
//    precarga del install y la limpieza del activate;
//  - el último resumen de envíos (/__pier/ultimo-envio);
//  - el borrado de las cachés privadas y de las cachés viejas;
//  - la sesión vigente en memoria, para que una respuesta que llega tarde
//    no vuelva a crear la caché privada de quien ya cerró sesión.
// La identidad de cada petición sale de su JWT (src/pwa/jwt.ts).
// =====================================================================
import type { WorkboxPlugin } from 'workbox-core/types';
import type { UserRole } from '../../types/user';
import { esMensajeDelSw, esRolUsuario, type EstadoCola } from '../protocolo';
import {
  CACHE_ESTADO,
  CACHES_VIEJAS,
  CACHES_VIGENTES,
  PREFIJO_PRIVADO,
  URL_SESION,
  URL_ULTIMO_ENVIO,
  cachePrivada,
} from './nombres';

export interface SesionGuardada {
  usuarioId: number;
  rol: UserRole;
}

async function leerEstado(url: string): Promise<unknown> {
  try {
    const cache = await caches.open(CACHE_ESTADO);
    const respuesta = await cache.match(url);
    return respuesta ? ((await respuesta.json()) as unknown) : null;
  } catch {
    return null;
  }
}

async function guardarEstado(url: string, dato: unknown): Promise<void> {
  const cache = await caches.open(CACHE_ESTADO);
  await cache.put(
    url,
    new Response(JSON.stringify(dato), { headers: { 'Content-Type': 'application/json; charset=utf-8' } })
  );
}

async function borrarEstado(url: string): Promise<void> {
  try {
    const cache = await caches.open(CACHE_ESTADO);
    await cache.delete(url);
  } catch {
    // sin caché no hay nada que borrar
  }
}

export async function leerSesionGuardada(): Promise<SesionGuardada | null> {
  const dato = await leerEstado(URL_SESION);
  if (typeof dato !== 'object' || dato === null) return null;
  const { usuarioId, rol } = dato as Record<string, unknown>;
  if (typeof usuarioId !== 'number' || !Number.isInteger(usuarioId) || usuarioId <= 0 || !esRolUsuario(rol)) return null;
  return { usuarioId, rol };
}

export const guardarSesion = (sesion: SesionGuardada): Promise<void> =>
  guardarEstado(URL_SESION, { usuarioId: sesion.usuarioId, rol: sesion.rol });

export const borrarSesionGuardada = (): Promise<void> => borrarEstado(URL_SESION);

export async function leerUltimoEnvio(): Promise<EstadoCola | null> {
  const dato = await leerEstado(URL_ULTIMO_ENVIO);
  if (typeof dato !== 'object' || dato === null) return null;
  const mensaje: unknown = { ...(dato as Record<string, unknown>), type: 'PIER_COLA' };
  if (!esMensajeDelSw(mensaje) || mensaje.type !== 'PIER_COLA') return null;
  const { pendientes, enviados, rechazados, descartados, vencidos } = mensaje;
  return { pendientes, enviados, rechazados, descartados, vencidos };
}

export const guardarUltimoEnvio = (estado: EstadoCola): Promise<void> => guardarEstado(URL_ULTIMO_ENVIO, estado);

export const borrarUltimoEnvio = (): Promise<void> => borrarEstado(URL_ULTIMO_ENVIO);

// ---------------------------------------------------------------------
// Sesión vigente en memoria (§2.5). Un GET que salió con el token de quien
// cierra sesión (p. ej. la campana, con Render dormido) puede responder
// después del borrado: al guardarse, volvería a crear pier-privado-u{id}
// sin sesión. Los mensajes de sesión se anotan en cuanto llegan y una
// respuesta así ya no se guarda.
// ---------------------------------------------------------------------

/** Sube con cada cierre de sesión y con cada cambio de persona */
let generacion = 0;
/** undefined: todavía no se sabe (el SW acaba de arrancar); null: sin sesión */
let usuarioVigente: number | null | undefined;
/** Generación en la que salió cada petición a la red */
const generacionDe = new WeakMap<ExtendableEvent, number>();

/** PIER_SESION (usuarioId) y PIER_SESION_CERRADA (null), al llegar el mensaje */
export function anotarSesion(usuarioId: number | null): void {
  const otraPersona = typeof usuarioVigente === 'number' && usuarioVigente !== usuarioId;
  if (usuarioId === null || otraPersona) generacion += 1;
  usuarioVigente = usuarioId;
}

/**
 * Plugin de pier-privado-u{usuarioId}: no guarda la respuesta de una
 * petición que salió antes de un cierre de sesión o de un cambio de
 * persona, salvo que esa persona sea la de la sesión vigente. Si la copia
 * se guardó justo mientras llegaba el mensaje, borra la caché completa.
 * Va al final de la lista: su cacheDidUpdate corre después de los demás.
 */
export function soloSesionVigente(usuarioId: number): WorkboxPlugin {
  const deOtraSesion = (evento: ExtendableEvent): boolean =>
    generacionDe.get(evento) !== generacion && usuarioVigente !== undefined && usuarioVigente !== usuarioId;
  return {
    requestWillFetch: async ({ request, event }) => {
      generacionDe.set(event, generacion);
      return request;
    },
    cacheWillUpdate: async ({ response, event }) => (deOtraSesion(event) ? null : response),
    cacheDidUpdate: async ({ cacheName, event }) => {
      if (deOtraSesion(event)) await caches.delete(cacheName);
    },
  };
}

/** Borra las pier-privado-u* salvo la de `conservar` (null: todas) */
export async function borrarCachesPrivadas(conservar: number | null): Promise<void> {
  const propia = conservar === null ? null : cachePrivada(conservar);
  for (const nombre of await caches.keys()) {
    if (nombre.startsWith(PREFIJO_PRIVADO) && nombre !== propia) await caches.delete(nombre);
  }
}

/**
 * activate (§2.9): borra las cachés del SW anterior (fuentes, imágenes
 * opacas, API sin X-Pier-Guardado), cualquier pier-* que no esté vigente y
 * las pier-privado-u* ajenas a la sesión guardada. Solo borra.
 */
export async function limpiarCachesAlActivar(): Promise<void> {
  const sesion = await leerSesionGuardada();
  const propia = sesion ? cachePrivada(sesion.usuarioId) : null;
  for (const nombre of await caches.keys()) {
    if (!nombre.startsWith('pier-')) continue; // la precarga de Workbox la limpia cleanupOutdatedCaches
    const sobra = nombre.startsWith(PREFIJO_PRIVADO)
      ? nombre !== propia
      : CACHES_VIEJAS.includes(nombre) || !CACHES_VIGENTES.includes(nombre);
    if (sobra) await caches.delete(nombre);
  }
}
