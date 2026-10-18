import type { IdBloque } from './catalogo';
import { esObjeto } from './normalizar';

// Cliente HTTP del contenido del sitio (/api/contenido).
//  - GET  /            público: lo piden todas las páginas (sin token).
//  - PUT  /            publicar: solo dirección general, con su token.
//  - POST /imagen      subir una foto: solo dirección general, con progreso.
// Una sesión vencida (401) NO redirige al login desde aquí: el editor guarda
// el borrador en localStorage y decide qué mostrar (ErrorContenido.status).

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
const RUTA_CONTENIDO = `${API_URL}/api/contenido`;
const CLAVE_TOKEN = 'pierreposteria_token';

const SIN_CONEXION = 'No hay conexión con el servidor. Revisa tu internet e inténtalo de nuevo.';

/** Peso máximo de una foto (el backend responde 413 si se pasa) */
export const MAX_BYTES_IMAGEN = 10 * 1024 * 1024;

/** Tipos de foto que acepta POST /api/contenido/imagen */
export const TIPOS_IMAGEN = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'] as const;

/** Para el atributo accept del <input type="file"> (HEIC por extensión: algunos navegadores no le ponen tipo) */
export const ACEPTAR_IMAGENES = `${TIPOS_IMAGEN.join(',')},.heic,.heif`;

/** Respuesta de GET y de PUT: { [bloque]: valor } y { [bloque]: fecha ISO } */
export interface RespuestaContenido {
  contenido: Record<string, unknown>;
  actualizado: Record<string, string>;
}

export interface RespuestaPublicacion extends RespuestaContenido {
  /** 'Cambios publicados' */
  message: string;
}

export interface ImagenSubida {
  /** URL de Cloudinary: es lo que se guarda en el campo de imagen */
  url: string;
  public_id: string;
  ancho: number;
  alto: number;
}

/** Error de validación del backend, para mostrarlo junto a su campo */
export interface ErrorCampoContenido {
  bloque: string;
  campo: string;
  mensaje: string;
}

const esErrorCampo = (valor: unknown): valor is ErrorCampoContenido =>
  esObjeto(valor) &&
  typeof valor.bloque === 'string' &&
  typeof valor.campo === 'string' &&
  typeof valor.mensaje === 'string';

export class ErrorContenido extends Error {
  /** 0 = sin conexión */
  readonly status: number;
  /** Solo en un 400 de PUT: un error por campo */
  readonly errores: ErrorCampoContenido[];
  /** Cuerpo completo de la respuesta */
  readonly datos: Record<string, unknown>;

  constructor(message: string, status: number, datos: Record<string, unknown> = {}) {
    super(message);
    this.name = 'ErrorContenido';
    this.status = status;
    const errores: unknown = datos.errores;
    this.errores = Array.isArray(errores) ? (errores as unknown[]).filter(esErrorCampo) : [];
    this.datos = datos;
  }
}

/** La subida o la petición se canceló con su AbortSignal */
export const esCancelacion = (error: unknown): boolean =>
  error instanceof DOMException && error.name === 'AbortError';

export const mensajeErrorContenido = (error: unknown): string =>
  error instanceof Error && error.message ? error.message : 'Ocurrió un error. Inténtalo de nuevo.';

const leerToken = (): string | null => {
  try {
    return localStorage.getItem(CLAVE_TOKEN);
  } catch {
    return null;
  }
};

const cabeceraSesion = (): Record<string, string> => {
  const token = leerToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
};

function mensajeDeRespuesta(status: number, datos: Record<string, unknown>): string {
  if (status === 401) return 'Tu sesión terminó. Vuelve a iniciar sesión; tus cambios sin publicar se conservan.';
  if (typeof datos.message === 'string' && datos.message.trim()) return datos.message;
  if (status === 403) return 'Solo dirección general puede cambiar el contenido del sitio.';
  if (status === 413) return 'La foto pesa más de 10 MB. Elige una más ligera.';
  if (status === 429) return 'Vas muy rápido. Espera un momento e inténtalo de nuevo.';
  if (status === 503) return 'La subida de fotos no está disponible por ahora. Inténtalo más tarde.';
  return 'Ocurrió un error. Inténtalo de nuevo.';
}

async function pedir(url: string, init: RequestInit): Promise<{ status: number; ok: boolean; datos: Record<string, unknown> }> {
  let respuesta: Response;
  try {
    respuesta = await fetch(url, init);
  } catch (error) {
    if (esCancelacion(error)) throw error;
    throw new ErrorContenido(SIN_CONEXION, 0);
  }
  let datos: Record<string, unknown> = {};
  try {
    const crudo: unknown = await respuesta.json();
    if (esObjeto(crudo)) datos = crudo;
  } catch (error) {
    if (esCancelacion(error)) throw error;
    // respuesta sin JSON (p. ej. una página de error del proveedor)
  }
  return { status: respuesta.status, ok: respuesta.ok, datos };
}

