import type { EstadoPedido, PedidoCliente } from '../api/tipos';
import { estaEnCurso } from '../utilidades/estadosPedido';
import { leerNotas } from '../utilidades/notasPedido';
import { fechaLarga } from '../utilidades/texto';

// El pedido en curso que más importa al cliente y la línea del saludo que
// lo cuenta (§3.3). Orden: entrega_fallida > en_camino > asignado > listo >
// pendiente (en_preparacion solo aparece en pedidos históricos).

const PRIORIDAD: Partial<Record<EstadoPedido, number>> = {
  entrega_fallida: 0,
  en_camino: 1,
  asignado: 2,
  listo: 3,
  pendiente: 4,
  en_preparacion: 5,
};

/** Los pedidos en curso, el más urgente primero (a igual urgencia, el orden del servidor) */
export function pedidosPorUrgencia(pedidos: readonly PedidoCliente[]): PedidoCliente[] {
  return pedidos
    .filter((pedido) => estaEnCurso(pedido.estado))
    .map((pedido, indice) => ({ pedido, indice }))
    .sort((a, b) => (PRIORIDAD[a.pedido.estado] ?? 9) - (PRIORIDAD[b.pedido.estado] ?? 9) || a.indice - b.indice)
    .map(({ pedido }) => pedido);
}

/** «para el sábado 18 de octubre», o '' si el pedido no tiene fecha */
function paraElDia(pedido: PedidoCliente): string {
  const cuando = pedido.tipo_entrega === 'domicilio' ? pedido.horario_entrega : pedido.horario_recogida;
  const fecha = cuando ? fechaLarga(cuando) : '';
  return fecha ? ` para el ${fecha}` : '';
}

/** La línea del saludo para ese pedido */
export function lineaDePedido(pedido: PedidoCliente): string {
  const numero = `#${pedido.numero}`;
  switch (pedido.estado) {
    case 'entrega_fallida':
      return `No pudimos entregar tu pedido ${numero}. Revisa el detalle.`;
    case 'en_camino':
      return `Tu pedido ${numero} va en camino.`;
    case 'asignado':
      return `Un repartidor tomó tu pedido ${numero}; sale en breve.`;
    case 'listo': {
      if (pedido.tipo_entrega === 'domicilio') return `Tu pedido ${numero} está listo; buscamos repartidor.`;
      const { sucursal } = leerNotas(pedido.notas);
      return sucursal ? `Tu pedido ${numero} está listo para recoger en ${sucursal}.` : `Tu pedido ${numero} está listo para recoger.`;
    }
    case 'pendiente':
      return pedido.por_confirmar
        ? `Estamos confirmando tu pedido ${numero}${paraElDia(pedido)}.`
        : `Tu pedido ${numero} quedó confirmado${paraElDia(pedido)}.`;
    default:
      return `Tu pedido ${numero} quedó confirmado${paraElDia(pedido)}.`;
  }
}
