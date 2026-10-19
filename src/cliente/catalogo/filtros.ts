import { descuentoVigente, precioConDescuento } from '../api/promociones';
import { aProductoTarjeta } from '../api/tipos';
import type { ProductoApi, ProductoTarjeta, PromocionActiva } from '../api/tipos';
import { legible, normalizarTexto } from '../utilidades/texto';

// Lógica del catálogo sin React (Diseno_Panel_Cliente.md §4.2): armado de
// cada producto con su promoción vigente, filtros, orden y precios. Los
// filtros son locales: cambiar uno no vuelve a pedir nada al servidor.

export const POR_PAGINA = 20;

export type Orden = 'destacados' | 'menor-precio' | 'mayor-precio' | 'nombre' | 'calificacion';

export const ORDENES: readonly { valor: Orden; texto: string }[] = [
  { valor: 'destacados', texto: 'Destacados' },
  { valor: 'menor-precio', texto: 'Menor precio' },
  { valor: 'mayor-precio', texto: 'Mayor precio' },
  { valor: 'nombre', texto: 'Nombre (A-Z)' },
  { valor: 'calificacion', texto: 'Mejor calificados' },
];

/** El orden de la URL (?orden=) o «Destacados» si falta o no existe */
export const leerOrden = (valor: string | null): Orden => ORDENES.find((orden) => orden.valor === valor)?.valor ?? 'destacados';

export interface ProductoCatalogo {
  tarjeta: ProductoTarjeta;
  popular: boolean;
  /** Valores tal como llegan: se comparan con los de /api/filtros */
  sabor: string | null;
  tamano: string | null;
  tipo: string | null;
  /** Para comparar con ?categoria= (sin acentos ni mayúsculas) */
  categoria: string;
  /** El precio que se ve: el chico con la promoción vigente (la fórmula del cobro) */
  precio: number;
  nombre: string;
  /** Nombre, descripción, categoría, sabor y tipo normalizados: la búsqueda no distingue acentos */
  texto: string;
}

export function armarCatalogo(productos: readonly ProductoApi[], promos: readonly PromocionActiva[]): ProductoCatalogo[] {
  return productos.map((producto) => {
    const tarjeta = aProductoTarjeta(producto, descuentoVigente(producto.id, promos));
    const nombre = legible(producto.nombre);
    return {
      tarjeta,
      popular: producto.popular === true,
      sabor: producto.sabor,
      tamano: producto.tamano,
      tipo: producto.tipo,
      categoria: normalizarTexto(legible(producto.categoria)),
      precio: precioConDescuento(tarjeta.precio_chico, tarjeta.descuento),
      nombre,
      texto: normalizarTexto(
        [nombre, legible(producto.descripcion), legible(producto.categoria), legible(producto.sabor), legible(producto.tipo)].join(' '),
      ),
    };
  });
}

// ── Precio ──

export type AtajoPrecio = 'hasta-100' | '100-250' | '250-500' | 'mas-500';

/** «desde» excluye y «hasta» incluye: un precio nunca cae en dos atajos. «Más de $500» no tiene tope */
export const ATAJOS_PRECIO: readonly { id: AtajoPrecio; texto: string; desde: number | null; hasta: number | null }[] = [
  { id: 'hasta-100', texto: 'Hasta $100', desde: null, hasta: 100 },
  { id: '100-250', texto: '$100 a $250', desde: 100, hasta: 250 },
  { id: '250-500', texto: '$250 a $500', desde: 250, hasta: 500 },
  { id: 'mas-500', texto: 'Más de $500', desde: 500, hasta: null },
];

/** null = cualquier precio. El rango (del deslizador) incluye sus dos extremos */
export type FiltroPrecio = { tipo: 'atajo'; id: AtajoPrecio } | { tipo: 'rango'; min: number; max: number } | null;

export function cumplePrecio(precio: number, filtro: FiltroPrecio): boolean {
  if (filtro === null) return true;
  if (filtro.tipo === 'rango') return precio >= filtro.min && precio <= filtro.max;
  const atajo = ATAJOS_PRECIO.find((a) => a.id === filtro.id);
  if (!atajo) return true;
  return (atajo.desde === null || precio > atajo.desde) && (atajo.hasta === null || precio <= atajo.hasta);
}

/** Mínimo y máximo reales del catálogo (pesos enteros), o null si no hay productos */
export function limitesPrecio(catalogo: readonly ProductoCatalogo[]): { min: number; max: number } | null {
  if (catalogo.length === 0) return null;
  let min = Number.POSITIVE_INFINITY;
  let max = 0;
  for (const producto of catalogo) {
    min = Math.min(min, producto.precio);
    max = Math.max(max, producto.precio);
  }
  return { min: Math.floor(min), max: Math.ceil(max) };
}

// ── Filtros locales ──

export interface FiltrosLocales {
  sabor: string | null;
  tamano: string | null;
  tipo: string | null;
  precio: FiltroPrecio;
}

export const SIN_FILTROS: FiltrosLocales = { sabor: null, tamano: null, tipo: null, precio: null };

