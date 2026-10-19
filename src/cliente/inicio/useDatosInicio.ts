import { useEffect, useMemo, useState } from 'react';
import { pedirApi } from '../api/http';
import { useRecurso } from '../api/useRecurso';
import type { Recurso } from '../api/useRecurso';
import { aNumero } from '../api/tipos';
import type { Categoria, FavoritoApi, PedidoCliente, ProductoComprado, ResenaApi, Tamano } from '../api/tipos';
import type { ProductoSugerido, PromocionFeed, RespuestaPromociones, RespuestaSugerencias } from '../feed/tipos';
import { textoTermina } from '../feed/formatos';
import { useAnchoMinimo } from '../movimiento/useAnchoMinimo';
import { fechaCorta, legible } from '../utilidades/texto';

// Datos del Inicio del cliente (Diseno_Panel_Cliente.md §3.1 y §3.2). Cada
// petición se hace UNA sola vez y se reparte a los bloques (ningún endpoint
// es nuevo). Aquí también se decide, según el ancho, en qué lado va cada
// bloque y cuántos renglones pinta: así ningún bloque se duplica en el DOM
// ni se pide dos veces, y el feed sabe qué productos ya están a la vista
// para que sus sugerencias no los repitan (excluirIds).

/** Fila de GET /api/productos-destacados (§5.14) */
export interface ProductoDestacado {
  id: number;
  nombre: string;
  imagen_url: string | null;
  precio_chico: string;
  precio_grande: string | null;
  stock_online: number;
  es_nuevo: boolean;
  categoria: string | null;
}

/** Lo que pinta un RenglonProducto, venga del bloque que venga */
export interface DatosRenglon {
  id: number;
  /** Ya legible */
  nombre: string;
  imagenUrl: string | null;
  /** Precio del tamaño, sin descuento */
  precio: number;
  /** Porcentaje de la promoción vigente del producto, o null */
  descuento: number | null;
  /** «Desde»: el producto también tiene tamaño grande */
  desde: boolean;
  /** Lo que va después del precio en la segunda línea ('' = nada) */
  dato: string;
  /** «−20 %» antes del nombre (solo promociones) */
  insignia: string | null;
  /** Tamaño que agrega «Agregar» */
  tamano: Tamano;
  /** Solo puede pasar en «Tus favoritos»: «Avísame» en lugar de «Agregar» */
  agotado: boolean;
}

/** 'una': teléfono y tableta · 'dos': 1024-1279 · 'tres': desde 1280 */
export type Disposicion = 'una' | 'dos' | 'tres';

export type BloqueProductos = 'promociones' | 'masPedido' | 'pideDeNuevo' | 'tePodriaGustar' | 'favoritos';

export interface PlanInicio {
  disposicion: Disposicion;
  /** Cuántos pinta cada bloque con este ancho y estos datos (0 = no se pinta) */
  limites: Record<BloqueProductos | 'opiniones', number>;
  /** Teléfono y tableta: renglones de cada pestaña de «Para hoy» (3; 6 desde 640 px) */
  paraHoy: number;
  /** Desde 1280: ya resueltas sus peticiones, la derecha quedó sin bloques y Sucursales pasa a ella */
  sucursalesALaDerecha: boolean;
}

export interface DatosInicio {
  pedidos: Recurso<PedidoCliente[]>;
  promociones: Recurso<PromocionFeed[]>;
  masPedido: Recurso<ProductoDestacado[]>;
  pideDeNuevo: Recurso<ProductoComprado[]>;
  tePodriaGustar: Recurso<ProductoSugerido[]>;
  categorias: Recurso<Categoria[]>;
  favoritos: Recurso<FavoritoApi[]>;
  opiniones: Recurso<ResenaApi[]>;
  /** Renglones listos para pintar (ya filtrados: sin agotados, inactivos ni promociones vencidas) */
  renglones: Record<BloqueProductos, DatosRenglon[]>;
  /** Descuento vigente por producto, de /api/publicaciones/promociones (el que cobra el carrito) */
  descuentos: ReadonlyMap<number, number>;
  plan: PlanInicio;
  /** Respondieron las cuatro peticiones de productos (o pasaron 1.5 s): «Para hoy» fija su pestaña */
  primerCorte: boolean;
  /**
   * Respondieron todas las peticiones de las columnas laterales (o pasaron
   * 1.5 s). Hasta entonces cada columna pinta su silueta: los bloques no
   * aparecen ni desaparecen uno por uno empujando a los de abajo (CLS)
   */
  ladosListos: boolean;
  /** Productos pintados en Promociones, Lo más pedido, Pide de nuevo y Te podría gustar; null hasta el primer corte */
  excluirIds: readonly number[] | null;
}

