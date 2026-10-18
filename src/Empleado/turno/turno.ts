import { useMemo, useSyncExternalStore } from 'react';
import { useLocation } from 'react-router-dom';
import type { AdminNavGrupo } from '../../components/admin/SidebarAdmin';
import {
  API_URL, aNumero, aNumeroONulo, aTexto, encabezados, esAborto, textoError,
} from '../../direccion/componentes/ventas/utilidadesVentas';

// Piezas compartidas del turno (contrato Diseno_Panel_Personal.md §3.0): los
// tipos de GET /api/turno/resumen (§4.1) y GET /api/turno/corte (§4.2) con
// sus lectores, el almacén del resumen que comparten el menú y las páginas,
// y las rutas de cada pendiente. Las usan empleado y gerencia.

// ── Resumen del turno (§4.1) ──

export type UrgenciaPendiente = 'alta' | 'media' | 'baja';

export type ClavePendiente =
  | 'pedidos_por_confirmar'
  | 'entregas_fallidas'
  | 'domicilio_sin_repartidor'
  | 'comandas_sin_enterado'
  | 'comandas_vencidas'
  | 'reparto_sin_cerrar'
  | 'recoger_atrasados'
  | 'reembolsos_en_revision'
  | 'reembolsos_pendientes'
  | 'quejas_abiertas'
  | 'mensajes'
  | 'resenas_pendientes'
  | 'productos_agotados'
  | 'productos_por_agotarse';

export interface PendienteTurno {
  clave: ClavePendiente;
  etiqueta: string;
  cantidad: number;
  urgencia: UrgenciaPendiente;
}

export interface PedidosTurno {
  por_confirmar: number;
  recoger_hoy: number;
  recoger_atrasados: number;
  /** A domicilio, listos y sin repartidor desde hace más de 10 min */
  sin_repartidor: number;
  en_reparto: number;
  /** En reparto sin moverse desde hace más de 2 horas */
  reparto_sin_cerrar: number;
  fallidas: number;
}

export interface ComandasTurno {
  hoy: number;
  manana: number;
  vencidas: number;
  sin_enterado: number;
  /** Saldo por cobrar de las comandas que se entregan hoy */
  saldo_hoy: number;
}

export interface AtencionTurno {
  mensajes: number;
  reembolsos_pendientes: number;
  reembolsos_en_revision: number;
  quejas_pendientes: number;
  /** Pendientes y en proceso */
  quejas_abiertas: number;
  resenas_pendientes: number;
}

export interface ProductosTurno {
  agotados: number;
  /** Con 5 o menos en existencia */
  por_agotarse: number;
}

/** Respuesta de GET /api/turno/resumen ya leída (sin `success`: el lector lo comprueba) */
export interface ResumenTurno {
  /** Hoy en Huejutla, 'YYYY-MM-DD' */
  hoy: string;
  pedidos: PedidosTurno;
  comandas: ComandasTurno;
  atencion: AtencionTurno;
  productos: ProductosTurno;
  /** En el orden fijo del servidor y solo las que tienen cantidad > 0 */
  pendientes: PendienteTurno[];
}

// ── Corte del día (§4.2) ──

/** anticipo, ajuste_anticipo y saldo suman a `cobrado`; cancelada y pedido solo se informan */
export type TipoMovimientoCorte = 'anticipo' | 'ajuste_anticipo' | 'saldo' | 'cancelada' | 'pedido';

export interface TotalesCorte {
  cobrado: number;
  anticipos: number;
  num_anticipos: number;
  ajustes_anticipo: number;
  num_ajustes: number;
  saldos: number;
  num_saldos: number;
  comandas_entregadas: number;
  anticipos_cancelados: number;
  num_cancelados: number;
  pedidos_entregados: number;
  pedidos_entregados_monto: number;
  reembolsos_resueltos: number;
  reembolsos_monto: number;
}

export interface PersonaCorte {
  usuario_id: number | null;
  nombre: string;
  anticipos: number;
  ajustes_anticipo: number;
  saldos: number;
  cobrado: number;
  pedidos_entregados: number;
}

