import { ErrorApi, esCancelacion, pedirApi } from '../api/http';
import type { Categoria, ImagenGaleria, ProductoApi, ResenaApi } from '../api/tipos';

// Llamadas del catálogo y del detalle de producto (Diseno_Panel_Cliente.md
// §4.2, §4.3, §5.8 y §5.14). Cada una se carga por separado con useRecurso:
// si una falla, las demás siguen (antes un Promise.all fallaba entero).
// Sin conexión y sin copia del detalle, el detalle se arma con la fila del
// catálogo guardado (Diseno_PWA.md §3.4).

// ── Catálogo ──

export async function obtenerProductos(signal: AbortSignal): Promise<ProductoApi[]> {
  const { productos } = await pedirApi<{ success: true; productos: ProductoApi[] }>('/api/productos', { signal });
  return productos;
}

/** Trae también las inactivas: quien la usa filtra por `activo` */
export async function obtenerCategorias(signal: AbortSignal): Promise<Categoria[]> {
  const { categorias } = await pedirApi<{ success: true; categorias: Categoria[] }>('/api/categorias', { signal });
  return categorias;
}

export interface OpcionesFiltro {
  sabores: string[];
  tamanos: string[];
  tipos: string[];
}

/** Valores de sabor, tamaño y tipo de los productos activos (sin el «Todos» que antepone el servidor) */
export async function obtenerFiltros(signal: AbortSignal): Promise<OpcionesFiltro> {
  const { filtros } = await pedirApi<{ success: true; filtros: OpcionesFiltro }>('/api/filtros', { signal });
  const sinTodos = (lista: string[] | undefined): string[] => (lista ?? []).filter((valor) => Boolean(valor) && valor !== 'Todos');
  return { sabores: sinTodos(filtros.sabores), tamanos: sinTodos(filtros.tamanos), tipos: sinTodos(filtros.tipos) };
}

// ── Detalle (§5.14) ──

/** `producto` de GET /api/productos/:id (p.* más la categoría y el resumen de reseñas) */
export interface ProductoDetalleApi {
  id: number;
  nombre: string;
  descripcion: string | null;
  categoria_id: number;
  categoria: string;
  /** §5.14: una categoría oculta deja al producto sin compra */
  categoria_activa: boolean;
  precio_chico: string;
  precio_grande: string | null;
  imagen_url: string | null;
  imagenes: ImagenGaleria[] | null;
  ingredientes: string[] | null;
  sabor: string | null;
  tamano: string | null;
  tipo: string | null;
  popular: boolean;
  activo: boolean;
  es_nuevo: boolean;
  stock_online: number;
  /** Promedio de las aprobadas, NUMERIC(2,1) como texto */
  rating_promedio: string;
  /** Total de reseñas aprobadas */
  reviews: number;
  /** Bebida fría o caliente (p.*: llega desde la migración 013) */
  opcion_temperatura?: boolean;
  /** Precio de la fría si es distinto (NUMERIC como texto) */
  precio_frio_chico?: string | null;
  precio_frio_grande?: string | null;
}

/** Fila de `relacionados`: misma categoría, activos (4 al azar) */
export interface RelacionadoApi {
  id: number;
  nombre: string;
  precio_chico: string;
  precio_grande: string | null;
  imagen_url: string | null;
  categoria: string;
}

export type Estrella = 1 | 2 | 3 | 4 | 5;
export const ESTRELLAS: readonly Estrella[] = [5, 4, 3, 2, 1];

/** Reseñas aprobadas por calificación (las cinco, aunque valgan 0) */
export type Distribucion = Record<Estrella, number>;

export type DetalleProducto =
  | {
      encontrado: true;
      producto: ProductoDetalleApi;
      /** Las 10 aprobadas más recientes */
      resenas: ResenaApi[];
      relacionados: RelacionadoApi[];
      distribucion: Distribucion;
      /**
       * Sin conexión y sin copia del detalle: se armó con la fila del catálogo
       * guardado, sin opiniones ni relacionados (la página lo avisa)
       */
      desdeCatalogo: boolean;
    }
  | { encontrado: false };

interface RespuestaDetalle {
  success: true;
  producto: ProductoDetalleApi;
  resenas?: ResenaApi[];
  relacionados?: RelacionadoApi[];
  distribucion?: Partial<Record<string, number>>;
}

const leerDistribucion = (crudo: Partial<Record<string, number>> | undefined): Distribucion => {
  const conteo = (estrella: Estrella): number => {
    const valor = Number(crudo?.[String(estrella)] ?? 0);
    return Number.isFinite(valor) && valor > 0 ? valor : 0;
  };
  return { 1: conteo(1), 2: conteo(2), 3: conteo(3), 4: conteo(4), 5: conteo(5) };
};

/** Sin conexión: el service worker no tiene copia del detalle (503 propio) o no hubo red (status 0) */
const esSinCopia = (error: unknown): error is ErrorApi =>
  error instanceof ErrorApi && (error.codigo === 'SIN_CONEXION_SIN_COPIA' || error.status === 0);