/** Lo que se espera a las cuatro peticiones de productos antes de decidir con lo que haya */
const ESPERA_PRIMER_CORTE_MS = 1500;
/** «Al entrar y cada 20 s» (§3.1) */
const REFRESCO_PEDIDOS_MS = 20_000;
/** «Al entrar y cada 5 min» (§3.1) */
const REFRESCO_PROMOCIONES_MS = 300_000;

// ── Peticiones (con su forma exacta) ──

const cargarPedidos = async (signal: AbortSignal): Promise<PedidoCliente[]> =>
  (await pedirApi<{ success: true; pedidos: PedidoCliente[] }>('/api/pedidos/mis-pedidos?vista=en_curso', { signal })).pedidos;

const cargarPromociones = async (signal: AbortSignal): Promise<PromocionFeed[]> =>
  (await pedirApi<RespuestaPromociones>('/api/publicaciones/promociones', { signal })).promociones;

const cargarMasPedido = async (signal: AbortSignal): Promise<ProductoDestacado[]> =>
  (await pedirApi<{ success: true; productos: ProductoDestacado[] }>('/api/productos-destacados', { signal })).productos;

const cargarPideDeNuevo = async (signal: AbortSignal): Promise<ProductoComprado[]> =>
  (await pedirApi<{ success: true; productos: ProductoComprado[] }>('/api/pedidos/productos-comprados', { signal })).productos;

const cargarTePodriaGustar = async (signal: AbortSignal): Promise<ProductoSugerido[]> =>
  (await pedirApi<RespuestaSugerencias>('/api/publicaciones/sugerencias?pagina=1', { signal })).productos;

const cargarCategorias = async (signal: AbortSignal): Promise<Categoria[]> =>
  (await pedirApi<{ success: true; categorias: Categoria[] }>('/api/categorias', { signal })).categorias;

// ── De cada fuente a renglones ──

const conDescuento = (descuentos: ReadonlyMap<number, number>, id: number): number | null => descuentos.get(id) ?? null;

/** «−20 %» (entero redondeado) */
export const textoDescuento = (descuento: number): string => `−${Math.round(descuento)} %`;

function renglonesPromociones(promociones: readonly PromocionFeed[]): DatosRenglon[] {
  const ahora = Date.now();
  const renglones: DatosRenglon[] = [];
  for (const promo of promociones) {
    // Entre un refresco y otro una promoción puede terminar: ya no se ofrece
    if (promo.fecha_fin && Date.parse(promo.fecha_fin) <= ahora) continue;
    const descuento = aNumero(promo.descuento_porcentaje);
    const vigente = descuento !== null && descuento > 0 ? descuento : null;
    const termina = textoTermina(promo.fecha_fin);
    renglones.push({
      id: promo.producto.id,
      nombre: legible(promo.producto.nombre),
      imagenUrl: promo.producto.imagen_url,
      precio: aNumero(promo.precio_normal) ?? 0,
      descuento: vigente,
      desde: false,
      dato: termina ? termina.charAt(0).toLowerCase() + termina.slice(1) : '',
      insignia: vigente === null ? null : textoDescuento(vigente),
      tamano: 'chico',
      agotado: false,
    });
  }
  return renglones;
}

function renglonesMasPedido(productos: readonly ProductoDestacado[], descuentos: ReadonlyMap<number, number>): DatosRenglon[] {
  return productos
    .filter((p) => p.stock_online > 0)
    .map((p) => ({
      id: p.id,
      nombre: legible(p.nombre),
      imagenUrl: p.imagen_url,
      precio: aNumero(p.precio_chico) ?? 0,
      descuento: conDescuento(descuentos, p.id),
      desde: aNumero(p.precio_grande) !== null,
      dato: legible(p.categoria),
      insignia: null,
      tamano: 'chico',
      agotado: false,
    }));
}

