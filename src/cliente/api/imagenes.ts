import { ErrorApi, MENSAJE_SIN_CONEXION, URL_API, leerToken, resolverRespuesta } from './http';

// Subida de fotos del cliente (foto de perfil y evidencia de reembolso) a
// POST /api/upload/imagen, con progreso real (XMLHttpRequest: fetch no
// informa el avance de la subida). Antes de subir valida en el navegador el
// tipo y el peso, los mismos límites del servidor (uploadRoutes.js).

export const TIPOS_FOTO = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'] as const;
/** Valor del atributo accept del <input type="file"> */
export const ACEPTAR_FOTOS = TIPOS_FOTO.join(',');
export const MAX_BYTES_FOTO = 5 * 1024 * 1024;
export const MENSAJE_FOTO_NO_VALIDA = 'Usa una foto JPG, PNG o WebP de hasta 5 MB';

/** Mensaje para la persona si el archivo no se puede subir, o null si está bien */
export function validarFoto(archivo: File): string | null {
  const tipoValido = (TIPOS_FOTO as readonly string[]).includes(archivo.type);
  return tipoValido && archivo.size <= MAX_BYTES_FOTO ? null : MENSAJE_FOTO_NO_VALIDA;
}

export interface FotoSubida {
  url: string;
  public_id: string;
}

export function subirImagen(
  archivo: File,
  tipo: 'perfil' | 'reembolso',
  alProgreso?: (fraccion: number) => void,
): Promise<FotoSubida> {
  const invalida = validarFoto(archivo);
  if (invalida) return Promise.reject(new ErrorApi(invalida, 400, {}));

  return new Promise<FotoSubida>((resolver, rechazar) => {
    const token = leerToken();
    const formulario = new FormData();
    // El tipo va antes que el archivo: el servidor lo lee junto con la foto
    formulario.append('tipo', tipo);
    formulario.append('imagen', archivo);

    const peticion = new XMLHttpRequest();
    peticion.open('POST', `${URL_API}/api/upload/imagen`);
    if (token) peticion.setRequestHeader('Authorization', `Bearer ${token}`);

    peticion.upload.onprogress = (evento) => {
      if (evento.lengthComputable && alProgreso) alProgreso(Math.min(1, evento.loaded / evento.total));
    };
    peticion.onerror = () => rechazar(new ErrorApi(MENSAJE_SIN_CONEXION, 0, {}));
    peticion.onload = () => {
      let datos: Record<string, unknown> = {};
      try {
        const leido: unknown = JSON.parse(peticion.responseText);
        if (leido !== null && typeof leido === 'object' && !Array.isArray(leido)) datos = leido as Record<string, unknown>;
      } catch {
        datos = {};
      }
      try {
        const respuesta = resolverRespuesta<{ success: true; imagen: FotoSubida }>(
          peticion.status,
          peticion.status >= 200 && peticion.status < 300,
          datos,
          token !== null,
        );
        alProgreso?.(1);
        resolver({ url: respuesta.imagen.url, public_id: respuesta.imagen.public_id });
      } catch (error) {
        rechazar(error);
      }
    };
    peticion.send(formulario);
  });
}
