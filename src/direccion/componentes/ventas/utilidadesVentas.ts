// Cifras y fechas compartidas del Resumen y de Reportes (contrato
// Diseno_Panel_Direccion.md §4.1 y §4.2). Las fechas de la API llegan como
// 'YYYY-MM-DD' en hora de Huejutla; aquí se leen como días de calendario
// (sin corrimiento por zona horaria).
import type { CanalVentas } from './VentasPorCanal';

export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export const encabezados = (): Record<string, string> => ({
  'Authorization': `Bearer ${localStorage.getItem('pierreposteria_token')}`,
  'Content-Type': 'application/json',
});

export const esAborto = (e: unknown): boolean => e instanceof DOMException && e.name === 'AbortError';

/** Mensaje para la persona: el del servidor o uno de conexión (fetch falla con TypeError en inglés) */
export const textoError = (e: unknown): string =>
  e instanceof Error && !(e instanceof TypeError) && e.message
    ? e.message
    : 'No se pudo conectar con el servidor. Revisa tu conexión e intenta de nuevo.';

// ── Cifras ──

/**
 * Monto o conteo de la API como número. Los NUMERIC de Postgres pueden
 * llegar como texto ("125.50"): se convierten; lo que no es número cuenta
 * como 0 en lugar de pintar $NaN.
 */
export const aNumero = (valor: unknown): number => {
  const n = typeof valor === 'number' ? valor : typeof valor === 'string' && valor.trim() !== '' ? Number(valor) : NaN;
  return Number.isFinite(n) ? n : 0;
};

/** Como aNumero, pero null se queda null (p. ej. el ticket promedio de un periodo sin pedidos) */
export const aNumeroONulo = (valor: unknown): number | null =>
  valor === null || valor === undefined ? null : aNumero(valor);

const PESOS = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', minimumFractionDigits: 2, maximumFractionDigits: 2 });
const PESOS_ENTEROS = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', maximumFractionDigits: 0 });
const ENTERO = new Intl.NumberFormat('es-MX', { maximumFractionDigits: 0 });
const COMPACTO = new Intl.NumberFormat('es-MX', { notation: 'compact', maximumFractionDigits: 1 });
const PORCENTAJE = new Intl.NumberFormat('es-MX', { maximumFractionDigits: 1 });

/** "$1,234.50" */
export const pesos = (n: number): string => PESOS.format(n);

/** Cifra grande de la franja: sin centavos desde $10,000 para que quepa en el teléfono */
export const pesosCifra = (n: number): string => (Math.abs(n) >= 10000 ? PESOS_ENTEROS : PESOS).format(n);

/** "1,284" */
export const entero = (n: number): string => ENTERO.format(n);

/** Eje de las gráficas: "$0", "$950", "$1.5 k" */
export const pesosEje = (n: number): string => `$${COMPACTO.format(n)}`;

/** "12.5 %" */
export const porcentaje = (n: number): string => `${PORCENTAJE.format(n)} %`;

/** Cambio en % contra el periodo anterior; null si el anterior es 0 (no hay base para comparar) */
export const variacionPct = (actual: number, anterior: number): number | null =>
  anterior === 0 ? null : ((actual - anterior) / Math.abs(anterior)) * 100;

/** Monto para el CSV: número redondeado a centavos (la hoja de cálculo lo suma, aunque sea negativo) */
export const montoCsv = (n: number): number => Math.round(n * 100) / 100;

/** Texto de la API; lo que no es texto (o viene vacío) toma el respaldo */
export const aTexto = (valor: unknown, respaldo = ''): string =>
  typeof valor === 'string' && valor.trim() !== '' ? valor : respaldo;

// ── Canales de venta (iguales en Resumen y Reportes) ──

const ETIQUETAS_CANAL: Record<string, string> = {
  recoger: 'En línea para recoger',
  domicilio: 'En línea a domicilio',
  sucursal: 'Sucursal (comandas)',
};

export interface CanalCrudo {
  canal?: unknown;
  etiqueta?: unknown;
  ventas?: unknown;
  pedidos?: unknown;
}

export const leerCanales = (crudos: readonly CanalCrudo[] | undefined): CanalVentas[] =>
  (crudos ?? []).map((c) => {
    const canal = aTexto(c.canal);
    return {
      canal,
      etiqueta: aTexto(c.etiqueta, ETIQUETAS_CANAL[canal] ?? canal),
      ventas: aNumero(c.ventas),
      pedidos: aNumero(c.pedidos),
    };
  });

// ── Fechas (días de calendario) ──

const PATRON_FECHA = /^(\d{4})-(\d{2})(?:-(\d{2}))?/;

/** 'YYYY-MM-DD' (o 'YYYY-MM') como fecha UTC a mediodía; los formatos de abajo usan UTC y no la corren de día */
export const fechaDeIso = (iso: string): Date | null => {
  const partes = PATRON_FECHA.exec(iso);
  if (!partes) return null;
  const fecha = new Date(Date.UTC(Number(partes[1]), Number(partes[2]) - 1, partes[3] ? Number(partes[3]) : 1, 12));
  return Number.isNaN(fecha.getTime()) ? null : fecha;
};

