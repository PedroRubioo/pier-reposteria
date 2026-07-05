// ═══════════════════════════════════════════════════════════════════
// Catálogo de temas de temporada — ÚNICA fuente de verdad.
// Cada tema define la paleta completa (9 tokens que alimentan las
// variables CSS), su decoración animada opcional y su rango de fechas
// para el modo automático. Dirección solo elige; aquí ya está todo hecho.
// ═══════════════════════════════════════════════════════════════════

export type DecoracionTema = 'ninguna' | 'corazones' | 'petalos' | 'flores' | 'sol' | 'fiesta' | 'cempasuchil' | 'nieve' | 'coronas';

export interface PaletaTema {
  verde: string;
  verdeOscuro: string;
  verdeClaro: string;
  dorado: string;
  doradoOscuro: string;
  doradoClaro: string;
  arena: string;
  arenaOscuro: string;
}

export interface RangoFechas {
  desde: { mes: number; dia: number };
  hasta: { mes: number; dia: number };
}

export interface Tema {
  id: string;
  nombre: string;
  descripcion: string;
  emoji: string;
  colores: PaletaTema;
  decoracion: DecoracionTema;
  /** Rango para el modo automático; sin fechas = solo activable a mano */
  fechas?: RangoFechas;
}

// Ordenados por prioridad: en modo automático gana el PRIMERO cuyo rango
// contenga la fecha (los rangos cortos y festivos van antes que las
// temporadas largas para resolver traslapes, ej. Reyes dentro de invierno).
export const CATALOGO_TEMAS: Tema[] = [
  {
    id: 'dia-reyes',
    nombre: 'Día de Reyes',
    descripcion: 'Morado real y dorado de rosca para arrancar el año',
    emoji: '👑',
    colores: {
      verde: '#7c3aed', verdeOscuro: '#5b21b6', verdeClaro: '#a78bfa',
      dorado: '#d9a441', doradoOscuro: '#b7852d', doradoClaro: '#ecc987',
      arena: '#f6f2ea', arenaOscuro: '#eae2d2',
    },
    decoracion: 'coronas',
    fechas: { desde: { mes: 1, dia: 1 }, hasta: { mes: 1, dia: 7 } },
  },
  {
    id: 'san-valentin',
    nombre: 'San Valentín',
    descripcion: 'Rosas y rojos suaves con corazones flotando',
    emoji: '💗',
    colores: {
      verde: '#db2777', verdeOscuro: '#9d1a5b', verdeClaro: '#f472b6',
      dorado: '#e4a0ae', doradoOscuro: '#c97b8b', doradoClaro: '#f2c6cf',
      arena: '#fdf2f6', arenaOscuro: '#f8e3ec',
    },
    decoracion: 'corazones',
    fechas: { desde: { mes: 2, dia: 1 }, hasta: { mes: 2, dia: 15 } },
  },
  {
    id: 'dia-madres',
    nombre: 'Día de las Madres',
    descripcion: 'Lilas elegantes con oro rosado',
    emoji: '💐',
    colores: {
      verde: '#9333ea', verdeOscuro: '#6b21a8', verdeClaro: '#c084fc',
      dorado: '#e0b088', doradoOscuro: '#c08c5f', doradoClaro: '#efd0ae',
      arena: '#faf5ff', arenaOscuro: '#efe4fa',
    },
    decoracion: 'flores',
    fechas: { desde: { mes: 5, dia: 1 }, hasta: { mes: 5, dia: 15 } },
  },
  {
    id: 'dia-padre',
    nombre: 'Día del Padre',
    descripcion: 'Azules sobrios con acentos de cuero y madera',
    emoji: '🎩',
    colores: {
      verde: '#2563eb', verdeOscuro: '#1e40af', verdeClaro: '#60a5fa',
      dorado: '#b08d57', doradoOscuro: '#8f6f3f', doradoClaro: '#d3b787',
      arena: '#f4f6fa', arenaOscuro: '#e6eaf2',
    },
    decoracion: 'ninguna',
    fechas: { desde: { mes: 6, dia: 8 }, hasta: { mes: 6, dia: 22 } },
  },
  {
    id: 'fiestas-patrias',
    nombre: 'Fiestas Patrias',
    descripcion: 'Verde bandera con dorado de feria mexicana',
    emoji: '🎉',
    colores: {
      verde: '#15803d', verdeOscuro: '#14532d', verdeClaro: '#4ade80',
      dorado: '#c8952c', doradoOscuro: '#a5761c', doradoClaro: '#e0b45c',
      arena: '#f7f3ec', arenaOscuro: '#ece4d6',
    },
    decoracion: 'fiesta',
    fechas: { desde: { mes: 9, dia: 1 }, hasta: { mes: 9, dia: 30 } },
  },
  {
    id: 'xantolo',
    nombre: 'Xantolo (Día de Muertos)',
    descripcion: 'Cempasúchil y morado ritual de la Huasteca',
    emoji: '🏵️',
    colores: {
      verde: '#7b2cbf', verdeOscuro: '#5a189a', verdeClaro: '#9d4edd',
      dorado: '#f77f00', doradoOscuro: '#d96800', doradoClaro: '#fca311',
      arena: '#fdf6ec', arenaOscuro: '#f3e6d1',
    },
    decoracion: 'cempasuchil',
    fechas: { desde: { mes: 10, dia: 20 }, hasta: { mes: 11, dia: 3 } },
  },
  {
    id: 'navidad',
    nombre: 'Navidad',
    descripcion: 'Verde pino, rojo cálido y dorado festivo',
    emoji: '🎄',
    colores: {
      verde: '#166534', verdeOscuro: '#14532d', verdeClaro: '#22863a',
      dorado: '#d4af37', doradoOscuro: '#b8952c', doradoClaro: '#e6cb6e',
      arena: '#f8f5f0', arenaOscuro: '#ece5da',
    },
    decoracion: 'nieve',
    fechas: { desde: { mes: 12, dia: 1 }, hasta: { mes: 12, dia: 26 } },
  },
  {
    id: 'primavera',
    nombre: 'Primavera',
    descripcion: 'Verdes frescos con flores en el aire',
    emoji: '🌸',
    colores: {
      verde: '#16a34a', verdeOscuro: '#15803d', verdeClaro: '#4ade80',
      dorado: '#e9a8c9', doradoOscuro: '#cf7fae', doradoClaro: '#f4c9e0',
      arena: '#f0fdf4', arenaOscuro: '#dcf5e3',
    },
    decoracion: 'petalos',
    fechas: { desde: { mes: 3, dia: 16 }, hasta: { mes: 4, dia: 30 } },
  },
  {
    id: 'verano',
    nombre: 'Verano',
    descripcion: 'Turquesa tropical con mango maduro',
    emoji: '☀️',
    colores: {
      verde: '#0d9488', verdeOscuro: '#0f766e', verdeClaro: '#2dd4bf',
      dorado: '#f59e0b', doradoOscuro: '#d97706', doradoClaro: '#fbbf24',
      arena: '#fdfbef', arenaOscuro: '#f6f0da',
    },
    decoracion: 'sol',
    fechas: { desde: { mes: 7, dia: 1 }, hasta: { mes: 8, dia: 31 } },
  },
  {
    id: 'invierno',
    nombre: 'Invierno',
    descripcion: 'Azules fríos y acogedores',
    emoji: '❄️',
    colores: {
      verde: '#0e7490', verdeOscuro: '#155e75', verdeClaro: '#38bdf8',
      dorado: '#8fa8bf', doradoOscuro: '#6d8aa5', doradoClaro: '#b8cbdc',
      arena: '#f3f7fa', arenaOscuro: '#e3ecf2',
    },
    decoracion: 'nieve',
    fechas: { desde: { mes: 12, dia: 27 }, hasta: { mes: 1, dia: 31 } },
  },
  {
    id: 'normal',
    nombre: 'Pier Clásico',
    descripcion: 'La identidad de siempre: verde oliva, dorado y arena',
    emoji: '🧁',
    colores: {
      verde: '#6b7c3e', verdeOscuro: '#556332', verdeClaro: '#8a9b5e',
      dorado: '#d4a574', doradoOscuro: '#b8894f', doradoClaro: '#e8c9a0',
      arena: '#f5f1ed', arenaOscuro: '#e8e0d5',
    },
    decoracion: 'ninguna',
  },
];

