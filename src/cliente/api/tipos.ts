// Tipos de las respuestas que usa el área cliente (Diseno_Panel_Cliente.md
// §4.0 y §5). Reflejan el JSON tal como llega: las columnas NUMERIC de
// Postgres llegan como TEXTO ("450.00") y se convierten una sola vez, al
// leer (aNumero, aProductoTarjeta; obtenerCarrito ya devuelve números).
// Los campos marcados §5.x son los que agrega el backend de este trabajo.

export type EstadoPedido =
  | 'pendiente'
  | 'en_preparacion'
  | 'listo'
  | 'completado'
  | 'cancelado'
  | 'asignado'
  | 'en_camino'
  | 'entregado'
  | 'entrega_fallida';

export type TipoEntrega = 'pickup' | 'domicilio';
export type Tamano = 'chico' | 'grande';
/** Bebidas que se sirven frías o calientes (migración 013); el pedido guarda 'sin_elegir' si no llegó */
export type Temperatura = 'caliente' | 'fria';
export type TemperaturaPedido = Temperatura | 'sin_elegir';
export type EstadoPago = 'pendiente' | 'pagado' | 'fallido' | 'reembolsado';
export type EstadoReembolso = 'pendiente' | 'en_revision' | 'aprobado' | 'rechazado' | 'procesado';
export type EstadoResena = 'pendiente' | 'aprobada' | 'rechazada';
export type TipoNotificacion =
  | 'pedido'
  | 'pago'
  | 'promocion'
  | 'sistema'
  | 'aviso'
  | 'recordatorio'
  | 'personalizada'
  | 'alerta';
export type TipoPromocion = 'nuevo' | 'relampago' | 'temporada' | 'destacado' | 'banner';

/** Texto NUMERIC o número → número; null si falta o no es un número */
export function aNumero(valor: string | number | null | undefined): number | null {
  if (valor === null || valor === undefined || valor === '') return null;
  const numero = typeof valor === 'number' ? valor : Number(valor);
  return Number.isFinite(numero) ? numero : null;
}

// ── Productos ──

/** Imagen de la galería (jsonb `imagenes`): [{ url, public_id }]; filas viejas pueden traer solo la URL */
export type ImagenGaleria = { url?: string; public_id?: string } | string;

/** Fila de GET /api/productos */
export interface ProductoApi {
  id: number;
  nombre: string;
  descripcion: string | null;
  precio_chico: string;
  precio_grande: string | null;
  imagen_url: string | null;
  imagen_public_id: string | null;
  imagenes: ImagenGaleria[] | null;
  ingredientes: string[] | null;
  sabor: string | null;
  tamano: string | null;
  tipo: string | null;
  popular: boolean;
  es_nuevo: boolean;
  stock_online: number;
  activo: boolean;
  created_at: string;
  categoria_id: number;
  categoria: string;
  /** Promedio de reseñas aprobadas, NUMERIC(2,1) como texto ("4.8"; "0.0" sin reseñas) */
  rating: string;
  reviews: number;
  /** El cliente elige fría o caliente (no llega de un backend anterior a la migración 013) */
  opcion_temperatura?: boolean;
  /** Precio de la fría si es distinto (NUMERIC como texto); null: cuesta lo mismo */
  precio_frio_chico?: string | null;
  precio_frio_grande?: string | null;
}

/** Lo que pinta TarjetaProducto (ya con números y el descuento vigente) */
export interface ProductoTarjeta {
  id: number;
  nombre: string;
  categoria: string | null;
  sabor: string | null;
  imagen_url: string | null;
  precio_chico: number;
  precio_grande: number | null;
  rating: number;
  reviews: number;
  stock_online: number;
  es_nuevo: boolean;
  /** Porcentaje de la promoción vigente (descuentoVigente) o null */
  descuento: number | null;
}

/** Lo mínimo de una fila de producto para armar una tarjeta (GET /api/productos, /api/favoritos…) */
export interface FilaProducto {
  id: number;
  nombre: string;
  categoria?: string | null;
  sabor?: string | null;
  imagen_url: string | null;
  precio_chico: string | number;
  precio_grande: string | number | null;
  rating?: string | number | null;
  reviews?: number | null;
  stock_online: number;
  es_nuevo?: boolean | null;
}

