import { horaDeMinutos, normalizarTexto, partesHuejutla } from './texto';

// Hora de Huejutla y horarios de las sucursales (Diseno_Panel_Cliente.md
// §4.0). Antes se usaba el reloj del navegador en UTC: de 18:00 a 21:00 «hoy»
// ya era mañana, y «Abierto ahora» dependía de la zona del teléfono.

const ZONA = 'America/Mexico_City';
const FECHA_ISO = new Intl.DateTimeFormat('en-CA', { timeZone: ZONA });

/** 'AAAA-MM-DD' de hoy en Huejutla */
export const hoyHuejutla = (): string => FECHA_ISO.format(new Date());

/** Minutos desde la medianoche de Huejutla */
export function minutosHuejutla(fecha: Date = new Date()): number {
  const p = partesHuejutla(fecha);
  return p ? p.hora * 60 + p.minuto : 0;
}

/**
 * Instante de una fecha y hora de Huejutla ('AAAA-MM-DD', 'HH:MM'). Huejutla
 * no tiene horario de verano desde 2022; el backend usa el mismo −6 h
 * (pagosRoutes.js:16-19).
 */
export const instanteHuejutla = (fecha: string, hora: string): Date => new Date(`${fecha}T${hora}:00-06:00`);

// Días que puede nombrar un horario: solo «Lun - Dom» (o sin días) es diario
const DIAS = /\b(lunes|martes|miercoles|jueves|viernes|sabado|domingo|lun|mar|mie|jue|vie|sab|dom)\b/g;
const HORA = /(\d{1,2})(?::(\d{2}))?\s*(a\.?\s?m\.?|p\.?\s?m\.?)?/g;

const minutosDe = (hora: number, minuto: number, periodo: string | undefined): number | null => {
  if (minuto > 59) return null;
  let h = hora;
  if (periodo) {
    if (h < 1 || h > 12) return null;
    const pm = periodo.startsWith('p');
    if (pm && h !== 12) h += 12;
    if (!pm && h === 12) h = 0;
  } else if (h > 23) {
    return null;
  }
  return h * 60 + minuto;
};

/**
 * Las dos primeras horas «H:MM» del texto (con «AM/PM», «a. m./p. m.» o de
 * 24 h), en minutos. null si no hay dos horas, si cierra antes de abrir o si
 * el texto nombra días que no sean «Lun - Dom» (no se calcula abierto o
 * cerrado de un horario que cambia por día).
 */
export function leerHorario(texto: string): { abre: number; cierra: number } | null {
  const limpio = normalizarTexto(texto);
  const dias = (limpio.match(DIAS) ?? []).map((dia) => dia.slice(0, 3));
  if (dias.length > 0 && !(dias.length === 2 && dias[0] === 'lun' && dias[1] === 'dom')) return null;

  const horas: number[] = [];
  for (const coincidencia of limpio.matchAll(HORA)) {
    // Solo cuentan las horas con minutos («8:00») o con periodo («8 am»)
    if (coincidencia[2] === undefined && coincidencia[3] === undefined) continue;
    const minutos = minutosDe(Number(coincidencia[1]), Number(coincidencia[2] ?? '0'), coincidencia[3]?.replace(/[\s.]/g, ''));
    if (minutos === null) continue;
    horas.push(minutos);
    if (horas.length === 2) break;
  }
  if (horas.length < 2) return null;
  const [abre, cierra] = horas;
  return cierra > abre ? { abre, cierra } : null;
}

const aLas = (minutos: number): string => {
  const texto = horaDeMinutos(minutos);
  // «a la 1:00 p. m.», «a las 9:00 p. m.»
  return texto.startsWith('1:') ? `a la ${texto}` : `a las ${texto}`;
};

export interface EstadoSucursal {
  abierta: boolean;
  /** «Abierto · cierra a las 9:00 p. m.», «Cerrado · abre hoy a las 9:00 a. m.» o «Cerrado · abre mañana a las 8:00 a. m.» */
  texto: string;
  /** Lo que va después del «·»: «cierra a las 9:00 p. m.», «abre hoy a las 8:00 a. m.»… */
  detalle: string;
}

/** Abierto o cerrado ahora en Huejutla; null si el horario no se entiende (se muestra tal cual) */
export function estadoSucursal(texto: string, ahora: Date = new Date()): EstadoSucursal | null {
  const horario = leerHorario(texto);
  if (!horario) return null;
  const minutos = minutosHuejutla(ahora);
  if (minutos >= horario.abre && minutos < horario.cierra) {
    const detalle = `cierra ${aLas(horario.cierra)}`;
    return { abierta: true, texto: `Abierto · ${detalle}`, detalle };
  }
  const detalle = minutos < horario.abre ? `abre hoy ${aLas(horario.abre)}` : `abre mañana ${aLas(horario.abre)}`;
  return { abierta: false, texto: `Cerrado · ${detalle}`, detalle };
}

/** «Buenos días» (5:00-11:59), «Buenas tardes» (12:00-18:59) o «Buenas noches», en hora de Huejutla */
export function saludoPorHora(ahora: Date = new Date()): string {
  const minutos = minutosHuejutla(ahora);
  if (minutos >= 5 * 60 && minutos < 12 * 60) return 'Buenos días';
  if (minutos >= 12 * 60 && minutos < 19 * 60) return 'Buenas tardes';
  return 'Buenas noches';
}
