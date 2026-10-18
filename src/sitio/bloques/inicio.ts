import { Award, CakeSlice, Clock, Gift, Heart, Leaf, ShieldCheck, Sparkles, Star, Truck } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { DefinicionBloque, OpcionEstilo, OpcionIcono } from '../tipos';
import { esObjeto } from '../normalizar';
import { enlace, esquemaLlamado, grupo, imagen, lista, TAMANOS, texto, textoLargo } from './comunes';
import type { LlamadoFinal } from './comunes';

// Bloques de Inicio (/). Los valores por defecto son EXACTAMENTE lo que la
// portada mostraba antes del editor (Inicio.tsx, SeccionProductosStack.tsx y
// VideoScrollPromo.tsx), para que sin datos guardados se vea idéntica.
// Las tarjetas de sucursales salen de los bloques de contacto.

// ---------------------------------------------------------------------
// Listas cerradas
// ---------------------------------------------------------------------

/** Íconos de "¿Por qué elegirnos?": los 4 de siempre y 6 más. Se guarda el nombre de lucide. */
export const ICONOS_POR_QUE = [
  { valor: 'Award', nombre: 'Medalla', Icono: Award },
  { valor: 'Clock', nombre: 'Reloj', Icono: Clock },
  { valor: 'Heart', nombre: 'Corazón', Icono: Heart },
  { valor: 'Star', nombre: 'Estrella', Icono: Star },
  { valor: 'Sparkles', nombre: 'Destellos', Icono: Sparkles },
  { valor: 'CakeSlice', nombre: 'Rebanada de pastel', Icono: CakeSlice },
  { valor: 'Truck', nombre: 'Camioneta de reparto', Icono: Truck },
  { valor: 'Leaf', nombre: 'Hoja', Icono: Leaf },
  { valor: 'ShieldCheck', nombre: 'Escudo de confianza', Icono: ShieldCheck },
  { valor: 'Gift', nombre: 'Regalo', Icono: Gift },
] as const satisfies readonly OpcionIcono[];

export type IconoPorQue = (typeof ICONOS_POR_QUE)[number]['valor'];

/** Componente del ícono guardado (uno desconocido cae en el primero) */
export const iconoPorQue = (valor: string): LucideIcon =>
  (ICONOS_POR_QUE.find((opcion) => opcion.valor === valor) ?? ICONOS_POR_QUE[0]).Icono;

/**
 * Degradado del recuadro del ícono por POSICIÓN de la tarjeta (en ciclo):
 * con las 4 tarjetas de siempre queda igual que antes.
 */
export const DEGRADADOS_POR_QUE = [
  'from-pier-dorado to-pier-dorado-oscuro',
  'from-pier-verde to-pier-verde-oscuro',
  'from-pink-500 to-rose-500',
  'from-amber-400 to-orange-500',
] as const;

/** Los 6 juegos de colores de "Nuestros favoritos" (fondo, texto y acento de cada tarjeta) */
export const ESTILOS_FAVORITOS = [
  { valor: 'ambar', nombre: 'Ámbar', fondo: '#fffbeb', texto: '#92400e', acento: '#b45309' },
  { valor: 'rosa', nombre: 'Rosa', fondo: '#fff1f2', texto: '#9f1239', acento: '#be123c' },
  { valor: 'violeta', nombre: 'Violeta', fondo: '#f5f3ff', texto: '#5b21b6', acento: '#7c3aed' },
  { valor: 'turquesa', nombre: 'Turquesa', fondo: '#f0fdfa', texto: '#115e59', acento: '#0f766e' },
  { valor: 'caramelo', nombre: 'Caramelo', fondo: '#fef3c7', texto: '#78350f', acento: '#b45309' },
  { valor: 'vainilla', nombre: 'Vainilla', fondo: '#fefce8', texto: '#713f12', acento: '#a16207' },
] as const satisfies readonly OpcionEstilo[];

export type EstiloFavorito = (typeof ESTILOS_FAVORITOS)[number]['valor'];

/** Colores del estilo guardado (uno desconocido cae en el primero) */
export const estiloFavorito = (valor: string): OpcionEstilo =>
  ESTILOS_FAVORITOS.find((opcion) => opcion.valor === valor) ?? ESTILOS_FAVORITOS[0];

