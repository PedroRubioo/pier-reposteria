// Paleta del tema activo resuelta para las gráficas (SVG no resuelve
// var() en atributos, así que las variables CSS se leen y se entregan
// como colores rgb() listos para recharts). Al cambiar el tema de
// temporada, las gráficas toman los colores nuevos en el siguiente
// render.

export interface PaletaGraficas {
  verde: string;
  verdeOscuro: string;
  verdeClaro: string;
  dorado: string;
  doradoOscuro: string;
  arena: string;
  arenaOscura: string;
  /** Tinta de texto para ejes y etiquetas (nunca el color de la serie) */
  texto: string;
  textoSuave: string;
  /** Rejilla recesiva */
  rejilla: string;
}

function leerVariable(nombre: string, respaldo: string): string {
  if (typeof document === 'undefined') return respaldo;
  const tripleta = getComputedStyle(document.documentElement).getPropertyValue(nombre).trim();
  if (!tripleta) return respaldo;
  return `rgb(${tripleta.split(/\s+/).join(',')})`;
}

export function paletaGraficas(): PaletaGraficas {
  return {
    verde: leerVariable('--pier-verde', 'rgb(107,124,62)'),
    verdeOscuro: leerVariable('--pier-verde-oscuro', 'rgb(85,99,50)'),
    verdeClaro: leerVariable('--pier-verde-claro', 'rgb(138,155,94)'),
    dorado: leerVariable('--pier-dorado', 'rgb(212,165,116)'),
    doradoOscuro: leerVariable('--pier-dorado-oscuro', 'rgb(184,137,79)'),
    arena: leerVariable('--pier-arena', 'rgb(245,241,237)'),
    arenaOscura: leerVariable('--pier-arena-oscuro', 'rgb(232,224,213)'),
    texto: '#374151',
    textoSuave: '#9ca3af',
    rejilla: '#f3f4f6',
  };
}

/** Color del tema con opacidad (p. ej. para rellenos de áreas) */
export function conAlfa(colorRgb: string, alfa: number): string {
  return colorRgb.replace('rgb(', 'rgba(').replace(')', `,${alfa})`);
}

/** Orden FIJO de las series: una serie = verde; la segunda = dorado.
 *  Nunca se recorren cíclicamente ni se reasignan al filtrar. */
export function ordenSeries(paleta: PaletaGraficas): string[] {
  return [paleta.verde, paleta.dorado, paleta.verdeClaro, paleta.doradoOscuro];
}
