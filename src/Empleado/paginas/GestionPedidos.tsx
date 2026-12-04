import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { etiquetaTemperatura } from '../../utils/temperatura';
import { useSearchParams } from 'react-router-dom';
import {
  Bike, Check, ChevronDown, ClipboardList, Clock, ExternalLink, LoaderCircle, MessageCircle, PackageCheck, Phone,
  RotateCcw, Search, Store,
} from 'lucide-react';
import { useAutoRefresh } from '../../hooks/useAutoRefresh';
import EncabezadoPagina from '../../components/admin/EncabezadoPagina';
import FranjaKpi from '../../components/admin/FranjaKpi';
import Pestanas, { PanelPestana, type OpcionPestana } from '../../components/admin/Pestanas';
import { usePestanaUrl } from '../../components/admin/usePestanaUrl';
import Insignia, { type TonoInsignia } from '../../components/admin/Insignia';
import Boton from '../../components/admin/Boton';
import Aviso from '../../components/admin/Aviso';
import Dialogo from '../../components/admin/Dialogo';
import EstadoVacio from '../../components/admin/EstadoVacio';
import { clasesTabla } from '../../components/admin/clasesTabla';
import { haceCuanto } from '../../comandas/utilidades';
import {
  API_URL, aNumero, diaHuejutla, encabezados, entero, esAborto, hoyNegocio, pesos, textoError,
} from '../../direccion/componentes/ventas/utilidadesVentas';
import { decodificarSanitizado } from '../../utils/etiquetasAuditoria';
import { telefonoLegible } from '../../utils/telefono';
import { enlacesContacto, useResumenTurno } from '../turno/turno';

// Pedidos en línea (contrato Diseno_Panel_Personal.md §3.2): la misma página
// en empleado, gerencia y dirección, con el acento del panel que la muestra y
// las mismas acciones para los tres. Las tres pestañas abiertas se reparten
// TODOS los pedidos abiertos (primero «por confirmar», luego el tipo de
// entrega) con una sola petición de lista cada 15 s; Historial pide al
// servidor por páginas. Las cifras de arriba salen del resumen del turno,
// igual que en Hoy y en el contador del menú.

// ── Tipos de la API (GET /api/pedidos?completo=1, §4.3) ──

interface DireccionEntrega {
  alias?: string | null;
  calle_numero?: string | null;
  colonia?: string | null;
  referencias?: string | null;
  telefono?: string | null;
  zona?: string | null;
}

interface ProductoPedido {
  producto_id: number | null;
  nombre: string | null;
  cantidad: number;
  tamano: string | null;
  /** Bebida fría o caliente: 'sin_elegir' si llegó de la app sin elegir (hay que preguntar) */
  temperatura?: string | null;
  precio_unitario: number | string;
  subtotal: number | string;
}

interface UltimaEntrega {
  id: number;
  estado: string;
  repartidor_nombre: string | null;
  motivo_fallo: string | null;
  recibio_nombre: string | null;
  evidencia_url: string | null;
  asignado_at: string | null;
  finalizado_at: string | null;
}

interface Pedido {
  id: number;
  numero: string;
  usuario_id: number;
  estado: string;
  tipo_entrega: string | null;
  por_confirmar: boolean | null;
  /** NUMERIC: llega como texto */
  total: string;
  costo_envio: string | null;
  notas: string | null;
  nota_cancelacion: string | null;
  horario_recogida: string | null;
  horario_entrega: string | null;
  created_at: string;
  updated_at: string;
  /** Hora comprometida (ISO): la recogida, la entrega a domicilio o, si no hay, cuándo se pidió */
  compromiso: string;
  direccion_entrega: DireccionEntrega | null;
  cliente_nombre: string | null;
  cliente_apellido: string | null;
  cliente_email: string | null;
  cliente_telefono: string | null;
  /** Estado del cobro en línea; null si el pedido no tiene fila de pago */
  estado_pago: string | null;
  /** Entrega activa (asignada o en camino) y su repartidor; null si no hay */
  entrega_id: number | null;
  repartidor_nombre: string | null;
  repartidor_apellido: string | null;
  repartidor_telefono: string | null;
  items: ProductoPedido[] | null;
  /** La entrega más reciente, activa o no */
  ultima_entrega: UltimaEntrega | null;
}

/** Riesgo de cancelación que calcula el backend (solo pedidos pendientes o listos) */
interface RiesgoPedido {
  probabilidad: number;
  nivel: 'bajo' | 'medio' | 'alto';
  factores: string[];
}

interface Repartidor {
  id: number;
  nombre: string;
  apellido: string | null;
  telefono: string | null;
  disponible: boolean;
  /** COUNT: llega como texto */
  entregas_activas: number | string;
}

interface RespuestaApi {
  success?: boolean;
  message?: string;
}

interface RespuestaPedidos extends RespuestaApi {
  pedidos?: Pedido[];
  hay_mas?: boolean;
}

interface RespuestaRiesgos extends RespuestaApi {
  riesgos?: Record<string, RiesgoPedido | undefined>;
}

interface RespuestaRepartidores extends RespuestaApi {
  repartidores?: Repartidor[];
}

interface RespuestaCambioEstado extends RespuestaApi {
  reembolso_generado?: boolean;
  entrega_cerrada?: boolean;
}

// ── Pestañas y textos ──

type Vista = 'recoger' | 'domicilio' | 'por_confirmar' | 'historial';
type VistaAbierta = Exclude<Vista, 'historial'>;

const VISTAS: readonly Vista[] = ['recoger', 'domicilio', 'por_confirmar', 'historial'];

const VACIOS: Record<VistaAbierta, string> = {
  recoger: 'No hay pedidos para recoger',
  domicilio: 'No hay pedidos a domicilio en curso',
  por_confirmar: 'No hay pedidos por confirmar',
};

interface EtiquetaEstado {
  etiqueta: string;
  tono: TonoInsignia;
}

// Color solo para el estado (contrato §1): ámbar lo que espera, oliva lo
// listo, rojo lo cancelado o fallido; lo demás en neutro
const ESTADOS: Readonly<Record<string, EtiquetaEstado | undefined>> = {
  pendiente: { etiqueta: 'Pendiente', tono: 'aviso' },
  en_preparacion: { etiqueta: 'En preparación', tono: 'neutro' },
  listo: { etiqueta: 'Listo', tono: 'positivo' },
  asignado: { etiqueta: 'Asignado a repartidor', tono: 'neutro' },
  en_camino: { etiqueta: 'En camino', tono: 'neutro' },
  entregado: { etiqueta: 'Entregado', tono: 'neutro' },
  entrega_fallida: { etiqueta: 'Entrega fallida', tono: 'peligro' },
  completado: { etiqueta: 'Completado', tono: 'neutro' },
  cancelado: { etiqueta: 'Cancelado', tono: 'peligro' },
};

const ESTADOS_ENTREGA: Readonly<Record<string, EtiquetaEstado | undefined>> = {
  asignada: { etiqueta: 'Asignada', tono: 'neutro' },
  en_camino: { etiqueta: 'En camino', tono: 'neutro' },
  entregada: { etiqueta: 'Entregada', tono: 'positivo' },
  fallida: { etiqueta: 'Fallida', tono: 'peligro' },
};

const PAGOS: Readonly<Record<string, string | undefined>> = {
  pagado: 'Pagado en línea',
  pendiente: 'Pago pendiente',
  reembolsado: 'Reembolsado',
};

const NOTAS_RAPIDAS_CANCELACION = [
  'El cliente nos solicitó amablemente la cancelación de su pedido. Agradecemos su preferencia.',
  'Lamentamos informar que el producto solicitado no se encuentra disponible por el momento.',
  'El pedido no fue recogido dentro del horario establecido.',
  'Hubo un inconveniente con los detalles del pedido. Nos disculpamos por las molestias.',
  'Se presentó un problema al procesar el pago. Le invitamos a intentarlo nuevamente.',
  'Algunos ingredientes necesarios no están disponibles temporalmente.',
];

const SUBTITULO = 'Pedidos en línea para recoger y a domicilio.';
const ID_PESTANAS = 'pedidos';
const INTERVALO_MS = 15000;
const ESPERA_BUSQUEDA_MS = 400;
const TAMANO_PAGINA = 50;
/** Un pedido abierto que no estaba al abrir la página y se creó desde entonces (con holgura por el reloj) es «Nuevo» */
const HOLGURA_NUEVO_MS = 5 * 60000;
const ESPERA_REPARTIDOR_MIN = 10;
const MOTIVO_MIN = 5;
const MOTIVO_MAX = 200;
const NOTA_MAX = 300;
const TITULO_MAX = 120;
const MENSAJE_MAX = 500;

const CAMPO = 'h-9 w-full min-w-0 rounded-lg border border-stone-300 bg-white px-3 text-sm text-stone-900 placeholder:text-stone-400 focus:border-acento focus:outline-none focus:ring-1 focus:ring-acento';
const AREA = 'w-full resize-none rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 focus:border-acento focus:outline-none focus:ring-1 focus:ring-acento';
const ETIQUETA = 'mb-1.5 block text-sm font-medium text-stone-700';
const DT = 'text-xs text-stone-500';
const DD = 'mt-0.5 text-stone-900';
/** Enlace con la apariencia del botón secundario (Llamar, WhatsApp) */
const ENLACE_BOTON = 'inline-flex h-9 items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-stone-300 bg-white px-3 text-sm font-medium text-stone-700 transition-colors hover:bg-stone-50 hover:text-stone-900';

