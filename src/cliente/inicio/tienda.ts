import { useEffect, useState } from 'react';
import type { SucursalHorario } from '../../sitio/bloques/contacto';
import { estadoSucursal, leerHorario, minutosHuejutla } from '../utilidades/horario';
import type { EstadoSucursal } from '../utilidades/horario';
import { legible } from '../utilidades/texto';

// Estado de las sucursales para el Inicio (§3.3): abierto o cerrado en hora
// de Huejutla, con los horarios del Editor del sitio (contacto.horarios).
// Nada se calcula con el reloj del navegador ni con un horario fijo.

export interface SucursalHoy {
  sucursal: SucursalHorario;
  /** Ya legibles */
  nombre: string;
  horario: string;
  descripcion: string;
  /** null si el horario no se entiende (se muestra tal cual) */
  estado: EstadoSucursal | null;
}

export const sucursalesHoy = (sucursales: readonly SucursalHorario[], ahora: Date): SucursalHoy[] =>
  sucursales.map((sucursal) => ({
    sucursal,
    nombre: legible(sucursal.sucursal),
    horario: legible(sucursal.horario),
    descripcion: legible(sucursal.descripcion),
    estado: estadoSucursal(sucursal.horario, ahora),
  }));

/** Minutos que faltan para que abra (hoy o mañana); null si el horario no se entiende */
function minutosParaAbrir(horario: string, ahora: Date): number | null {
  const leido = leerHorario(horario);
  if (!leido) return null;
  const minutos = minutosHuejutla(ahora);
  return minutos < leido.abre ? leido.abre - minutos : 24 * 60 - minutos + leido.abre;
}

/**
 * La línea del saludo sin pedido: la primera sucursal abierta («Sucursal
 * Aviacion: abierto, cierra a las 9:00 p. m.»); si ninguna lo está, la que
 * abre primero («…: cerrado, abre hoy a las 8:00 a. m.»); si ningún horario
 * se entiende, el horario tal cual. null si no hay sucursales.
 */
export function resumenTienda(sucursales: readonly SucursalHorario[], ahora: Date): string | null {
  const hoy = sucursalesHoy(sucursales, ahora);
  const abierta = hoy.find((s) => s.estado?.abierta);
  if (abierta?.estado) return `${abierta.nombre}: abierto, ${abierta.estado.detalle}`;

  let proxima: { sucursal: SucursalHoy; faltan: number } | null = null;
  for (const sucursal of hoy) {
    if (!sucursal.estado) continue;
    const faltan = minutosParaAbrir(sucursal.sucursal.horario, ahora);
    if (faltan !== null && (proxima === null || faltan < proxima.faltan)) proxima = { sucursal, faltan };
  }
  if (proxima?.sucursal.estado) return `${proxima.sucursal.nombre}: cerrado, ${proxima.sucursal.estado.detalle}`;

  const primera = hoy[0];
  return primera ? `${primera.nombre}: ${primera.horario}` : null;
}

/** «Abierto, cierra a las 9:00 p. m.» (o el horario tal cual si no se entiende) */
export const estadoCorto = (sucursal: SucursalHoy): string =>
  sucursal.estado ? `${sucursal.estado.abierta ? 'Abierto' : 'Cerrado'}, ${sucursal.estado.detalle}` : sucursal.horario;

/** La hora de ahora, renovada cada minuto: abierto o cerrado cambia sin recargar */
export function useAhora(intervaloMs = 60_000): Date {
  const [ahora, setAhora] = useState(() => new Date());
  useEffect(() => {
    const intervalo = window.setInterval(() => setAhora(new Date()), intervaloMs);
    return () => window.clearInterval(intervalo);
  }, [intervaloMs]);
  return ahora;
}