export const contarFiltros = (filtros: FiltrosLocales): number =>
  [filtros.sabor, filtros.tamano, filtros.tipo, filtros.precio].filter((valor) => valor !== null).length;

export interface Criterios {
  /** Lo escrito en el buscador */
  busqueda: string;
  /** ?categoria= ('' = todas) */
  categoria: string;
  filtros: FiltrosLocales;
  orden: Orden;
}

const COLADOR = new Intl.Collator('es', { sensitivity: 'base', numeric: true });

const porNombre = (a: ProductoCatalogo, b: ProductoCatalogo): number => COLADOR.compare(a.nombre, b.nombre);

const COMPARADORES: Record<Orden, (a: ProductoCatalogo, b: ProductoCatalogo) => number> = {
  // Con promoción, luego «Nuevo», luego popular, luego calificación
  destacados: (a, b) =>
    Number(b.tarjeta.descuento !== null) - Number(a.tarjeta.descuento !== null) ||
    Number(b.tarjeta.es_nuevo) - Number(a.tarjeta.es_nuevo) ||
    Number(b.popular) - Number(a.popular) ||
    b.tarjeta.rating - a.tarjeta.rating ||
    b.tarjeta.reviews - a.tarjeta.reviews ||
    porNombre(a, b),
  'menor-precio': (a, b) => a.precio - b.precio || porNombre(a, b),
  'mayor-precio': (a, b) => b.precio - a.precio || porNombre(a, b),
  nombre: porNombre,
  // Por promedio y, si empatan, por cuántas opiniones lo respaldan
  calificacion: (a, b) => b.tarjeta.rating - a.tarjeta.rating || b.tarjeta.reviews - a.tarjeta.reviews || porNombre(a, b),
};

/** El orden pedido con lo agotado siempre al final */
const compararEn = (orden: Orden) => {
  const comparar = COMPARADORES[orden];
  return (a: ProductoCatalogo, b: ProductoCatalogo): number =>
    Number(a.tarjeta.stock_online <= 0) - Number(b.tarjeta.stock_online <= 0) || comparar(a, b);
};

/** Lugar de cada producto (por id) en el orden pedido: con él, la rejilla conserva el orden con que se pintó */
export function lugaresDe(catalogo: readonly ProductoCatalogo[], orden: Orden): ReadonlyMap<number, number> {
  return new Map([...catalogo].sort(compararEn(orden)).map((producto, i) => [producto.tarjeta.id, i]));
}

/**
 * Lo que cumple la búsqueda, la categoría y los filtros, en el orden pedido; lo agotado siempre al final.
 * Con `lugares` (de lugaresDe) cada producto conserva su lugar aunque sus datos cambien, y lo que no
 * estaba (un producto nuevo) va al final.
 */
export function filtrarCatalogo(
  catalogo: readonly ProductoCatalogo[],
  criterios: Criterios,
  lugares?: ReadonlyMap<number, number>,
): ProductoCatalogo[] {
  const palabras = normalizarTexto(criterios.busqueda).split(' ').filter(Boolean);
  const categoria = normalizarTexto(criterios.categoria);
  const { filtros } = criterios;
  const comparar = compararEn(criterios.orden);
  const alFinal = lugares?.size ?? 0;
  const lugar = (producto: ProductoCatalogo): number => lugares?.get(producto.tarjeta.id) ?? alFinal;

  return catalogo
    .filter(
      (producto) =>
        (!categoria || producto.categoria === categoria) &&
        (filtros.sabor === null || producto.sabor === filtros.sabor) &&
        (filtros.tamano === null || producto.tamano === filtros.tamano) &&
        (filtros.tipo === null || producto.tipo === filtros.tipo) &&
        cumplePrecio(producto.precio, filtros.precio) &&
        palabras.every((palabra) => producto.texto.includes(palabra)),
    )
    .sort((a, b) => lugar(a) - lugar(b) || comparar(a, b));
}

// ── Memoria de la sesión ──
// «Atrás» desde un producto (o «← Productos») regresa con los mismos filtros:
// la URL guarda categoría, búsqueda, orden y página, y aquí quedan sabor,
// tamaño, tipo y precio mientras la app siga abierta.

let filtrosGuardados: FiltrosLocales = SIN_FILTROS;
let busquedaGuardada = '';

export const recordarCatalogo = (filtros: FiltrosLocales, busquedaUrl: string): void => {
  filtrosGuardados = filtros;
  busquedaGuardada = busquedaUrl;
};

export const filtrosRecordados = (): FiltrosLocales => filtrosGuardados;

/** Estado de navegación con el que «← Productos» pide recuperar los filtros */
export const ESTADO_REGRESO = { restaurarFiltros: true } as const;

export const pideRestaurar = (estado: unknown): boolean =>
  typeof estado === 'object' && estado !== null && 'restaurarFiltros' in estado && estado.restaurarFiltros === true;

/** El catálogo con la última búsqueda, categoría, orden y página que se vieron */
export const enlaceCatalogo = (): string => `/cliente/productos${busquedaGuardada}`;