export interface MovimientoCorte {
  tipo: TipoMovimientoCorte;
  /** Instante ISO */
  momento: string;
  /** 'HH:mm' en Huejutla */
  hora: string;
  /** '#5001' (folio de la comanda o número del pedido) */
  referencia: string;
  comanda_id: number | null;
  pedido_id: number | null;
  cliente: string;
  monto: number;
  usuario_id: number | null;
  /** '' si el movimiento no tiene persona registrada */
  usuario_nombre: string;
  nota: string | null;
}

/** Respuesta de GET /api/turno/corte ya leída (sin `success`: el lector lo comprueba) */
export interface CorteDia {
  /** 'YYYY-MM-DD' */
  fecha: string;
  es_hoy: boolean;
  totales: TotalesCorte;
  por_persona: PersonaCorte[];
  /** Por momento ascendente */
  movimientos: MovimientoCorte[];
}

// ── Lectores ──

/** Cada campo como llega de la API (los montos pueden venir como texto) */
type Crudo<T> = { [K in keyof T]?: unknown };

interface RespuestaResumenTurno {
  success?: boolean;
  message?: string;
  hoy?: unknown;
  pedidos?: Crudo<PedidosTurno> | null;
  comandas?: Crudo<ComandasTurno> | null;
  atencion?: Crudo<AtencionTurno> | null;
  productos?: Crudo<ProductosTurno> | null;
  pendientes?: Crudo<PendienteTurno>[] | null;
}

interface RespuestaCorte {
  success?: boolean;
  message?: string;
  fecha?: unknown;
  es_hoy?: unknown;
  totales?: Crudo<TotalesCorte> | null;
  por_persona?: Crudo<PersonaCorte>[] | null;
  movimientos?: Crudo<MovimientoCorte>[] | null;
}

/** Las 14 claves de §4.1, en el orden fijo del servidor */
export const CLAVES_GERENCIA: readonly ClavePendiente[] = [
  'pedidos_por_confirmar',
  'entregas_fallidas',
  'domicilio_sin_repartidor',
  'comandas_sin_enterado',
  'comandas_vencidas',
  'reparto_sin_cerrar',
  'recoger_atrasados',
  'reembolsos_en_revision',
  'reembolsos_pendientes',
  'quejas_abiertas',
  'mensajes',
  'resenas_pendientes',
  'productos_agotados',
  'productos_por_agotarse',
];

/** Las mismas menos los reembolsos en revisión, que decide gerencia */
export const CLAVES_EMPLEADO: readonly ClavePendiente[] = CLAVES_GERENCIA.filter(
  (clave) => clave !== 'reembolsos_en_revision',
);

const URGENCIAS: readonly UrgenciaPendiente[] = ['alta', 'media', 'baja'];
const TIPOS_MOVIMIENTO: readonly TipoMovimientoCorte[] = ['anticipo', 'ajuste_anticipo', 'saldo', 'cancelada', 'pedido'];

const lista = <T>(valor: T[] | null | undefined): T[] => (Array.isArray(valor) ? valor : []);

const leerResumenTurno = (d: RespuestaResumenTurno): ResumenTurno => {
  const p = d.pedidos ?? {};
  const c = d.comandas ?? {};
  const a = d.atencion ?? {};
  const pr = d.productos ?? {};
  return {
    hoy: aTexto(d.hoy),
    pedidos: {
      por_confirmar: aNumero(p.por_confirmar),
      recoger_hoy: aNumero(p.recoger_hoy),
      recoger_atrasados: aNumero(p.recoger_atrasados),
      sin_repartidor: aNumero(p.sin_repartidor),
      en_reparto: aNumero(p.en_reparto),
      reparto_sin_cerrar: aNumero(p.reparto_sin_cerrar),
      fallidas: aNumero(p.fallidas),
    },
    comandas: {
      hoy: aNumero(c.hoy),
      manana: aNumero(c.manana),
      vencidas: aNumero(c.vencidas),
      sin_enterado: aNumero(c.sin_enterado),
      saldo_hoy: aNumero(c.saldo_hoy),
    },
    atencion: {
      mensajes: aNumero(a.mensajes),
      reembolsos_pendientes: aNumero(a.reembolsos_pendientes),
      reembolsos_en_revision: aNumero(a.reembolsos_en_revision),
      quejas_pendientes: aNumero(a.quejas_pendientes),
      quejas_abiertas: aNumero(a.quejas_abiertas),
      resenas_pendientes: aNumero(a.resenas_pendientes),
    },
    productos: {
      agotados: aNumero(pr.agotados),
      por_agotarse: aNumero(pr.por_agotarse),
    },
    // Una clave que el panel no conoce no tiene a dónde enlazar: se omite
    pendientes: lista(d.pendientes).flatMap((x): PendienteTurno[] => {
      const clave = CLAVES_GERENCIA.find((k) => k === x.clave);
      const etiqueta = aTexto(x.etiqueta);
      const cantidad = aNumero(x.cantidad);
      if (!clave || etiqueta === '' || cantidad <= 0) return [];
      return [{ clave, etiqueta, cantidad, urgencia: URGENCIAS.find((u) => u === x.urgencia) ?? 'media' }];
    }),
  };
};

