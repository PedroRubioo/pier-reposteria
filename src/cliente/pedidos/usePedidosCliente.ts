import { useCallback, useEffect, useRef } from 'react';
import { useAutoRefresh } from '../../hooks/useAutoRefresh';
import { pedirApi } from '../api/http';
import type { PedidoCliente } from '../api/tipos';
import { useRecurso } from '../api/useRecurso';
import type { Recurso } from '../api/useRecurso';
import { useAvisos } from '../componentes/Avisos';
import { estaEnCurso, etiquetaPedido } from '../utilidades/estadosPedido';
import { avisoDeCambio } from './grupos';

// Datos de Mis pedidos (Diseno_Panel_Cliente.md §4.6 y §5.6):
// - la lista completa, una vez al entrar (y al reintentar);
// - cada 15 s, solo ?vista=en_curso, que se mezcla con la lista por id (un
//   pedido nuevo entra arriba, por created_at). Si uno que estaba en curso
//   ya no viene (se entregó, se recogió o se canceló), se pide la lista
//   completa una vez. Así el refresco pesa unos pocos kB y no los ~770 kB
//   de las cuentas con unos 1,200 pedidos;
// - si un refresco trae otro estado, avisa: «Tu pedido #N va en camino».

const REFRESCO_MS = 15_000;
/** Los avisos son hasta 3 a la vez: más cambios juntos no caben */
const MAX_AVISOS = 3;

interface RespuestaPedidos {
  success: true;
  pedidos: PedidoCliente[];
}

export interface RespuestaCancelar {
  success: true;
  message: string;
  reembolso_generado?: boolean;
}

/** GET /api/pedidos/mis-pedidos (con soloEnCurso, ?vista=en_curso) */
export async function obtenerMisPedidos(signal?: AbortSignal, soloEnCurso = false): Promise<PedidoCliente[]> {
  const ruta = soloEnCurso ? '/api/pedidos/mis-pedidos?vista=en_curso' : '/api/pedidos/mis-pedidos';
  const respuesta = await pedirApi<RespuestaPedidos>(ruta, { signal });
  return Array.isArray(respuesta.pedidos) ? respuesta.pedidos : [];
}

const mismoPedido = (a: PedidoCliente, b: PedidoCliente): boolean => JSON.stringify(a) === JSON.stringify(b);

/** Mezcla los pedidos en curso con la lista: conserva los que no cambiaron (mismas tarjetas) y suma los nuevos por fecha */
export function mezclarEnCurso(lista: PedidoCliente[], enCurso: PedidoCliente[]): PedidoCliente[] {
  const frescos = new Map(enCurso.map((pedido) => [pedido.id, pedido]));
  let cambio = false;
  const actualizada = lista.map((pedido) => {
    const fresco = frescos.get(pedido.id);
    if (!fresco || mismoPedido(fresco, pedido)) return pedido;
    cambio = true;
    return fresco;
  });
  const conocidos = new Set(lista.map((pedido) => pedido.id));
  const nuevos = enCurso.filter((pedido) => !conocidos.has(pedido.id));
  if (nuevos.length === 0) return cambio ? actualizada : lista;
  return [...nuevos, ...actualizada].sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
}

export interface PedidosCliente extends Recurso<PedidoCliente[]> {
  /** PUT /api/pedidos/:id/cancelar; lanza ErrorApi con el mensaje del servidor si no se pudo */
  cancelar: (pedido: PedidoCliente) => Promise<RespuestaCancelar>;
}

export function usePedidosCliente(): PedidosCliente {
  const { avisar } = useAvisos();
  const recurso = useRecurso<PedidoCliente[]>((signal) => obtenerMisPedidos(signal), []);
  const { datos, actualizar, recargar } = recurso;

  const datosRef = useRef(datos);
  /** Sube con cada cambio hecho aquí (cancelar): un refresco que empezó antes se descarta */
  const version = useRef(0);
  const peticion = useRef<AbortController | null>(null);

  useEffect(() => {
    datosRef.current = datos;
  }, [datos]);

  useEffect(() => () => peticion.current?.abort(), []);

  const refrescar = useCallback(async () => {
    const base = datosRef.current;
    if (!base) return;
    peticion.current?.abort();
    const control = new AbortController();
    peticion.current = control;
    const inicio = version.current;

    try {
      const vigentes = await obtenerMisPedidos(control.signal, true);
      const ids = new Set(vigentes.map((pedido) => pedido.id));
      const salio = base.some((pedido) => estaEnCurso(pedido.estado) && !ids.has(pedido.id));
      const nueva = salio ? await obtenerMisPedidos(control.signal) : mezclarEnCurso(base, vigentes);
      if (control.signal.aborted || inicio !== version.current) return;

      const antes = new Map((datosRef.current ?? base).map((pedido) => [pedido.id, etiquetaPedido(pedido).texto]));
      const cambiaron = nueva.filter((pedido) => {
        const texto = antes.get(pedido.id);
        return texto !== undefined && texto !== etiquetaPedido(pedido).texto;
      });
      for (const pedido of cambiaron.slice(0, MAX_AVISOS)) {
        const aviso = avisoDeCambio(pedido);
        avisar(aviso.texto, aviso.tipo);
      }
      if (nueva !== base) actualizar(() => nueva);
    } catch {
      // Refresco silencioso: si falla (o se canceló), se conservan los datos
    }
  }, [actualizar, avisar]);

  useAutoRefresh(() => {
    void refrescar();
  }, REFRESCO_MS);

  const cancelar = useCallback(
    async (pedido: PedidoCliente): Promise<RespuestaCancelar> => {
      const respuesta = await pedirApi<RespuestaCancelar>(`/api/pedidos/${pedido.id}/cancelar`, { metodo: 'PUT' });
      version.current += 1;
      peticion.current?.abort();
      actualizar((lista) =>
        lista.map((p) => (p.id === pedido.id ? { ...p, estado: 'cancelado' as const, por_confirmar: false } : p)),
      );
      // La lista completa trae la solicitud de reembolso que se generó
      recargar();
      return respuesta;
    },
    [actualizar, recargar],
  );

  return { ...recurso, cancelar };
}
