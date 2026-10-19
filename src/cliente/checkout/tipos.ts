import type { PedidoCliente, TipoEntrega } from '../api/tipos';

// Tipos del checkout (Diseno_Panel_Cliente.md §4.5 y §5.5).

export type Modalidad = TipoEntrega;

/** Fila de GET /api/direcciones ya legible y con números */
export interface Direccion {
  id: number;
  alias: string;
  calle_numero: string;
  colonia: string;
  referencias: string | null;
  telefono_contacto: string | null;
  lat: number | null;
  lng: number | null;
  zona_nombre: string | null;
  /** null = la colonia no tiene cobertura */
  tarifa: number | null;
}

/** Fila de GET /api/zonas-envio/colonias */
export interface ColoniaCobertura {
  colonia: string;
  zona: string;
  tarifa: number;
}

/** Respuesta de POST /api/pagos/crear-intent */
export interface IntentCreado {
  clientSecret: string;
  publishableKey: string;
  subtotal: number;
  costo_envio: number;
  total: number;
  por_confirmar: boolean;
  /** Nombres ya legibles */
  productos_por_confirmar: string[];
}

/** Fila de tblpedidos que devuelve POST /api/pagos/confirmar */
export type PedidoRegistrado = Pick<
  PedidoCliente,
  | 'id'
  | 'numero'
  | 'total'
  | 'estado'
  | 'notas'
  | 'horario_recogida'
  | 'horario_entrega'
  | 'tipo_entrega'
  | 'costo_envio'
  | 'direccion_entrega'
  | 'por_confirmar'
  | 'created_at'
>;

/** Lo que se captura en el paso 1 */
export interface DatosEntrega {
  modalidad: Modalidad;
  /** Nombre de la sucursal elegida (recoger); null = la primera abierta */
  sucursal: string | null;
  /** Dirección elegida (domicilio); null = la primera con cobertura */
  direccionId: number | null;
  /** «Lo antes posible» */
  inmediata: boolean;
  /** 'AAAA-MM-DD' en hora de Huejutla (programada) */
  fecha: string;
  /** 'HH:MM' en hora de Huejutla (programada) */
  hora: string;
  recoge: string;
  telefono: string;
  notas: string;
}

export interface ErroresEntrega {
  sucursal?: string;
  direccion?: string;
  cuando?: string;
  recoge?: string;
  telefono?: string;
}