const leerCorte = (d: RespuestaCorte): CorteDia => {
  const t = d.totales ?? {};
  return {
    fecha: aTexto(d.fecha),
    es_hoy: d.es_hoy === true,
    totales: {
      cobrado: aNumero(t.cobrado),
      anticipos: aNumero(t.anticipos),
      num_anticipos: aNumero(t.num_anticipos),
      ajustes_anticipo: aNumero(t.ajustes_anticipo),
      num_ajustes: aNumero(t.num_ajustes),
      saldos: aNumero(t.saldos),
      num_saldos: aNumero(t.num_saldos),
      comandas_entregadas: aNumero(t.comandas_entregadas),
      anticipos_cancelados: aNumero(t.anticipos_cancelados),
      num_cancelados: aNumero(t.num_cancelados),
      pedidos_entregados: aNumero(t.pedidos_entregados),
      pedidos_entregados_monto: aNumero(t.pedidos_entregados_monto),
      reembolsos_resueltos: aNumero(t.reembolsos_resueltos),
      reembolsos_monto: aNumero(t.reembolsos_monto),
    },
    por_persona: lista(d.por_persona).map((x) => ({
      usuario_id: aNumeroONulo(x.usuario_id),
      nombre: aTexto(x.nombre),
      anticipos: aNumero(x.anticipos),
      ajustes_anticipo: aNumero(x.ajustes_anticipo),
      saldos: aNumero(x.saldos),
      cobrado: aNumero(x.cobrado),
      pedidos_entregados: aNumero(x.pedidos_entregados),
    })),
    movimientos: lista(d.movimientos).flatMap((x): MovimientoCorte[] => {
      const tipo = TIPOS_MOVIMIENTO.find((k) => k === x.tipo);
      if (!tipo) return [];
      return [{
        tipo,
        momento: aTexto(x.momento),
        hora: aTexto(x.hora),
        referencia: aTexto(x.referencia),
        comanda_id: aNumeroONulo(x.comanda_id),
        pedido_id: aNumeroONulo(x.pedido_id),
        cliente: aTexto(x.cliente),
        monto: aNumero(x.monto),
        usuario_id: aNumeroONulo(x.usuario_id),
        usuario_nombre: aTexto(x.usuario_nombre),
        nota: aTexto(x.nota) || null,
      }];
    }),
  };
};

/** GET con el token de la sesión; lanza Error con el mensaje del servidor si no sale bien */
async function pedirJson<T extends { success?: boolean; message?: string }>(
  ruta: string,
  signal: AbortSignal,
  mensajeRespaldo: string,
): Promise<T> {
  const res = await fetch(`${API_URL}${ruta}`, { headers: encabezados(), signal });
  let datos: T | null = null;
  try {
    datos = (await res.json()) as T;
  } catch (e) {
    if (esAborto(e)) throw e;
  }
  if (!res.ok || !datos?.success) {
    throw new Error(datos?.message || mensajeRespaldo);
  }
  return datos;
}

/** GET /api/turno/resumen */
export async function pedirResumenTurno(signal: AbortSignal): Promise<ResumenTurno> {
  const datos = await pedirJson<RespuestaResumenTurno>(
    '/api/turno/resumen',
    signal,
    'No se pudo cargar el resumen del turno. Intenta de nuevo.',
  );
  return leerResumenTurno(datos);
}

