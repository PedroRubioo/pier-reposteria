import type { TipoMedio } from '../../../cliente/feed/tipos';
import { duracionLegible, megas } from './formato';

// Límites de una publicación (texto, fotos y videos) y revisión de los
// archivos ANTES de subirlos, con las mismas reglas que el backend
// (Diseno_Feed_Inicio.md §2): avisar al momento en lugar de esperar a que
// el servidor o Cloudinary los rechacen.

export const MAX_TEXTO = 3000;
export const MAX_RESPUESTA = 1000;
export const MAX_MEDIOS = 10;
export const MAX_VIDEOS = 3;
export const MAX_BYTES_IMAGEN = 10 * 1024 * 1024;
export const MAX_BYTES_VIDEO = 100 * 1024 * 1024;
export const MAX_SEGUNDOS_VIDEO = 180;

/** Para el atributo accept de los selectores de archivos */
export const ACEPTA_IMAGENES = 'image/jpeg,image/png,image/webp,image/gif,image/heic,.heic';
export const ACEPTA_VIDEOS = 'video/mp4,video/quicktime,video/webm,video/x-m4v,video/3gpp,.mp4,.mov,.m4v,.webm,.3gp';

/**
 * Caracteres como los cuenta el backend (y PostgreSQL): normalizado en NFC
 * (una "é" pegada en dos partes cuenta una) y un emoji es uno, no dos. Por
 * eso los textos no usan maxLength, que cuenta unidades UTF-16.
 */
export const contarCaracteres = (texto: string): number => Array.from(texto.normalize('NFC')).length;

const IMAGEN_POR_EXTENSION: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  gif: 'image/gif',
  heic: 'image/heic',
};

const TIPOS_IMAGEN = new Set(Object.values(IMAGEN_POR_EXTENSION));
const EXTENSIONES_VIDEO = new Set(['mp4', 'mov', 'm4v', 'webm', '3gp']);

const extension = (nombre: string): string => {
  const punto = nombre.lastIndexOf('.');
  return punto < 0 ? '' : nombre.slice(punto + 1).toLowerCase();
};

/** Algunos navegadores no reconocen HEIC y dejan el tipo vacío: se deduce de la extensión */
const tipoImagen = (archivo: File): string =>
  archivo.type ? archivo.type.toLowerCase() : (IMAGEN_POR_EXTENSION[extension(archivo.name)] ?? '');

/** Foto, video o null si no es ninguno de los formatos aceptados */
export function clasificar(archivo: File): TipoMedio | null {
  if (TIPOS_IMAGEN.has(tipoImagen(archivo))) return 'imagen';
  if (archivo.type.toLowerCase().startsWith('video/') || EXTENSIONES_VIDEO.has(extension(archivo.name))) return 'video';
  return null;
}

/** Por qué no se puede subir un archivo, o null si está bien */
export function problemaArchivo(archivo: File, tipo: TipoMedio | null): string | null {
  if (!tipo) return `«${archivo.name}» no es una foto ni un video que se pueda subir (fotos JPG, PNG, WEBP, GIF o HEIC; videos MP4, MOV o WEBM)`;
  if (archivo.size === 0) return `«${archivo.name}» está vacío`;
  if (tipo === 'imagen' && archivo.size > MAX_BYTES_IMAGEN) {
    return `«${archivo.name}» pesa ${megas(archivo.size)}; las fotos pueden pesar hasta 10 MB`;
  }
  if (tipo === 'video' && archivo.size > MAX_BYTES_VIDEO) {
    return `«${archivo.name}» pesa ${megas(archivo.size)}; los videos pueden pesar hasta 100 MB`;
  }
  return null;
}

/** Por qué un video no se puede publicar por su duración, o null si está bien */
export function problemaDuracion(nombre: string, segundos: number): string | null {
  return segundos > MAX_SEGUNDOS_VIDEO
    ? `«${nombre}» dura ${duracionLegible(segundos)} min; los videos pueden durar hasta ${MAX_SEGUNDOS_VIDEO / 60} minutos`
    : null;
}

/**
 * La foto con su tipo correcto. Sin tipo, el navegador la manda como
 * application/octet-stream y el servidor la rechazaría aunque sea una foto.
 */
export function conTipo(archivo: File): File {
  if (archivo.type) return archivo;
  const tipo = tipoImagen(archivo);
  return tipo ? new File([archivo], archivo.name, { type: tipo, lastModified: archivo.lastModified }) : archivo;
}

/**
 * Duración del video leída en el navegador (sin subirlo). null si el
 * navegador no la puede leer (p. ej. un códec que no reproduce): entonces
 * decide el backend al verificarlo.
 */
export function leerDuracionVideo(url: string): Promise<number | null> {
  return new Promise((resolver) => {
    const video = document.createElement('video');
    let terminado = false;
    const terminar = (segundos: number | null) => {
      if (terminado) return;
      terminado = true;
      window.clearTimeout(limite);
      video.removeAttribute('src');
      video.load();
      resolver(segundos);
    };
    const limite = window.setTimeout(() => terminar(null), 10000);
    video.preload = 'metadata';
    video.muted = true;
    video.onloadedmetadata = () => terminar(Number.isFinite(video.duration) ? video.duration : null);
    video.onerror = () => terminar(null);
    video.src = url;
  });
}
