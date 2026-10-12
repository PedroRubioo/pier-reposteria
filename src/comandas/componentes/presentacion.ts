// Piezas de presentación compartidas por la agenda y el detalle de comandas.
//
// Los estados (firmas, estado de la comanda, eventos del historial) usan
// colores fijos de Tailwind: los pier-* cambian con el tema de temporada y
// un "pendiente" no puede cambiar de color en Navidad.

import { Ban, CircleCheck, CirclePlus, Clock, PackageCheck, PencilLine, RotateCw } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { ErrorComandas, mensajeError } from '../api';
import type {
  AreaProduccion,
  CambioCampo,
  EstadoComanda,
  EventoHistorial,
  FirmasComanda,
  PermisosComanda,
  ResumenComanda,
  VistaAgenda,
} from '../tipos';
import type { EstadoFirma } from '../utilidades';
import { AREAS, ETIQUETA_AREA, etiquetaDia, horaLegible } from '../utilidades';

// ── Vistas de la agenda ──

export const VISTAS: ReadonlyArray<{ clave: VistaAgenda; etiqueta: string }> = [
  { clave: 'proximas', etiqueta: 'Próximos 15 días' },
  { clave: 'activas', etiqueta: 'Todas las activas' },
  { clave: 'entregadas', etiqueta: 'Entregadas' },
  { clave: 'canceladas', etiqueta: 'Canceladas' },
];

export const esVistaAgenda = (valor: string | null): valor is VistaAgenda =>
  VISTAS.some((vista) => vista.clave === valor);

