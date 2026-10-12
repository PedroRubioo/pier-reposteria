import { pedirFeed } from '../../../cliente/feed/api';
import type {
  ComentarioAdmin,
  PublicacionEntrada,
  RespuestaComentario,
  RespuestaComentariosAdmin,
  RespuestaFirmaVideo,
  RespuestaImagenSubida,
  RespuestaPublicacion,
  RespuestaPublicacionesAdmin,
  RespuestaVideoVerificado,
} from '../../../cliente/feed/tipos';

// Llamadas del personal a /api/publicaciones (Diseno_Feed_Inicio.md §2,
// "Para el personal"). Todas pasan por pedirFeed: token, mensaje de error
// del backend y, si la sesión venció, de regreso a /login.

export type EstadoPublicacion = 'publicada' | 'eliminada';

interface RespuestaMensaje {
  success: true;
  message: string;
}

interface RespuestaComentarioAdmin {
  success: true;
  comentario: ComentarioAdmin;
  message: string;
}

export const listarPublicaciones = (estado: EstadoPublicacion, signal?: AbortSignal) =>
  pedirFeed<RespuestaPublicacionesAdmin>(`?estado=${estado}`, { signal });

export const crearPublicacion = (entrada: PublicacionEntrada) =>
  pedirFeed<RespuestaPublicacion>('', { metodo: 'POST', cuerpo: entrada });

export const editarPublicacion = (id: number, entrada: PublicacionEntrada) =>
  pedirFeed<RespuestaPublicacion>(`/${id}`, { metodo: 'PUT', cuerpo: entrada });

export const eliminarPublicacion = (id: number) =>
  pedirFeed<RespuestaMensaje>(`/${id}`, { metodo: 'DELETE' });

/** Todos los comentarios, también los ocultos (con quién y por qué) */
export const comentariosDePublicacion = (id: number, signal?: AbortSignal) =>
  pedirFeed<RespuestaComentariosAdmin>(`/${id}/comentarios/todos`, { signal });

export const cambiarOcultoComentario = (idComentario: number, oculto: boolean) =>
  pedirFeed<RespuestaComentarioAdmin>(`/comentarios/${idComentario}`, { metodo: 'PUT', cuerpo: { oculto } });

/** Comentario del personal: sale como respuesta oficial de Pier Repostería */
export const responderComoPier = (id: number, texto: string) =>
  pedirFeed<RespuestaComentario>(`/${id}/comentarios`, { metodo: 'POST', cuerpo: { texto } });

export const subirImagen = (archivo: File, signal: AbortSignal) => {
  const formulario = new FormData();
  formulario.append('imagen', archivo);
  return pedirFeed<RespuestaImagenSubida>('/medios/imagen', { metodo: 'POST', formulario, signal });
};

export const firmarVideo = (signal: AbortSignal) =>
  pedirFeed<RespuestaFirmaVideo>('/medios/firma-video', { metodo: 'POST', signal });

export const verificarVideo = (publicId: string, signal: AbortSignal) =>
  pedirFeed<RespuestaVideoVerificado>('/medios/video-verificar', { metodo: 'POST', cuerpo: { public_id: publicId }, signal });
