import { useLocation } from 'react-router-dom';
import type { AreaProduccion, DetalleComanda, DetalleConMontos, FirmaArea, Semaforo } from './tipos';

// ── Ruta base según el área desde la que se abrió el módulo ──

export type BaseComandas = '/empleado' | '/gerencia' | '/direccion' | '/produccion';

const BASES: BaseComandas[] = ['/empleado', '/gerencia', '/direccion', '/produccion'];

/**
 * Prefijo del área actual. Las mismas páginas se montan en empleado,
 * gerencia, dirección y producción: los enlaces internos se arman con esta
 * base para no expulsar a nadie a otro grupo de rutas.
 */
export function useBaseComandas(): BaseComandas {
  const { pathname } = useLocation();
  return BASES.find((b) => pathname.startsWith(`${b}/`)) ?? '/empleado';
}

// ── Fechas y horas (las fechas de entrega son 'YYYY-MM-DD' sin zona) ──

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

const partesFecha = (iso: string): { anio: number; mes: number; dia: number } | null => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!m) return null;
  return { anio: Number(m[1]), mes: Number(m[2]), dia: Number(m[3]) };
};

/** Día de la semana de una fecha 'YYYY-MM-DD' sin depender de la zona del navegador */
const diaSemana = (anio: number, mes: number, dia: number): string =>
  DIAS[new Date(Date.UTC(anio, mes - 1, dia)).getUTCDay()];

/** 'sábado 16 de agosto' (agrega el año si no es el actual) */
export function fechaLarga(iso: string, anioActual?: number): string {
  const p = partesFecha(iso);
  if (!p) return iso;
  const base = `${diaSemana(p.anio, p.mes, p.dia)} ${p.dia} de ${MESES[p.mes - 1]}`;
  return anioActual !== undefined && anioActual !== p.anio ? `${base} de ${p.anio}` : base;
}

/** '16/08/2026' */
export function fechaCorta(iso: string): string {
  const p = partesFecha(iso);
  if (!p) return iso;
  return `${String(p.dia).padStart(2, '0')}/${String(p.mes).padStart(2, '0')}/${p.anio}`;
}

/** '11:00 a. m.' a partir de 'HH:MM' */
export function horaLegible(hhmm: string): string {
  const m = /^(\d{1,2}):(\d{2})/.exec(hhmm);
  if (!m) return hhmm;
  const h = Number(m[1]);
  const sufijo = h < 12 ? 'a. m.' : 'p. m.';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${m[2]} ${sufijo}`;
}

/** Fecha y hora de un timestamp ISO en hora de Huejutla */
export function fechaHoraEvento(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('es-MX', {
    timeZone: 'America/Mexico_City',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

/** 'hace 5 min', 'hace 2 h', 'hace 3 días' */
export function haceCuanto(iso: string, ahora: number = Date.now()): string {
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return '';
  const seg = Math.max(0, Math.round((ahora - t) / 1000));
  if (seg < 60) return 'hace un momento';
  const min = Math.round(seg / 60);
  if (min < 60) return `hace ${min} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `hace ${h} h`;
  const d = Math.round(h / 24);
  return `hace ${d} ${d === 1 ? 'día' : 'días'}`;
}

/** Encabezado de grupo de la agenda según los días que faltan */
export function etiquetaDia(iso: string, diasRestantes: number, anioActual?: number): string {
  const fecha = fechaLarga(iso, anioActual);
  if (diasRestantes === 0) return `Hoy · ${fecha}`;
  if (diasRestantes === 1) return `Mañana · ${fecha}`;
  if (diasRestantes === -1) return `Ayer · ${fecha}`;
  return fecha.charAt(0).toUpperCase() + fecha.slice(1);
}

/** 'faltan 3 días', 'es hoy', 'venció hace 2 días' */
export function textoDiasRestantes(dias: number): string {
  if (dias === 0) return 'Es hoy';
  if (dias === 1) return 'Es mañana';
  if (dias > 1) return `Faltan ${dias} días`;
  if (dias === -1) return 'Venció ayer';
  return `Venció hace ${Math.abs(dias)} días`;
}

