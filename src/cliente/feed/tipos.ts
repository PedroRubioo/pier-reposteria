// Tipos del feed del inicio del cliente y de su administración. Reflejan
// exactamente las respuestas de /api/publicaciones (Diseno_Feed_Inicio.md
// §2): si cambia el backend, se cambia aquí y el compilador señala cada
// pantalla afectada. Los usa también la página del personal.

export type TipoMedio = 'imagen' | 'video';

export interface MedioPublicacion {
  id: number;
  tipo: TipoMedio;
  url: string;
  /** Solo videos: cuadro inicial en jpg */
  poster_url: string | null;
  ancho: number | null;
  alto: number | null;
  /** Segundos (solo videos) */
  duracion: number | null;
}

export interface AutorComentario {
  /** "Nombre I." para clientes; "Pier Repostería" para respuestas oficiales */
  nombre: string;
  avatar_url: string | null;
  es_tuyo: boolean;
}

export interface Comentario {
  id: number;
  texto: string;
  created_at: string;
  es_oficial: boolean;
  autor: AutorComentario;
  puede_borrar: boolean;
}

export interface PublicacionFeed {
  id: number;
  texto: string | null;
  created_at: string;
  editada: boolean;
  autor: { nombre: string };
  medios: MedioPublicacion[];
  corazones: number;
  me_encanta: boolean;
  total_comentarios: number;
  /** Los 2 más recientes visibles, en orden cronológico */
  comentarios_recientes: Comentario[];
}

export interface CursorFeed {
  antes: string;
  antes_id: number;
}

export interface RespuestaFeed {
  success: true;
  publicaciones: PublicacionFeed[];
  siguiente: CursorFeed | null;
}

export interface RespuestaCorazon {
  success: true;
  me_encanta: boolean;
  corazones: number;
}

export interface RespuestaComentarios {
  success: true;
  comentarios: Comentario[];
  hay_mas: boolean;
}

export interface RespuestaComentario {
  success: true;
  comentario: Comentario;
}

export interface PromocionFeed {
  id: number;
  tipo: 'nuevo' | 'relampago' | 'temporada' | 'destacado' | 'banner';
  titulo: string;
  subtitulo: string | null;
  /** Insignia legible ("Más vendido", "Popular"...) o null */
  etiqueta: string | null;
  producto: {
    id: number;
    nombre: string;
    imagen_url: string | null;
    categoria: string | null;
    precio_grande: string | null;
  };
  descuento_porcentaje: string | null;
  precio_normal: string;
  precio_promocion: string;
  /** ISO o null si no vence */
  fecha_fin: string | null;
}

export interface RespuestaPromociones {
  success: true;
  promociones: PromocionFeed[];
}

export interface ProductoSugerido {
  id: number;
  nombre: string;
  imagen_url: string | null;
  categoria: string | null;
  precio_chico: string;
  precio_grande: string | null;
  /** "Porque te gustó <producto>" o "De los más pedidos" */
  motivo: string;
}

export interface RespuestaSugerencias {
  success: true;
  productos: ProductoSugerido[];
  hay_mas: boolean;
}

// ── Personal (administración del feed) ──

export interface PublicacionAdmin {
  id: number;
  texto: string | null;
  estado: 'publicada' | 'eliminada';
  editada: boolean;
  created_at: string;
  updated_at: string;
  autor_nombre: string;
  medios: MedioPublicacion[];
  corazones: number;
  comentarios: number;
  comentarios_ocultos: number;
}

export interface RespuestaPublicacionesAdmin {
  success: true;
  publicaciones: PublicacionAdmin[];
}

export interface ComentarioAdmin extends Comentario {
  oculto: boolean;
  oculto_motivo: 'autor' | 'moderacion' | null;
  oculto_por_nombre: string | null;
  /** Nombre completo del cliente (solo lo ve el personal) */
  autor_completo: string;
}

export interface RespuestaComentariosAdmin {
  success: true;
  comentarios: ComentarioAdmin[];
}

export interface MedioEntrada {
  tipo: TipoMedio;
  url: string;
  public_id: string;
  ancho: number | null;
  alto: number | null;
  duracion: number | null;
  poster_url: string | null;
}

export interface PublicacionEntrada {
  texto: string | null;
  medios: MedioEntrada[];
}

export interface RespuestaPublicacion {
  success: true;
  publicacion: PublicacionAdmin;
  message: string;
}

export interface RespuestaImagenSubida {
  success: true;
  imagen: { url: string; public_id: string; ancho: number; alto: number };
}

export interface FirmaVideo {
  cloud_name: string;
  api_key: string;
  timestamp: number;
  signature: string;
  folder: string;
}

export interface RespuestaFirmaVideo extends FirmaVideo {
  success: true;
}

export interface RespuestaVideoVerificado {
  success: true;
  video: MedioEntrada;
}