/** GET /api/turno/corte; con fecha null el servidor da el de hoy (Huejutla) */
export async function pedirCorte(fecha: string | null, signal: AbortSignal): Promise<CorteDia> {
  const consulta = fecha ? `?fecha=${encodeURIComponent(fecha)}` : '';
  const datos = await pedirJson<RespuestaCorte>(
    `/api/turno/corte${consulta}`,
    signal,
    'No se pudo cargar el corte del día. Intenta de nuevo.',
  );
  return leerCorte(datos);
}

// ── Almacén único del resumen (menú y páginas) ──
//
// Una sola petición para todos los que lo usan: pide al montar el primer
// suscriptor y luego cada 30 s mientras la pestaña está visible; al volver a
// la pestaña pide de inmediato si ya pasó ese tiempo. Cuando no queda nadie
// suscrito deja de pedir y se limpia (otra sesión empieza de cero).

const INTERVALO_RESUMEN_MS = 30_000;

export interface EstadoResumenTurno {
  /** Último dato bueno; si un refresco falla se conserva */
  resumen: ResumenTurno | null;
  /** Mensaje del último intento fallido; null si el último salió bien */
  error: string | null;
  /** Sin datos todavía y pidiéndolos (gris de carga). Los refrescos con datos no lo prenden */
  cargando: boolean;
}

export interface UsoResumenTurno extends EstadoResumenTurno {
  /** Pide el resumen ya (p. ej. después de una acción que cambia los pendientes) */
  recargar: () => void;
}

const ESTADO_INICIAL: EstadoResumenTurno = { resumen: null, error: null, cargando: true };

let estadoResumen: EstadoResumenTurno = ESTADO_INICIAL;
const oyentesResumen = new Set<() => void>();
let controladorResumen: AbortController | null = null;
let intervaloResumen: number | undefined;
let ultimoPedido = 0;

const publicarResumen = (cambios: Partial<EstadoResumenTurno>) => {
  estadoResumen = { ...estadoResumen, ...cambios };
  oyentesResumen.forEach((oyente) => oyente());
};

// La más reciente gana y cancela la anterior
const refrescarResumen = async () => {
  controladorResumen?.abort();
  const ctrl = new AbortController();
  controladorResumen = ctrl;
  ultimoPedido = Date.now();
  if (estadoResumen.resumen === null && !estadoResumen.cargando) publicarResumen({ cargando: true });
  try {
    const resumen = await pedirResumenTurno(ctrl.signal);
    if (controladorResumen !== ctrl) return;
    publicarResumen({ resumen, error: null, cargando: false });
  } catch (e) {
    if (esAborto(e) || controladorResumen !== ctrl) return;
    publicarResumen({ error: textoError(e), cargando: false });
  } finally {
    if (controladorResumen === ctrl) controladorResumen = null;
  }
};

const alCambiarVisibilidad = () => {
  if (document.visibilityState === 'visible' && Date.now() - ultimoPedido >= INTERVALO_RESUMEN_MS) {
    void refrescarResumen();
  }
};

const arrancarResumen = () => {
  void refrescarResumen();
  intervaloResumen = window.setInterval(() => {
    if (document.visibilityState === 'visible') void refrescarResumen();
  }, INTERVALO_RESUMEN_MS);
  document.addEventListener('visibilitychange', alCambiarVisibilidad);
};

const detenerResumen = () => {
  window.clearInterval(intervaloResumen);
  intervaloResumen = undefined;
  document.removeEventListener('visibilitychange', alCambiarVisibilidad);
  controladorResumen?.abort();
  controladorResumen = null;
  ultimoPedido = 0;
  estadoResumen = ESTADO_INICIAL;
};

const suscribirResumen = (oyente: () => void) => {
  oyentesResumen.add(oyente);
  if (oyentesResumen.size === 1) arrancarResumen();
  return () => {
    oyentesResumen.delete(oyente);
    if (oyentesResumen.size === 0) detenerResumen();
  };
};

const leerEstadoResumen = () => estadoResumen;

/** Pide el resumen ya; sin nadie suscrito no hace nada */
export const recargarResumenTurno = () => {
  if (oyentesResumen.size > 0) void refrescarResumen();
};