export const TEMA_NORMAL = CATALOGO_TEMAS.find(t => t.id === 'normal') as Tema;

export const temaPorId = (id: string): Tema | undefined => CATALOGO_TEMAS.find(t => t.id === id);

// ── Helpers ──

const hexATripleta = (hex: string): string => {
  const limpio = hex.replace('#', '');
  const r = parseInt(limpio.slice(0, 2), 16);
  const g = parseInt(limpio.slice(2, 4), 16);
  const b = parseInt(limpio.slice(4, 6), 16);
  return `${r} ${g} ${b}`;
};

/** Aplica la paleta del tema a las variables CSS del documento, con transición suave */
export const aplicarTema = (tema: Tema) => {
  const raiz = document.documentElement;
  raiz.classList.add('tema-cambiando');
  const tokens: Record<string, string> = {
    '--pier-verde': tema.colores.verde,
    '--pier-verde-oscuro': tema.colores.verdeOscuro,
    '--pier-verde-claro': tema.colores.verdeClaro,
    '--pier-dorado': tema.colores.dorado,
    '--pier-dorado-oscuro': tema.colores.doradoOscuro,
    '--pier-dorado-claro': tema.colores.doradoClaro,
    '--pier-arena': tema.colores.arena,
    '--pier-arena-oscuro': tema.colores.arenaOscuro,
  };
  Object.entries(tokens).forEach(([variable, hex]) => {
    raiz.style.setProperty(variable, hexATripleta(hex));
  });
  window.setTimeout(() => raiz.classList.remove('tema-cambiando'), 1000);
};

const enRango = (fecha: Date, rango: RangoFechas): boolean => {
  const valor = (fecha.getMonth() + 1) * 100 + fecha.getDate();
  const desde = rango.desde.mes * 100 + rango.desde.dia;
  const hasta = rango.hasta.mes * 100 + rango.hasta.dia;
  // Rango que cruza el año (ej. 27 dic → 31 ene)
  if (desde > hasta) return valor >= desde || valor <= hasta;
  return valor >= desde && valor <= hasta;
};

/** Tema que corresponde a la fecha según el calendario (modo automático) */
export const temaPorFecha = (fecha: Date = new Date()): Tema => {
  return CATALOGO_TEMAS.find(t => t.fechas && enRango(fecha, t.fechas)) || TEMA_NORMAL;
};

/** Texto legible del rango de un tema, para mostrarlo en la pantalla de dirección */
export const textoFechas = (tema: Tema): string => {
  if (!tema.fechas) return 'Solo manual';
  const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  const { desde, hasta } = tema.fechas;
  return `${desde.dia} ${MESES[desde.mes - 1]} – ${hasta.dia} ${MESES[hasta.mes - 1]}`;
};
