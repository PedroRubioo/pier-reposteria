// Tipos del módulo de comandas. Reflejan exactamente las respuestas de
// /api/comandas (ver Diseno_Modulo_Comandas.md §4.4 y §4.5): si cambia el
// backend, se cambia aquí y el compilador señala cada pantalla afectada.
//
// Los montos solo llegan a quien cobra (empleado, gerencia y dirección): a
// hornos y decoración el servidor se los manda en null (ocultarDinero en
// utils/comandas.js del backend).

export type EstadoComanda = 'activa' | 'entregada' | 'cancelada';
export type Semaforo = 'vencida' | 'rojo' | 'naranja' | 'amarillo' | 'verde';
export type AreaProduccion = 'hornos' | 'decoracion';
export type TipoOpcion = 'tamano' | 'sabor' | 'forma' | 'decoracion';
export type VistaAgenda = 'proximas' | 'activas' | 'entregadas' | 'canceladas';

export interface Ajustes {
  anticipo_minimo_pct: number;
  dias_anticipacion_minima: number;
  semaforo_rojo_dias: number;
  semaforo_naranja_dias: number;
  semaforo_amarillo_dias: number;
}

/** Estado de la firma de un área respecto a la versión vigente de la comanda */
export interface FirmaArea {
  vigente: boolean;
  /** Versión de la confirmación más reciente del área (vigente o no) */
  version: number | null;
  usuario_nombre: string | null;
  fecha: string | null;
}

export interface FirmasComanda {
  hornos: FirmaArea;
  decoracion: FirmaArea;
}

export interface PersonaRef {
  id: number;
  nombre: string;
}

export interface ResumenComanda {
  id: number;
  folio: number;
  estado: EstadoComanda;
  cliente_nombre: string;
  cliente_telefono: string;
  /** 'YYYY-MM-DD' */
  fecha_entrega: string;
  /** 'HH:MM' */
  hora_entrega: string;
  /** Días entre hoy (hora de Huejutla) y la entrega; negativo = vencida */
  dias_restantes: number;
  semaforo: Semaforo | null;
  version: number;
  resumen: string;
  num_productos: number;
  tiene_pastel: boolean;
  num_imagenes: number;
  /** Montos: null para hornos y decoración */
  total: string | null;
  anticipo: string | null;
  saldo: string | null;
  tomado_por: PersonaRef;
  firmas: FirmasComanda;
  created_at: string;
  entregada_at: string | null;
  cancelada_at: string | null;
}

export interface ItemPastel {
  id: number;
  tipo: 'pastel';
  orden: number;
  nombre: string;
  cantidad: number;
  sabor: string;
  tamano: string;
  forma: string;
  num_pisos: number;
  decoracion: string;
  color_fondo: string | null;
  leyenda: string | null;
  descripcion: string | null;
  insumos: string | null;
  /** Montos: null para hornos y decoración */
  precio_unitario: string | null;
  subtotal: string | null;
}

export interface ItemProducto {
  id: number;
  tipo: 'producto';
  orden: number;
  nombre: string;
  cantidad: number;
  producto_id: number | null;
  categoria: string | null;
  /** Tipo del producto del catálogo ('Mesa de postres'…); falta en un backend anterior */
  tipo_producto?: string | null;
  imagen_url: string | null;
  tamano_catalogo: 'chico' | 'grande';
  indicaciones: string | null;
  /** Montos: null para hornos y decoración */
  precio_unitario: string | null;
  subtotal: string | null;
}

export type ItemComanda = ItemPastel | ItemProducto;

export interface ImagenComanda {
  id: number;
  url: string;
  public_id: string | null;
  orden: number;
}

export interface Confirmacion {
  id: number;
  area: AreaProduccion;
  version: number;
  usuario_id: number;
  usuario_nombre: string;
  created_at: string;
  vigente: boolean;
}

export interface CambioCampo {
  campo: string;
  antes: string | null;
  despues: string | null;
}

export interface EventoHistorial {
  id: number;
  evento: 'creada' | 'modificada' | 'cancelada' | 'entregada';
  version: number;
  usuario_nombre: string;
  cambios: CambioCampo[];
  created_at: string;
}

