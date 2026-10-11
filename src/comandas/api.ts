// Cliente HTTP del módulo de comandas.
//
// Centraliza lo que en el resto del panel se repite página por página:
// token, JSON, errores con su código y, sobre todo, la sesión vencida. Una
// tableta de cocina puede quedarse abierta días: si el backend responde
// 401, aquí se cierra la sesión y se manda a /login en lugar de dejar la
// lista congelada en silencio.

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
const CLAVE_TOKEN = 'pierreposteria_token';
const CLAVE_USUARIO = 'pierreposteria_current_user';

export class ErrorComandas extends Error {
  readonly status: number;
  readonly codigo: string | null;
  readonly errores: string[];
  /** Cuerpo completo de la respuesta (p. ej. version_actual en un 409) */
  readonly datos: Record<string, unknown>;

  constructor(message: string, status: number, datos: Record<string, unknown>) {
    super(message);
    this.name = 'ErrorComandas';
    this.status = status;
    this.codigo = typeof datos.codigo === 'string' ? datos.codigo : null;
    this.errores = Array.isArray(datos.errores) ? datos.errores.filter((e): e is string => typeof e === 'string') : [];
    this.datos = datos;
  }
}

const token = (): string | null => {
  try {
    return localStorage.getItem(CLAVE_TOKEN);
  } catch {
    return null;
  }
};

/** Sesión vencida o cuenta desactivada: limpiar y volver al login */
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
  /** Para subir archivos: se manda tal cual y sin Content-Type */
  formulario?: FormData;
  signal?: AbortSignal;
}

/**
 * Llama a /api/comandas<ruta>. Devuelve el JSON si success es true; si no,
 * lanza ErrorComandas con el mensaje del backend.
 */
export async function pedir<T>(ruta: string, opciones: OpcionesPeticion = {}): Promise<T> {
  const cabeceras: Record<string, string> = {};
  const t = token();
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
    respuesta = await fetch(`${API_URL}/api/comandas${ruta}`, {
      method: opciones.metodo ?? 'GET',
      headers: cabeceras,
      body,
      signal: opciones.signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    throw new ErrorComandas('No hay conexión con el servidor. Revisa tu internet e inténtalo de nuevo.', 0, {});
  }

  let datos: Record<string, unknown> = {};
  try {
    datos = (await respuesta.json()) as Record<string, unknown>;
  } catch {
    datos = {};
  }

  if (respuesta.status === 401) {
    cerrarSesionVencida();
    throw new ErrorComandas('Tu sesión terminó. Vuelve a iniciar sesión.', 401, datos);
  }

  if (!respuesta.ok || datos.success !== true) {
    const mensaje = typeof datos.message === 'string' && datos.message
      ? datos.message
      : respuesta.status === 429
        ? 'Demasiadas solicitudes seguidas. Espera un momento.'
        : 'Ocurrió un error. Inténtalo de nuevo.';
    throw new ErrorComandas(mensaje, respuesta.status, datos);
  }

  return datos as T;
}

/** Mensaje legible de cualquier error capturado */
export const mensajeError = (error: unknown): string =>
  error instanceof Error ? error.message : 'Ocurrió un error. Inténtalo de nuevo.';