// ── Utilidades ──

interface OpcionesLlamada {
  metodo?: 'GET' | 'PUT' | 'POST';
  cuerpo?: unknown;
  signal?: AbortSignal;
}

/** Petición con el token de la sesión; lanza Error con el message del servidor si no sale bien */
async function llamar<T extends RespuestaApi>(
  ruta: string,
  respaldo: string,
  { metodo = 'GET', cuerpo, signal }: OpcionesLlamada = {},
): Promise<T> {
  const res = await fetch(`${API_URL}${ruta}`, {
    method: metodo,
    headers: encabezados(),
    body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
    signal,
  });
  let datos: T | null = null;
  try {
    datos = (await res.json()) as T;
  } catch (e) {
    if (esAborto(e)) throw e;
  }
  if (!res.ok || !datos?.success) throw new Error(datos?.message || respaldo);
  return datos;
}

/** Texto como se escribió, sin el escapado del sanitizador del backend */
const legible = (texto: string | null | undefined): string => (texto ? decodificarSanitizado(texto) : '');

const sinAcentos = (texto: string): string => texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

const nombreCliente = (p: Pedido): string =>
  legible(`${p.cliente_nombre ?? ''} ${p.cliente_apellido ?? ''}`.trim()) || 'Cliente sin nombre';

const nombreRepartidor = (nombre: string | null, apellido: string | null): string =>
  legible(`${nombre ?? ''} ${apellido ?? ''}`.trim()) || 'Repartidor';

/** Búsqueda en el navegador: número, cliente o correo, sin distinguir acentos ni mayúsculas */
const coincide = (p: Pedido, consulta: string): boolean =>
  !consulta || sinAcentos(`${p.numero} ${nombreCliente(p)} ${p.cliente_email ?? ''}`).includes(consulta);

const esCerrado = (estado: string): boolean => estado === 'completado' || estado === 'entregado' || estado === 'cancelado';

const esDomicilio = (p: Pedido): boolean => p.tipo_entrega === 'domicilio';

const estadoDe = (estado: string): EtiquetaEstado => ESTADOS[estado] ?? { etiqueta: estado, tono: 'neutro' };

const entregaDe = (estado: string): EtiquetaEstado => ESTADOS_ENTREGA[estado] ?? { etiqueta: estado, tono: 'neutro' };

const pagoLegible = (estado: string | null): string =>
  estado === null ? 'Sin registro de pago' : PAGOS[estado] ?? `Pago ${estado.replace(/_/g, ' ')}`;

/** Pestaña abierta de cada pedido: primero «por confirmar», luego el tipo de entrega */
const vistaDe = (p: Pedido): VistaAbierta =>
  p.por_confirmar === true ? 'por_confirmar' : esDomicilio(p) ? 'domicilio' : 'recoger';

/** A domicilio: fallidas, listos sin entrega activa, lo demás y al final lo que ya va en reparto */
const grupoDomicilio = (p: Pedido): number => {
  if (p.estado === 'entrega_fallida') return 0;
  if (p.estado === 'listo' && p.entrega_id === null) return 1;
  if (p.estado === 'asignado' || p.estado === 'en_camino') return 3;
  return 2;
};

const porCompromiso = (a: Pedido, b: Pedido): number =>
  Date.parse(a.compromiso) - Date.parse(b.compromiso) || a.id - b.id;

/** Sin renglones repetidos (la paginación por desplazamiento puede traer uno dos veces) */
const unicos = (lista: readonly Pedido[]): Pedido[] => {
  const vistos = new Set<number>();
  return lista.filter((p) => {
    if (vistos.has(p.id)) return false;
    vistos.add(p.id);
    return true;
  });
};

const PARTES_MOMENTO = new Intl.DateTimeFormat('es-MX', {
  timeZone: 'America/Mexico_City',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

interface Momento {
  /** 'YYYY-MM-DD' en Huejutla */
  dia: string;
  /** '17 oct' (con el año si no es el actual) */
  fecha: string;
  /** '14:00' */
  hora: string;
  ms: number;
}

/** Un instante de la API en hora de Huejutla; null si no se entiende */
const momentoDe = (iso: string | null | undefined): Momento | null => {
  if (!iso) return null;
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) return null;
  const p = Object.fromEntries(PARTES_MOMENTO.formatToParts(new Date(ms)).map((x) => [x.type, x.value]));
  const anio = p.year !== hoyNegocio().slice(0, 4) ? ` ${p.year}` : '';
  return { dia: diaHuejutla(iso), fecha: `${p.day} ${p.month}${anio}`, hora: `${p.hour}:${p.minute}`, ms };
};

const textoMomento = (m: Momento): string => `${m.fecha} ${m.hora}`;

/** ¿El cliente eligió hora? Si no, el compromiso es cuándo hizo el pedido */
const conHoraProgramada = (p: Pedido): boolean => Boolean(esDomicilio(p) ? p.horario_entrega : p.horario_recogida);

/**
 * Insignia de la hora comprometida: vencida si es de un día anterior o si la
 * hora que eligió el cliente ya pasó; «Hoy» en ámbar; si no, la fecha.
 */
const compromisoDe = (p: Pedido, hoy: string, ahora: number): EtiquetaEstado | null => {
  const m = momentoDe(p.compromiso);
  if (!m) return null;
  if (m.dia < hoy || (conHoraProgramada(p) && m.ms < ahora)) return { etiqueta: `Vencida · ${textoMomento(m)}`, tono: 'peligro' };
  if (m.dia === hoy) return { etiqueta: `Hoy ${m.hora}`, tono: 'aviso' };
  return { etiqueta: textoMomento(m), tono: 'neutro' };
};

/** Solo enlaces web de verdad (la evidencia viene de Cloudinary) */
const esUrlWeb = (url: string | null): url is string => url !== null && /^https?:\/\//i.test(url);

const claseOpcion = (elegida: boolean, bloqueada: boolean): string =>
  `flex items-center gap-3 rounded-lg border px-3 py-2.5 transition-colors ${
    bloqueada
      ? 'cursor-not-allowed border-stone-200 bg-stone-50 opacity-60'
      : elegida
        ? 'cursor-pointer border-acento bg-acento/5'
        : 'cursor-pointer border-stone-200 hover:bg-stone-50'
  }`;

const largo = (texto: string): number => Array.from(texto.trim()).length;

// ── Acciones ──

type AccionPedido =
  | 'aprobar'
  | 'rechazar'
  | 'listo'
  | 'entregar'
  | 'reenviar'
  | 'asignar'
  | 'demora'
  | 'liberar'
  | 'avisar'
  | 'cancelar';

type DialogoAbierto =
  | { tipo: 'estado'; pedido: Pedido; nuevo: 'listo' | 'completado' }
  | { tipo: 'cancelar' | 'rechazar' | 'asignar' | 'liberar' | 'avisar'; pedido: Pedido };

interface PropsDialogoAccion {
  pedido: Pedido;
  alCerrar: () => void;
  /** Cierra el diálogo con un aviso de éxito (y recarga si el pedido cambió) */
  alTerminar: (mensaje: string) => void;
}

const CargandoLista = ({ texto }: { texto: string }) => (
  <div className="flex justify-center py-8" role="status">
    <LoaderCircle size={24} className="animate-spin text-stone-400" aria-hidden="true" />
    <span className="sr-only">{texto}</span>
  </div>
);

const ErrorConReintento = ({ mensaje, alReintentar }: { mensaje: string; alReintentar: () => void }) => (
  <Aviso tono="error" accion={<Boton variante="secundario" onClick={alReintentar}>Reintentar</Boton>}>
    {mensaje}
  </Aviso>
);

const Esqueleto = () => (
  <div className="tarjeta-admin divide-y divide-stone-100">
    <span className="sr-only" role="status">Cargando pedidos…</span>
    {[0, 1, 2, 3].map((i) => (
      <div key={i} className="flex items-center justify-between gap-4 px-5 py-4" aria-hidden="true">
        <div className="space-y-2">
          <div className="h-4 w-28 rounded bg-stone-100" />
          <div className="h-3 w-40 rounded bg-stone-100" />
        </div>
        <div className="h-5 w-20 rounded bg-stone-100" />
      </div>
    ))}
  </div>
);

// ── Repartidores (asignar, cambiar o quitar) ──

/** GET /api/entregas/repartidores al abrir el diálogo (si `activo`) */
const useRepartidores = (activo: boolean) => {
  const [repartidores, setRepartidores] = useState<Repartidor[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    if (!activo) return;
    const ctrl = new AbortController();
    llamar<RespuestaRepartidores>('/api/entregas/repartidores', 'No se pudo cargar la lista de repartidores.', { signal: ctrl.signal })
      .then((datos) => setRepartidores(datos.repartidores ?? []))
      .catch((e: unknown) => {
        if (!esAborto(e)) setError(textoError(e));
      });
    return () => ctrl.abort();
  }, [activo, intento]);

  const reintentar = () => {
    setError(null);
    setIntento((n) => n + 1);
  };

  return { repartidores, error, reintentar };
};

