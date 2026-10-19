import type { EstadoReembolso, PedidoCliente } from '../api/tipos';
import type { TipoAviso } from '../componentes/Avisos';
import { estaEnCurso } from '../utilidades/estadosPedido';

// Reglas de Mis pedidos (Diseno_Panel_Cliente.md §4.6): filtros por grupo
// (antes eran 9 estados con nombres técnicos), qué acciones ofrece cada
// pedido y el aviso cuando un refresco trae un estado nuevo.

export type GrupoPedidos = 'en_curso' | 'entregados' | 'cancelados' | 'todos';

export const GRUPOS: readonly { valor: GrupoPedidos; texto: string; vacio: string }[] = [
  { valor: 'en_curso', texto: 'En curso', vacio: 'No tienes pedidos en curso' },
  { valor: 'entregados', texto: 'Entregados', vacio: 'Aún no tienes pedidos entregados o recogidos' },
  { valor: 'cancelados', texto: 'Cancelados', vacio: 'No tienes pedidos cancelados' },
  { valor: 'todos', texto: 'Todos', vacio: 'Aún no tienes pedidos' },
];

export const esGrupo = (valor: string): valor is GrupoPedidos => GRUPOS.some((grupo) => grupo.valor === valor);

/** Grupo de un pedido: en curso (los de ESTADOS_EN_CURSO), entregados (entregado o recogido) o cancelados */
export function grupoDe(pedido: Pick<PedidoCliente, 'estado'>): Exclude<GrupoPedidos, 'todos'> {
  if (estaEnCurso(pedido.estado)) return 'en_curso';
  return pedido.estado === 'cancelado' ? 'cancelados' : 'entregados';
}

export const enGrupo = (pedido: Pick<PedidoCliente, 'estado'>, grupo: GrupoPedidos): boolean =>
  grupo === 'todos' || grupoDe(pedido) === grupo;

/** Tiene una solicitud de reembolso viva (pendiente, en revisión, aprobada o devuelta): no se ofrece otra */
export const tieneReembolsoVivo = (pedido: Pick<PedidoCliente, 'reembolso'>): boolean =>
  Boolean(pedido.reembolso) && pedido.reembolso?.estado !== 'rechazado';

/** El backend deja cancelar mientras ningún repartidor lo haya tomado */
export const puedeCancelar = (pedido: Pick<PedidoCliente, 'estado'>): boolean =>
  pedido.estado === 'pendiente' || pedido.estado === 'listo';

/** Entregado a domicilio o recogido, y sin otra solicitud viva */
export const puedePedirReembolso = (pedido: Pick<PedidoCliente, 'estado' | 'reembolso'>): boolean =>
  (pedido.estado === 'completado' || pedido.estado === 'entregado') && !tieneReembolsoVivo(pedido);

/** Cómo se lee el estado de la solicitud dentro de una frase: «Reembolso: en revisión» */
export const ESTADO_REEMBOLSO_TEXTO: Record<EstadoReembolso, string> = {
  pendiente: 'pendiente',
  en_revision: 'en revisión',
  aprobado: 'aprobado',
  rechazado: 'rechazado',
  procesado: 'devuelto',
};

/** Aviso cuando un refresco trae otro estado: «Tu pedido #PIER-261018-4821 va en camino» */
export function avisoDeCambio(pedido: Pick<PedidoCliente, 'numero' | 'estado' | 'tipo_entrega' | 'por_confirmar'>): {
  texto: string;
  tipo: TipoAviso;
} {
  const numero = `#${pedido.numero}`;
  switch (pedido.estado) {
    case 'pendiente':
      return pedido.por_confirmar
        ? { texto: `Tu pedido ${numero} está por confirmar`, tipo: 'info' }
        : { texto: `Confirmamos tu pedido ${numero}`, tipo: 'exito' };
    case 'en_preparacion':
      return { texto: `Tu pedido ${numero} está en preparación`, tipo: 'info' };
    case 'listo':
      return pedido.tipo_entrega === 'domicilio'
        ? { texto: `Tu pedido ${numero} está listo; buscamos repartidor`, tipo: 'info' }
        : { texto: `Tu pedido ${numero} está listo para recoger`, tipo: 'exito' };
    case 'asignado':
      return { texto: `Un repartidor tomó tu pedido ${numero}`, tipo: 'info' };
    case 'en_camino':
      return { texto: `Tu pedido ${numero} va en camino`, tipo: 'info' };
    case 'entregado':
      return { texto: `Entregamos tu pedido ${numero}`, tipo: 'exito' };
    case 'completado':
      return { texto: `Recogiste tu pedido ${numero}`, tipo: 'exito' };
    case 'entrega_fallida':
      return { texto: `No pudimos entregar tu pedido ${numero}`, tipo: 'error' };
    case 'cancelado':
      return { texto: `Tu pedido ${numero} fue cancelado`, tipo: 'info' };
    default:
      return { texto: `Tu pedido ${numero} cambió de estado`, tipo: 'info' };
  }
}

/** Id de un enlace (?pedido=123); null si no es un entero positivo */
export function leerIdEnlace(valor: string | null): number | null {
  if (!valor || !/^\d{1,9}$/.test(valor)) return null;
  const id = Number(valor);
  return id > 0 ? id : null;
}
