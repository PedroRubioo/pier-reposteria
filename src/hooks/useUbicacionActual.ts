import { useSyncExternalStore } from 'react';
import type { Coordenadas } from '../utils/geolocalizacion';

// Ubicación actual con el sensor GPS del dispositivo (API Geolocation).
// - Solo se pide cuando la persona toca un botón: el navegador muestra su
//   permiso en ese momento y nunca al abrir la página.
// - El estado es uno solo para toda la app: si se activa en un lugar, todas
//   las listas que la usan se actualizan sin volver a preguntar.
// - Nada se guarda ni se manda al servidor: vive en memoria mientras la app
//   está abierta.

export type EstadoUbicacion =
  | { tipo: 'inactiva' }
  | { tipo: 'buscando' }
  | { tipo: 'lista'; posicion: Coordenadas; precisionM: number }
  | { tipo: 'error'; mensaje: string };

export const geolocalizacionDisponible = typeof navigator !== 'undefined' && 'geolocation' in navigator;

let estado: EstadoUbicacion = { tipo: 'inactiva' };
const oyentes = new Set<() => void>();

function fijar(nuevo: EstadoUbicacion): void {
  estado = nuevo;
  oyentes.forEach((oyente) => oyente());
}

function mensajeDeError(codigo: number): string {
  switch (codigo) {
    case 1:
      return 'Permite el acceso a tu ubicación en el navegador para calcular la distancia.';
    case 2:
      return 'No pudimos saber dónde estás. Revisa que la ubicación del teléfono esté encendida.';
    case 3:
      return 'Tu ubicación tardó demasiado. Intenta de nuevo.';
    default:
      return 'No pudimos obtener tu ubicación.';
  }
}

/** Pide la ubicación al GPS (alta precisión, hasta 15 s; acepta una lectura de hace menos de 1 min) */
export function pedirUbicacion(): void {
  if (!geolocalizacionDisponible) {
    fijar({ tipo: 'error', mensaje: 'Este navegador no puede usar tu ubicación.' });
    return;
  }
  if (estado.tipo === 'buscando') return;
  fijar({ tipo: 'buscando' });
  navigator.geolocation.getCurrentPosition(
    (lectura) =>
      fijar({
        tipo: 'lista',
        posicion: { lat: lectura.coords.latitude, lng: lectura.coords.longitude },
        precisionM: Math.round(lectura.coords.accuracy),
      }),
    (error) => fijar({ tipo: 'error', mensaje: mensajeDeError(error.code) }),
    { enableHighAccuracy: true, timeout: 15_000, maximumAge: 60_000 },
  );
}

const suscribir = (oyente: () => void) => {
  oyentes.add(oyente);
  return () => {
    oyentes.delete(oyente);
  };
};
const leer = () => estado;

/** El estado compartido de la ubicación actual */
export function useUbicacionActual(): EstadoUbicacion {
  return useSyncExternalStore(suscribir, leer, leer);
}