interface OpcionesRepartidorProps {
  /** Nombre del grupo de radios */
  nombre: string;
  repartidores: readonly Repartidor[];
  elegido: number | null;
  alElegir: (id: number) => void;
  /** El que ya tiene la entrega: se ve, pero no se puede elegir */
  esActual?: (r: Repartidor) => boolean;
}

const OpcionesRepartidor = ({ nombre, repartidores, elegido, alElegir, esActual }: OpcionesRepartidorProps) => (
  <ul className="space-y-2">
    {repartidores.map((r) => {
      const actual = esActual?.(r) ?? false;
      const bloqueado = actual || !r.disponible;
      const activas = aNumero(r.entregas_activas);
      const telefono = telefonoLegible(r.telefono);
      return (
        <li key={r.id}>
          <label className={claseOpcion(elegido === r.id, bloqueado)}>
            <input
              type="radio"
              name={nombre}
              checked={elegido === r.id}
              disabled={bloqueado}
              onChange={() => alElegir(r.id)}
              className="h-4 w-4 flex-shrink-0 accent-acento"
            />
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-medium text-stone-900">{nombreRepartidor(r.nombre, r.apellido)}</span>
              <span className="block text-xs text-stone-500">
                {activas} {activas === 1 ? 'entrega activa' : 'entregas activas'}
                {telefono ? ` · ${telefono}` : ''}
              </span>
            </span>
            {actual
              ? <Insignia>Tiene la entrega</Insignia>
              : r.disponible
                ? <Insignia tono="positivo">Disponible</Insignia>
                : <Insignia>No disponible</Insignia>}
          </label>
        </li>
      );
    })}
  </ul>
);

const SIN_REPARTIDORES = 'Gerencia o Dirección General pueden dar de alta repartidores.';

// ── Diálogos ──

const textosEstado = (p: Pedido, nuevo: 'listo' | 'completado') => {
  if (nuevo === 'completado') {
    return {
      titulo: 'Entregar al cliente',
      cuerpo: 'Confirma que el cliente ya recibió su pedido. Pasará a Historial como completado y le avisaremos que se entregó.',
      boton: 'Entregar',
      exito: `Pedido ${p.numero} entregado al cliente`,
    };
  }
  if (p.estado === 'entrega_fallida') {
    return {
      titulo: 'Volver a enviar',
      cuerpo: 'El pedido regresa a Listo para asignarle repartidor otra vez. Le avisaremos al cliente que su pedido está listo.',
      boton: 'Volver a Listo',
      exito: `Pedido ${p.numero} de vuelta en Listo`,
    };
  }
  return {
    titulo: 'Marcar como listo',
    cuerpo: esDomicilio(p)
      ? 'Le avisaremos al cliente que su pedido está listo; quedará en espera de repartidor.'
      : 'Le avisaremos al cliente, con notificación y correo, que ya puede pasar por su pedido.',
    boton: 'Marcar listo',
    exito: `Pedido ${p.numero} marcado como listo`,
  };
};

/** Marcar listo, Entregar al cliente o Volver a enviar (PUT /:id/estado) */
const DialogoEstado = ({ pedido, nuevo, alCerrar, alTerminar }: PropsDialogoAccion & { nuevo: 'listo' | 'completado' }) => {
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const textos = textosEstado(pedido, nuevo);

  const confirmar = async () => {
    setEnviando(true);
    setError(null);
    try {
      await llamar<RespuestaCambioEstado>(`/api/pedidos/${pedido.id}/estado`, 'No se pudo cambiar el estado del pedido.', {
        metodo: 'PUT',
        cuerpo: { estado: nuevo },
      });
      alTerminar(textos.exito);
    } catch (e) {
      setError(textoError(e));
      setEnviando(false);
    }
  };

  return (
    <Dialogo
      abierto
      alCerrar={alCerrar}
      bloqueado={enviando}
      titulo={textos.titulo}
      descripcion={`Pedido ${pedido.numero} · ${nombreCliente(pedido)}`}
      tamano="sm"
      pie={
        <>
          <Boton variante="secundario" onClick={alCerrar} disabled={enviando}>Volver</Boton>
          <Boton onClick={() => void confirmar()} cargando={enviando}>{textos.boton}</Boton>
        </>
      }
    >
      <p>{textos.cuerpo}</p>
      {error && <Aviso tono="error" className="mt-4">{error}</Aviso>}
    </Dialogo>
  );
};

/** Cancelar un pedido abierto, incluido «en camino» y «por confirmar» (§4.4) */
const DialogoCancelar = ({ pedido, alCerrar, alTerminar }: PropsDialogoAccion) => {
  const [nota, setNota] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const idNota = useId();

  const confirmar = async () => {
    const limpia = nota.trim();
    if (largo(limpia) < MOTIVO_MIN) {
      setError(`Escribe el motivo de la cancelación (mínimo ${MOTIVO_MIN} caracteres).`);
      return;
    }
    setEnviando(true);
    setError(null);
    try {
      const datos = await llamar<RespuestaCambioEstado>(`/api/pedidos/${pedido.id}/estado`, 'No se pudo cancelar el pedido.', {
        metodo: 'PUT',
        cuerpo: { estado: 'cancelado', nota_cancelacion: limpia },
      });
      const extras = [
        datos.reembolso_generado ? 'se generó la solicitud de reembolso' : null,
        datos.entrega_cerrada ? 'se retiró la entrega al repartidor' : null,
      ].filter((x): x is string => x !== null);
      alTerminar(`Pedido ${pedido.numero} cancelado${extras.length > 0 ? `: ${extras.join(' y ')}` : ''}.`);
    } catch (e) {
      setError(textoError(e));
      setEnviando(false);
    }
  };

  return (
    <Dialogo
      abierto
      alCerrar={alCerrar}
      bloqueado={enviando}
      titulo={`Cancelar pedido ${pedido.numero}`}
      descripcion={nombreCliente(pedido)}
      pie={
        <>
          <Boton variante="secundario" onClick={alCerrar} disabled={enviando}>Volver</Boton>
          <Boton variante="peligro" onClick={() => void confirmar()} cargando={enviando}>Cancelar pedido</Boton>
        </>
      }
    >
      <Aviso tono="aviso" className="mb-4">
        Si el pedido está pagado se generará la solicitud de reembolso, que revisa gerencia; si tiene repartidor, se le retira la entrega.
      </Aviso>
      <label htmlFor={idNota} className={ETIQUETA}>Motivo de cancelación</label>
      <textarea
        id={idNota}
        value={nota}
        onChange={(e) => setNota(e.target.value)}
        rows={3}
        maxLength={NOTA_MAX}
        placeholder="Explica el motivo de la cancelación…"
        className={AREA}
      />
      <p className="mt-1 text-xs text-stone-500">Mínimo {MOTIVO_MIN} caracteres. El cliente lo lee en su aviso.</p>
      <p className="mt-4 text-sm font-medium text-stone-700">Notas rápidas</p>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {NOTAS_RAPIDAS_CANCELACION.map((texto) => (
          <button
            key={texto}
            type="button"
            onClick={() => setNota(texto)}
            title={texto}
            className="rounded-md border border-stone-200 bg-white px-2 py-1 text-left text-xs text-stone-600 transition-colors hover:bg-stone-50 hover:text-stone-900"
          >
            {texto.substring(0, 40)}…
          </button>
        ))}
      </div>
      {error && <Aviso tono="error" className="mt-4">{error}</Aviso>}
    </Dialogo>
  );
};

/** Rechazar un pedido por confirmar: es por disponibilidad y siempre genera el reembolso */
const DialogoRechazar = ({ pedido, alCerrar, alTerminar }: PropsDialogoAccion) => {
  const [motivo, setMotivo] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const idMotivo = useId();

  const confirmar = async () => {
    const limpio = motivo.trim();
    if (largo(limpio) < MOTIVO_MIN) {
      setError(`Escribe el motivo del rechazo (mínimo ${MOTIVO_MIN} caracteres).`);
      return;
    }
    setEnviando(true);
    setError(null);
    try {
      const datos = await llamar<RespuestaApi>(`/api/pedidos/${pedido.id}/rechazar`, 'No se pudo rechazar el pedido.', {
        metodo: 'PUT',
        cuerpo: { motivo: limpio },
      });
      alTerminar(datos.message || `Pedido ${pedido.numero} rechazado`);
    } catch (e) {
      setError(textoError(e));
      setEnviando(false);
    }
  };

  return (
    <Dialogo
      abierto
      alCerrar={alCerrar}
      bloqueado={enviando}
      titulo={`Rechazar pedido ${pedido.numero}`}
      descripcion={`El pedido se cancelará y se generará la solicitud de reembolso por ${pesos(aNumero(pedido.total))}, que revisa gerencia. El cliente recibirá un aviso y un correo.`}
      pie={
        <>
          <Boton variante="secundario" onClick={alCerrar} disabled={enviando}>Volver</Boton>
          <Boton variante="peligro" onClick={() => void confirmar()} cargando={enviando}>Rechazar y reembolsar</Boton>
        </>
      }
    >
      <label htmlFor={idMotivo} className={ETIQUETA}>Motivo del rechazo</label>
      <textarea
        id={idMotivo}
        value={motivo}
        onChange={(e) => setMotivo(e.target.value)}
        rows={3}
        maxLength={NOTA_MAX}
        placeholder="Ej. No tendremos ese producto disponible para la fecha solicitada…"
        className={AREA}
      />
      <p className="mt-1 text-xs text-stone-500">Mínimo {MOTIVO_MIN} caracteres.</p>
      {error && <Aviso tono="error" className="mt-4">{error}</Aviso>}
    </Dialogo>
  );
};

