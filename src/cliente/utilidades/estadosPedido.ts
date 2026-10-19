import type { EstadoPedido, PedidoCliente, TipoEntrega } from '../api/tipos';
import { legible } from './texto';

// Estados de un pedido para el cliente (Diseno_Panel_Cliente.md §4.0): una
// sola tabla de textos y tonos para todas las páginas (antes cada una tenía
// su arcoíris y sus etiquetas, y no coincidían).

/** Los 4 tonos fijos de InsigniaEstado: curso (ámbar), listo (verde), cerrado (gris) y problema (rojo) */
export type TonoEstado = 'curso' | 'listo' | 'cerrado' | 'problema';

/** Los mismos que filtra mis-pedidos?vista=en_curso en el backend (§5.6) */
export const ESTADOS_EN_CURSO = [
  'pendiente',
  'en_preparacion',
  'listo',
  'asignado',
  'en_camino',
  'entrega_fallida',
] as const satisfies readonly EstadoPedido[];

export const estaEnCurso = (estado: EstadoPedido): boolean => (ESTADOS_EN_CURSO as readonly EstadoPedido[]).includes(estado);

export interface EtiquetaEstado {
  texto: string;
  tono: TonoEstado;
}

export function etiquetaPedido(pedido: {
  estado: EstadoPedido;
  tipo_entrega: TipoEntrega;
  por_confirmar: boolean;
}): EtiquetaEstado {
  const domicilio = pedido.tipo_entrega === 'domicilio';
  switch (pedido.estado) {
    case 'pendiente':
      return pedido.por_confirmar
        ? { texto: 'Por confirmar', tono: 'curso' }
        : { texto: 'Confirmado · se prepara para tu fecha', tono: 'curso' };
    case 'en_preparacion':
      return { texto: 'En preparación', tono: 'curso' };
    case 'listo':
      return domicilio ? { texto: 'Listo · buscando repartidor', tono: 'curso' } : { texto: 'Listo para recoger', tono: 'listo' };
    case 'asignado':
      return { texto: 'Repartidor asignado', tono: 'curso' };
    case 'en_camino':
      return { texto: 'En camino', tono: 'curso' };
    case 'entregado':
      return { texto: 'Entregado', tono: 'listo' };
    case 'completado':
      return { texto: 'Recogido', tono: 'listo' };
    case 'entrega_fallida':
      return { texto: 'No se pudo entregar', tono: 'problema' };
    case 'cancelado':
      return { texto: 'Cancelado', tono: 'cerrado' };
    default:
      // Un estado nuevo del backend no rompe la página: se muestra tal cual
      return { texto: String(pedido.estado), tono: 'cerrado' };
  }
}

export interface PasoPedido {
  clave: string;
  texto: string;
  /**
   * hecho: ya pasó · actual: el último que se alcanzó · pendiente: falta ·
   * fallido: terminó mal. Un pedido terminado bien tiene todos 'hecho'.
   */
  estado: 'hecho' | 'actual' | 'pendiente' | 'fallido';
  /** Fecha ISO de cuándo pasó, si se sabe */
  momento: string | null;
  /** Solo en «No se pudo entregar»: el motivo que anotó el repartidor */
  detalle: string | null;
}

type Plantilla = Omit<PasoPedido, 'estado'>;

const paso = (clave: string, texto: string, momento: string | null = null, detalle: string | null = null): Plantilla => ({
  clave,
  texto,
  momento,
  detalle,
});

/** Marca hecho lo anterior a `alcanzado`, actual ese y pendiente lo que sigue (todos hecho si terminó) */
const conEstados = (pasos: Plantilla[], alcanzado: number, terminado: boolean): PasoPedido[] =>
  pasos.map((p, i) => ({
    ...p,
    estado: terminado || i < alcanzado ? 'hecho' : i === alcanzado ? 'actual' : 'pendiente',
  }));

/**
 * Pasos del pedido para la barra de avance:
 * - para recoger: Pagado → [Confirmado, si pasó por «por confirmar»] → Listo para recoger → Recogido;
 * - a domicilio: Pagado → Repartidor asignado → En camino → Entregado (o «No se pudo entregar»);
 * - cancelado: Pagado → Cancelado.
 */
export function pasosPedido(pedido: PedidoCliente): PasoPedido[] {
  const pagado = paso('pagado', 'Pagado', pedido.created_at);

  if (pedido.estado === 'cancelado') {
    return [
      { ...pagado, estado: 'hecho' },
      { ...paso('cancelado', 'Cancelado', pedido.updated_at), estado: 'actual' },
    ];
  }

  if (pedido.tipo_entrega === 'domicilio') {
    const entrega = pedido.entrega;
    const asignado = paso('asignado', 'Repartidor asignado', entrega?.asignado_at ?? null);
    const enCamino = paso('en_camino', 'En camino', entrega?.salio_at ?? null);

    if (pedido.estado === 'entrega_fallida') {
      const fallo = paso(
        'fallido',
        'No se pudo entregar',
        entrega?.finalizado_at ?? null,
        legible(entrega?.motivo_fallo) || null,
      );
      return [
        { ...pagado, estado: 'hecho' },
        { ...asignado, estado: 'hecho' },
        { ...enCamino, estado: entrega?.salio_at ? 'hecho' : 'pendiente' },
        { ...fallo, estado: 'fallido' },
      ];
    }

    const pasos = [pagado, asignado, enCamino, paso('entregado', 'Entregado', entrega?.finalizado_at ?? null)];
    const alcanzado: Partial<Record<EstadoPedido, number>> = { asignado: 1, en_camino: 2, entregado: 3 };
    return conEstados(pasos, alcanzado[pedido.estado] ?? 0, pedido.estado === 'entregado');
  }

  // Para recoger. Los pedidos nacen «listo»; solo los que pagaron productos
  // sin existencias para otro día nacen «pendiente» y por confirmar.
  const conConfirmacion = pedido.por_confirmar || pedido.estado === 'pendiente' || pedido.estado === 'en_preparacion';
  const pasos = [
    pagado,
    ...(conConfirmacion ? [paso('confirmado', 'Confirmado')] : []),
    paso('listo', 'Listo para recoger'),
    paso('recogido', 'Recogido', pedido.estado === 'completado' ? pedido.updated_at : null),
  ];
  const indice = (clave: string): number => pasos.findIndex((p) => p.clave === clave);

  let alcanzado = 0;
  if ((pedido.estado === 'pendiente' && !pedido.por_confirmar) || pedido.estado === 'en_preparacion') alcanzado = indice('confirmado');
  else if (pedido.estado === 'listo') alcanzado = indice('listo');
  else if (pedido.estado === 'completado') alcanzado = indice('recogido');
  return conEstados(pasos, alcanzado, pedido.estado === 'completado');
}