/** El detalle con la fila de /api/productos, que trae casi los mismos campos (productosRoutes.js:64-70) */
const detalleDesdeCatalogo = (fila: ProductoApi): DetalleProducto => ({
  encontrado: true,
  producto: {
    id: fila.id,
    nombre: fila.nombre,
    descripcion: fila.descripcion,
    categoria_id: fila.categoria_id,
    categoria: fila.categoria,
    // La lista solo trae productos de categorías activas (productosRoutes.js:75)
    categoria_activa: true,
    precio_chico: fila.precio_chico,
    precio_grande: fila.precio_grande,
    imagen_url: fila.imagen_url,
    imagenes: fila.imagenes,
    ingredientes: fila.ingredientes,
    sabor: fila.sabor,
    tamano: fila.tamano,
    tipo: fila.tipo,
    popular: fila.popular,
    activo: fila.activo,
    es_nuevo: fila.es_nuevo,
    stock_online: fila.stock_online,
    rating_promedio: fila.rating,
    reviews: fila.reviews,
    opcion_temperatura: fila.opcion_temperatura,
    precio_frio_chico: fila.precio_frio_chico,
    precio_frio_grande: fila.precio_frio_grande,
  },
  resenas: [],
  relacionados: [],
  distribucion: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
  desdeCatalogo: true,
});

/**
 * Un 404 no es un error de carga: el producto no existe (la página lo dice y ofrece salir).
 * Sin conexión y sin copia del detalle, lo arma con el catálogo guardado; si el producto
 * tampoco está ahí, queda el error original (la página ofrece «Reintentar»).
 */
export async function obtenerDetalle(id: number, signal: AbortSignal): Promise<DetalleProducto> {
  try {
    const respuesta = await pedirApi<RespuestaDetalle>(`/api/productos/${id}`, { signal });
    return {
      encontrado: true,
      producto: respuesta.producto,
      resenas: respuesta.resenas ?? [],
      relacionados: respuesta.relacionados ?? [],
      distribucion: leerDistribucion(respuesta.distribucion),
      desdeCatalogo: false,
    };
  } catch (error) {
    if (error instanceof ErrorApi && error.status === 404) return { encontrado: false };
    if (!esSinCopia(error)) throw error;
    let productos: ProductoApi[];
    try {
      productos = await obtenerProductos(signal);
    } catch (errorCatalogo) {
      if (esCancelacion(errorCatalogo)) throw errorCatalogo;
      throw error;
    }
    const fila = productos.find((producto) => producto.id === id);
    if (!fila) throw error;
    return detalleDesdeCatalogo(fila);
  }
}

// ── Reseñas (§5.8) ──

/** Las del cliente en cualquier estado (aprobada, pendiente o rechazada) */
export async function obtenerMisResenas(signal: AbortSignal): Promise<ResenaApi[]> {
  const { resenas } = await pedirApi<{ success: true; resenas: ResenaApi[] }>('/api/resenas/mis-resenas', { signal });
  return resenas;
}

/** Ids de las reseñas de ese producto que el cliente marcó como útiles */
export async function obtenerMisUtiles(productoId: number, signal: AbortSignal): Promise<number[]> {
  const { ids } = await pedirApi<{ success: true; ids: number[] }>(`/api/resenas/mis-utiles?producto_id=${productoId}`, {
    signal,
  });
  return ids;
}

/** Todas las aprobadas del producto, de la más reciente a la más vieja */
export async function obtenerResenasProducto(productoId: number, signal: AbortSignal): Promise<ResenaApi[]> {
  const { resenas } = await pedirApi<{ success: true; resenas: ResenaApi[] }>(`/api/resenas/producto/${productoId}`, {
    signal,
  });
  return resenas;
}

/** Marca o desmarca «Útil»; devuelve el estado y el conteo del servidor */
export async function alternarUtil(resenaId: number): Promise<{ liked: boolean; util_count: number }> {
  const { liked, util_count } = await pedirApi<{ success: true; liked: boolean; util_count: number }>(
    `/api/resenas/${resenaId}/like`,
    { metodo: 'POST' },
  );
  return { liked, util_count };
}

export interface DatosResena {
  /** null: nueva; número: editar la propia */
  id: number | null;
  producto_id: number;
  rating: number;
  titulo: string;
  comentario: string;
}

/** Crea o edita la reseña propia. El servidor decide si se publica (4-5 estrellas sin groserías) o queda en revisión */
export async function guardarResena(datos: DatosResena): Promise<{ resena: ResenaApi; message: string }> {
  const cuerpo = {
    producto_id: datos.producto_id,
    rating: datos.rating,
    titulo: datos.titulo.trim() || null,
    comentario: datos.comentario.trim(),
  };
  const respuesta = await pedirApi<{ success: true; resena: ResenaApi; message?: string }>(
    datos.id === null ? '/api/resenas' : `/api/resenas/${datos.id}`,
    { metodo: datos.id === null ? 'POST' : 'PUT', cuerpo },
  );
  return { resena: respuesta.resena, message: respuesta.message ?? '' };
}
