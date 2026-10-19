import { decodificarSanitizado } from '../../utils/etiquetasAuditoria';
import { formatearPrecio } from '../feed/formatos';

// Textos, dinero y fechas del área cliente (Diseno_Panel_Cliente.md §4.0).
// Fechas y horas siempre en hora de Huejutla (America/Mexico_City), con el
// formato de §1.4: «18 oct.», «sábado 18 de octubre», «4:30 p. m.».

const ZONA = 'America/Mexico_City';

/**
 * Texto del servidor listo para mostrar: sin el escapado del sanitizador
 * («O&#x27;Brien» → «O'Brien») y sin espacios en los extremos. Se aplica a
 * todo texto que venga del servidor (nombres, descripciones, notas, motivos,
 * respuestas, quejas, reseñas, notificaciones, direcciones, personas).
 */
export const legible = (texto: string | null | undefined): string => (texto ? decodificarSanitizado(texto).trim() : '');

/** «$1,250» o, si hay centavos, «$14.50» (los NUMERIC llegan como texto) */
export const dinero = (monto: number | string): string => formatearPrecio(monto);

/**
 * Minúsculas, sin acentos (la «ñ» queda «n»), espacios simples y sin
 * espacios en los extremos. Para comparar: búsqueda del catálogo, colonias
 * del checkout y destinoNotificacion.
 */
export const normalizarTexto = (texto: string): string =>
  texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();

// ── Fechas en hora de Huejutla ──

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const MESES_CORTOS = ['ene.', 'feb.', 'mar.', 'abr.', 'may.', 'jun.', 'jul.', 'ago.', 'sep.', 'oct.', 'nov.', 'dic.'];
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

const PARTES = new Intl.DateTimeFormat('en-CA', {
  timeZone: ZONA,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

export interface PartesHuejutla {
  anio: number;
  /** 1-12 */
  mes: number;
  dia: number;
  /** 0-23 */
  hora: number;
  minuto: number;
  /** 0 = domingo */
  diaSemana: number;
}

/** Año, mes, día, hora y minuto de ese instante en Huejutla; null si la fecha no es válida */
export function partesHuejutla(fecha: Date | string | number): PartesHuejutla | null {
  const instante = fecha instanceof Date ? fecha : new Date(fecha);
  if (Number.isNaN(instante.getTime())) return null;
  const valores: Record<string, number> = {};
  for (const parte of PARTES.formatToParts(instante)) {
    if (parte.type !== 'literal') valores[parte.type] = Number(parte.value);
  }
  const anio = valores.year;
  const mes = valores.month;
  const dia = valores.day;
  return {
    anio,
    mes,
    dia,
    hora: valores.hour === 24 ? 0 : valores.hour,
    minuto: valores.minute,
    diaSemana: new Date(Date.UTC(anio, mes - 1, dia)).getUTCDay(),
  };
}

/** «4:30 p. m.» a partir de minutos desde la medianoche */
export function horaDeMinutos(minutos: number): string {
  const hora24 = Math.floor(minutos / 60) % 24;
  const minuto = minutos % 60;
  const hora12 = hora24 % 12 === 0 ? 12 : hora24 % 12;
  return `${hora12}:${String(minuto).padStart(2, '0')} ${hora24 < 12 ? 'a. m.' : 'p. m.'}`;
}

const anioActual = (): number | null => partesHuejutla(new Date())?.anio ?? null;

/** «18 oct.» («18 oct. 2025» si no es de este año) */
export function fechaCorta(fecha: Date | string | number): string {
  const p = partesHuejutla(fecha);
  if (!p) return '';
  const texto = `${p.dia} ${MESES_CORTOS[p.mes - 1]}`;
  return p.anio === anioActual() ? texto : `${texto} ${p.anio}`;
}

/** «sábado 18 de octubre» («… de 2025» si no es de este año) */
export function fechaLarga(fecha: Date | string | number): string {
  const p = partesHuejutla(fecha);
  if (!p) return '';
  const texto = `${DIAS[p.diaSemana]} ${p.dia} de ${MESES[p.mes - 1]}`;
  return p.anio === anioActual() ? texto : `${texto} de ${p.anio}`;
}

/** «4:30 p. m.» */
export function hora(fecha: Date | string | number): string {
  const p = partesHuejutla(fecha);
  return p ? horaDeMinutos(p.hora * 60 + p.minuto) : '';
}

/** «octubre de 2025» */
export function mesYAnio(fecha: Date | string | number): string {
  const p = partesHuejutla(fecha);
  return p ? `${MESES[p.mes - 1]} de ${p.anio}` : '';
}

const diaJuliano = (p: PartesHuejutla): number => Date.UTC(p.anio, p.mes - 1, p.dia) / 86_400_000;

/** «Hoy», «Ayer» o «15 de octubre» («15 de octubre de 2025» si no es de este año) */
export function diaRelativo(fecha: Date | string | number, ahora: Date = new Date()): string {
  const p = partesHuejutla(fecha);
  const hoy = partesHuejutla(ahora);
  if (!p || !hoy) return '';
  const diferencia = diaJuliano(hoy) - diaJuliano(p);
  if (diferencia === 0) return 'Hoy';
  if (diferencia === 1) return 'Ayer';
  const texto = `${p.dia} de ${MESES[p.mes - 1]}`;
  return p.anio === hoy.anio ? texto : `${texto} de ${p.anio}`;
}
