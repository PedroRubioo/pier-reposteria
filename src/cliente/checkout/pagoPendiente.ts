import { ErrorApi, pedirApi } from '../api/http';
import type { PedidoRegistrado } from './tipos';

// Pago pendiente (Diseno_Panel_Cliente.md §4.5 y §5.5). Después de que
// Stripe cobra, el pedido se registra con POST /api/pagos/confirmar. Si esa
// llamada no da una respuesta definitiva (sin red, servidor dormido,
// CONFIRMACION_PENDIENTE), el cobro ya ocurrió: se guarda aquí y solo se
// reintenta el REGISTRO con el mismo intent (el servidor es idempotente),
// nunca el cobro. Mientras exista, ninguna pantalla ofrece «Pagar».
//
// Va en localStorage (no sessionStorage) para sobrevivir a cerrar la
// pestaña o la PWA y a un 401: la clave lleva el id del usuario y se lee al
// volver a iniciar sesión. Todo en try/catch: si el almacenamiento falla, el
// flujo sigue igual con la copia en memoria.

export interface PagoPendiente {
  payment_intent_id: string;
  total: number;
  notas: string | null;
  horario_recogida: string | null;
  horario_entrega: string | null;
  /** ISO */
  guardado_el: string;
}

const clave = (usuarioId: number): string => `pier:pago-pendiente:${usuarioId}`;

const textoONulo = (valor: unknown): boolean => valor === null || typeof valor === 'string';

const esPagoPendiente = (valor: unknown): valor is PagoPendiente => {
  if (valor === null || typeof valor !== 'object') return false;
  const pago = valor as Record<string, unknown>;
  return (
    typeof pago.payment_intent_id === 'string' &&
    /^pi_[A-Za-z0-9]{8,}$/.test(pago.payment_intent_id) &&
    typeof pago.total === 'number' &&
    textoONulo(pago.notas) &&
    textoONulo(pago.horario_recogida) &&
    textoONulo(pago.horario_entrega) &&
    typeof pago.guardado_el === 'string'
  );
};

export function leerPagoPendiente(usuarioId: number): PagoPendiente | null {
  try {
    const texto = localStorage.getItem(clave(usuarioId));
    if (!texto) return null;
    const valor: unknown = JSON.parse(texto);
    return esPagoPendiente(valor) ? valor : null;
  } catch {
    return null;
  }
}

export function guardarPagoPendiente(usuarioId: number, pago: PagoPendiente): void {
  try {
    localStorage.setItem(clave(usuarioId), JSON.stringify(pago));
  } catch {
    // Sin almacenamiento: el registro sigue con la copia en memoria
  }
}

function borrarPagoPendiente(usuarioId: number, paymentIntentId: string): void {
  try {
    // Solo si sigue siendo el mismo pago (otra pestaña pudo guardar uno nuevo)
    if (leerPagoPendiente(usuarioId)?.payment_intent_id === paymentIntentId) localStorage.removeItem(clave(usuarioId));
  } catch {
    // Sin almacenamiento: no hay nada que borrar
  }
}

/** Últimos 6 caracteres del intent: la referencia que también da el servidor */
export const referenciaPago = (paymentIntentId: string): string => paymentIntentId.slice(-6);

export type ResultadoConfirmacion =
  /** 200: pedido creado o ya registrado antes (idempotente) */
  | { tipo: 'registrado'; pedido: PedidoRegistrado; yaRegistrado: boolean }
  /** 409 COBRO_DEVUELTO: el servidor no pudo crear el pedido y devolvió el cobro */
  | { tipo: 'devuelto'; mensaje: string }
  /** 500 COBRO_SIN_PEDIDO: cobrado, sin pedido y sin devolución automática (la sucursal ya fue avisada) */
  | { tipo: 'sin_pedido'; mensaje: string }
  /** 403, o 400 con un status de Stripe que no es succeeded ni processing: el cobro no ocurrió (o no es de esta cuenta) */
  | { tipo: 'no_cobrado'; mensaje: string }
  /** Sin respuesta definitiva: se conserva el pago pendiente */
  | { tipo: 'pendiente'; mensaje: string; procesando: boolean };