function leerContenido(datos: Record<string, unknown>): RespuestaContenido {
  const contenido = esObjeto(datos.contenido) ? datos.contenido : {};
  const actualizado: Record<string, string> = {};
  if (esObjeto(datos.actualizado)) {
    for (const [bloque, fecha] of Object.entries(datos.actualizado)) {
      if (typeof fecha === 'string') actualizado[bloque] = fecha;
    }
  }
  return { contenido, actualizado };
}

/**
 * GET /api/contenido. `conSesion`: el editor manda su token para que el
 * service worker nunca le responda con una copia guardada.
 */
export async function obtenerContenido(
  opciones: { conSesion?: boolean; signal?: AbortSignal } = {},
): Promise<RespuestaContenido> {
  const { status, ok, datos } = await pedir(RUTA_CONTENIDO, {
    headers: opciones.conSesion ? cabeceraSesion() : {},
    signal: opciones.signal,
  });
  if (!ok || datos.success !== true) throw new ErrorContenido(mensajeDeRespuesta(status, datos), status, datos);
  return leerContenido(datos);
}

/**
 * PUT /api/contenido con TODOS los bloques cambiados (1–30), cada uno ya
 * normalizado (normalizarBloque). Si alguno no pasa, el backend no guarda
 * nada y responde 400: ErrorContenido.errores trae { bloque, campo, mensaje }.
 */
export async function publicarContenido(
  bloques: Partial<Record<IdBloque, unknown>>,
  signal?: AbortSignal,
): Promise<RespuestaPublicacion> {
  const { status, ok, datos } = await pedir(RUTA_CONTENIDO, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...cabeceraSesion() },
    body: JSON.stringify({ bloques }),
    signal,
  });
  if (!ok || datos.success !== true) throw new ErrorContenido(mensajeDeRespuesta(status, datos), status, datos);
  const message = typeof datos.message === 'string' && datos.message ? datos.message : 'Cambios publicados';
  return { ...leerContenido(datos), message };
}

const leerImagen = (valor: unknown): ImagenSubida | null =>
  esObjeto(valor) &&
  typeof valor.url === 'string' &&
  typeof valor.public_id === 'string' &&
  typeof valor.ancho === 'number' &&
  typeof valor.alto === 'number'
    ? { url: valor.url, public_id: valor.public_id, ancho: valor.ancho, alto: valor.alto }
    : null;

export interface OpcionesSubida {
  /** Porcentaje REAL de bytes enviados (0–100); al llegar a 100 el servidor aún procesa la foto */
  alProgreso?: (porcentaje: number) => void;
  signal?: AbortSignal;
}

/**
 * POST /api/contenido/imagen (campo multipart "imagen"). Con XMLHttpRequest
 * porque fetch no informa el avance de la subida. Antes de enviar revisa el
 * peso y el tipo para no gastar datos en una foto que el backend rechazaría.
 * Cancelar con `signal` rechaza con un DOMException AbortError (esCancelacion).
 */
export function subirImagenSitio(archivo: File, opciones: OpcionesSubida = {}): Promise<ImagenSubida> {
  const { alProgreso, signal } = opciones;
  return new Promise<ImagenSubida>((resolve, reject) => {
    if (archivo.size > MAX_BYTES_IMAGEN) {
      reject(new ErrorContenido('La foto pesa más de 10 MB. Elige una más ligera.', 413));
      return;
    }
    if (archivo.type && !(TIPOS_IMAGEN as readonly string[]).includes(archivo.type)) {
      reject(new ErrorContenido('Solo se aceptan fotos JPG, PNG, WEBP o HEIC.', 400));
      return;
    }
    if (signal?.aborted) {
      reject(new DOMException('Subida cancelada', 'AbortError'));
      return;
    }

    const xhr = new XMLHttpRequest();
    const cancelar = () => xhr.abort();
    const terminar = () => signal?.removeEventListener('abort', cancelar);

    xhr.open('POST', `${RUTA_CONTENIDO}/imagen`);
    const token = leerToken();
    if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`);

    xhr.upload.onprogress = (evento) => {
      if (alProgreso && evento.lengthComputable && evento.total > 0) {
        alProgreso(Math.min(100, Math.round((evento.loaded / evento.total) * 100)));
      }
    };
    xhr.onload = () => {
      terminar();
      let datos: Record<string, unknown> = {};
      try {
        const crudo: unknown = JSON.parse(xhr.responseText);
        if (esObjeto(crudo)) datos = crudo;
      } catch {
        // respuesta sin JSON
      }
      const imagen = leerImagen(datos.imagen);
      if (xhr.status >= 200 && xhr.status < 300 && datos.success === true && imagen) {
        resolve(imagen);
        return;
      }
      reject(new ErrorContenido(mensajeDeRespuesta(xhr.status, datos), xhr.status, datos));
    };
    xhr.onerror = () => {
      terminar();
      reject(new ErrorContenido(SIN_CONEXION, 0));
    };
    xhr.onabort = () => {
      terminar();
      reject(new DOMException('Subida cancelada', 'AbortError'));
    };

    signal?.addEventListener('abort', cancelar, { once: true });
    const formulario = new FormData();
    formulario.append('imagen', archivo);
    xhr.send(formulario);
  });
}