// ---------------------------------------------------------------------
// Tipos de cada bloque
// ---------------------------------------------------------------------

export interface SlideCarrusel {
  imagen: string;
  titulo: string;
  subtitulo?: string;
  boton_texto: string;
  boton_enlace: string;
}

export interface TarjetaPorQue {
  icono: IconoPorQue;
  titulo: string;
  descripcion: string;
}

export interface InicioPorQue {
  titulo: string;
  subtitulo: string;
  tarjetas: TarjetaPorQue[];
}

export interface TarjetaFavorito {
  imagen: string;
  titulo: string;
  eslogan: string;
  descripcion: string;
  precio_texto?: string;
  estilo: EstiloFavorito;
}

export interface InicioFavoritos {
  titulo: string;
  subtitulo: string;
  tarjetas: TarjetaFavorito[];
}

export interface InicioPromo {
  visible: boolean;
  etiqueta: string;
  titulo: string;
  texto_1: string;
  texto_2: string;
  boton_texto: string;
  boton_enlace: string;
}

export interface InicioTestimonios {
  titulo: string;
  subtitulo: string;
  /** Cuántas reseñas reales se muestran (1–6) */
  cantidad: number;
  /** Estrellas mínimas de esas reseñas (1–5) */
  min_estrellas: number;
}

// ---------------------------------------------------------------------
// Bloques
// ---------------------------------------------------------------------

const carrusel: DefinicionBloque<SlideCarrusel[]> = {
  id: 'inicio.carrusel',
  etiqueta: 'Carrusel principal',
  pagina: 'inicio',
  esquema: lista(
    'Diapositivas',
    grupo('Diapositiva', {
      imagen: imagen('Foto', TAMANOS.horizontal),
      titulo: texto('Título', 60),
      subtitulo: texto('Subtítulo', 120, { opcional: true }),
      boton_texto: texto('Texto del botón', 30),
      boton_enlace: enlace('Enlace del botón'),
    }),
    {
      min: 1,
      max: 8,
      nombreElemento: 'diapositiva',
      campoTitulo: 'titulo',
      ayuda: 'Ocupan toda la pantalla y cambian solas cada 6 segundos.',
    },
  ),
  defecto: [
    {
      imagen: 'local:producto1.webp',
      titulo: 'Endulza tus momentos especiales',
      subtitulo: 'Repostería artesanal con los mejores ingredientes desde 2009',
      boton_texto: 'Ver Productos',
      boton_enlace: '/productos',
    },
    {
      imagen: 'local:producto2.webp',
      titulo: 'Rosca Cielito Lindo',
      subtitulo: 'Con glorias de Linares, un sabor único',
      boton_texto: 'Ver Productos',
      boton_enlace: '/productos',
    },
    {
      imagen: 'local:producto3.webp',
      titulo: 'Mostachón de maracuyá',
      subtitulo: 'Explosión tropical en cada bocado',
      boton_texto: 'Ver Productos',
      boton_enlace: '/productos',
    },
    {
      imagen: 'local:producto4.webp',
      titulo: 'Postres Cuchareables',
      subtitulo: 'Deliciosos y prácticos para disfrutar',
      boton_texto: 'Ver Productos',
      boton_enlace: '/productos',
    },
    {
      imagen: 'local:producto5.webp',
      titulo: 'Cafetería Artesanal',
      subtitulo: 'Sodas italianas y bebidas especiales',
      boton_texto: 'Ver Productos',
      boton_enlace: '/productos',
    },
  ],
};