/** Quita el "#" de "#5003": el backend busca el folio exacto solo si el texto es numérico */
export const limpiarBusqueda = (texto: string): string => texto.trim().replace(/^#\s*/, '').trim();

// ── Firmas de producción ──

export const ESTILO_FIRMA: Record<EstadoFirma, { chip: string; caja: string; icono: string }> = {
  vigente: {
    chip: 'bg-green-50 text-green-700 ring-1 ring-inset ring-green-200',
    caja: 'border-green-200 bg-green-50/70 text-green-900',
    icono: 'text-green-600',
  },
  refirmar: {
    chip: 'bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-300',
    caja: 'border-amber-300 bg-amber-50/70 text-amber-900',
    icono: 'text-amber-600',
  },
  pendiente: {
    chip: 'bg-gray-100 text-gray-600 ring-1 ring-inset ring-gray-200',
    caja: 'border-gray-200 bg-gray-50 text-gray-700',
    icono: 'text-gray-400',
  },
};

/** ✓ confirmó · reloj pendiente · ↻ falta volver a confirmar */
export const ICONO_FIRMA: Record<EstadoFirma, LucideIcon> = {
  vigente: CircleCheck,
  refirmar: RotateCw,
  pendiente: Clock,
};

/** Texto corto que acompaña al nombre del área en las tarjetas */
export const TEXTO_FIRMA: Record<EstadoFirma, string> = {
  vigente: 'confirmó',
  refirmar: 'falta re-confirmar',
  pendiente: 'pendiente',
};

export const areasSinConfirmar = (firmas: FirmasComanda): AreaProduccion[] =>
  AREAS.filter((area) => !firmas[area].vigente);

/** 'Hornos' · 'Hornos y Decoración' */
export const listaAreas = (areas: AreaProduccion[]): string => areas.map((area) => ETIQUETA_AREA[area]).join(' y ');

/** Vencida o en rojo y sin las dos firmas vigentes: la agenda lo avisa a quien captura */
export const esUrgenteSinFirmas = (comanda: ResumenComanda): boolean =>
  comanda.estado === 'activa' &&
  (comanda.semaforo === 'vencida' || comanda.semaforo === 'rojo') &&
  areasSinConfirmar(comanda.firmas).length > 0;

/** Primero la que vence antes; a igual día, la de hora más temprana */
export const ordenarPorUrgencia = (a: ResumenComanda, b: ResumenComanda): number =>
  a.dias_restantes - b.dias_restantes || a.hora_entrega.localeCompare(b.hora_entrega) || a.folio - b.folio;

// ── Estado de la comanda ──

export const ETIQUETA_ESTADO: Record<EstadoComanda, string> = {
  activa: 'Activa',
  entregada: 'Entregada',
  cancelada: 'Cancelada',
};

export const ESTILO_ESTADO: Record<EstadoComanda, { chip: string; franja: string }> = {
  activa: { chip: 'bg-sky-50 text-sky-700 ring-1 ring-inset ring-sky-200', franja: 'bg-sky-400' },
  entregada: { chip: 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200', franja: 'bg-emerald-500' },
  cancelada: { chip: 'bg-gray-100 text-gray-600 ring-1 ring-inset ring-gray-200', franja: 'bg-gray-300' },
};

// ── Historial ──

type TipoEvento = EventoHistorial['evento'];

export const ETIQUETA_EVENTO: Record<TipoEvento, string> = {
  creada: 'Se tomó la comanda',
  modificada: 'Se modificó',
  cancelada: 'Se canceló',
  entregada: 'Se entregó',
};

export const ESTILO_EVENTO: Record<TipoEvento, string> = {
  creada: 'bg-sky-100 text-sky-700',
  modificada: 'bg-amber-100 text-amber-700',
  cancelada: 'bg-gray-200 text-gray-600',
  entregada: 'bg-emerald-100 text-emerald-700',
};

export const ICONO_EVENTO: Record<TipoEvento, LucideIcon> = {
  creada: CirclePlus,
  modificada: PencilLine,
  cancelada: Ban,
  entregada: PackageCheck,
};

/**
 * Etiquetas fijas de los cambios de dinero (contrato §4.6): descuento,
 * anticipo y el saldo cobrado al entregar. Es la misma lista de
 * esCambioDeDinero en utils/comandas.js del backend, que ya le quita estos
 * cambios a producción; aquí se filtran otra vez por si llegaran.
 */
const CAMPOS_DINERO: ReadonlySet<string> = new Set(['Descuento', 'Anticipo', 'Saldo cobrado']);

/** Descuento, anticipo, saldo cobrado o el precio de un renglón ('Precio de Pastel 1') */
export const esCambioDeDinero = (cambio: CambioCampo): boolean =>
  CAMPOS_DINERO.has(cambio.campo) || cambio.campo.startsWith('Precio de ');

/** Los cambios que esta persona debe ver: quien cobra, todos; producción, sin los de dinero */
export const cambiosVisibles = (cambios: CambioCampo[], verDinero: boolean): CambioCampo[] =>
  verDinero ? cambios : cambios.filter((cambio) => !esCambioDeDinero(cambio));

/** Cambios registrados después de una versión, del más antiguo al más reciente */
export function cambiosDesdeVersion(historial: EventoHistorial[], version: number): CambioCampo[] {
  return [...historial]
    .reverse()
    .filter((evento) => evento.evento === 'modificada' && evento.version > version)
    .flatMap((evento) => (Array.isArray(evento.cambios) ? evento.cambios : []));
}

// ── Botones (marca del panel; mínimo 44 px de alto para pantallas táctiles) ──

const BOTON_BASE =
  'inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors presionable disabled:cursor-not-allowed disabled:opacity-60';

export const BOTON_PRIMARIO = `${BOTON_BASE} bg-pier-verde-oscuro text-white hover:bg-pier-verde-oscuro/90`;
export const BOTON_SECUNDARIO = `${BOTON_BASE} border border-gray-200 bg-white text-gray-700 hover:bg-gray-50`;
export const BOTON_PELIGRO = `${BOTON_BASE} border border-red-200 bg-white text-red-600 hover:bg-red-50`;
export const BOTON_PELIGRO_SOLIDO = `${BOTON_BASE} bg-red-600 text-white hover:bg-red-700`;

export const hayAcciones = (permisos: PermisosComanda): boolean =>
  permisos.editar || permisos.imprimir || permisos.entregar || permisos.cancelar;

// ── Fechas de eventos (timestamps ISO) en hora de Huejutla ──

const ZONA_NEGOCIO = 'America/Mexico_City';
const FORMATO_DIA = new Intl.DateTimeFormat('en-US', { timeZone: ZONA_NEGOCIO, year: 'numeric', month: '2-digit', day: '2-digit' });
const FORMATO_HORA = new Intl.DateTimeFormat('en-US', { timeZone: ZONA_NEGOCIO, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

const parte = (partes: Intl.DateTimeFormatPart[], tipo: Intl.DateTimeFormatPartTypes): string =>
  partes.find((p) => p.type === tipo)?.value ?? '';

/** 'YYYY-MM-DD' del día en que ocurrió un timestamp ISO */
export function diaDeEvento(iso: string): string | null {
  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) return null;
  const partes = FORMATO_DIA.formatToParts(fecha);
  return `${parte(partes, 'year')}-${parte(partes, 'month')}-${parte(partes, 'day')}`;
}

/** '3:20 p. m.' de un timestamp ISO */
export function horaDeEvento(iso: string): string {
  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) return '';
  const partes = FORMATO_HORA.formatToParts(fecha);
  return horaLegible(`${parte(partes, 'hour')}:${parte(partes, 'minute')}`);
}

/** Días de una fecha 'YYYY-MM-DD' a otra (negativo si `hasta` es anterior) */
export function diasEntre(desde: string, hasta: string): number {
  const inicio = Date.parse(`${desde.slice(0, 10)}T00:00:00Z`);
  const fin = Date.parse(`${hasta.slice(0, 10)}T00:00:00Z`);
  return Number.isNaN(inicio) || Number.isNaN(fin) ? 0 : Math.round((fin - inicio) / 86_400_000);
}

const DIAS_CORTOS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const MESES_CORTOS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

/** 'Hoy', 'Mañana', 'Ayer' o 'Sáb 18 oct' para una fecha de entrega */
export function diaCorto(iso: string, diasRestantes: number): string {
  if (diasRestantes === 0) return 'Hoy';
  if (diasRestantes === 1) return 'Mañana';
  if (diasRestantes === -1) return 'Ayer';
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!m) return iso;
  const anio = Number(m[1]);
  const mes = Number(m[2]);
  const dia = Number(m[3]);
  return `${DIAS_CORTOS[new Date(Date.UTC(anio, mes - 1, dia)).getUTCDay()]} ${dia} ${MESES_CORTOS[mes - 1]}`;
}

// ── Agrupación de la agenda por día ──

export interface GrupoDia {
  clave: string;
  titulo: string;
  /** Días respecto a hoy (negativo: ya pasó) */
  dias: number;
  comandas: ResumenComanda[];
}

/**
 * Activas: por día de entrega (el backend ya las manda en orden).
 * Entregadas y canceladas: por el día en que se entregaron o cancelaron,
 * que es el orden en que llegan (más reciente primero).
 */
export function agruparPorDia(comandas: ResumenComanda[], vista: VistaAgenda, hoy: string): GrupoDia[] {
  const anioActual = Number(hoy.slice(0, 4));
  const historica = vista === 'entregadas' || vista === 'canceladas';
  const grupos = new Map<string, GrupoDia>();
  for (const comanda of comandas) {
    let fecha = comanda.fecha_entrega;
    let dias = comanda.dias_restantes;
    if (historica) {
      const momento = vista === 'entregadas' ? comanda.entregada_at : comanda.cancelada_at;
      const dia = momento ? diaDeEvento(momento) : null;
      if (dia) {
        fecha = dia;
        dias = diasEntre(hoy, dia);
      }
    }
    const grupo = grupos.get(fecha);
    if (grupo) grupo.comandas.push(comanda);
    else grupos.set(fecha, { clave: fecha, titulo: etiquetaDia(fecha, dias, anioActual), dias, comandas: [comanda] });
  }
  return [...grupos.values()];
}

// ── Teléfono e imágenes ──

const soloDigitos = (texto: string): string => texto.replace(/\D/g, '');

/** '771 123 4567' */
export function telefonoLegible(telefono: string): string {
  const d = soloDigitos(telefono);
  return d.length === 10 ? `${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6)}` : telefono;
}

export function enlaceTelefono(telefono: string): string {
  const d = soloDigitos(telefono);
  return `tel:${d.length === 10 ? `+52${d}` : d}`;
}

const RAIZ_CLOUDINARY = /^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)/;