/** Convierte una fila de la API en ProductoTarjeta (los textos quedan tal cual: TarjetaProducto aplica legible) */
export function aProductoTarjeta(fila: FilaProducto, descuento: number | null): ProductoTarjeta {
  return {
    id: fila.id,
    nombre: fila.nombre,
    categoria: fila.categoria ?? null,
    sabor: fila.sabor ?? null,
    imagen_url: fila.imagen_url,
    precio_chico: aNumero(fila.precio_chico) ?? 0,
    precio_grande: aNumero(fila.precio_grande),
    rating: aNumero(fila.rating) ?? 0,
    reviews: fila.reviews ?? 0,
    stock_online: fila.stock_online,
    es_nuevo: fila.es_nuevo === true,
    descuento,
  };
}

/** Fila de GET /api/favoritos (§5.15 suma es_nuevo) */
export interface FavoritoApi {
  favorito_id: number;
  agregado_el: string;
  id: number;
  nombre: string;
  descripcion: string | null;
  precio_chico: string;
  precio_grande: string | null;
  imagen_url: string | null;
  sabor: string | null;
  tipo: string | null;
  stock_online: number;
  categoria: string;
  rating: string;
  reviews: number;
  es_nuevo: boolean;
}

/** Fila de GET /api/categorias (trae también las inactivas: filtrar por `activo`) */
export interface Categoria {
  id: number;
  nombre: string;
  descripcion: string | null;
  imagen_url: string | null;
  imagen_public_id: string | null;
  orden: number;
  activo: boolean;
  created_at: string;
  updated_at: string;
}

/** Fila de GET /api/promociones/activas (§5.3: ya no trae las que empiezan en el futuro) */
export interface PromocionActiva {
  id: number;
  tipo: TipoPromocion;
  producto_id: number | null;
  estado: 'activa' | 'programada' | 'vencida' | 'pausada';
  descuento_porcentaje: string | null;
  precio_original: string | null;
  /** Se ignora: el cobro solo aplica el porcentaje (§4.0) */
  precio_oferta: string | null;
  fecha_inicio: string | null;
  fecha_fin: string | null;
  nombre_temporada: string | null;
  badge_destacado: string | null;
  titulo_banner: string | null;
  subtitulo_banner: string | null;
  descripcion_banner: string | null;
  codigo_descuento: string | null;
  created_at: string;
  producto_nombre: string | null;
  producto_imagen: string | null;
  precio_chico: string | null;
}

/** Fila de GET /api/pedidos/productos-comprados (§5.6: de la compra más reciente a la más vieja, máx. 5) */
export interface ProductoComprado {
  /** null si el producto ya no existe */
  id: number | null;
  nombre: string;
  tamano: string | null;
  precio_unitario: string;
  imagen_url: string | null;
  precio_chico: string | null;
  precio_grande: string | null;
  activo: boolean | null;
  stock_online: number | null;
  categoria: string | null;
  ultima_compra: string;
}

// ── Carrito (§5.4) ──

export type ProblemaCarrito = 'no_disponible' | 'agotado' | 'insuficiente';

/** Renglón de GET /api/carrito, con los NUMERIC ya convertidos por obtenerCarrito */
export interface ItemCarrito {
  carrito_item_id: number;
  cantidad: number;
  tamano: Tamano;
  /** La elegida; null si el producto no la pide o el renglón llegó sin elegir (la app) */
  temperatura?: Temperatura | null;
  opcion_temperatura?: boolean;
  agregado_el: string;
  producto_id: number;
  nombre: string;
  descripcion: string | null;
  precio_chico: number;
  precio_grande: number | null;
  imagen_url: string | null;
  stock_online: number;
  activo: boolean;
  categoria: string;
  promo_descuento: number | null;
  promo_precio_oferta: number | null;
  promo_tipo: TipoPromocion | null;
  promo_nombre: string | null;
  /** Precio del tamaño sin descuento */
  precio_original: number;
  /** Precio con el descuento vigente (pesos enteros si hay descuento) */
  precio_unitario: number;
  subtotal: number;
  tiene_descuento: boolean;
  /** §5.4 */
  categoria_activa: boolean;
  /** §5.4: todos los tamaños de este producto en el carrito */
  cantidad_producto: number;
  /** §5.4: = stock_online */
  disponibles: number;
  /** §5.4 */
  problema: ProblemaCarrito | null;
}