export interface DetalleComanda {
  id: number;
  folio: number;
  estado: EstadoComanda;
  sucursal: string;
  cliente_nombre: string;
  cliente_telefono: string;
  fecha_entrega: string;
  hora_entrega: string;
  dias_restantes: number;
  semaforo: Semaforo | null;
  notas: string | null;
  mesa_color_capacillos: string | null;
  mesa_color_betun: string | null;
  mesa_color_grageas: string | null;
  /** Montos: null para hornos y decoración */
  subtotal: string | null;
  descuento: string | null;
  total: string | null;
  anticipo: string | null;
  saldo: string | null;
  version: number;
  /** updated_at ISO: se devuelve tal cual al editar (control de concurrencia) */
  actualizada_en: string;
  tomado_por: PersonaRef;
  created_at: string;
  entregada_at: string | null;
  entregada_por_nombre: string | null;
  /** null mientras no se entrega; para hornos y decoración, siempre */
  saldo_cobrado: string | null;
  cancelada_at: string | null;
  cancelada_por_nombre: string | null;
  motivo_cancelacion: string | null;
  items: ItemComanda[];
  imagenes: ImagenComanda[];
  firmas: FirmasComanda;
  /** Todas las confirmaciones, la más reciente primero */
  confirmaciones: Confirmacion[];
  /** Eventos, el más reciente primero */
  historial: EventoHistorial[];
  /** Solo producción: qué cambió desde la última versión que confirmó su área */
  cambios_pendientes: CambioCampo[] | null;
}

/** Montos de la comanda tal como llegan a quien cobra (NUMERIC como string) */
export interface MontosComanda {
  subtotal: string;
  descuento: string;
  total: string;
  anticipo: string;
  saldo: string;
}

/** Detalle con sus montos: lo que piden el cobro, la entrega y la hoja impresa */
export type DetalleConMontos = DetalleComanda & MontosComanda;

export interface PermisosComanda {
  editar: boolean;
  cancelar: boolean;
  entregar: boolean;
  imprimir: boolean;
  confirmar: AreaProduccion | null;
}

export interface Opcion {
  id: number;
  nombre: string;
  orden: number;
}

export interface OpcionAdmin extends Opcion {
  tipo: TipoOpcion;
  activo: boolean;
}

export interface ProductoCatalogo {
  id: number;
  nombre: string;
  categoria: string;
  /** Tipo del producto ('Mesa de postres'…); falta en un backend anterior */
  tipo_producto?: string | null;
  precio_chico: string;
  precio_grande: string | null;
  imagen_url: string | null;
}

export interface CatalogoComandas {
  opciones: Record<TipoOpcion, Opcion[]>;
  ajustes: Ajustes;
  productos: ProductoCatalogo[];
}

// ── Entrada (alta y edición) ──

export interface PastelEntrada {
  tipo: 'pastel';
  cantidad: number;
  sabor: string;
  tamano: string;
  forma: string;
  num_pisos: number;
  decoracion: string;
  color_fondo: string | null;
  leyenda: string | null;
  descripcion: string | null;
  insumos: string | null;
  precio_unitario: number;
}

export interface ProductoEntrada {
  tipo: 'producto';
  producto_id: number;
  tamano_catalogo: 'chico' | 'grande';
  cantidad: number;
  indicaciones: string | null;
}

export type ItemEntrada = PastelEntrada | ProductoEntrada;

export interface ImagenEntrada {
  url: string;
  public_id: string;
}

export interface ComandaEntrada {
  cliente_nombre: string;
  cliente_telefono: string;
  fecha_entrega: string;
  hora_entrega: string;
  notas: string | null;
  mesa_color_capacillos: string | null;
  mesa_color_betun: string | null;
  mesa_color_grageas: string | null;
  descuento: number;
  anticipo: number;
  items: ItemEntrada[];
  imagenes: ImagenEntrada[];
}

// ── Respuestas ──

export interface RespuestaAgenda {
  success: true;
  hoy: string;
  ajustes: Ajustes;
  comandas: ResumenComanda[];
}

export interface RespuestaDetalle {
  success: true;
  comanda: DetalleComanda;
  permisos: PermisosComanda;
}

export interface RespuestaCatalogo extends CatalogoComandas {
  success: true;
}

export interface RespuestaGuardar {
  success: true;
  comanda: { id: number; folio: number; version?: number };
  advertencias?: string[];
  cambio_produccion?: boolean;
  sin_cambios?: boolean;
  message: string;
}

export interface RespuestaConfirmar {
  success: true;
  confirmacion: Confirmacion;
  message: string;
}

export interface RespuestaSimple {
  success: true;
  message: string;
  advertencias?: string[];
}