/** Asignar repartidor a un pedido a domicilio listo y sin entrega activa (POST /api/entregas) */
const DialogoAsignar = ({ pedido, alCerrar, alTerminar }: PropsDialogoAccion) => {
  const { repartidores, error: errorLista, reintentar } = useRepartidores(true);
  const [elegido, setElegido] = useState<number | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const nombreGrupo = useId();
  const colonia = legible(pedido.direccion_entrega?.colonia);

  const asignar = async () => {
    if (elegido === null) return;
    setEnviando(true);
    setError(null);
    try {
      const datos = await llamar<RespuestaApi>('/api/entregas', 'No se pudo asignar el repartidor.', {
        metodo: 'POST',
        cuerpo: { pedido_id: pedido.id, repartidor_id: elegido },
      });
      alTerminar(datos.message || `Pedido ${pedido.numero} asignado`);
    } catch (e) {
      setError(textoError(e));
      setEnviando(false);
    }
  };

  return (
    <Dialogo
      abierto
      alCerrar={alCerrar}
      bloqueado={enviando}
      titulo="Asignar repartidor"
      descripcion={`Pedido ${pedido.numero}${colonia ? ` · ${colonia}` : ''}`}
      pie={
        <>
          <Boton variante="secundario" onClick={alCerrar} disabled={enviando}>Volver</Boton>
          <Boton onClick={() => void asignar()} disabled={elegido === null} cargando={enviando}>Asignar</Boton>
        </>
      }
    >
      {errorLista ? (
        <ErrorConReintento mensaje={errorLista} alReintentar={reintentar} />
      ) : repartidores === null ? (
        <CargandoLista texto="Cargando repartidores…" />
      ) : repartidores.length === 0 ? (
        <EstadoVacio titulo="No hay repartidores registrados" descripcion={SIN_REPARTIDORES} />
      ) : (
        <fieldset>
          <legend className={ETIQUETA}>Repartidor</legend>
          <OpcionesRepartidor nombre={nombreGrupo} repartidores={repartidores} elegido={elegido} alElegir={setElegido} />
        </fieldset>
      )}
      {error && <Aviso tono="error" className="mt-4">{error}</Aviso>}
    </Dialogo>
  );
};

/** Cambiar o quitar repartidor de una entrega activa (POST /api/entregas/:id/liberar, §4.5) */
const DialogoLiberar = ({ pedido, entregaId, alCerrar, alTerminar }: PropsDialogoAccion & { entregaId: number }) => {
  // Otro repartidor solo si el pedido queda listo para salir; en otro estado el backend lo rechaza
  const puedeReasignar = pedido.estado === 'listo' || pedido.estado === 'asignado' || pedido.estado === 'en_camino';
  const { repartidores, error: errorLista, reintentar } = useRepartidores(puedeReasignar);
  const [motivo, setMotivo] = useState('');
  const [elegido, setElegido] = useState<number | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const idMotivo = useId();
  const nombreGrupo = useId();
  const actual = nombreRepartidor(pedido.repartidor_nombre, pedido.repartidor_apellido);
  const largoMotivo = largo(motivo);

  // La lista no trae el id del repartidor de la entrega: se reconoce por nombre y teléfono
  const esActual = (r: Repartidor) =>
    nombreRepartidor(r.nombre, r.apellido) === actual && (r.telefono ?? '') === (pedido.repartidor_telefono ?? '');

  const confirmar = async () => {
    if (largoMotivo < MOTIVO_MIN) {
      setError(`Escribe el motivo (mínimo ${MOTIVO_MIN} caracteres).`);
      return;
    }
    setEnviando(true);
    setError(null);
    try {
      const datos = await llamar<RespuestaApi>(`/api/entregas/${entregaId}/liberar`, 'No se pudo cambiar el repartidor.', {
        metodo: 'POST',
        cuerpo: elegido === null ? { motivo: motivo.trim() } : { motivo: motivo.trim(), repartidor_id: elegido },
      });
      alTerminar(datos.message || `Se quitó a ${actual} del pedido ${pedido.numero}`);
    } catch (e) {
      setError(textoError(e));
      setEnviando(false);
    }
  };

  return (
    <Dialogo
      abierto
      alCerrar={alCerrar}
      bloqueado={enviando}
      titulo="Cambiar o quitar repartidor"
      descripcion={`Pedido ${pedido.numero} · Lo lleva ${actual}`}
      pie={
        <>
          <Boton variante="secundario" onClick={alCerrar} disabled={enviando}>Volver</Boton>
          <Boton
            variante={elegido === null ? 'peligro' : 'principal'}
            onClick={() => void confirmar()}
            cargando={enviando}
          >
            {elegido === null ? 'Quitar repartidor' : 'Cambiar repartidor'}
          </Boton>
        </>
      }
    >
      <Aviso tono="aviso" className="mb-4">
        Si el pedido ya se entregó, no quites al repartidor: pídele que cierre la entrega en su app. Al quitarlo, el pedido
        vuelve a la lista de los repartidores y otro podría salir a entregarlo.
      </Aviso>
      <label htmlFor={idMotivo} className={ETIQUETA}>Motivo</label>
      <textarea
        id={idMotivo}
        value={motivo}
        onChange={(e) => setMotivo(e.target.value)}
        rows={2}
        maxLength={MOTIVO_MAX}
        placeholder="Ej. No contesta el teléfono desde hace una hora…"
        className={AREA}
      />
      <p className="mt-1 flex justify-between gap-3 text-xs text-stone-500">
        <span>De {MOTIVO_MIN} a {MOTIVO_MAX} caracteres. Queda en la bitácora.</span>
        <span className="tabular-nums">{largoMotivo}/{MOTIVO_MAX}</span>
      </p>
      <fieldset className="mt-4">
        <legend className={ETIQUETA}>¿Qué hacemos con la entrega?</legend>
        <div className="space-y-2">
          <label className={claseOpcion(elegido === null, false)}>
            <input
              type="radio"
              name={nombreGrupo}
              checked={elegido === null}
              onChange={() => setElegido(null)}
              className="h-4 w-4 flex-shrink-0 accent-acento"
            />
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-medium text-stone-900">Solo quitar</span>
              <span className="block text-xs text-stone-500">
                {puedeReasignar
                  ? 'El pedido queda listo y sin repartidor, para asignarlo después.'
                  : `El pedido se queda en «${estadoDe(pedido.estado).etiqueta}», ya sin repartidor.`}
              </span>
            </span>
          </label>
          {puedeReasignar ? (
            errorLista ? (
              <ErrorConReintento mensaje={errorLista} alReintentar={reintentar} />
            ) : repartidores === null ? (
              <CargandoLista texto="Cargando repartidores…" />
            ) : repartidores.length === 0 ? (
              <p className="text-xs text-stone-500">No hay repartidores registrados. {SIN_REPARTIDORES}</p>
            ) : (
              <OpcionesRepartidor
                nombre={nombreGrupo}
                repartidores={repartidores}
                elegido={elegido}
                alElegir={setElegido}
                esActual={esActual}
              />
            )
          ) : (
            <p className="text-xs text-stone-500">
              Para darle otro repartidor, primero quítalo y marca el pedido como listo.
            </p>
          )}
        </div>
      </fieldset>
      {error && <Aviso tono="error" className="mt-4">{error}</Aviso>}
    </Dialogo>
  );
};

type Plantilla = 'espera' | 'duda' | 'libre';

const textoPlantilla = (p: Pedido, plantilla: Plantilla): { titulo: string; mensaje: string } => {
  if (plantilla === 'espera') {
    return {
      titulo: 'Tu pedido te espera',
      mensaje: `Tu pedido #${p.numero} ya está listo en Sucursal Principal. Te esperamos en nuestro horario de atención.`,
    };
  }
  if (plantilla === 'duda') {
    return {
      titulo: 'Necesitamos hablar contigo',
      mensaje: `Tenemos una duda sobre tu pedido #${p.numero}. Por favor llámanos o escríbenos por WhatsApp.`,
    };
  }
  return { titulo: '', mensaje: '' };
};