function renglonesPideDeNuevo(productos: readonly ProductoComprado[], descuentos: ReadonlyMap<number, number>): DatosRenglon[] {
  const renglones: DatosRenglon[] = [];
  for (const p of productos) {
    if (p.id === null || p.activo !== true || (p.stock_online ?? 0) <= 0) continue;
    // El tamaño que pidió, si todavía existe; si no, el chico
    const grande = aNumero(p.precio_grande);
    const tamano: Tamano = p.tamano === 'grande' && grande !== null ? 'grande' : 'chico';
    const precio = tamano === 'grande' ? grande : aNumero(p.precio_chico);
    if (precio === null) continue;
    renglones.push({
      id: p.id,
      nombre: legible(p.nombre),
      imagenUrl: p.imagen_url,
      precio,
      descuento: conDescuento(descuentos, p.id),
      desde: false,
      dato: `Lo pediste el ${fechaCorta(p.ultima_compra)}`,
      insignia: null,
      tamano,
      agotado: false,
    });
  }
  return renglones;
}

function renglonesTePodriaGustar(productos: readonly ProductoSugerido[], descuentos: ReadonlyMap<number, number>): DatosRenglon[] {
  return productos.map((p) => ({
    id: p.id,
    nombre: legible(p.nombre),
    imagenUrl: p.imagen_url,
    precio: aNumero(p.precio_chico) ?? 0,
    descuento: conDescuento(descuentos, p.id),
    desde: aNumero(p.precio_grande) !== null,
    dato: legible(p.motivo),
    insignia: null,
    tamano: 'chico',
    agotado: false,
  }));
}

function renglonesFavoritos(favoritos: readonly FavoritoApi[], descuentos: ReadonlyMap<number, number>): DatosRenglon[] {
  return favoritos.map((f) => ({
    id: f.id,
    nombre: legible(f.nombre),
    imagenUrl: f.imagen_url,
    precio: aNumero(f.precio_chico) ?? 0,
    descuento: conDescuento(descuentos, f.id),
    desde: aNumero(f.precio_grande) !== null,
    dato: legible(f.categoria),
    insignia: null,
    tamano: 'chico',
    agotado: f.stock_online <= 0,
  }));
}

/** El mayor descuento vigente de cada producto (el endpoint ya trae uno por producto) */
function mapaDescuentos(promociones: readonly PromocionFeed[]): Map<number, number> {
  const mapa = new Map<number, number>();
  for (const promo of promociones) {
    const descuento = aNumero(promo.descuento_porcentaje);
    if (descuento === null || descuento <= 0) continue;
    const previo = mapa.get(promo.producto.id);
    if (previo === undefined || descuento > previo) mapa.set(promo.producto.id, descuento);
  }
  return mapa;
}

