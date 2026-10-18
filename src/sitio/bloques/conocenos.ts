import type { DefinicionBloque } from '../tipos';
import { esImagenLocal, esUrlCloudinary } from '../imagenesLocales';
import { esObjeto } from '../normalizar';
import { grupo, imagen, lista, TAMANOS, texto, textoLargo } from './comunes';

// Bloques de Nuestro local (/conocenos). La espiral 3D usaba fotos de picsum
// como respaldo: ahora, sin datos guardados, usa las fotos reales del sitio.
// Lo demás es EXACTAMENTE lo que la página mostraba (Conocenos.tsx).

/** Dónde flota cada frase sobre el recorrido, por posición (las 5 de siempre) */
export const POSICIONES_PERSPECTIVAS = ['top', 'center', 'center', 'center', 'bottom'] as const;

export interface FotoGaleria {
  imagen: string;
  /** Texto alternativo (lectores de pantalla); opcional */
  alt?: string;
}

export interface Perspectiva {
  titulo: string;
  descripcion: string;
}

export interface VisitaLocal {
  titulo: string;
  subtitulo: string;
  nombre: string;
  ciudad: string;
  descripcion: string;
  horario: string;
  /** Foto de fondo (se oscurece); sin ella, el degradado verde */
  fondo?: string;
}

const ALT_LEGADO = 'Foto del local de Pier Repostería';

/** URL de una foto vieja: texto suelto, { imagen } (como la devuelve hoy el backend) o { url } */
function urlLegado(crudo: unknown): string | null {
  if (typeof crudo === 'string') return crudo;
  if (!esObjeto(crudo)) return null;
  if (typeof crudo.imagen === 'string') return crudo.imagen;
  return typeof crudo.url === 'string' ? crudo.url : null;
}

/** Una foto guardada por la página vieja "Galería del Local" */
function fotoLegado(crudo: unknown): FotoGaleria | null {
  const url = urlLegado(crudo);
  if (!url) return null;
  const segura = url.replace(/^http:\/\//, 'https://');
  if (!esUrlCloudinary(segura) && !esImagenLocal(segura)) return null;
  const alt = esObjeto(crudo) && typeof crudo.alt === 'string' && crudo.alt.trim() ? crudo.alt : ALT_LEGADO;
  return { imagen: segura, alt };
}

const galeria: DefinicionBloque<FotoGaleria[]> = {
  id: 'conocenos.galeria',
  etiqueta: 'Galería en espiral',
  pagina: 'conocenos',
  esquema: lista(
    'Fotos',
    grupo('Foto', {
      imagen: imagen('Foto', TAMANOS.galeria),
      alt: texto('Descripción de la foto', 120, {
        opcional: true,
        ayuda: 'Qué se ve en la foto: la leen los lectores de pantalla.',
      }),
    }),
    {
      min: 0,
      max: 24,
      nombreElemento: 'foto',
      campoTitulo: 'alt',
      ayuda: 'Forman la espiral 3D que se recorre al bajar por la página.',
    },
  ),
  defecto: [
    { imagen: 'local:producto1.webp', alt: 'Pastel artesanal de Pier Repostería' },
    { imagen: 'local:producto2.webp', alt: 'Rosca Cielito Lindo con glorias de Linares' },
    { imagen: 'local:producto3.webp', alt: 'Mostachón de maracuyá' },
    { imagen: 'local:producto4.webp', alt: 'Postres cuchareables' },
    { imagen: 'local:producto5.webp', alt: 'Bebidas artesanales de la cafetería' },
    { imagen: 'local:producto6-tarjeta.webp', alt: 'Pastel especial para celebraciones' },
  ],
  // La página vieja guardaba la lista como texto JSON en nosotros.galeria_local
  legado: (contenido) => {
    let crudo = contenido['nosotros.galeria_local'];
    if (typeof crudo === 'string') {
      try {
        crudo = JSON.parse(crudo) as unknown;
      } catch {
        return undefined;
      }
    }
    if (!Array.isArray(crudo)) return undefined;
    const lista: unknown[] = crudo;
    const fotos = lista.map((x) => fotoLegado(x)).filter((foto): foto is FotoGaleria => foto !== null);
    return fotos.length > 0 ? fotos : undefined;
  },
};

const perspectivas: DefinicionBloque<Perspectiva[]> = {
  id: 'conocenos.perspectivas',
  etiqueta: 'Textos del recorrido',
  pagina: 'conocenos',
  esquema: lista(
    'Frases',
    grupo('Frase', {
      titulo: texto('Título', 40),
      descripcion: texto('Texto', 140),
    }),
    {
      min: 5,
      max: 5,
      nombreElemento: 'frase',
      campoTitulo: 'titulo',
      ayuda: 'Cinco frases que aparecen una tras otra sobre las fotos: la primera arriba, la última abajo.',
    },
  ),
  defecto: [
    { titulo: 'Bienvenido a Pier', descripcion: 'Donde la dulzura cobra vida' },
    { titulo: 'Nuestro Espacio', descripcion: 'Diseñado para crear momentos especiales' },
    { titulo: 'Tradición Artesanal', descripcion: 'En cada creación que preparamos' },
    { titulo: 'Momentos Dulces', descripcion: 'Que perduran en el corazón' },
    { titulo: 'Te Esperamos', descripcion: 'Ven a conocer nuestra repostería' },
  ],
};

const DEFECTO_VISITA: VisitaLocal = {
  titulo: 'Visita Nuestro Local',
  subtitulo: 'Un espacio pensado para ofrecerte la mejor experiencia',
  nombre: 'Pier Repostería',
  ciudad: 'Huejutla de Reyes, Hidalgo',
  descripcion:
    'Nuestra repostería artesanal, especializada en pasteles personalizados y creaciones dulces para tus momentos especiales.',
  horario: 'Todos los días: 8:00 AM - 9:00 PM',
};

const visita: DefinicionBloque<VisitaLocal> = {
  id: 'conocenos.visita',
  etiqueta: 'Visita nuestro local',
  pagina: 'conocenos',
  esquema: grupo('Visita nuestro local', {
    titulo: texto('Título', 60),
    subtitulo: texto('Subtítulo', 120),
    nombre: texto('Nombre del local', 60),
    ciudad: texto('Ciudad', 60),
    descripcion: textoLargo('Descripción', 300, { renglones: 3 }),
    horario: texto('Horario', 60),
    fondo: imagen('Foto de fondo', TAMANOS.horizontal, {
      opcional: true,
      ayuda: 'Se oscurece para que el texto se lea. Sin foto, fondo verde.',
    }),
  }),
  defecto: DEFECTO_VISITA,
  // La página vieja guardaba el fondo en nosotros.fondo_conocenos
  legado: (contenido) => {
    const fondo = contenido['nosotros.fondo_conocenos'];
    if (typeof fondo !== 'string') return undefined;
    const segura = fondo.replace(/^http:\/\//, 'https://');
    return esUrlCloudinary(segura) ? { ...DEFECTO_VISITA, fondo: segura } : undefined;
  },
};

export const BLOQUES_CONOCENOS = {
  'conocenos.galeria': galeria,
  'conocenos.perspectivas': perspectivas,
  'conocenos.visita': visita,
} as const;
