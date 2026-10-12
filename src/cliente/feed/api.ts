// Cliente HTTP del feed (/api/publicaciones), compartido por el inicio del
// cliente y la página del personal. Si la sesión venció (401), cierra la
// sesión y manda a /login en vez de dejar el feed congelado.

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
const CLAVE_TOKEN = 'pierreposteria_token';
const CLAVE_USUARIO = 'pierreposteria_current_user';

export const URL_API = API_URL;

export class ErrorFeed extends Error {
  readonly status: number;
  readonly codigo: string | null;
  readonly datos: Record<string, unknown>;

  constructor(message: string, status: number, datos: Record<string, unknown>) {
    super(message);
    this.name = 'ErrorFeed';
    this.status = status;
    this.codigo = typeof datos.codigo === 'string' ? datos.codigo : null;
    this.datos = datos;
  }
}

export const leerToken = (): string | null => {
  try {
    return localStorage.getItem(CLAVE_TOKEN);
  } catch {
    return null;
  }
};

const cerrarSesionVencida = () => {
  try {
    localStorage.removeItem(CLAVE_TOKEN);
    localStorage.removeItem(CLAVE_USUARIO);
  } catch {
    // almacenamiento no disponible: la redirección basta
  }
  if (window.location.pathname !== '/login') window.location.assign('/login');
};

interface OpcionesPeticion {
  metodo?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  cuerpo?: unknown;
  formulario?: FormData;
  signal?: AbortSignal;
}

/** Llama a /api/publicaciones<ruta>; lanza ErrorFeed si success no es true */
export async function pedirFeed<T>(ruta: string, opciones: OpcionesPeticion = {}): Promise<T> {
  const cabeceras: Record<string, string> = {};
  const t = leerToken();
  if (t) cabeceras.Authorization = `Bearer ${t}`;

  let body: BodyInit | undefined;
  if (opciones.formulario) {
    body = opciones.formulario;
  } else if (opciones.cuerpo !== undefined) {
    cabeceras['Content-Type'] = 'application/json';
    body = JSON.stringify(opciones.cuerpo);
  }

  let respuesta: Response;
  try {
    respuesta = await fetch(`${API_URL}/api/publicaciones${ruta}`, {
      method: opciones.metodo ?? 'GET',
      headers: cabeceras,
      body,
      signal: opciones.signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    throw new ErrorFeed('No hay conexión con el servidor. Revisa tu internet e inténtalo de nuevo.', 0, {});
  }

  let datos: Record<string, unknown> = {};
  try {
    datos = (await respuesta.json()) as Record<string, unknown>;
  } catch {
    datos = {};
  }

  if (respuesta.status === 401) {
    cerrarSesionVencida();
    throw new ErrorFeed('Tu sesión terminó. Vuelve a iniciar sesión.', 401, datos);
  }

  if (!respuesta.ok || datos.success !== true) {
    const mensaje = typeof datos.message === 'string' && datos.message
      ? datos.message
      : respuesta.status === 429
        ? 'Vas muy rápido. Espera un momento e inténtalo de nuevo.'
        : 'Ocurrió un error. Inténtalo de nuevo.';
    throw new ErrorFeed(mensaje, respuesta.status, datos);
  }

  return datos as T;
}

export const mensajeErrorFeed = (error: unknown): string =>
  error instanceof Error ? error.message : 'Ocurrió un error. Inténtalo de nuevo.';

/**
 * URL de Cloudinary con un ancho máximo (para srcset). Solo transforma
 * imágenes de res.cloudinary.com; cualquier otra URL se devuelve igual.
 */
export function urlConAncho(url: string, ancho: number): string {
  const marca = '/image/upload/';
  const i = url.indexOf(marca);
  if (!url.startsWith('https://res.cloudinary.com/') || i === -1) return url;
  return `${url.slice(0, i + marca.length)}w_${ancho},c_limit,q_auto,f_auto/${url.slice(i + marca.length)}`;
}

/** Avisa al encabezado del cliente que el carrito cambió (contador al instante) */
export const avisarCarritoActualizado = () => {
  window.dispatchEvent(new Event('pier:carrito-actualizado'));
};