/** Aviso a la campana del cliente de este pedido (POST /api/notificaciones/enviar) */
const DialogoAvisar = ({ pedido, alCerrar, alTerminar }: PropsDialogoAccion) => {
  // «Tu pedido te espera» dice que ya está listo: solo para recoger y en Listo
  const conEspera = !esDomicilio(pedido) && pedido.estado === 'listo';
  const inicial: Plantilla = conEspera ? 'espera' : 'duda';
  const [plantilla, setPlantilla] = useState<Plantilla>(inicial);
  const [titulo, setTitulo] = useState(() => textoPlantilla(pedido, inicial).titulo);
  const [mensaje, setMensaje] = useState(() => textoPlantilla(pedido, inicial).mensaje);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const nombreGrupo = useId();
  const idTitulo = useId();
  const idMensaje = useId();

  const opciones: { valor: Plantilla; etiqueta: string }[] = [
    ...(conEspera ? [{ valor: 'espera' as const, etiqueta: 'Tu pedido te espera' }] : []),
    { valor: 'duda', etiqueta: 'Necesitamos hablar contigo' },
    { valor: 'libre', etiqueta: 'Escribir mi propio aviso' },
  ];

  const elegir = (valor: Plantilla) => {
    const texto = textoPlantilla(pedido, valor);
    setPlantilla(valor);
    setTitulo(texto.titulo);
    setMensaje(texto.mensaje);
    setError(null);
  };

  const enviar = async () => {
    const t = titulo.trim();
    const m = mensaje.trim();
    if (!t || !m) {
      setError('Escribe el título y el mensaje del aviso.');
      return;
    }
    setEnviando(true);
    setError(null);
    try {
      await llamar<RespuestaApi>('/api/notificaciones/enviar', 'No se pudo enviar el aviso.', {
        metodo: 'POST',
        cuerpo: { tipo: 'pedido', titulo: t, mensaje: m, audiencia: 'individual', usuario_ids: [pedido.usuario_id] },
      });
      alTerminar(`Aviso enviado al cliente del pedido ${pedido.numero}`);
    } catch (e) {
      setError(textoError(e));
      setEnviando(false);
    }
  };

  return (
    <Dialogo
      abierto
      alCerrar={alCerrar}
      bloqueado={enviando}
      titulo="Avisar al cliente"
      descripcion={`Pedido ${pedido.numero} · ${nombreCliente(pedido)}. Lo verá en sus notificaciones.`}
      pie={
        <>
          <Boton variante="secundario" onClick={alCerrar} disabled={enviando}>Volver</Boton>
          <Boton onClick={() => void enviar()} cargando={enviando}>Enviar aviso</Boton>
        </>
      }
    >
      <fieldset>
        <legend className={ETIQUETA}>Plantilla</legend>
        <div className="space-y-2">
          {opciones.map((opcion) => (
            <label key={opcion.valor} className={claseOpcion(plantilla === opcion.valor, false)}>
              <input
                type="radio"
                name={nombreGrupo}
                checked={plantilla === opcion.valor}
                onChange={() => elegir(opcion.valor)}
                className="h-4 w-4 flex-shrink-0 accent-acento"
              />
              <span className="text-sm font-medium text-stone-900">{opcion.etiqueta}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="mt-4">
        <label htmlFor={idTitulo} className={ETIQUETA}>Título</label>
        <input
          id={idTitulo}
          type="text"
          value={titulo}
          onChange={(e) => setTitulo(e.target.value)}
          maxLength={TITULO_MAX}
          className={CAMPO}
        />
        <p className="mt-1 text-right text-xs tabular-nums text-stone-500">{largo(titulo)}/{TITULO_MAX}</p>
      </div>
      <div className="mt-2">
        <label htmlFor={idMensaje} className={ETIQUETA}>Mensaje</label>
        <textarea
          id={idMensaje}
          value={mensaje}
          onChange={(e) => setMensaje(e.target.value)}
          rows={4}
          maxLength={MENSAJE_MAX}
          className={AREA}
        />
        <p className="mt-1 text-right text-xs tabular-nums text-stone-500">{largo(mensaje)}/{MENSAJE_MAX}</p>
      </div>
      {error && <Aviso tono="error" className="mt-4">{error}</Aviso>}
    </Dialogo>
  );
};

// ── Renglón y detalle ──

interface RenglonProps {
  pedido: Pedido;
  riesgo: RiesgoPedido | undefined;
  nuevo: boolean;
  expandido: boolean;
  alAlternar: () => void;
  hoy: string;
  ahora: number;
  /** Acción directa en curso ('aprobar-12', 'demora-12') */
  ocupado: string | null;
  alAccion: (accion: AccionPedido, pedido: Pedido) => void;
}

const RenglonPedido = ({ pedido: p, riesgo, nuevo, expandido, alAlternar, hoy, ahora, ocupado, alAccion }: RenglonProps) => {
  const abierto = !esCerrado(p.estado);
  const domicilio = esDomicilio(p);
  const estado = estadoDe(p.estado);
  const compromiso = abierto ? compromisoDe(p, hoy, ahora) : null;
  const cierre = abierto ? null : momentoDe(p.updated_at);
  const entregable = abierto && !domicilio && p.estado === 'listo' && p.por_confirmar !== true;
  const idDetalle = `pedido-detalle-${p.id}`;

  return (
    <li>
      <div className="flex flex-col transition-colors hover:bg-stone-50 sm:flex-row sm:items-center">
        <button
          type="button"
          onClick={alAlternar}
          aria-expanded={expandido}
          aria-controls={idDetalle}
          className="flex min-w-0 flex-1 flex-col gap-2.5 px-4 py-3 text-left sm:flex-row sm:items-center sm:gap-4 sm:px-5"
        >
          <span className="block min-w-0 sm:w-48 sm:flex-shrink-0">
            <span className="block break-all text-sm font-semibold text-stone-900">{p.numero}</span>
            <span className="block truncate text-xs text-stone-500">{nombreCliente(p)}</span>
          </span>
          <span className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
            <Insignia tono={estado.tono}>{estado.etiqueta}</Insignia>
            <Insignia>
              {domicilio
                ? <><Bike size={12} aria-hidden="true" /> Domicilio</>
                : <><Store size={12} aria-hidden="true" /> Recoger</>}
            </Insignia>
            {compromiso && (
              <Insignia tono={compromiso.tono}>
                <Clock size={12} aria-hidden="true" /> {compromiso.etiqueta}
              </Insignia>
            )}
            {cierre && (
              <Insignia>
                <Clock size={12} aria-hidden="true" /> Cerrado {textoMomento(cierre)}
              </Insignia>
            )}
            {nuevo && <Insignia tono="aviso">Nuevo</Insignia>}
            {riesgo?.nivel === 'alto' && <Insignia tono="peligro">Riesgo alto</Insignia>}
          </span>
          <span className="flex items-center justify-between gap-3 sm:justify-end">
            <span className="text-sm font-semibold tabular-nums text-stone-900">{pesos(aNumero(p.total))}</span>
            <ChevronDown size={18} className={`text-stone-400 ${expandido ? 'rotate-180' : ''}`} aria-hidden="true" />
          </span>
        </button>
        {entregable && (
          <div className="px-4 pb-3 sm:py-3 sm:pl-0 sm:pr-5">
            <Boton variante="secundario" icono={PackageCheck} onClick={() => alAccion('entregar', p)} className="w-full sm:w-auto">
              Entregar
            </Boton>
          </div>
        )}
      </div>
      {expandido && <DetallePedido id={idDetalle} pedido={p} riesgo={riesgo} ahora={ahora} ocupado={ocupado} alAccion={alAccion} />}
    </li>
  );
};

interface DetalleProps {
  id: string;
  pedido: Pedido;
  riesgo: RiesgoPedido | undefined;
  ahora: number;
  ocupado: string | null;
  alAccion: (accion: AccionPedido, pedido: Pedido) => void;
}

const DetallePedido = ({ id, pedido: p, riesgo, ahora, ocupado, alAccion }: DetalleProps) => {
  const abierto = !esCerrado(p.estado);
  const domicilio = esDomicilio(p);
  const porConfirmar = p.por_confirmar === true;
  const direccion = p.direccion_entrega;

  // En domicilio manda el teléfono de la dirección de entrega; si no hay, el de la cuenta
  const telefono = (domicilio ? direccion?.telefono : null) || p.cliente_telefono;
  const telefonoVisible = telefonoLegible(telefono);
  const contacto = telefonoVisible ? enlacesContacto(telefono) : null;
  const contactoRepartidor = telefonoLegible(p.repartidor_telefono) ? enlacesContacto(p.repartidor_telefono) : null;

  const compromiso = momentoDe(p.compromiso);
  const programado = conHoraProgramada(p);
  const pedidoEl = momentoDe(p.created_at);
  const ultima = p.ultima_entrega;
  const ultimaEsActiva = ultima !== null && ultima.id === p.entrega_id;
  const asignada = ultimaEsActiva ? momentoDe(ultima.asignado_at) : null;
  const items = Array.isArray(p.items) ? p.items : [];
  const total = aNumero(p.total);
  const listoSinEntrega = abierto && domicilio && p.estado === 'listo' && p.entrega_id === null;
  const tardado = listoSinEntrega && ahora - Date.parse(p.updated_at) >= ESPERA_REPARTIDOR_MIN * 60000;
  const ubicacion = [legible(direccion?.calle_numero), legible(direccion?.colonia)].filter(Boolean).join(', ');
  const zona = legible(direccion?.zona);
  const referencias = legible(direccion?.referencias);

  return (
    <div id={id} className="space-y-4 border-t border-stone-100 bg-stone-50/60 px-4 py-4 sm:px-5">
      {riesgo?.nivel === 'alto' && (
        <Aviso tono="error" titulo={`Riesgo alto de cancelación: ${riesgo.probabilidad} %`}>
          {riesgo.factores.length > 0 && <span className="block">{riesgo.factores.join(' · ')}</span>}
          <span className="block font-medium">Sugerencia: confirma con el cliente por teléfono antes de prepararlo.</span>
        </Aviso>
      )}
      {listoSinEntrega && (
        <Aviso tono={tardado ? 'error' : 'aviso'} titulo="Esperando repartidor">
          Está listo {haceCuanto(p.updated_at, ahora)}
          {tardado ? ' y ningún repartidor lo ha aceptado.' : '; los repartidores ya lo ven en su lista.'}
        </Aviso>
      )}
      {abierto && porConfirmar && (
        <Aviso tono="aviso" titulo="Pedido programado por confirmar">
          Incluye productos sin existencia hoy. Aprueba si podrán prepararse para la fecha comprometida, o recházalo para
          cancelarlo con reembolso.
        </Aviso>
      )}

      <dl className="grid gap-x-6 gap-y-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
        <div className="min-w-0">
          <dt className={DT}>Cliente</dt>
          <dd className={DD}>
            <span className="block">{nombreCliente(p)}</span>
            {p.cliente_email && <span className="block break-all text-stone-600">{p.cliente_email}</span>}
            <span className={`block ${telefonoVisible ? 'text-stone-600' : 'text-stone-500'}`}>
              {telefonoVisible ?? 'Sin teléfono registrado'}
            </span>
            {contacto && (
              <span className="mt-2 flex flex-wrap gap-2">
                <a href={contacto.tel} className={ENLACE_BOTON}>
                  <Phone size={16} aria-hidden="true" /> Llamar
                </a>
                <a href={contacto.whatsapp} target="_blank" rel="noopener noreferrer" className={ENLACE_BOTON}>
                  <MessageCircle size={16} aria-hidden="true" /> WhatsApp
                </a>
              </span>
            )}
          </dd>
        </div>
        <div className="min-w-0">
          <dt className={DT}>Pago</dt>
          <dd className={DD}>{pagoLegible(p.estado_pago)}</dd>
        </div>
        <div className="min-w-0">
          <dt className={DT}>Hora comprometida</dt>
          <dd className={DD}>
            {compromiso ? (programado ? textoMomento(compromiso) : `Sin hora programada · pedido el ${textoMomento(compromiso)}`) : 'Sin dato'}
            {programado && pedidoEl && <span className="block text-stone-600">Pedido el {textoMomento(pedidoEl)}</span>}
          </dd>
        </div>
        {domicilio && (
          <div className="min-w-0 sm:col-span-2">
            <dt className={DT}>Dirección de entrega</dt>
            <dd className={DD}>
              {ubicacion ? (
                <span className="block break-words">{ubicacion}{zona ? ` (${zona})` : ''}</span>
              ) : (
                <span className="block text-stone-500">Sin dirección registrada</span>
              )}
              {referencias && <span className="block break-words text-stone-600">{referencias}</span>}
              <span className="block text-stone-600">Envío cobrado: {pesos(aNumero(p.costo_envio))}</span>
            </dd>
          </div>
        )}
        {p.entrega_id !== null && (
          <div className="min-w-0">
            <dt className={DT}>Repartidor actual</dt>
            <dd className={DD}>
              <span className="block">{nombreRepartidor(p.repartidor_nombre, p.repartidor_apellido)}</span>
              {ultimaEsActiva && (
                <span className="block text-stone-600">
                  {entregaDe(ultima.estado).etiqueta}{asignada ? ` desde ${textoMomento(asignada)}` : ''}
                </span>
              )}
              {contactoRepartidor ? (
                <a href={contactoRepartidor.tel} className={`${ENLACE_BOTON} mt-2`}>
                  <Phone size={16} aria-hidden="true" /> Llamar al repartidor
                </a>
              ) : (
                <span className="block text-stone-500">Sin teléfono registrado</span>
              )}
            </dd>
          </div>
        )}
        {ultima !== null && !ultimaEsActiva && (
          <div className="min-w-0">
            <dt className={DT}>Última entrega</dt>
            <dd className={DD}>
              <span className="flex flex-wrap items-center gap-1.5">
                <Insignia tono={entregaDe(ultima.estado).tono}>{entregaDe(ultima.estado).etiqueta}</Insignia>
                <span>{legible(ultima.repartidor_nombre) || 'Repartidor'}</span>
              </span>
              {ultima.motivo_fallo && (
                <span className="mt-1 block break-words text-stone-600">Motivo: {legible(ultima.motivo_fallo)}</span>
              )}
              {ultima.recibio_nombre && (
                <span className="mt-1 block break-words text-stone-600">Recibió: {legible(ultima.recibio_nombre)}</span>
              )}
              {(() => {
                const cuando = momentoDe(ultima.finalizado_at) ?? momentoDe(ultima.asignado_at);
                if (!cuando) return null;
                return (
                  <span className="mt-1 block text-stone-500">
                    {ultima.finalizado_at ? 'Cerrada el' : 'Asignada el'} {textoMomento(cuando)}
                  </span>
                );
              })()}
              {esUrlWeb(ultima.evidencia_url) && (
                <a
                  href={ultima.evidencia_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1 inline-flex items-center gap-1 font-medium text-stone-700 underline-offset-2 hover:text-stone-900 hover:underline"
                >
                  Ver evidencia <ExternalLink size={14} aria-hidden="true" />
                </a>
              )}
            </dd>
          </div>
        )}
      </dl>

      {p.notas && <Aviso tono="aviso" titulo="Notas del cliente">{legible(p.notas)}</Aviso>}
      {p.nota_cancelacion && <Aviso tono="error" titulo="Motivo de cancelación">{legible(p.nota_cancelacion)}</Aviso>}

      <div className={clasesTabla.contenedor}>
        <table className={clasesTabla.tabla}>
          <thead className={clasesTabla.cabecera}>
            <tr>
              <th scope="col" className={clasesTabla.th}>Producto</th>
              <th scope="col" className={clasesTabla.thNumero}>Cantidad</th>
              <th scope="col" className={clasesTabla.thNumero}>Subtotal</th>
            </tr>
          </thead>
          <tbody className={clasesTabla.cuerpo}>
            {items.length === 0 ? (
              <tr>
                <td colSpan={3} className={`${clasesTabla.td} text-stone-500`}>Sin productos registrados</td>
              </tr>
            ) : (
              items.map((item, indice) => (
                <tr key={`${item.producto_id ?? 'x'}-${indice}`}>
                  <td className={clasesTabla.td}>
                    {legible(item.nombre) || 'Producto'}
                    {item.tamano && <span className="text-stone-500"> ({legible(item.tamano)})</span>}
                    {etiquetaTemperatura(item.temperatura) && (
                      <span className={`ml-1.5 font-semibold ${item.temperatura === 'sin_elegir' ? 'text-amber-800' : 'text-stone-900'}`}>
                        · {item.temperatura === 'sin_elegir' ? 'Fría o caliente: pregunta al cliente' : etiquetaTemperatura(item.temperatura)}
                      </span>
                    )}
                  </td>
                  <td className={clasesTabla.tdNumero}>{item.cantidad}</td>
                  <td className={clasesTabla.tdNumero}>{pesos(aNumero(item.subtotal))}</td>
                </tr>
              ))
            )}
          </tbody>
          <tfoot className="border-t border-stone-200">
            <tr>
              <th scope="row" colSpan={2} className="px-4 py-2.5 text-left text-sm font-semibold text-stone-900">Total</th>
              <td className="whitespace-nowrap px-4 py-2.5 text-right text-sm font-semibold tabular-nums text-stone-900">{pesos(total)}</td>
            </tr>
          </tfoot>
        </table>
      </div>

      <div className="flex flex-wrap gap-2">
        {abierto && porConfirmar && (
          <>
            <Boton icono={Check} cargando={ocupado === `aprobar-${p.id}`} onClick={() => alAccion('aprobar', p)}>Aprobar</Boton>
            <Boton variante="secundario" onClick={() => alAccion('rechazar', p)}>Rechazar (con reembolso)</Boton>
          </>
        )}
        {abierto && !porConfirmar && (p.estado === 'pendiente' || p.estado === 'en_preparacion') && (
          <Boton icono={Check} onClick={() => alAccion('listo', p)}>Marcar listo</Boton>
        )}
        {abierto && !porConfirmar && !domicilio && p.estado === 'listo' && (
          <Boton icono={PackageCheck} onClick={() => alAccion('entregar', p)}>Entregar al cliente</Boton>
        )}
        {listoSinEntrega && (
          <>
            <Boton icono={Bike} onClick={() => alAccion('asignar', p)}>Asignar repartidor</Boton>
            <Boton variante="secundario" cargando={ocupado === `demora-${p.id}`} onClick={() => alAccion('demora', p)}>
              Avisar demora
            </Boton>
          </>
        )}
        {abierto && domicilio && p.estado === 'entrega_fallida' && (
          <Boton icono={RotateCcw} onClick={() => alAccion('reenviar', p)}>Volver a enviar</Boton>
        )}
        {p.entrega_id !== null && (
          <Boton variante="secundario" onClick={() => alAccion('liberar', p)}>Cambiar o quitar repartidor</Boton>
        )}
        <Boton variante="secundario" onClick={() => alAccion('avisar', p)}>Avisar al cliente</Boton>
        {abierto && (
          <Boton variante="secundario" onClick={() => alAccion('cancelar', p)}>Cancelar pedido</Boton>
        )}
      </div>
    </div>
  );
};

// ── Página ──

interface PaginaHistorial {
  pedidos: Pedido[];
  hayMas: boolean;
}

interface Toast {
  mensaje: string;
  tono: 'exito' | 'error';
  clave: number;
}

const GestionPedidos = () => {
  const [vista, cambiarVista] = usePestanaUrl(VISTAS, 'recoger', 'vista');
  const [params, setParams] = useSearchParams();
  const textoAplicado = (params.get('buscar') ?? '').trim();
  const vistaEnUrl = params.has('vista');
  const { resumen, error: errorResumen, recargar: recargarResumen } = useResumenTurno();

  // La búsqueda vive en ?buscar= (con espera de 400 ms); el campo filtra las pestañas abiertas al instante
  const [texto, setTexto] = useState(textoAplicado);
  const busquedaPuesta = useRef(textoAplicado);
  // Enlace profundo (?buscar=PIER-… sin ?vista=): se resuelve cuando llega la lista de abiertos
  const [enlace, setEnlace] = useState<string | null>(textoAplicado && !vistaEnUrl ? textoAplicado : null);
  const expandirEnHistorial = useRef<string | null>(null);

  const [abiertos, setAbiertos] = useState<Pedido[] | null>(null);
  const [errorAbiertos, setErrorAbiertos] = useState<string | null>(null);
  const [riesgos, setRiesgos] = useState<Record<string, RiesgoPedido | undefined>>({});
  const [inicial, setInicial] = useState<{ ids: ReadonlySet<number>; momento: number } | null>(null);

  const [historial, setHistorial] = useState<PaginaHistorial | null>(null);
  const [errorHistorial, setErrorHistorial] = useState<string | null>(null);
  const [cargandoMas, setCargandoMas] = useState(false);

  const [expandido, setExpandido] = useState<number | null>(null);
  const [dialogo, setDialogo] = useState<DialogoAbierto | null>(null);
  const [ocupado, setOcupado] = useState<string | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);

  const controlAbiertos = useRef<AbortController | null>(null);
  const turnoAbiertos = useRef(0);
  const enVueloAbiertos = useRef(false);
  const controlHistorial = useRef<AbortController | null>(null);
  const turnoHistorial = useRef(0);

  const mostrarToast = useCallback((mensaje: string, tono: Toast['tono']) => {
    setToast({ mensaje, tono, clave: Date.now() });
  }, []);

  // Una sola petición de lista por refresco (con los productos y la última
  // entrega); el riesgo va aparte y, si falla, la lista sigue igual
  const cargarAbiertos = useCallback(async () => {
    controlAbiertos.current?.abort();
    const ctrl = new AbortController();
    controlAbiertos.current = ctrl;
    const turno = ++turnoAbiertos.current;
    enVueloAbiertos.current = true;

    llamar<RespuestaRiesgos>('/api/pedidos/riesgos', 'No se pudo calcular el riesgo.', { signal: ctrl.signal })
      .then((datos) => {
        if (turno === turnoAbiertos.current) setRiesgos(datos.riesgos ?? {});
      })
      .catch(() => {});

    try {
      const datos = await llamar<RespuestaPedidos>(
        '/api/pedidos?vista=abiertos&completo=1',
        'No se pudieron cargar los pedidos. Intenta de nuevo.',
        { signal: ctrl.signal },
      );
      if (turno !== turnoAbiertos.current) return;
      const lista = unicos(datos.pedidos ?? []);
      setAbiertos(lista);
      setInicial((previo) => previo ?? { ids: new Set(lista.map((p) => p.id)), momento: Date.now() });
      setErrorAbiertos(null);
    } catch (e) {
      if (esAborto(e) || turno !== turnoAbiertos.current) return;
      setErrorAbiertos(textoError(e));
    } finally {
      if (turno === turnoAbiertos.current) enVueloAbiertos.current = false;
    }
  }, []);

  useEffect(() => {
    void cargarAbiertos();
  }, [cargarAbiertos]);

  useAutoRefresh(() => {
    if (!enVueloAbiertos.current) void cargarAbiertos();
  }, INTERVALO_MS);

  // Historial: del más reciente al más viejo, 50 por página, buscando en el servidor
  const cargarHistorial = useCallback(async (desde: number) => {
    controlHistorial.current?.abort();
    const ctrl = new AbortController();
    controlHistorial.current = ctrl;
    const turno = ++turnoHistorial.current;
    setErrorHistorial(null);
    if (desde === 0) setHistorial(null);
    else setCargandoMas(true);

    const consulta = new URLSearchParams({ vista: 'historial', completo: '1', limite: String(TAMANO_PAGINA), offset: String(desde) });
    if (textoAplicado) consulta.set('buscar', textoAplicado);
    try {
      const datos = await llamar<RespuestaPedidos>(
        `/api/pedidos?${consulta.toString()}`,
        'No se pudo cargar el historial. Intenta de nuevo.',
        { signal: ctrl.signal },
      );
      if (turno !== turnoHistorial.current) return;
      const nuevos = datos.pedidos ?? [];
      setHistorial((previo) => ({
        pedidos: unicos(desde === 0 ? nuevos : [...(previo?.pedidos ?? []), ...nuevos]),
        hayMas: datos.hay_mas === true,
      }));
      // Enlace profundo a un pedido cerrado: se despliega si es el único o coincide el número
      const objetivo = expandirEnHistorial.current;
      if (desde === 0 && objetivo !== null) {
        expandirEnHistorial.current = null;
        const elegido = nuevos.find((p) => sinAcentos(p.numero) === objetivo) ?? (nuevos.length === 1 ? nuevos[0] : undefined);
        if (elegido) setExpandido(elegido.id);
      }
    } catch (e) {
      if (esAborto(e) || turno !== turnoHistorial.current) return;
      setErrorHistorial(textoError(e));
    } finally {
      if (turno === turnoHistorial.current) setCargandoMas(false);
    }
  }, [textoAplicado]);

  useEffect(() => {
    if (vista === 'historial') void cargarHistorial(0);
  }, [vista, cargarHistorial]);

  useEffect(() => () => {
    controlAbiertos.current?.abort();
    controlHistorial.current?.abort();
  }, []);

  const aplicarBusqueda = useCallback(
    (valor: string) => {
      const limpio = valor.trim();
      busquedaPuesta.current = limpio;
      setParams(
        (previos) => {
          const siguientes = new URLSearchParams(previos);
          if (limpio) siguientes.set('buscar', limpio);
          else siguientes.delete('buscar');
          return siguientes;
        },
        { replace: true },
      );
    },
    [setParams],
  );

  // Busca en la URL (y en el servidor, en Historial) cuando la persona deja de escribir
  useEffect(() => {
    if (texto.trim() === textoAplicado) return;
    const espera = window.setTimeout(() => aplicarBusqueda(texto), ESPERA_BUSQUEDA_MS);
    return () => window.clearTimeout(espera);
  }, [texto, textoAplicado, aplicarBusqueda]);

  // ?buscar= cambió desde fuera (un enlace de Atención o del Corte): el campo lo
  // sigue y, si no trae ?vista=, se trata como enlace profundo
  useEffect(() => {
    if (textoAplicado === busquedaPuesta.current) return;
    busquedaPuesta.current = textoAplicado;
    setTexto(textoAplicado);
    setEnlace(textoAplicado && !vistaEnUrl ? textoAplicado : null);
  }, [textoAplicado, vistaEnUrl]);

  // Pedido abierto: su pestaña y desplegado; si no está abierto, Historial con esa búsqueda
  useEffect(() => {
    if (enlace === null || abiertos === null) return;
    setEnlace(null);
    const consulta = sinAcentos(enlace);
    const exacto = abiertos.find((p) => sinAcentos(p.numero) === consulta);
    const candidatos = exacto ? [exacto] : abiertos.filter((p) => coincide(p, consulta));
    if (candidatos.length === 0) {
      expandirEnHistorial.current = consulta;
      cambiarVista('historial');
      return;
    }
    cambiarVista(vistaDe(candidatos[0]));
    if (candidatos.length === 1) setExpandido(candidatos[0].id);
  }, [enlace, abiertos, cambiarVista]);

  const consulta = sinAcentos(texto.trim());

  const porVista = useMemo(() => {
    const grupos: Record<VistaAbierta, Pedido[]> = { recoger: [], domicilio: [], por_confirmar: [] };
    for (const p of abiertos ?? []) {
      if (coincide(p, consulta)) grupos[vistaDe(p)].push(p);
    }
    grupos.recoger.sort(porCompromiso);
    grupos.por_confirmar.sort(porCompromiso);
    grupos.domicilio.sort((a, b) => grupoDomicilio(a) - grupoDomicilio(b) || porCompromiso(a, b));
    return grupos;
  }, [abiertos, consulta]);

  const pestanas: OpcionPestana<Vista>[] = [
    { valor: 'recoger', etiqueta: 'Para recoger', contador: abiertos ? porVista.recoger.length : undefined },
    { valor: 'domicilio', etiqueta: 'A domicilio', contador: abiertos ? porVista.domicilio.length : undefined },
    { valor: 'por_confirmar', etiqueta: 'Por confirmar', contador: abiertos ? porVista.por_confirmar.length : undefined },
    { valor: 'historial', etiqueta: 'Historial' },
  ];

  const terminar = (mensaje: string, recargar = true) => {
    setDialogo(null);
    mostrarToast(mensaje, 'exito');
    if (recargar) {
      void cargarAbiertos();
      recargarResumen();
    }
  };

  const aprobar = async (p: Pedido) => {
    setOcupado(`aprobar-${p.id}`);
    try {
      const datos = await llamar<RespuestaApi>(`/api/pedidos/${p.id}/aprobar`, 'No se pudo aprobar el pedido.', { metodo: 'PUT' });
      terminar(datos.message || `Pedido ${p.numero} aprobado`);
    } catch (e) {
      mostrarToast(textoError(e), 'error');
    } finally {
      setOcupado(null);
    }
  };

  const avisarDemora = async (p: Pedido) => {
    setOcupado(`demora-${p.id}`);
    try {
      const datos = await llamar<RespuestaApi>('/api/entregas/avisar-demora', 'No se pudo enviar el aviso de demora.', {
        metodo: 'POST',
        cuerpo: { pedido_id: p.id },
      });
      terminar(datos.message || 'Aviso de demora enviado', false);
    } catch (e) {
      mostrarToast(textoError(e), 'error');
    } finally {
      setOcupado(null);
    }
  };

  const alAccion = (accion: AccionPedido, pedido: Pedido) => {
    switch (accion) {
      case 'aprobar':
        void aprobar(pedido);
        break;
      case 'demora':
        void avisarDemora(pedido);
        break;
      case 'listo':
      case 'reenviar':
        setDialogo({ tipo: 'estado', pedido, nuevo: 'listo' });
        break;
      case 'entregar':
        setDialogo({ tipo: 'estado', pedido, nuevo: 'completado' });
        break;
      default:
        setDialogo({ tipo: accion, pedido });
    }
  };

  const cerrarDialogo = () => setDialogo(null);

  const reintentarAbiertos = () => {
    setErrorAbiertos(null);
    void cargarAbiertos();
  };

  const hoy = hoyNegocio();
  const ahora = Date.now();
  const esNuevo = (p: Pedido) =>
    inicial !== null && !inicial.ids.has(p.id) && Date.parse(p.created_at) >= inicial.momento - HOLGURA_NUEVO_MS;

  const pintar = (p: Pedido) => (
    <RenglonPedido
      key={p.id}
      pedido={p}
      riesgo={riesgos[String(p.id)]}
      nuevo={!esCerrado(p.estado) && esNuevo(p)}
      expandido={expandido === p.id}
      alAlternar={() => setExpandido((actual) => (actual === p.id ? null : p.id))}
      hoy={hoy}
      ahora={ahora}
      ocupado={ocupado}
      alAccion={alAccion}
    />
  );

  const contenidoAbiertos = (vistaAbierta: VistaAbierta) => {
    if (abiertos === null) {
      return errorAbiertos ? <ErrorConReintento mensaje={errorAbiertos} alReintentar={reintentarAbiertos} /> : <Esqueleto />;
    }
    const lista = porVista[vistaAbierta];
    return (
      <div className="space-y-3">
        {errorAbiertos && (
          <Aviso tono="aviso" accion={<Boton variante="secundario" onClick={reintentarAbiertos}>Reintentar</Boton>}>
            No se pudo actualizar la lista: {errorAbiertos}
          </Aviso>
        )}
        <div className="tarjeta-admin overflow-hidden">
          {lista.length > 0 ? (
            <ul className="divide-y divide-stone-100">{lista.map(pintar)}</ul>
          ) : consulta ? (
            <EstadoVacio
              icono={ClipboardList}
              titulo="Sin pedidos con esa búsqueda"
              descripcion="Los pedidos entregados o cancelados están en Historial."
              accion={<Boton variante="secundario" onClick={() => cambiarVista('historial')}>Buscar en Historial</Boton>}
            />
          ) : (
            <EstadoVacio icono={ClipboardList} titulo={VACIOS[vistaAbierta]} />
          )}
        </div>
      </div>
    );
  };

  const contenidoHistorial = () => {
    if (historial === null) {
      return errorHistorial
        ? <ErrorConReintento mensaje={errorHistorial} alReintentar={() => void cargarHistorial(0)} />
        : <Esqueleto />;
    }
    return (
      <div className="space-y-3">
        <div className="tarjeta-admin overflow-hidden">
          {historial.pedidos.length === 0 ? (
            <EstadoVacio
              icono={ClipboardList}
              titulo={textoAplicado ? 'Sin pedidos con esa búsqueda' : 'Todavía no hay pedidos cerrados'}
              descripcion={textoAplicado ? 'Revisa el número, el nombre o el correo que buscaste.' : undefined}
            />
          ) : (
            <ul className="divide-y divide-stone-100">{historial.pedidos.map(pintar)}</ul>
          )}
          {historial.hayMas && (
            <div className="border-t border-stone-100 px-4 py-3 text-center">
              <Boton variante="secundario" cargando={cargandoMas} onClick={() => void cargarHistorial(historial.pedidos.length)}>
                Cargar más
              </Boton>
            </div>
          )}
        </div>
        {errorHistorial && (
          <ErrorConReintento mensaje={errorHistorial} alReintentar={() => void cargarHistorial(historial.pedidos.length)} />
        )}
      </div>
    );
  };

  const cifras = resumen?.pedidos;

  return (
    <div className="space-y-6">
      <EncabezadoPagina titulo="Pedidos" subtitulo={SUBTITULO} />

      {cifras ? (
        <FranjaKpi
          etiqueta="Pedidos del turno"
          cifras={[
            { etiqueta: 'Por confirmar', valor: entero(cifras.por_confirmar) },
            { etiqueta: 'Para recoger hoy', valor: entero(cifras.recoger_hoy) },
            { etiqueta: 'Recogidas atrasadas', valor: entero(cifras.recoger_atrasados) },
            { etiqueta: 'Sin repartidor', valor: entero(cifras.sin_repartidor), nota: 'Más de 10 min' },
            { etiqueta: 'En reparto', valor: entero(cifras.en_reparto) },
          ]}
        />
      ) : errorResumen ? (
        <Aviso
          tono="error"
          titulo="No se pudieron cargar las cifras del turno"
          accion={<Boton variante="secundario" onClick={recargarResumen}>Reintentar</Boton>}
        >
          {errorResumen}
        </Aviso>
      ) : (
        <FranjaKpi cifras={[]} cargando celdasCargando={5} etiqueta="Pedidos del turno" />
      )}

      <div className="space-y-4">
        <div className="relative sm:max-w-md">
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" aria-hidden="true" />
          <input
            type="search"
            aria-label="Buscar por número, cliente o correo"
            placeholder="Buscar por número, cliente o correo"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            maxLength={100}
            className={`${CAMPO} pl-9`}
          />
        </div>

        <Pestanas pestanas={pestanas} valor={vista} alCambiar={cambiarVista} etiqueta="Pedidos por bandeja" idBase={ID_PESTANAS} />

        <PanelPestana idBase={ID_PESTANAS} valor={vista}>
          {vista === 'historial' ? contenidoHistorial() : contenidoAbiertos(vista)}
        </PanelPestana>
      </div>

      {dialogo?.tipo === 'estado' && (
        <DialogoEstado pedido={dialogo.pedido} nuevo={dialogo.nuevo} alCerrar={cerrarDialogo} alTerminar={(m) => terminar(m)} />
      )}
      {dialogo?.tipo === 'cancelar' && (
        <DialogoCancelar pedido={dialogo.pedido} alCerrar={cerrarDialogo} alTerminar={(m) => terminar(m)} />
      )}
      {dialogo?.tipo === 'rechazar' && (
        <DialogoRechazar pedido={dialogo.pedido} alCerrar={cerrarDialogo} alTerminar={(m) => terminar(m)} />
      )}
      {dialogo?.tipo === 'asignar' && (
        <DialogoAsignar pedido={dialogo.pedido} alCerrar={cerrarDialogo} alTerminar={(m) => terminar(m)} />
      )}
      {dialogo?.tipo === 'liberar' && dialogo.pedido.entrega_id !== null && (
        <DialogoLiberar
          pedido={dialogo.pedido}
          entregaId={dialogo.pedido.entrega_id}
          alCerrar={cerrarDialogo}
          alTerminar={(m) => terminar(m)}
        />
      )}
      {dialogo?.tipo === 'avisar' && (
        <DialogoAvisar pedido={dialogo.pedido} alCerrar={cerrarDialogo} alTerminar={(m) => terminar(m, false)} />
      )}

      {toast && (
        <Aviso
          key={toast.clave}
          flotante
          tono={toast.tono}
          alCerrar={() => setToast(null)}
          autoCerrarMs={toast.tono === 'error' ? 7000 : 4000}
        >
          {toast.mensaje}
        </Aviso>
      )}
    </div>
  );
};

export default GestionPedidos;
