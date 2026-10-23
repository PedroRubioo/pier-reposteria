// =====================================================================
// Módulos por rol (Diseno_PWA.md §2.6) y ruta 16 (código fuera de la
// precarga).
//
// El build calcula con el grafo de Rollup qué archivos de assets/panel/ y
// de las librerías pesadas necesita cada rol, y los incrusta en el sw.js de
// ESA versión (virtual:pier-modulos-por-rol): nunca se mezclan listas y
// versiones. El SW los descarga en pier-modulos:
//  - al iniciar sesión y en cada arranque con sesión (PIER_SESION);
//  - en el install de cada versión nueva, para el rol de la sesión guardada:
//    si al tope de 60 s faltan archivos, el install se rechaza y la versión
//    anterior sigue completa (se reintenta en la siguiente revisión).
// Nunca para visitantes sin sesión.
// =====================================================================
import { MODULOS_POR_ROL, MODULOS_TODOS, VERSION } from 'virtual:pier-modulos-por-rol';
import { registerRoute } from 'workbox-routing';
import { CacheFirst } from 'workbox-strategies';
import { CacheableResponsePlugin } from 'workbox-cacheable-response';
import type { WorkboxPlugin } from 'workbox-core/types';
import type { UserRole } from '../../types/user';
import type { EstadoModulos } from '../protocolo';
import { CACHE_MODULOS } from './nombres';
import { difundir } from './respuestas';
import { leerSesionGuardada } from './sesion';

declare const self: ServiceWorkerGlobalScope;

export { VERSION };

const A_LA_VEZ = 4;
const AVISO_CADA = 8;
const TOPE_INSTALACION_MS = 60_000;

/** Un solo calentado por rol a la vez */
const enCurso = new Map<UserRole, Promise<EstadoModulos>>();
/** Avance del último calentado de cada rol (en este arranque del SW) */
const avances = new Map<UserRole, EstadoModulos>();

const listaDe = (rol: UserRole): readonly string[] => MODULOS_POR_ROL[rol] ?? [];

/** Solo se guarda lo que de verdad es JS o CSS: un servidor podría responder un archivo que ya no existe con HTML */
const esCodigo = (respuesta: Response): boolean => {
  const tipo = respuesta.headers.get('content-type') ?? '';
  return tipo.includes('javascript') || tipo.includes('css');
};

async function descargar(cache: Cache, url: string): Promise<boolean> {
  try {
    const respuesta = await fetch(url);
    if (!respuesta.ok || !esCodigo(respuesta)) return false;
    await cache.put(url, respuesta);
    return true;
  } catch {
    return false;
  }
}

async function calentar(rol: UserRole): Promise<EstadoModulos> {
  const lista = listaDe(rol);
  const cache = await caches.open(CACHE_MODULOS);
  const faltan: string[] = [];
  for (const url of lista) {
    if (!(await cache.match(url, { ignoreVary: true }))) faltan.push(url);
  }

  const avance: EstadoModulos = {
    version: VERSION,
    rol,
    total: lista.length,
    listos: lista.length - faltan.length,
    fallidos: 0,
    terminado: false,
  };
  avances.set(rol, avance);

  let siguiente = 0;
  let desdeAviso = 0;
  const trabajador = async (): Promise<void> => {
    while (siguiente < faltan.length) {
      const url = faltan[siguiente];
      siguiente += 1;
      // Un reintento; si vuelve a fallar, cuenta en fallidos
      const listo = (await descargar(cache, url)) || (await descargar(cache, url));
      if (listo) avance.listos += 1;
      else avance.fallidos += 1;
      desdeAviso += 1;
      if (desdeAviso >= AVISO_CADA) {
        desdeAviso = 0;
        await difundir({ type: 'PIER_MODULOS', ...avance });
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(A_LA_VEZ, faltan.length) }, trabajador));

  avance.terminado = true;
  await difundir({ type: 'PIER_MODULOS', ...avance });
  return { ...avance };
}

/** Descarga los archivos del rol que no están en pier-modulos (4 a la vez) */
export function calentarModulos(rol: UserRole): Promise<EstadoModulos> {
  const actual = enCurso.get(rol);
  if (actual) return actual;
  const promesa = calentar(rol).finally(() => enCurso.delete(rol));
  enCurso.set(rol, promesa);
  return promesa;
}

/** Estado de los módulos del rol: el avance en curso o lo que hay en la caché */
export async function estadoDeModulos(rol: UserRole): Promise<EstadoModulos> {
  const avance = avances.get(rol);
  if (avance && !avance.terminado) return { ...avance };
  const lista = listaDe(rol);
  const cache = await caches.open(CACHE_MODULOS);
  let listos = 0;
  for (const url of lista) {
    if (await cache.match(url, { ignoreVary: true })) listos += 1;
  }
  return { version: VERSION, rol, total: lista.length, listos, fallidos: lista.length - listos, terminado: true };
}

/**
 * install: con sesión guardada, la versión nueva solo queda en espera con
 * todos los módulos de su rol. Si no los completa en 60 s (o alguno falló
 * dos veces), el install se rechaza; lo ya descargado se conserva.
 */
export async function prepararInstalacion(): Promise<void> {
  const sesion = await leerSesionGuardada();
  if (!sesion) return; // sin sesión guardada, el install solo precarga
  let temporizador: ReturnType<typeof setTimeout> | undefined;
  const tope = new Promise<null>((resolver) => {
    temporizador = setTimeout(() => resolver(null), TOPE_INSTALACION_MS);
  });
  const resultado = await Promise.race([calentarModulos(sesion.rol), tope]);
  clearTimeout(temporizador);
  if (!resultado) throw new Error(`Pier SW ${VERSION}: los módulos de ${sesion.rol} no terminaron en 60 s; se reintentará`);
  if (resultado.fallidos > 0 || resultado.listos < resultado.total) {
    throw new Error(`Pier SW ${VERSION}: faltan ${resultado.total - resultado.listos} módulos de ${sesion.rol}; se reintentará`);
  }
}

/** activate: borra de pier-modulos lo que no es de esta versión (los nombres llevan hash) */
export async function limpiarModulosViejos(): Promise<void> {
  const vigentes = new Set(MODULOS_TODOS.map((ruta) => new URL(ruta, self.location.origin).href));
  const cache = await caches.open(CACHE_MODULOS);
  for (const clave of await cache.keys()) {
    if (!vigentes.has(clave.url)) await cache.delete(clave);
  }
}

const soloCodigo: WorkboxPlugin = {
  cacheWillUpdate: async ({ response }) => (esCodigo(response) ? response : null),
};

/** 16. Código del mismo origen fuera de la precarga: de la caché, sin caducidad ni tope */
export function registrarRutaModulos(): void {
  registerRoute(
    ({ url, request }) =>
      url.origin === self.location.origin &&
      url.pathname.startsWith('/assets/') &&
      (request.destination === 'script' || request.destination === 'style'),
    new CacheFirst({
      cacheName: CACHE_MODULOS,
      matchOptions: { ignoreVary: true },
      plugins: [new CacheableResponsePlugin({ statuses: [200] }), soloCodigo],
    })
  );
}