// ── Dinero (NUMERIC llega como string) ──
//
// A hornos y decoración los montos les llegan en null. Estas funciones no
// aceptan null a propósito: un monto que no llegó no se muestra, nunca se
// convierte en "$0.00" ni en "Pagada por completo".

export const aNumero = (valor: string | number): number => {
  const n = typeof valor === 'number' ? valor : Number.parseFloat(valor);
  return Number.isFinite(n) ? n : 0;
};

export function moneda(valor: string | number): string {
  return `$${aNumero(valor).toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

/** Si llegaron los montos de la comanda: solo quien cobra los recibe */
export const tieneMontos = (c: DetalleComanda): c is DetalleConMontos =>
  c.subtotal !== null && c.descuento !== null && c.total !== null && c.anticipo !== null && c.saldo !== null;

// ── Semáforo (colores fijos de estado: no cambian con el tema de temporada) ──

export const ETIQUETA_SEMAFORO: Record<Semaforo, string> = {
  vencida: 'Vencida',
  rojo: 'Urgente',
  naranja: 'Muy pronto',
  amarillo: 'Esta semana',
  verde: 'Con tiempo',
};

interface EstiloSemaforo {
  /** Chip: fondo + texto */
  chip: string;
  /** Franja lateral de la tarjeta */
  franja: string;
  /** Punto */
  punto: string;
  /** Borde de tarjeta resaltada */
  borde: string;
}

export const ESTILO_SEMAFORO: Record<Semaforo, EstiloSemaforo> = {
  vencida: { chip: 'bg-stone-900 text-white', franja: 'bg-stone-900', punto: 'bg-stone-900', borde: 'border-stone-400' },
  rojo: { chip: 'bg-red-100 text-red-700', franja: 'bg-red-500', punto: 'bg-red-500', borde: 'border-red-200' },
  naranja: { chip: 'bg-orange-100 text-orange-700', franja: 'bg-orange-500', punto: 'bg-orange-500', borde: 'border-orange-200' },
  amarillo: { chip: 'bg-amber-100 text-amber-800', franja: 'bg-amber-400', punto: 'bg-amber-400', borde: 'border-amber-200' },
  verde: { chip: 'bg-oliva-100 text-oliva-700', franja: 'bg-oliva-500', punto: 'bg-oliva-500', borde: 'border-stone-100' },
};

// ── Áreas de producción ──

export const ETIQUETA_AREA: Record<AreaProduccion, string> = {
  hornos: 'Hornos',
  decoracion: 'Decoración',
};

/** Acento de cada área (botón Enterado, chips) */
export const ESTILO_AREA: Record<AreaProduccion, { boton: string; chip: string; texto: string }> = {
  hornos: {
    boton: 'bg-orange-600 hover:bg-orange-700 text-white',
    chip: 'bg-orange-100 text-orange-700',
    texto: 'text-orange-700',
  },
  decoracion: {
    boton: 'bg-pink-600 hover:bg-pink-700 text-white',
    chip: 'bg-pink-100 text-pink-700',
    texto: 'text-pink-700',
  },
};

export type EstadoFirma = 'vigente' | 'refirmar' | 'pendiente';

/** vigente: confirmó la versión actual · refirmar: confirmó una anterior · pendiente: nunca */
export function estadoFirma(firma: FirmaArea): EstadoFirma {
  if (firma.vigente) return 'vigente';
  return firma.version !== null ? 'refirmar' : 'pendiente';
}

export const AREAS: AreaProduccion[] = ['hornos', 'decoracion'];

/** Rol del usuario como área de producción, o null si no lo es */
export const areaDeRol = (rol: string | undefined | null): AreaProduccion | null =>
  rol === 'hornos' || rol === 'decoracion' ? rol : null;

export const esCaptura = (rol: string | undefined | null): boolean =>
  rol === 'empleado' || rol === 'gerencia' || rol === 'direccion_general';

export const esSupervision = (rol: string | undefined | null): boolean =>
  rol === 'gerencia' || rol === 'direccion_general';
