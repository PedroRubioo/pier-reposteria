import type { PedidoCliente } from '../api/tipos';
import { legible } from '../utilidades/texto';

// Productos que el cliente recibió y todavía no califica («Te falta opinar»,
// Diseno_Panel_Cliente.md §4.10): de pedidos entregados (domicilio) o
// recogidos (completado), del más reciente al más viejo, sin repetir y sin
// los que ya tienen opinión propia (publicada, en revisión o no publicada:
// el servidor admite una sola por producto).

export const MAXIMO_POR_OPINAR = 4;

export interface PorOpinarItem {
  productoId: number;
  /** Ya legible */
  nombre: string;
  imagenUrl: string | null;
  fechaPedido: string;
}

export function pendientesDeOpinar(pedidos: readonly PedidoCliente[], opinados: ReadonlySet<number>): PorOpinarItem[] {
  const recibidos = pedidos
    .filter((pedido) => pedido.estado === 'completado' || pedido.estado === 'entregado')
    .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
  const vistos = new Set<number>();
  const lista: PorOpinarItem[] = [];
  for (const pedido of recibidos) {
    for (const item of pedido.items ?? []) {
      const id = item.producto_id;
      if (id === null || opinados.has(id) || vistos.has(id)) continue;
      vistos.add(id);
      lista.push({ productoId: id, nombre: legible(item.nombre), imagenUrl: item.imagen_url, fechaPedido: pedido.created_at });
      if (lista.length === MAXIMO_POR_OPINAR) return lista;
    }
  }
  return lista;
}
