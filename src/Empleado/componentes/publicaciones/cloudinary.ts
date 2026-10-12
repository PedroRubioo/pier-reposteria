import type { FirmaVideo } from '../../../cliente/feed/tipos';

// Lo que la página del personal hace directo con Cloudinary.

/** Carpeta de los medios del feed (el backend solo acepta public_id dentro de ella) */
export const CARPETA_FEED = 'pier-reposteria/feed';

/**
 * Sube un video del navegador directo a Cloudinary con la firma que da el
 * backend: el archivo no pasa por la memoria del servidor. Se usa
 * XMLHttpRequest y no fetch porque es lo único que informa el avance real
 * de la subida. Devuelve el public_id para que el backend lo verifique.
 */
export function subirVideoCloudinary(
  archivo: File,
  firma: FirmaVideo,
  alAvanzar: (porcentaje: number) => void,
  senal: AbortSignal,
): Promise<string> {
  return new Promise((resolver, rechazar) => {
    if (senal.aborted) {
      rechazar(new DOMException('Subida cancelada', 'AbortError'));
      return;
    }

    // Exactamente los parámetros firmados (timestamp y folder) más el archivo y la llave
    const formulario = new FormData();
    formulario.append('file', archivo);
    formulario.append('api_key', firma.api_key);
    formulario.append('timestamp', String(firma.timestamp));
    formulario.append('signature', firma.signature);
    formulario.append('folder', firma.folder);

    const xhr = new XMLHttpRequest();
    const cancelar = () => xhr.abort();
    const soltar = () => senal.removeEventListener('abort', cancelar);
    senal.addEventListener('abort', cancelar, { once: true });

    let ultimo = -1;
    xhr.upload.onprogress = (evento) => {
      if (!evento.lengthComputable || evento.total <= 0) return;
      const porcentaje = Math.min(100, Math.floor((evento.loaded / evento.total) * 100));
      if (porcentaje !== ultimo) {
        ultimo = porcentaje;
        alAvanzar(porcentaje);
      }
    };

    xhr.onload = () => {
      soltar();
      let datos: unknown = null;
      try {
        datos = JSON.parse(xhr.responseText);
      } catch {
        datos = null;
      }
      const publicId =
        typeof datos === 'object' && datos !== null && 'public_id' in datos && typeof datos.public_id === 'string'
          ? datos.public_id
          : null;
      if (xhr.status >= 200 && xhr.status < 300 && publicId) {
        resolver(publicId);
        return;
      }
      rechazar(
        new Error(
          xhr.status === 400
            ? 'Cloudinary no aceptó el video: revisa que el archivo no esté dañado y que sea MP4, MOV o WEBM.'
            : 'No se pudo subir el video. Inténtalo de nuevo en un momento.',
        ),
      );
    };
    xhr.onerror = () => {
      soltar();
      rechazar(new Error('Se cortó la conexión al subir el video. Revisa tu internet e inténtalo de nuevo.'));
    };
    xhr.onabort = () => {
      soltar();
      rechazar(new DOMException('Subida cancelada', 'AbortError'));
    };

    xhr.open('POST', `https://api.cloudinary.com/v1_1/${encodeURIComponent(firma.cloud_name)}/video/upload`);
    xhr.send(formulario);
  });
}

/**
 * public_id de Cloudinary a partir de la URL de entrega de un medio ya
 * publicado. El listado del personal trae la URL pero no el public_id, y al
 * editar hay que reenviar ambos: la URL contiene la carpeta del feed, el
 * public_id y la extensión (…/upload/q_auto/v123/pier-reposteria/feed/abc.mp4
 * → pier-reposteria/feed/abc). null si la URL no es de la carpeta del feed.
 */
export function publicIdDeUrl(url: string): string | null {
  const prefijo = `${CARPETA_FEED}/`;
  const inicio = url.indexOf(`/${prefijo}`);
  if (!url.startsWith('https://res.cloudinary.com/') || inicio === -1) return null;
  let ruta: string;
  try {
    ruta = decodeURIComponent(url.slice(inicio + 1).split(/[?#]/)[0]);
  } catch {
    return null;
  }
  const sinExtension = ruta.replace(/\.[a-z0-9]+$/i, '');
  return sinExtension.length > prefijo.length ? sinExtension : null;
}
