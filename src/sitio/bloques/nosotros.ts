import type { DefinicionBloque } from '../tipos';
import { esquemaLlamado, grupo, imagen, lista, TAMANOS, texto, textoLargo } from './comunes';
import type { LlamadoFinal } from './comunes';

// Bloques de Nosotros (/nosotros). Los valores por defecto son EXACTAMENTE lo
// que la página mostraba sin datos guardados (Nosotros.tsx), salvo el equipo:
// el contrato quita las 3 personas "(Ejemplo)", así que sin personas la
// sección no se muestra. historia, estadisticas, mision, valores, timeline y
// equipo los lee también la app Flutter (GET /api/configuracion/nosotros):
// conservan sus nombres de campo y solo ganan campos opcionales.

const ANIO_FUNDACION = 2009;
const ANIO_ACTUAL = new Date().getFullYear();

/** Fotos del recorrido por POSICIÓN (en ciclo) cuando un hito no trae la suya */
export const FOTOS_RECORRIDO = ['local:producto1.jpg', 'local:producto2.jpg', 'local:producto3.jpg'] as const;

export interface NosotrosHistoria {
  titulo: string;
  contenido: string;
  /** Año de fundación (número, como ya está guardado) */
  fundacion: number;
}

export interface Estadistica {
  numero: string;
  label: string;
}

export interface MisionDetalle {
  titulo: string;
  imagen: string;
  leyenda_titulo: string;
  leyenda_texto: string;
}

export interface HitoRecorrido {
  year: string;
  title: string;
  description: string;
  /** Sin foto propia, useBloque la completa con FOTOS_RECORRIDO por posición */
  image?: string;
}

export interface MiembroEquipo {
  name: string;
  role: string;
  description: string;
  /** Se muestra solo si no hay foto */
  emoji?: string;
  /** Foto redonda; sin ella, el emoji */
  photo?: string;
}

const historia: DefinicionBloque<NosotrosHistoria> = {
  id: 'nosotros.historia',
  etiqueta: 'Historia',
  pagina: 'nosotros',
  esquema: grupo('Historia', {
    titulo: texto('Título', 60),
    contenido: textoLargo('Texto', 1500, { renglones: 5 }),
    fundacion: { tipo: 'anio', etiqueta: 'Año de fundación', min: 1900, max: 2100, ayuda: 'Cuatro dígitos, p. ej. 2009.' },
  }),
  defecto: {
    titulo: 'Nuestra Historia',
    contenido: 'Más de 15 años endulzando momentos especiales y creando recuerdos inolvidables en cada bocado',
    fundacion: ANIO_FUNDACION,
  },
};

const estadisticas: DefinicionBloque<Estadistica[]> = {
  id: 'nosotros.estadisticas',
  etiqueta: 'Estadísticas',
  pagina: 'nosotros',
  esquema: lista(
    'Estadísticas',
    grupo('Estadística', {
      numero: texto('Número', 12, { ayuda: 'Tal como se ve, p. ej. 10,000+' }),
      label: texto('Descripción', 40),
    }),
    { min: 1, max: 6, nombreElemento: 'estadística', campoTitulo: 'label' },
  ),
  defecto: [
    { numero: `${ANIO_ACTUAL - ANIO_FUNDACION}+`, label: 'Años de Experiencia' },
    { numero: '10,000+', label: 'Clientes Satisfechos' },
    { numero: '100+', label: 'Recetas Artesanales' },
    { numero: '2', label: 'Sucursales' },
  ],
};

const mision: DefinicionBloque<string> = {
  id: 'nosotros.mision',
  etiqueta: 'Misión',
  pagina: 'nosotros',
  // Sigue siendo un texto suelto (no un objeto): así lo lee la app
  esquema: textoLargo('Misión', 600, { renglones: 5 }),
  defecto:
    'En Pier Repostería, nuestra misión es crear experiencias memorables a través de productos artesanales de la más alta calidad. Cada pastel, cada postre y cada bebida son elaborados con dedicación y amor, utilizando los mejores ingredientes.',
};

const misionDetalle: DefinicionBloque<MisionDetalle> = {
  id: 'nosotros.mision_detalle',
  etiqueta: 'Título y foto de la misión',
  pagina: 'nosotros',
  esquema: grupo('Título y foto de la misión', {
    titulo: texto('Título', 80),
    imagen: imagen('Foto', TAMANOS.mision),
    leyenda_titulo: texto('Leyenda sobre la foto', 40),
    leyenda_texto: texto('Texto de la leyenda', 60),
  }),
  defecto: {
    titulo: 'Endulzar tu vida, un momento a la vez',
    imagen: 'local:producto1.jpg',
    leyenda_titulo: 'Hecho con amor',
    leyenda_texto: 'Desde Huejutla para ti',
  },
};

