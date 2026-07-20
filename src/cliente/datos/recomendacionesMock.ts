// ════════════════════════════════════════════════════════════════════
// Reglas de asociación (Apriori) — diccionario estático de demostración
//
// En producción este diccionario se reemplaza por la tabla de reglas
// del módulo Apriori (reentrenada con los tickets acumulados del
// sistema); el componente que lo consume no cambia.
//
// Cada regla se lee: {producto visto} → {producto sugerido} con su
// confianza (pct = % de tickets con el visto que también llevan el
// sugerido). Los nombres se resuelven contra el catálogo real de la
// BD: si un producto no existe, está inactivo o está agotado, la
// sugerencia simplemente no se muestra.
// ════════════════════════════════════════════════════════════════════

export interface ReglaRecomendacion {
  producto: string;
  pct: number;
}

// Reglas específicas por producto visto
export const REGLAS_POR_PRODUCTO: Record<string, ReglaRecomendacion[]> = {
  'Chocoflan': [
    { producto: 'Freeze Mango Chilito', pct: 73 },
    { producto: 'Americano', pct: 68 },
    { producto: 'Frappe Taro', pct: 61 },
  ],
};

// Fallback cuando el producto visto no tiene regla propia:
// a un comestible se le sugiere bebida y viceversa
const CATEGORIAS_BEBIDAS = ['Cafetería', 'Frappes'];

const FALLBACK_COMESTIBLES: ReglaRecomendacion[] = [
  { producto: 'Americano', pct: 68 },
  { producto: 'Frappe Taro', pct: 61 },
  { producto: 'Freeze Mango Chilito', pct: 57 },
];

const FALLBACK_BEBIDAS: ReglaRecomendacion[] = [
  { producto: 'Rebanada de Flan Napolitano', pct: 66 },
  { producto: 'Tartaleta de Fresa', pct: 58 },
  { producto: 'Chocoflan', pct: 54 },
];

export function reglasPara(nombreProducto: string, categoria: string): ReglaRecomendacion[] {
  const propias = REGLAS_POR_PRODUCTO[nombreProducto];
  if (propias) return propias;
  return CATEGORIAS_BEBIDAS.includes(categoria) ? FALLBACK_BEBIDAS : FALLBACK_COMESTIBLES;
}
