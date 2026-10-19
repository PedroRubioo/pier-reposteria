import { pedirApi } from '../api/http';
import type { EstadoReembolso } from '../api/tipos';
import type { PasoPedido, TonoEstado } from '../utilidades/estadosPedido';
import { legible } from '../utilidades/texto';

// Reembolsos del cliente (Diseno_Panel_Cliente.md §4.8 y §5.7): la fila de
// mis-reembolsos, los motivos con sus etiquetas de siempre, cómo se llama
// cada estado («procesado» es «Devuelto») y sus pasos.

export type MotivoReembolso = 'producto_danado' | 'no_satisfecho' | 'pedido_incorrecto' | 'tardanza' | 'cantidad_incorrecta' | 'otro';

/** Fila de GET /api/reembolsos/mis-reembolsos (tblreembolsos + pedido_numero) */
export interface ReembolsoCliente {
  id: number;
  pedido_id: number;
  producto_id: number | null;
  usuario_id: number;
  /** NUMERIC como texto */
  monto: string;
  motivo: MotivoReembolso;
  descripcion: string | null;
  fotos_evidencia: string[] | null;
  estado: EstadoReembolso;
  justificacion_rechazo: string | null;
  respuesta_admin: string | null;
  created_at: string;
  updated_at: string;
  /** Cuándo se aprobó o se rechazó */
  fecha_resolucion: string | null;
  pedido_numero: string;
}

interface RespuestaReembolsos {
  success: true;
  reembolsos: ReembolsoCliente[];
}

export async function obtenerMisReembolsos(signal?: AbortSignal): Promise<ReembolsoCliente[]> {
  const respuesta = await pedirApi<RespuestaReembolsos>('/api/reembolsos/mis-reembolsos', { signal });
  return Array.isArray(respuesta.reembolsos) ? respuesta.reembolsos : [];
}

/** Los 6 del enum, con las etiquetas que ya conocen los clientes */
export const MOTIVOS: readonly { valor: MotivoReembolso; texto: string }[] = [
  { valor: 'producto_danado', texto: 'Producto dañado' },
  { valor: 'no_satisfecho', texto: 'No satisfecho con el producto' },
  { valor: 'pedido_incorrecto', texto: 'Pedido incorrecto' },
  { valor: 'tardanza', texto: 'Tardanza en preparación' },
  { valor: 'cantidad_incorrecta', texto: 'Cantidad incorrecta' },
  { valor: 'otro', texto: 'Otro motivo' },
];

export const esMotivo = (valor: string): valor is MotivoReembolso => MOTIVOS.some((motivo) => motivo.valor === valor);

export const textoMotivo = (motivo: string): string => MOTIVOS.find((m) => m.valor === motivo)?.texto ?? legible(motivo);

const ETIQUETAS: Record<EstadoReembolso, { texto: string; tono: TonoEstado }> = {
  pendiente: { texto: 'Pendiente', tono: 'curso' },
  en_revision: { texto: 'En revisión', tono: 'curso' },
  aprobado: { texto: 'Aprobado', tono: 'listo' },
  procesado: { texto: 'Devuelto', tono: 'listo' },
  rechazado: { texto: 'Rechazado', tono: 'problema' },
};

export const etiquetaReembolso = (estado: EstadoReembolso): { texto: string; tono: TonoEstado } =>
  ETIQUETAS[estado] ?? { texto: legible(estado), tono: 'cerrado' };

/** Las que siguen vivas: el pedido ya no admite otra (409 en el backend) */
export const ESTADOS_VIVOS: readonly EstadoReembolso[] = ['pendiente', 'en_revision', 'aprobado', 'procesado'];

/**
 * Las que genera el sistema, con las mismas reglas que `automatico` del
 * personal (reembolsosRoutes.js): motivo «otro», sin producto y con la
 * descripción fija que escribe el backend.
 */
export function origenAutomatico(reembolso: ReembolsoCliente): string | null {
  if (reembolso.motivo !== 'otro' || reembolso.producto_id !== null) return null;
  const descripcion = legible(reembolso.descripcion);
  if (/^Pedido #\S+ cancelado por el cliente antes de la entrega$/.test(descripcion)) return 'Generada al cancelar tu pedido';
  if (/^Pedido #\S+ cancelado por la sucursal/.test(descripcion)) return 'Generada cuando la sucursal canceló tu pedido';
  if (descripcion.startsWith('Pedido programado rechazado por disponibilidad:')) return 'Generada porque la sucursal no pudo surtir tu pedido';
  return null;
}

const paso = (clave: string, texto: string, estado: PasoPedido['estado'], momento: string | null = null): PasoPedido => ({
  clave,
  texto,
  estado,
  momento,
  detalle: null,
});

/** Solicitado → En revisión → Aprobado → Devuelto, o Solicitado → Rechazado */
export function pasosReembolso(reembolso: ReembolsoCliente): PasoPedido[] {
  const solicitado = (estado: PasoPedido['estado']) => paso('solicitado', 'Solicitado', estado, reembolso.created_at);
  switch (reembolso.estado) {
    case 'rechazado':
      return [solicitado('hecho'), paso('rechazado', 'Rechazado', 'fallido', reembolso.fecha_resolucion)];
    case 'procesado':
      return [
        solicitado('hecho'),
        paso('revision', 'En revisión', 'hecho'),
        paso('aprobado', 'Aprobado', 'hecho', reembolso.fecha_resolucion),
        paso('devuelto', 'Devuelto', 'hecho', reembolso.updated_at),
      ];
    case 'aprobado':
      return [
        solicitado('hecho'),
        paso('revision', 'En revisión', 'hecho'),
        paso('aprobado', 'Aprobado', 'actual', reembolso.fecha_resolucion),
        paso('devuelto', 'Devuelto', 'pendiente'),
      ];
    case 'en_revision':
      return [solicitado('hecho'), paso('revision', 'En revisión', 'actual'), paso('aprobado', 'Aprobado', 'pendiente'), paso('devuelto', 'Devuelto', 'pendiente')];
    default:
      return [solicitado('actual'), paso('revision', 'En revisión', 'pendiente'), paso('aprobado', 'Aprobado', 'pendiente'), paso('devuelto', 'Devuelto', 'pendiente')];
  }
}