const porQue: DefinicionBloque<InicioPorQue> = {
  id: 'inicio.por_que',
  etiqueta: '¿Por qué elegirnos?',
  pagina: 'inicio',
  esquema: grupo('¿Por qué elegirnos?', {
    titulo: texto('Título', 60),
    subtitulo: textoLargo('Subtítulo', 200, { renglones: 2 }),
    tarjetas: lista(
      'Tarjetas',
      grupo('Tarjeta', {
        icono: { tipo: 'icono', etiqueta: 'Ícono', opciones: ICONOS_POR_QUE },
        titulo: texto('Título', 40),
        descripcion: textoLargo('Descripción', 160, { renglones: 3 }),
      }),
      { min: 1, max: 6, nombreElemento: 'tarjeta', campoTitulo: 'titulo' },
    ),
  }),
  defecto: {
    titulo: '¿Por qué elegirnos?',
    subtitulo: 'Nos dedicamos a crear experiencias memorables con cada producto que elaboramos.',
    tarjetas: [
      {
        icono: 'Award',
        titulo: 'Calidad Premium',
        descripcion: 'Ingredientes seleccionados de la más alta calidad para un sabor inigualable.',
      },
      {
        icono: 'Clock',
        titulo: 'Entrega Rápida',
        descripcion: 'Recoge tu pedido en 24-48 horas. Frescura garantizada en cada entrega.',
      },
      {
        icono: 'Heart',
        titulo: 'Hecho con Amor',
        descripcion: 'Cada producto es elaborado artesanalmente con dedicación y pasión.',
      },
      {
        icono: 'Star',
        titulo: '15+ Años',
        descripcion: 'Experiencia y tradición en cada bocado. Confianza de generaciones.',
      },
    ],
  },
};

const favoritos: DefinicionBloque<InicioFavoritos> = {
  id: 'inicio.favoritos',
  etiqueta: 'Nuestros favoritos',
  pagina: 'inicio',
  esquema: grupo('Nuestros favoritos', {
    titulo: texto('Título', 60),
    subtitulo: textoLargo('Subtítulo', 200, { renglones: 2 }),
    tarjetas: lista(
      'Tarjetas',
      grupo('Tarjeta', {
        imagen: imagen('Foto', TAMANOS.cuadrada),
        titulo: texto('Título', 50),
        eslogan: texto('Frase corta', 60),
        descripcion: textoLargo('Descripción', 240, { renglones: 3 }),
        precio_texto: texto('Precio', 30, { opcional: true, ayuda: 'Por ejemplo: Desde $400. Vacío = sin etiqueta de precio.' }),
        estilo: { tipo: 'estilo', etiqueta: 'Colores de la tarjeta', opciones: ESTILOS_FAVORITOS },
      }),
      {
        min: 1,
        max: 8,
        nombreElemento: 'tarjeta',
        campoTitulo: 'titulo',
        ayuda: 'Se apilan una sobre otra al bajar por la página.',
      },
    ),
  }),
  defecto: {
    titulo: 'Nuestros Productos',
    subtitulo: 'Descubre nuestra selección de productos artesanales, elaborados con los mejores ingredientes.',
    tarjetas: [
      {
        imagen: 'local:producto3-tarjeta.webp',
        titulo: 'Pays',
        eslogan: 'Los favoritos de la casa',
        descripcion: 'Deliciosos pays de queso con diferentes toppings: piña, plátano, manzana y más.',
        precio_texto: 'Desde $400',
        estilo: 'ambar',
      },
      {
        imagen: 'local:producto2-tarjeta.webp',
        titulo: 'Panques y Roscas',
        eslogan: 'Tradición en cada bocado',
        descripcion: 'Nuestra famosa Rosca Cielito Lindo con glorias de Linares, única en la región.',
        precio_texto: 'Desde $280',
        estilo: 'rosa',
      },
      {
        imagen: 'local:producto4-tarjeta.webp',
        titulo: 'Postres Cuchareables',
        eslogan: 'Prácticos y deliciosos',
        descripcion: 'Perfectos para cualquier ocasión: tiramisú, tres leches en vaso, y más.',
        precio_texto: 'Desde $65',
        estilo: 'violeta',
      },
      {
        imagen: 'local:producto5-tarjeta.webp',
        titulo: 'Cafetería',
        eslogan: 'Sodas italianas y más',
        descripcion: 'Disfruta de nuestras bebidas artesanales: café de especialidad, frappes y sodas.',
        precio_texto: 'Desde $30',
        estilo: 'turquesa',
      },
      {
        imagen: 'local:producto6-tarjeta.webp',
        titulo: 'Pasteles Especiales',
        eslogan: 'Para momentos únicos',
        descripcion: 'Tres leches, chocolate, zanahoria y más. Personalizados para tu celebración.',
        precio_texto: 'Desde $225',
        estilo: 'caramelo',
      },
      {
        imagen: 'local:producto1-tarjeta.webp',
        titulo: 'Cheesecakes',
        eslogan: 'Cremosidad perfecta',
        descripcion: 'Oreo, Ferrero, Snickers, Zarzamora y más sabores irresistibles.',
        precio_texto: 'Desde $430',
        estilo: 'vainilla',
      },
    ],
  },
};

