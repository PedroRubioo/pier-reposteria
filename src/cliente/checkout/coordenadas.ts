import type { CoordenadasMapa } from '../../components/SelectorUbicacionMapa';

// Coordenadas pegadas a mano: "21.1416, -98.4198", un enlace largo de Google
// Maps con @lat,lng o con ?q=lat,lng (los enlaces cortos maps.app.goo.gl no
// traen coordenadas). Seis decimales, como el mapa y el GPS.

export function parsearCoordenadas(texto: string): CoordenadasMapa | null {
  const t = texto.trim();
  const m =
    /@(-?\d+\.\d+),(-?\d+\.\d+)/.exec(t) ||
    /[?&]q=(-?\d+\.\d+),\s*(-?\d+\.\d+)/.exec(t) ||
    /^(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)$/.exec(t);
  if (!m) return null;
  const lat = Number(m[1]);
  const lng = Number(m[2]);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  return redondear(lat, lng);
}

export const redondear = (lat: number, lng: number): CoordenadasMapa => ({
  lat: Number(lat.toFixed(6)),
  lng: Number(lng.toFixed(6)),
});