const valores: DefinicionBloque<string[]> = {
  id: 'nosotros.valores',
  etiqueta: 'Valores',
  pagina: 'nosotros',
  esquema: lista('Valores', texto('Valor', 40), { min: 1, max: 8, nombreElemento: 'valor' }),
  defecto: ['Pasión', 'Calidad', 'Comunidad', 'Innovación'],
};

const timeline: DefinicionBloque<HitoRecorrido[]> = {
  id: 'nosotros.timeline',
  etiqueta: 'Nuestro recorrido',
  pagina: 'nosotros',
  esquema: lista(
    'Momentos',
    grupo('Momento', {
      year: texto('Año', 10),
      title: texto('Título', 60),
      description: textoLargo('Descripción', 300, { renglones: 3 }),
      image: imagen('Foto', TAMANOS.horizontal43, {
        opcional: true,
        ayuda: 'Sin foto se usa una de las fotos del sitio, según su lugar en la lista.',
      }),
    }),
    { min: 1, max: 10, nombreElemento: 'momento', campoTitulo: 'title' },
  ),
  defecto: [
    {
      year: String(ANIO_FUNDACION),
      title: 'Nuestros Inicios',
      description:
        'Comenzamos como un pequeño taller familiar en Huejutla, con el sueño de llevar alegría a través de nuestros postres.',
    },
    {
      year: '2015',
      title: 'Primera Sucursal',
      description:
        'Abrimos nuestra primera sucursal especializada en repostería, consolidando nuestra presencia en la región.',
    },
    {
      year: '2020',
      title: 'Expansión Cafetería',
      description: 'Inauguramos nuestra sucursal de cafetería, ofreciendo bebidas artesanales y sodas italianas.',
    },
    {
      year: String(ANIO_ACTUAL),
      title: 'Presente',
      description:
        'Hoy servimos a miles de familias, manteniendo nuestra esencia artesanal y compromiso con la calidad.',
    },
  ],
  completar: (hitos) =>
    hitos.map((hito, i) => (hito.image ? hito : { ...hito, image: FOTOS_RECORRIDO[i % FOTOS_RECORRIDO.length] })),
};

const equipo: DefinicionBloque<MiembroEquipo[]> = {
  id: 'nosotros.equipo',
  etiqueta: 'Equipo',
  pagina: 'nosotros',
  esquema: lista(
    'Personas',
    grupo('Persona', {
      name: texto('Nombre', 60),
      role: texto('Puesto', 60),
      description: textoLargo('Descripción', 240, { renglones: 3 }),
      photo: imagen('Foto', TAMANOS.retrato, { opcional: true, ayuda: 'Con foto se muestra la foto; sin foto, el emoji.' }),
      emoji: texto('Emoji', 8, { opcional: true, ayuda: 'Se usa cuando no hay foto, p. ej. 👩‍🍳' }),
    }),
    {
      min: 0,
      max: 12,
      nombreElemento: 'persona',
      campoTitulo: 'name',
      ayuda: 'Sin personas, la sección "Conoce al Equipo" no se muestra.',
    },
  ),
  defecto: [],
};

const cta: DefinicionBloque<LlamadoFinal> = {
  id: 'nosotros.cta',
  etiqueta: 'Llamado final',
  pagina: 'nosotros',
  esquema: esquemaLlamado('Llamado final'),
  defecto: {
    titulo: '¿Listo para ser parte de nuestra historia?',
    texto: 'Visítanos y descubre por qué somos la repostería favorita de Huejutla',
    boton_1: { texto: 'Ver Nuestros Productos', enlace: '/productos' },
    boton_2: { texto: 'Contáctanos', enlace: '/contacto' },
  },
};

export const BLOQUES_NOSOTROS = {
  'nosotros.historia': historia,
  'nosotros.estadisticas': estadisticas,
  'nosotros.mision': mision,
  'nosotros.mision_detalle': misionDetalle,
  'nosotros.valores': valores,
  'nosotros.timeline': timeline,
  'nosotros.equipo': equipo,
  'nosotros.cta': cta,
} as const;
