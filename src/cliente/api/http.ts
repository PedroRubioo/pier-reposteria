// Cliente HTTP del área cliente (Diseno_Panel_Cliente.md §4.0). Lo usan
// todas las páginas y el layout; las excepciones que no cambian son
// feed/api.ts (pedirFeed), hooks/useCodigoAlexa.ts y utils/demandaNoAtendida.ts.
//
// - Pone Authorization si hay sesión y Content-Type cuando hay cuerpo. Los
//   GET públicos (catálogo, promociones, contenido…) van SIN token: así el
//   service worker los guarda en la caché compartida y el catálogo del
//   cliente usa la misma copia que el sitio público (Diseno_PWA.md §3.2).
// - Lanza ErrorApi si la respuesta no es ok o success no es true, con el
//   mensaje del servidor o uno en español según el código. Sin conexión, el
//   service worker responde un 503 con `codigo` SIN_CONEXION_* y su mensaje.
// - Un 401 con sesión la cierra y lleva a /login (el JWT dura 7 días y
//   nada lo revisaba: el cliente veía páginas vacías).

import { esRutaApiPublica } from '../../pwa/rutasApi';

export const URL_API: string = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const CLAVE_TOKEN = 'pierreposteria_token';
const CLAVE_USUARIO = 'pierreposteria_current_user';

export const MENSAJE_SIN_CONEXION = 'No hay conexión con el servidor. Revisa tu internet e inténtalo de nuevo.';
export const MENSAJE_SESION_TERMINADA = 'Tu sesión terminó. Vuelve a iniciar sesión.';

export class ErrorApi extends Error {
  /** 0 = sin conexión */
  readonly status: number;
  /** datos.codigo, p. ej. 'COBRO_DEVUELTO' */
  readonly codigo: string | null;
  readonly datos: Record<string, unknown>;

  constructor(message: string, status: number, datos: Record<string, unknown>) {
    super(message);
    this.name = 'ErrorApi';
    this.status = status;
    this.codigo = typeof datos.codigo === 'string' ? datos.codigo : null;
    this.datos = datos;
  }
}

export interface OpcionesApi {
  metodo?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  cuerpo?: unknown;
  signal?: AbortSignal;
}

/** Token de la sesión, o null (también si el almacenamiento no está disponible) */
export const leerToken = (): string | null => {
  try {
    return localStorage.getItem(CLAVE_TOKEN);
  } catch {
    return null;
  }
};

/** Borra la sesión y lleva a /login (la recarga deja el contexto sin usuario) */
export const cerrarSesionVencida = (): void => {
  try {
    localStorage.removeItem(CLAVE_TOKEN);
    localStorage.removeItem(CLAVE_USUARIO);
  } catch {
    // almacenamiento no disponible: la redirección basta
  }
  if (window.location.pathname !== '/login') window.location.assign('/login');
};

/** Mensaje para la persona cuando el servidor no mandó uno */
export const mensajePorEstado = (status: number): string => {
  if (status === 0) return MENSAJE_SIN_CONEXION;
  if (status === 429) return 'Vas muy rápido. Espera un momento e inténtalo de nuevo.';
  if (status === 413) return 'La foto pesa más de 5 MB.';
  if (status >= 500) return 'El servidor tuvo un problema. Inténtalo de nuevo.';
  return 'Ocurrió un error. Inténtalo de nuevo.';
};

/** Convierte la respuesta ya leída en datos o en ErrorApi (lo comparten fetch y la subida de fotos) */
export function resolverRespuesta<T>(status: number, ok: boolean, datos: Record<string, unknown>, conToken: boolean): T {
  if (status === 401 && conToken) {
    cerrarSesionVencida();
    throw new ErrorApi(MENSAJE_SESION_TERMINADA, 401, datos);
  }
  if (!ok || datos.success !== true) {
    const mensaje = typeof datos.message === 'string' && datos.message.trim() ? datos.message : mensajePorEstado(status);
    throw new ErrorApi(mensaje, status, datos);
  }
  return datos as T;
}

/** ruta = '/api/…'. Lanza ErrorApi si la respuesta no es ok o success no es true */
export async function pedirApi<T>(ruta: string, opciones: OpcionesApi = {}): Promise<T> {
  const metodo = opciones.metodo ?? 'GET';
  const publica = metodo === 'GET' && esRutaApiPublica(ruta);
  const cabeceras: Record<string, string> = {};
  const token = leerToken();
  if (token && !publica) cabeceras.Authorization = `Bearer ${token}`;

  let body: string | undefined;
  if (opciones.cuerpo !== undefined) {
    cabeceras['Content-Type'] = 'application/json';
    body = JSON.stringify(opciones.cuerpo);
  }

  let respuesta: Response;
  try {
    respuesta = await fetch(`${URL_API}${ruta}`, {
      method: metodo,
      headers: cabeceras,
      body,
      signal: opciones.signal,
    });
  } catch (error) {
    if (esCancelacion(error)) throw error;
    throw new ErrorApi(MENSAJE_SIN_CONEXION, 0, {});
  }

  let datos: Record<string, unknown> = {};
  try {
    const leido: unknown = await respuesta.json();
    if (leido !== null && typeof leido === 'object' && !Array.isArray(leido)) datos = leido as Record<string, unknown>;
  } catch (error) {
    if (esCancelacion(error)) throw error;
    datos = {};
  }

  return resolverRespuesta<T>(respuesta.status, respuesta.ok, datos, token !== null && !publica);
}

export const mensajeError = (error: unknown): string =>
  error instanceof Error && error.message ? error.message : 'Ocurrió un error. Inténtalo de nuevo.';

/** true si la petición se canceló a propósito (AbortController): no es un error que mostrar */
export const esCancelacion = (error: unknown): boolean =>
  (error instanceof DOMException || error instanceof Error) && error.name === 'AbortError';