/** Versión ligera de una imagen de Cloudinary para miniaturas; otras URLs quedan igual */
export const miniatura = (url: string, lado: number): string =>
  url.replace(RAIZ_CLOUDINARY, `$1c_fill,w_${lado},h_${lado},q_auto,f_auto/`);

// ── Montos ──

const MONTO_MAXIMO = 1_000_000;

/** '1,250.50' o '$350' → número; null si no es una cantidad válida (≥ 0, hasta 2 decimales) */
export function parsearMonto(texto: string): number | null {
  const limpio = texto.replace(/[\s$,]/g, '');
  if (!/^\d+(\.\d{1,2})?$/.test(limpio)) return null;
  const valor = Number(limpio);
  return Number.isFinite(valor) && valor <= MONTO_MAXIMO ? valor : null;
}

// ── Navegación y errores ──

export interface EstadoNavegacion {
  /** Agenda con su vista y búsqueda, para regresar a donde estaba */
  volverA: string | null;
  /** Aviso que deja el formulario al guardar */
  mensaje: string | null;
  advertencias: string[];
}

const esObjeto = (valor: unknown): valor is Record<string, unknown> =>
  typeof valor === 'object' && valor !== null && !Array.isArray(valor);

const textoNoVacio = (valor: unknown): string | null =>
  typeof valor === 'string' && valor.trim() !== '' ? valor : null;

/**
 * Lee con cuidado lo que otra pantalla dejó al navegar hasta aquí. La agenda
 * deja { volverA }; el formulario, al guardar, { avisoComanda: { mensaje,
 * advertencias } } (también se acepta el aviso suelto, sin envolver).
 */
export function leerEstadoNavegacion(estado: unknown): EstadoNavegacion {
  if (!esObjeto(estado)) return { volverA: null, mensaje: null, advertencias: [] };
  const aviso = esObjeto(estado.avisoComanda) ? estado.avisoComanda : estado;
  return {
    volverA: textoNoVacio(estado.volverA),
    mensaje: textoNoVacio(aviso.mensaje) ?? textoNoVacio(aviso.titulo) ?? textoNoVacio(aviso.message),
    advertencias: Array.isArray(aviso.advertencias)
      ? aviso.advertencias.filter((a): a is string => textoNoVacio(a) !== null)
      : [],
  };
}

export const esAborto = (error: unknown): boolean => error instanceof DOMException && error.name === 'AbortError';

/** Mensaje para mostrar; si el backend mandó varios errores de validación, todos */
export const textoError = (error: unknown): string =>
  error instanceof ErrorComandas && error.errores.length > 1 ? error.errores.join(' ') : mensajeError(error);
