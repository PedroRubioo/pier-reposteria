import type { SucursalHorario } from '../../sitio/bloques/contacto';
import { HORA_APERTURA, HORA_CIERRE } from '../../utils/horarioNegocio';
import { hoyHuejutla, instanteHuejutla, leerHorario, minutosHuejutla } from '../utilidades/horario';
import { fechaLarga, horaDeMinutos, legible } from '../utilidades/texto';

// Días y horas que se pueden programar, siempre en hora de Huejutla (antes
// se usaba toISOString(): de 18:00 a 21:00 «hoy» ya era mañana).

/** Minutos desde la medianoche */
export interface Rango {
  abre: number;
  cierra: number;
}

/** 8:00 a 21:00 (utils/horarioNegocio.ts): domicilio y sucursales con un horario que no se entiende */
export const RANGO_NEGOCIO: Rango = { abre: HORA_APERTURA * 60, cierra: HORA_CIERRE * 60 };

export const rangoDeHorario = (horario: string | undefined): Rango => (horario ? leerHorario(horario) : null) ?? RANGO_NEGOCIO;

/** ¿Está dentro del rango ahora mismo? */
export const abiertoAhora = (rango: Rango, ahora: Date = new Date()): boolean => {
  const minutos = minutosHuejutla(ahora);
  return minutos >= rango.abre && minutos < rango.cierra;
};

/** La sucursal que viene elegida: la primera abierta ahora (o la primera) */
export function sucursalInicial(sucursales: readonly SucursalHorario[], ahora: Date = new Date()): string | null {
  const abierta = sucursales.find((s) => abiertoAhora(rangoDeHorario(s.horario), ahora)) ?? sucursales[0];
  return abierta ? legible(abierta.sucursal) : null;
}

const PASO_MINUTOS = 30;
const ANTICIPACION_MINUTOS = 30;

/** 'HH:MM' */
export const horaATexto = (minutos: number): string =>
  `${String(Math.floor(minutos / 60)).padStart(2, '0')}:${String(minutos % 60).padStart(2, '0')}`;

export const textoAMinutos = (hora: string): number | null => {
  const partes = /^(\d{2}):(\d{2})$/.exec(hora);
  return partes ? Number(partes[1]) * 60 + Number(partes[2]) : null;
};

/** Horas cada 30 min dentro del horario (la última, media hora antes del cierre). Para hoy, a 30 min o más de ahora */
export function horasDelDia(fecha: string, rango: Rango, ahora: Date = new Date()): number[] {
  const desde = fecha === hoyHuejutla() ? minutosHuejutla(ahora) + ANTICIPACION_MINUTOS : 0;
  const horas: number[] = [];
  for (let minutos = rango.abre; minutos < rango.cierra; minutos += PASO_MINUTOS) {
    if (minutos >= desde) horas.push(minutos);
  }
  return horas;
}

const DIAS_CORTOS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];

export interface DiaProgramable {
  /** 'AAAA-MM-DD' */
  fecha: string;
  /** «Hoy», «Mañana», «lun 20» */
  etiqueta: string;
}

/** Hoy y los 6 días siguientes de Huejutla */
export function diasProgramables(cantidad = 7): DiaProgramable[] {
  const [anio, mes, dia] = hoyHuejutla().split('-').map(Number);
  return Array.from({ length: cantidad }, (_, i) => {
    const fecha = new Date(Date.UTC(anio, mes - 1, dia + i));
    return {
      fecha: fecha.toISOString().slice(0, 10),
      etiqueta: i === 0 ? 'Hoy' : i === 1 ? 'Mañana' : `${DIAS_CORTOS[fecha.getUTCDay()]} ${fecha.getUTCDate()}`,
    };
  });
}

export interface Programacion {
  /** Días con al menos una hora libre */
  dias: DiaProgramable[];
  /** El día elegido si sigue disponible; si no, el primero ('' si no hay) */
  fecha: string;
  /** Horas de ese día, en minutos */
  horas: number[];
  /** La hora elegida si sigue disponible en ese día; si no, '' */
  hora: string;
}

/** Días y horas para un horario, conservando lo elegido mientras siga siendo válido */
export function programacion(rango: Rango, fechaElegida: string, horaElegida: string, ahora: Date = new Date()): Programacion {
  const dias = diasProgramables().filter((dia) => horasDelDia(dia.fecha, rango, ahora).length > 0);
  const fecha = dias.some((dia) => dia.fecha === fechaElegida) ? fechaElegida : (dias[0]?.fecha ?? '');
  const horas = fecha ? horasDelDia(fecha, rango, ahora) : [];
  const minutos = textoAMinutos(horaElegida);
  return { dias, fecha, horas, hora: minutos !== null && horas.includes(minutos) ? horaElegida : '' };
}

/** «domingo 19 de octubre, 10:00 a. m.» */
export function textoProgramado(fecha: string, hora: string): string {
  const minutos = textoAMinutos(hora);
  const dia = fecha === hoyHuejutla() ? 'Hoy' : fechaLarga(instanteHuejutla(fecha, '12:00'));
  return minutos === null ? dia : `${dia}, ${horaDeMinutos(minutos)}`;
}
