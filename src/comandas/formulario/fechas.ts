// Fechas del formulario de comandas.
//
// Las fechas de entrega viajan como 'YYYY-MM-DD' sin zona horaria. "Hoy" es
// el de Huejutla (America/Mexico_City), nunca el de UTC: a partir de las
// 18:00 en UTC ya es mañana y se rechazarían entregas para el mismo día.

const DIA_MS = 86_400_000;

const FORMATO_HOY = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Mexico_City',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

const FORMATO_HORA = new Intl.DateTimeFormat('es-MX', {
  timeZone: 'America/Mexico_City',
  hour: 'numeric',
  minute: '2-digit',
});

/** 'YYYY-MM-DD' de hoy en Huejutla */
export function hoyHuejutla(): string {
  const partes = FORMATO_HOY.formatToParts(new Date());
  const parte = (tipo: Intl.DateTimeFormatPartTypes): string => partes.find((p) => p.type === tipo)?.value ?? '';
  return `${parte('year')}-${parte('month')}-${parte('day')}`;
}

/** Milisegundos UTC de una fecha 'YYYY-MM-DD' que exista en el calendario */
function aUTC(iso: string): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return null;
  const anio = Number(m[1]);
  const mes = Number(m[2]);
  const dia = Number(m[3]);
  const t = Date.UTC(anio, mes - 1, dia);
  const f = new Date(t);
  return f.getUTCFullYear() === anio && f.getUTCMonth() === mes - 1 && f.getUTCDate() === dia ? t : null;
}

export const esFechaValida = (iso: string): boolean => aUTC(iso) !== null;

/** Días de `desde` a `hasta` (negativo si `hasta` ya pasó) */
export function diasEntre(desde: string, hasta: string): number | null {
  const a = aUTC(desde);
  const b = aUTC(hasta);
  return a === null || b === null ? null : Math.round((b - a) / DIA_MS);
}

export function sumarDias(iso: string, dias: number): string {
  const t = aUTC(iso);
  return t === null ? iso : new Date(t + dias * DIA_MS).toISOString().slice(0, 10);
}

/** 'HH:MM' de 00:00 a 23:59 */
export const esHoraValida = (hhmm: string): boolean => /^([01]\d|2[0-3]):[0-5]\d$/.test(hhmm);

/** '3:40 p.m.' de un timestamp ISO, en hora de Huejutla */
export function horaDeMarca(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : FORMATO_HORA.format(d);
}
