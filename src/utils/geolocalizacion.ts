// Geolocalización (sensor GPS del dispositivo): distancias y rutas.
// La ubicación la pide useUbicacionActual (src/hooks) solo cuando la persona
// toca un botón; aquí solo se calcula con ella.

export interface Coordenadas {
  lat: number;
  lng: number;
}

const RADIO_TIERRA_KM = 6371;
const radianes = (grados: number): number => (grados * Math.PI) / 180;

/** Distancia en línea recta entre dos puntos (fórmula de Haversine), en km */
export function distanciaKm(a: Coordenadas, b: Coordenadas): number {
  const dLat = radianes(b.lat - a.lat);
  const dLng = radianes(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(radianes(a.lat)) * Math.cos(radianes(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * RADIO_TIERRA_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** «850 m», «1.4 km» o «23 km» */
export function formatoDistancia(km: number): string {
  if (km < 1) return `${Math.max(10, Math.round((km * 1000) / 10) * 10)} m`;
  return `${km < 10 ? km.toFixed(1) : Math.round(km)} km`;
}

/** Ruta en Google Maps desde la ubicación actual hasta el destino (coordenadas o una dirección) */
export function enlaceRuta(origen: Coordenadas, destino: Coordenadas | string): string {
  const hasta = typeof destino === 'string' ? destino : `${destino.lat},${destino.lng}`;
  return `https://www.google.com/maps/dir/?api=1&origin=${origen.lat},${origen.lng}&destination=${encodeURIComponent(hasta)}&travelmode=driving`;
}