const promo: DefinicionBloque<InicioPromo> = {
  id: 'inicio.promo',
  etiqueta: 'Promoción',
  pagina: 'inicio',
  esquema: grupo(
    'Promoción',
    {
      visible: { tipo: 'booleano', etiqueta: 'Mostrar la promoción' },
      etiqueta: texto('Etiqueta', 40),
      titulo: texto('Título', 50),
      texto_1: texto('Primera frase', 80, { ayuda: 'Aparece al empezar el video.' }),
      texto_2: texto('Segunda frase', 80, { ayuda: 'Aparece a la mitad del video.' }),
      boton_texto: texto('Texto del botón', 30),
      boton_enlace: enlace('Enlace del botón'),
    },
    { ayuda: 'El video no se edita: está preparado cuadro por cuadro para avanzar con el scroll.' },
  ),
  defecto: {
    visible: true,
    etiqueta: 'Promoción de temporada',
    titulo: 'Arma tu caja Pier',
    texto_1: 'Elige 4 rebanadas de tus favoritas…',
    texto_2: '…y la caja va de regalo',
    boton_texto: 'Ver rebanadas',
    boton_enlace: '/productos',
  },
};

const DEFECTO_TESTIMONIOS: InicioTestimonios = {
  titulo: 'Lo que dicen nuestros clientes',
  subtitulo: 'Testimonios reales de personas que aman nuestros productos.',
  cantidad: 3,
  min_estrellas: 5,
};

const testimonios: DefinicionBloque<InicioTestimonios> = {
  id: 'inicio.testimonios',
  etiqueta: 'Testimonios',
  pagina: 'inicio',
  esquema: grupo(
    'Testimonios',
    {
      titulo: texto('Título', 60),
      subtitulo: textoLargo('Subtítulo', 200, { renglones: 2 }),
      cantidad: { tipo: 'numero', etiqueta: 'Cuántas reseñas mostrar', min: 1, max: 6 },
      min_estrellas: { tipo: 'numero', etiqueta: 'Estrellas mínimas', min: 1, max: 5 },
    },
    { ayuda: 'Solo se muestran reseñas reales de clientes. Si ninguna cumple, la sección no aparece.' },
  ),
  defecto: DEFECTO_TESTIMONIOS,
  // Antes del editor, cantidad y estrellas vivían en inicio.testimonios_config
  legado: (contenido) => {
    const viejo = contenido['inicio.testimonios_config'];
    if (!esObjeto(viejo)) return undefined;
    return { ...DEFECTO_TESTIMONIOS, cantidad: viejo.cantidad, min_estrellas: viejo.min_estrellas };
  },
};

const llamado: DefinicionBloque<LlamadoFinal> = {
  id: 'inicio.llamado',
  etiqueta: 'Llamado final',
  pagina: 'inicio',
  esquema: esquemaLlamado('Llamado final'),
  defecto: {
    titulo: '¿Listo para tu próxima celebración?',
    texto: 'Haz tu pedido online y recógelo en sucursal. Calidad garantizada en cada bocado.',
    boton_1: { texto: 'Hacer un Pedido Ahora', enlace: '/registro' },
    boton_2: { texto: 'Ver Catálogo Completo', enlace: '/productos' },
  },
};

export const BLOQUES_INICIO = {
  'inicio.carrusel': carrusel,
  'inicio.por_que': porQue,
  'inicio.favoritos': favoritos,
  'inicio.promo': promo,
  'inicio.testimonios': testimonios,
  'inicio.llamado': llamado,
} as const;