/** Resumen del turno compartido por el menú y las páginas (una sola petición cada 30 s) */
export const useResumenTurno = (): UsoResumenTurno => {
  const estado = useSyncExternalStore(suscribirResumen, leerEstadoResumen, leerEstadoResumen);
  return useMemo(() => ({ ...estado, recargar: recargarResumenTurno }), [estado]);
};

// ── Área y enlaces ──

export type AreaPersonal = '/empleado' | '/gerencia' | '/direccion';

const AREAS_PERSONAL: readonly AreaPersonal[] = ['/empleado', '/gerencia', '/direccion'];

/** Área de la ruta actual para armar enlaces (los permisos se deciden por el rol de la sesión) */
export const useAreaPersonal = (): AreaPersonal => {
  const { pathname } = useLocation();
  return AREAS_PERSONAL.find((area) => pathname === area || pathname.startsWith(`${area}/`)) ?? '/empleado';
};

export interface EnlacesContacto {
  /** 'tel:7711234567' */
  tel: string;
  /** 'https://wa.me/527711234567' */
  whatsapp: string;
}

/** Llamar o escribir por WhatsApp con los últimos 10 dígitos; null si el número tiene menos de 10 */
export const enlacesContacto = (telefono: string | null | undefined): EnlacesContacto | null => {
  const digitos = (telefono ?? '').replace(/\D/g, '');
  if (digitos.length < 10) return null;
  const diez = digitos.slice(-10);
  return { tel: `tel:${diez}`, whatsapp: `https://wa.me/52${diez}` };
};

const DESTINO_PENDIENTE: Record<ClavePendiente, string> = {
  pedidos_por_confirmar: '/pedidos?vista=por_confirmar',
  entregas_fallidas: '/pedidos?vista=domicilio',
  domicilio_sin_repartidor: '/pedidos?vista=domicilio',
  reparto_sin_cerrar: '/pedidos?vista=domicilio',
  recoger_atrasados: '/pedidos?vista=recoger',
  comandas_sin_enterado: '/comandas',
  comandas_vencidas: '/comandas',
  reembolsos_pendientes: '/atencion?tab=reembolsos',
  reembolsos_en_revision: '/atencion?tab=reembolsos',
  quejas_abiertas: '/atencion?tab=quejas',
  mensajes: '/atencion',
  resenas_pendientes: '/atencion?tab=resenas',
  productos_agotados: '/productos?tab=existencias&filtro=agotados',
  productos_por_agotarse: '/productos?tab=existencias&filtro=por_agotarse',
};

/** Pantalla donde se resuelve cada pendiente, dentro del área */
export const rutaPendiente = (area: AreaPersonal, clave: ClavePendiente): string => `${area}${DESTINO_PENDIENTE[clave]}`;

// ── Contadores del menú (§2.3) ──

/**
 * Insignias del menú por ruta. Pedidos: por confirmar + a domicilio sin
 * repartidor + entregas fallidas. Atención a clientes: mensajes + reembolsos
 * pendientes (en gerencia, también los en revisión) + quejas pendientes +
 * reseñas pendientes. Sin resumen, ninguna.
 */
export const contadoresMenu = (resumen: ResumenTurno | null, area: '/empleado' | '/gerencia'): Record<string, number> => {
  if (!resumen) return {};
  const { pedidos: p, atencion: a } = resumen;
  return {
    [`${area}/pedidos`]: p.por_confirmar + p.sin_repartidor + p.fallidas,
    [`${area}/atencion`]:
      a.mensajes
      + a.reembolsos_pendientes
      + (area === '/gerencia' ? a.reembolsos_en_revision : 0)
      + a.quejas_pendientes
      + a.resenas_pendientes,
  };
};

/** Los grupos del menú con la insignia de cada ruta que tiene contador (con 0 no se pinta) */
export const conContadores = (grupos: readonly AdminNavGrupo[], contadores: Record<string, number>): AdminNavGrupo[] =>
  grupos.map((grupo) => ({
    ...grupo,
    items: grupo.items.map((item) => {
      const cuenta = contadores[item.path] ?? 0;
      return cuenta > 0 ? { ...item, badge: cuenta } : item;
    }),
  }));