export interface Carrito {
  items: ItemCarrito[];
  total: number;
  total_items: number;
  /** §5.4 */
  hay_problemas: boolean;
}

// ── Pedidos (§5.6) ──

export interface ItemPedido {
  nombre: string;
  cantidad: number;
  tamano: string | null;
  temperatura?: TemperaturaPedido | null;
  /** json_build_object: llega como número */
  precio_unitario: number;
  subtotal: number;
  producto_id: number | null;
  imagen_url: string | null;
}

/** Entrega a domicilio más reciente del pedido (fechas ISO con zona) */
export interface EntregaPedido {
  estado: string;
  /** "Luis M." */
  repartidor: string;
  asignado_at: string | null;
  salio_at: string | null;
  finalizado_at: string | null;
  motivo_fallo: string | null;
  recibio_nombre: string | null;
  evidencia_url: string | null;
}

export interface ReembolsoPedido {
  id: number;
  estado: EstadoReembolso;
  monto: number;
}

/** Copia de la dirección guardada en el pedido a domicilio */
export interface DireccionEntrega {
  alias: string;
  calle_numero: string;
  colonia: string;
  referencias: string | null;
  telefono: string | null;
  zona: string | null;
  lat: string | number | null;
  lng: string | number | null;
}

/** Fila de GET /api/pedidos/mis-pedidos (con o sin ?vista=en_curso) */
export interface PedidoCliente {
  id: number;
  numero: string;
  usuario_id: number;
  total: string;
  estado: EstadoPedido;
  /** Con el checkout nuevo: "Sucursal: … · Recoge: … · Tel. …" + las notas (leerNotas) */
  notas: string | null;
  nota_cancelacion: string | null;
  horario_recogida: string | null;
  metodo_pago: string | null;
  created_at: string;
  updated_at: string;
  tipo_entrega: TipoEntrega;
  costo_envio: string;
  direccion_entrega: DireccionEntrega | null;
  horario_entrega: string | null;
  por_confirmar: boolean;
  /** null si el pedido no tiene renglones */
  items: ItemPedido[] | null;
  estado_pago: EstadoPago | null;
  stripe_payment_id: string | null;
  entrega: EntregaPedido | null;
  reembolso: ReembolsoPedido | null;
}

// ── Notificaciones y reseñas ──

/** Fila de GET /api/notificaciones */
export interface Notificacion {
  id: number;
  usuario_id: number;
  tipo: TipoNotificacion;
  titulo: string;
  mensaje: string;
  leida: boolean;
  created_at: string;
}

export interface RespuestaNotificaciones {
  success: true;
  /** Las 50 más recientes */
  notificaciones: Notificacion[];
  /** §5.10: cuenta todas, no solo las 50 */
  no_leidas: number;
}

/**
 * Reseña: fila de GET /api/productos/:id (resenas), /api/resenas/producto/:id,
 * /api/resenas/mis-resenas y /api/resenas/destacadas. Los campos opcionales
 * solo vienen en algunas de ellas.
 */
export interface ResenaApi {
  id: number;
  producto_id?: number;
  usuario_id?: number;
  rating: number;
  titulo: string | null;
  comentario: string;
  fotos?: unknown;
  util_count?: number;
  verificada: boolean;
  respuesta_negocio?: string | null;
  /** mis-resenas */
  estado?: EstadoResena;
  /** mis-resenas */
  motivo_rechazo?: string | null;
  created_at: string;
  updated_at?: string;
  autor_nombre?: string;
  autor_apellido?: string | null;
  producto_nombre?: string;
  producto_imagen?: string | null;
}