const isoDeFecha = (fecha: Date): string => fecha.toISOString().slice(0, 10);

const PARTES_HUEJUTLA = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Mexico_City', year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});

/** 'YYYY-MM-DD HH:mm' de un instante, en hora de Huejutla */
const enHuejutla = (instante: Date): string => {
  const p = Object.fromEntries(PARTES_HUEJUTLA.formatToParts(instante).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day} ${p.hour}:${p.minute}`;
};

/** Hoy del negocio (hora de Huejutla), 'YYYY-MM-DD' */
export const hoyNegocio = (): string => enHuejutla(new Date()).slice(0, 10);

/** Ahora en hora de Huejutla, 'YYYY-MM-DD HH:mm' (pie del CSV) */
export const momentoNegocio = (): string => enHuejutla(new Date());

/** Día en Huejutla de una fecha ('YYYY-MM-DD') o de un instante ISO de la API; '' si no se entiende */
export const diaHuejutla = (valor: string): string => {
  if (/^\d{4}-\d{2}-\d{2}$/.test(valor)) return valor;
  const instante = new Date(valor);
  return Number.isNaN(instante.getTime()) ? '' : enHuejutla(instante).slice(0, 10);
};

export const sumarDias = (iso: string, dias: number): string => {
  const fecha = fechaDeIso(iso);
  if (!fecha) return iso;
  fecha.setUTCDate(fecha.getUTCDate() + dias);
  return isoDeFecha(fecha);
};

/** Días de un rango contando ambos extremos (1 si desde = hasta) */
export const diasDelRango = (desde: string, hasta: string): number => {
  const a = fechaDeIso(desde);
  const b = fechaDeIso(hasta);
  if (!a || !b) return 0;
  return Math.round((b.getTime() - a.getTime()) / 86400000) + 1;
};

/** Primer día del mes de la fecha, o de `meses` meses antes/después */
export const inicioDeMes = (iso: string, meses = 0): string => {
  const fecha = fechaDeIso(iso);
  if (!fecha) return iso;
  return isoDeFecha(new Date(Date.UTC(fecha.getUTCFullYear(), fecha.getUTCMonth() + meses, 1, 12)));
};

/** Último día del mes de la fecha */
export const finDeMes = (iso: string): string => sumarDias(inicioDeMes(iso, 1), -1);

const formato = (opciones: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('es-MX', { timeZone: 'UTC', ...opciones });

const DIA_MES = formato({ day: 'numeric', month: 'short' });
const MES_CORTO = formato({ month: 'short' });
const MES_ANIO = formato({ month: 'long', year: 'numeric' });
const FECHA_MEDIA = formato({ day: 'numeric', month: 'short', year: 'numeric' });
const FECHA_LARGA = formato({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

const conMayuscula = (texto: string): string => texto.charAt(0).toUpperCase() + texto.slice(1);

const conFecha = (iso: string, f: Intl.DateTimeFormat, mayuscula = false): string => {
  const fecha = fechaDeIso(iso);
  if (!fecha) return iso;
  const texto = f.format(fecha);
  return mayuscula ? conMayuscula(texto) : texto;
};

/** Eje x de la gráfica: "1 oct" (por día) o "Oct" (por mes) */
export const etiquetaEje = (iso: string, porMes: boolean): string => conFecha(iso, porMes ? MES_CORTO : DIA_MES, porMes);

/** Tooltip y tabla de la gráfica: "1 oct 2026" (por día) u "Octubre de 2026" (por mes) */
export const etiquetaPunto = (iso: string, porMes: boolean): string => conFecha(iso, porMes ? MES_ANIO : FECHA_MEDIA, porMes);

/** "1 oct 2026" */
export const fechaMedia = (iso: string): string => conFecha(iso, FECHA_MEDIA);

/** "Sábado, 17 de octubre de 2026" */
export const fechaLarga = (iso: string): string => conFecha(iso, FECHA_LARGA, true);

/** "1–17 oct 2026", "1 jul – 17 oct 2026" o "1 dic 2025 – 17 oct 2026" */
export const rangoCorto = (desde: string, hasta: string): string => {
  const a = fechaDeIso(desde);
  const b = fechaDeIso(hasta);
  if (!a || !b) return `${desde} – ${hasta}`;
  if (desde === hasta) return FECHA_MEDIA.format(a);
  const mismoAnio = a.getUTCFullYear() === b.getUTCFullYear();
  if (mismoAnio && a.getUTCMonth() === b.getUTCMonth()) return `${a.getUTCDate()}–${FECHA_MEDIA.format(b)}`;
  if (mismoAnio) return `${DIA_MES.format(a)} – ${FECHA_MEDIA.format(b)}`;
  return `${FECHA_MEDIA.format(a)} – ${FECHA_MEDIA.format(b)}`;
};
