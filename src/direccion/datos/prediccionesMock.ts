// ════════════════════════════════════════════════════════════════════
// Predicción de demanda — datos estáticos de demostración (Mayo 2026)
//
// En producción, estas cifras vienen del modelo de regresión
// reentrenado con las ventas acumuladas del sistema (una predicción
// por fecha, con desglose por categoría o por producto), y las
// fechas especiales se leen de la tabla core.tblfechas_especiales
// (id, fecha, nombre). Aquí ambas cosas se espejan en constantes
// para que el calendario funcione igual que lo hará en producción.
// ════════════════════════════════════════════════════════════════════

// Espejo de core.tblfechas_especiales: festividades que importan en Huejutla
export const FECHAS_ESPECIALES: { fecha: string; nombre: string }[] = [
  { fecha: '2025-11-01', nombre: 'Xantolo (Día de Muertos)' },
  { fecha: '2025-11-02', nombre: 'Xantolo (Día de Muertos)' },
  { fecha: '2025-12-12', nombre: 'Virgen de Guadalupe' },
  { fecha: '2025-12-24', nombre: 'Nochebuena' },
  { fecha: '2025-12-25', nombre: 'Navidad' },
  { fecha: '2025-12-31', nombre: 'Fin de año' },
  { fecha: '2026-01-06', nombre: 'Día de Reyes' },
  { fecha: '2026-02-14', nombre: 'San Valentín' },
  { fecha: '2026-04-30', nombre: 'Día del Niño' },
  { fecha: '2026-05-10', nombre: 'Día de las Madres' },
];

export function fechaEspecialDe(fechaIso: string): string | null {
  const encontrada = FECHAS_ESPECIALES.find(f => f.fecha === fechaIso);
  return encontrada ? encontrada.nombre : null;
}

// Unidades totales predichas por día (Mayo 2026). Entre semana baja,
// fin de semana alta, quincena ligeramente arriba y rampa el 8-9 de
// mayo hacia el pico del Día de las Madres (10 de mayo = 188 u).
export const PREDICCIONES: Record<string, number> = {
  '2026-05-01': 158, '2026-05-02': 171, '2026-05-03': 163,
  '2026-05-04': 140, '2026-05-05': 143, '2026-05-06': 139, '2026-05-07': 147,
  '2026-05-08': 166, '2026-05-09': 179, '2026-05-10': 188,
  '2026-05-11': 142, '2026-05-12': 138, '2026-05-13': 141,
  '2026-05-14': 152, '2026-05-15': 164, '2026-05-16': 176, '2026-05-17': 161,
  '2026-05-18': 139, '2026-05-19': 141, '2026-05-20': 144, '2026-05-21': 146,
  '2026-05-22': 160, '2026-05-23': 173, '2026-05-24': 158,
  '2026-05-25': 138, '2026-05-26': 140, '2026-05-27': 143, '2026-05-28': 148,
  '2026-05-29': 165, '2026-05-30': 177, '2026-05-31': 169,
};

// Niveles de demanda para colorear el calendario (leyenda visible en la UI)
export type NivelDemanda = 'baja' | 'media' | 'alta' | 'pico';

export const NIVELES: { nivel: NivelDemanda; etiqueta: string }[] = [
  { nivel: 'baja', etiqueta: 'Baja · menos de 150 u' },
  { nivel: 'media', etiqueta: 'Media · 150–168 u' },
  { nivel: 'alta', etiqueta: 'Alta · 169–185 u' },
  { nivel: 'pico', etiqueta: 'Pico · más de 185 u' },
];

export function nivelDemanda(unidades: number): NivelDemanda {
  if (unidades > 185) return 'pico';
  if (unidades >= 169) return 'alta';
  if (unidades >= 150) return 'media';
  return 'baja';
}

// ── Desglose por categoría ──
// Pesos tomados de la predicción del 10 de mayo (total 188 u). En
// producción el modelo predice cada categoría directamente; aquí los
// demás días se escalan de forma proporcional para la demostración.
const PESOS_CATEGORIA: { nombre: string; unidades: number }[] = [
  { nombre: 'Cafetería', unidades: 31 },
  { nombre: 'Rebanadas', unidades: 27 },
  { nombre: 'Frappes', unidades: 25 },
  { nombre: 'De Temporada', unidades: 21 },
  { nombre: 'Pasteles', unidades: 19 },
  { nombre: 'Acompañamientos', unidades: 17 },
  { nombre: 'Mesa de Postres', unidades: 16 },
  { nombre: 'Cheesecakes', unidades: 11 },
  { nombre: 'Postres', unidades: 11 },
  { nombre: 'Pays', unidades: 10 },
];

const TOTAL_BASE = PESOS_CATEGORIA.reduce((suma, c) => suma + c.unidades, 0); // 188

export interface FilaDesglose {
  nombre: string;
  unidades: number;
}

export function desglosePorCategoria(unidadesTotales: number): FilaDesglose[] {
  const filas = PESOS_CATEGORIA.map(c => ({
    nombre: c.nombre,
    unidades: Math.round((c.unidades * unidadesTotales) / TOTAL_BASE),
  }));
  // Ajuste del redondeo sobre la categoría mayor para que la suma cuadre
  const suma = filas.reduce((acc, f) => acc + f.unidades, 0);
  filas[0].unidades += unidadesTotales - suma;
  return filas;
}

// ── Desglose por producto ──
// Top de productos del catálogo real con cantidades base del 10 de mayo;
// en producción sale del modelo entrenado a nivel producto.
const PESOS_PRODUCTO: { nombre: string; unidades: number }[] = [
  { nombre: 'Chocoflan', unidades: 4 },
  { nombre: 'Americano', unidades: 4 },
  { nombre: 'Pastel de Zanahoria', unidades: 3 },
  { nombre: 'Cheesecake Ferrero-Nutellaaa', unidades: 3 },
  { nombre: 'Rebanada de Flan Napolitano', unidades: 3 },
  { nombre: 'Tartaleta de Fresa', unidades: 2 },
  { nombre: 'Frappe Taro', unidades: 2 },
  { nombre: 'Freeze Mango Chilito', unidades: 2 },
  { nombre: 'Cuchareable Tiramisú', unidades: 2 },
  { nombre: 'Pastel Glorioso', unidades: 2 },
];

export function desglosePorProducto(unidadesTotales: number): FilaDesglose[] {
  return PESOS_PRODUCTO.map(p => ({
    nombre: p.nombre,
    unidades: Math.max(1, Math.round((p.unidades * unidadesTotales) / TOTAL_BASE)),
  }));
}