export type ResultadoFinal = Exclude<ResultadoConfirmacion, { tipo: 'pendiente' }>;

interface Intento {
  resultado: ResultadoConfirmacion;
  /** Falla de red, 5xx sin COBRO_SIN_PEDIDO o el banco aún procesa */
  reintentable: boolean;
}

async function intentar(pago: PagoPendiente): Promise<Intento> {
  try {
    const respuesta = await pedirApi<{ success: true; pedido: PedidoRegistrado; ya_registrado?: boolean }>(
      '/api/pagos/confirmar',
      {
        metodo: 'POST',
        cuerpo: {
          payment_intent_id: pago.payment_intent_id,
          notas: pago.notas,
          horario_recogida: pago.horario_recogida,
          horario_entrega: pago.horario_entrega,
        },
      },
    );
    return {
      resultado: { tipo: 'registrado', pedido: respuesta.pedido, yaRegistrado: respuesta.ya_registrado === true },
      reintentable: false,
    };
  } catch (error) {
    if (!(error instanceof ErrorApi)) {
      return { resultado: { tipo: 'pendiente', mensaje: '', procesando: false }, reintentable: true };
    }
    const { status, codigo, message } = error;
    if (status === 409 && codigo === 'COBRO_DEVUELTO') return { resultado: { tipo: 'devuelto', mensaje: message }, reintentable: false };
    if (status === 500 && codigo === 'COBRO_SIN_PEDIDO') return { resultado: { tipo: 'sin_pedido', mensaje: message }, reintentable: false };
    if (status === 403) return { resultado: { tipo: 'no_cobrado', mensaje: message }, reintentable: false };
    if (status === 400) {
      const estadoStripe = typeof error.datos.status === 'string' ? error.datos.status : null;
      if (estadoStripe === 'processing') {
        return { resultado: { tipo: 'pendiente', mensaje: '', procesando: true }, reintentable: true };
      }
      if (estadoStripe !== null && estadoStripe !== 'succeeded') {
        return {
          resultado: {
            tipo: 'no_cobrado',
            mensaje: 'Tu banco no completó el cobro: no se te cargó nada. Puedes volver a intentarlo desde tu carrito.',
          },
          reintentable: false,
        };
      }
    }
    // Sin conexión o 5xx (incluido CONFIRMACION_PENDIENTE): se reintenta.
    // 401, 429 u otro 400: se conserva sin reintentar ahora.
    return {
      resultado: { tipo: 'pendiente', mensaje: message, procesando: false },
      reintentable: status === 0 || status >= 500,
    };
  }
}

const esperar = (ms: number): Promise<void> => new Promise((resolver) => window.setTimeout(resolver, ms));

/**
 * POST /api/pagos/confirmar con el MISMO intent, hasta 3 veces: a los 2 y 4 s
 * si falla la red o el servidor; cada 2 s si el banco aún procesa. Borra el
 * pago pendiente solo con una respuesta definitiva.
 */
export async function confirmarPagoPendiente(usuarioId: number | null, pago: PagoPendiente): Promise<ResultadoConfirmacion> {
  const esperas = [2000, 4000];
  let intento = await intentar(pago);
  for (let i = 0; i < esperas.length && intento.reintentable; i++) {
    const resultado = intento.resultado;
    await esperar(resultado.tipo === 'pendiente' && resultado.procesando ? 2000 : esperas[i]);
    intento = await intentar(pago);
  }
  if (intento.resultado.tipo !== 'pendiente' && usuarioId !== null) borrarPagoPendiente(usuarioId, pago.payment_intent_id);
  return intento.resultado;
}