export function useDatosInicio(): DatosInicio {
  const desde640 = useAnchoMinimo(640);
  const desde1024 = useAnchoMinimo(1024);
  const desde1280 = useAnchoMinimo(1280);
  const desde1536 = useAnchoMinimo(1536);
  const disposicion: Disposicion = desde1280 ? 'tres' : desde1024 ? 'dos' : 'una';

  const pedidos = useRecurso(cargarPedidos, [], { refrescoMs: REFRESCO_PEDIDOS_MS });
  const promociones = useRecurso(cargarPromociones, [], { refrescoMs: REFRESCO_PROMOCIONES_MS });
  const masPedido = useRecurso(cargarMasPedido, []);
  const pideDeNuevo = useRecurso(cargarPideDeNuevo, []);
  const tePodriaGustar = useRecurso(cargarTePodriaGustar, []);
  const categorias = useRecurso(cargarCategorias, []);
  // «Tus favoritos» y «Lo que dicen de Pier» solo existen desde 1280: antes no se piden
  const favoritos = useRecurso(
    async (signal: AbortSignal): Promise<FavoritoApi[]> =>
      desde1280 ? (await pedirApi<{ success: true; favoritos: FavoritoApi[] }>('/api/favoritos', { signal })).favoritos : [],
    [desde1280],
  );
  const opiniones = useRecurso(
    async (signal: AbortSignal): Promise<ResenaApi[]> =>
      desde1280 ? (await pedirApi<{ success: true; resenas: ResenaApi[] }>('/api/resenas/destacadas?limite=3', { signal })).resenas : [],
    [desde1280],
  );

  const [vencido, setVencido] = useState(false);
  useEffect(() => {
    const temporizador = window.setTimeout(() => setVencido(true), ESPERA_PRIMER_CORTE_MS);
    return () => window.clearTimeout(temporizador);
  }, []);
  const cuatroResueltas = !promociones.cargando && !masPedido.cargando && !pideDeNuevo.cargando && !tePodriaGustar.cargando;
  const primerCorte = vencido || cuatroResueltas;
  const ladosListos =
    vencido ||
    (cuatroResueltas && !pedidos.cargando && !categorias.cargando && !favoritos.cargando && !opiniones.cargando);

  const descuentos = useMemo(() => mapaDescuentos(promociones.datos ?? []), [promociones.datos]);

  const renglones = useMemo<Record<BloqueProductos, DatosRenglon[]>>(
    () => ({
      promociones: renglonesPromociones(promociones.datos ?? []),
      masPedido: renglonesMasPedido(masPedido.datos ?? [], descuentos),
      pideDeNuevo: renglonesPideDeNuevo(pideDeNuevo.datos ?? [], descuentos),
      tePodriaGustar: renglonesTePodriaGustar(tePodriaGustar.datos ?? [], descuentos),
      favoritos: renglonesFavoritos(favoritos.datos ?? [], descuentos),
    }),
    [promociones.datos, masPedido.datos, pideDeNuevo.datos, tePodriaGustar.datos, favoritos.datos, descuentos],
  );

  // Vacío o con error cuentan igual: el bloque se oculta
  const promocionesVacias = !promociones.cargando && renglones.promociones.length === 0;
  const masPedidoVacio = !masPedido.cargando && renglones.masPedido.length === 0;
  const totalOpiniones = opiniones.datos?.length ?? 0;

  const plan = useMemo<PlanInicio>(() => {
    const paraHoy = desde640 ? 6 : 3;
    if (disposicion === 'una') {
      return {
        disposicion,
        limites: { promociones: paraHoy, masPedido: paraHoy, pideDeNuevo: paraHoy, tePodriaGustar: paraHoy, favoritos: 0, opiniones: 0 },
        paraHoy,
        sucursalesALaDerecha: false,
      };
    }
    if (disposicion === 'dos') {
      // A la derecha: Promociones (3), o Te podría gustar (3) si no hay promociones
      return {
        disposicion,
        limites: { promociones: 3, masPedido: 0, pideDeNuevo: 3, tePodriaGustar: promocionesVacias ? 3 : 0, favoritos: 0, opiniones: 0 },
        paraHoy,
        sucursalesALaDerecha: false,
      };
    }
    const amplia = desde1536;
    const limites = {
      promociones: amplia ? 4 : 3,
      masPedido: amplia ? 5 : 4,
      pideDeNuevo: amplia ? 4 : 3,
      // Solo cuando Promociones y Lo más pedido llegaron vacíos (hoy, el caso normal)
      tePodriaGustar: promocionesVacias && masPedidoVacio ? (amplia ? 6 : 4) : 0,
      favoritos: amplia ? 4 : 3,
      opiniones: amplia ? 3 : 2,
    };
    const derechaResuelta =
      !promociones.cargando && !masPedido.cargando && !favoritos.cargando && !opiniones.cargando && !tePodriaGustar.cargando;
    const derechaVacia =
      renglones.promociones.length === 0 &&
      renglones.masPedido.length === 0 &&
      renglones.favoritos.length === 0 &&
      (limites.tePodriaGustar === 0 || renglones.tePodriaGustar.length === 0) &&
      totalOpiniones === 0;
    return { disposicion, limites, paraHoy, sucursalesALaDerecha: derechaResuelta && derechaVacia };
  }, [
    desde640,
    desde1536,
    disposicion,
    promocionesVacias,
    masPedidoVacio,
    promociones.cargando,
    masPedido.cargando,
    favoritos.cargando,
    opiniones.cargando,
    tePodriaGustar.cargando,
    renglones,
    totalOpiniones,
  ]);

  const excluirIds = useMemo<readonly number[] | null>(() => {
    if (!primerCorte) return null;
    const ids = new Set<number>();
    const bloques: BloqueProductos[] = ['promociones', 'masPedido', 'pideDeNuevo', 'tePodriaGustar'];
    for (const bloque of bloques) {
      for (const renglon of renglones[bloque].slice(0, plan.limites[bloque])) ids.add(renglon.id);
    }
    return [...ids];
  }, [primerCorte, renglones, plan]);

  return {
    pedidos,
    promociones,
    masPedido,
    pideDeNuevo,
    tePodriaGustar,
    categorias,
    favoritos,
    opiniones,
    renglones,
    descuentos,
    plan,
    primerCorte,
    ladosListos,
    excluirIds,
  };
}
