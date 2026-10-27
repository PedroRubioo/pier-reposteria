import type { DireccionContacto, SucursalHorario } from '../../sitio/bloques/contacto';
import { telefonoLegible } from '../../utils/telefono';

// Datos de contacto de las sucursales (bloques contacto.* del Editor del
// sitio). Los usan el Inicio, el pie, SelectorSucursal y el comprobante.
//
// Regla: la dirección general (contacto.direccion) es la de Tahuizán. Con dos
// o más sucursales NUNCA se presenta como la de una sucursal sin dirección
// propia: en «Sucursal Aviacion» sería un dato falso justo donde el cliente
// decide a dónde ir.

export interface EnlacesContacto {
  /** 'tel:+527898965413' */
  tel: string;
  /** 'https://wa.me/527898965413' */
  whatsapp: string;
  /** '789 896 5413' */
  texto: string;
}

/** Enlaces de llamada y WhatsApp con los últimos 10 dígitos; null si hay menos o son ceros */
export function enlacesContacto(telefono: string): EnlacesContacto | null {
  const texto = telefonoLegible(telefono);
  const digitos = telefono.replace(/\D/g, '').slice(-10);
  if (!texto || digitos.length < 10 || /^0+$/.test(digitos)) return null;
  return {
    tel: `tel:+52${digitos}`,
    whatsapp: `https://wa.me/52${digitos}`,
    texto: `${digitos.slice(0, 3)} ${digitos.slice(3, 6)} ${digitos.slice(6)}`,
  };
}

const unir = (...partes: (string | undefined)[]): string =>
  partes
    .map((parte) => parte?.trim() ?? '')
    .filter(Boolean)
    .join(', ');

/** La dirección propia de la sucursal; la general solo si hay UNA sucursal; si no, null */
export function direccionSucursal(s: SucursalHorario, general: DireccionContacto, totalSucursales: number): string | null {
  const propia = s.direccion?.trim();
  if (propia) return propia;
  if (totalSucursales === 1) return unir(general.calle, general.ciudad) || null;
  return null;
}

/** Coordenadas de un enlace de Google Maps para insertar (!3d{lat} y !2d{lng}); null si no las trae */
export function coordenadasDeMapa(url: string): { lat: number; lng: number } | null {
  const lat = /!3d(-?\d+(?:\.\d+)?)/.exec(url);
  const lng = /!2d(-?\d+(?:\.\d+)?)/.exec(url);
  if (!lat || !lng) return null;
  const coordenadas = { lat: Number(lat[1]), lng: Number(lng[1]) };
  return Number.isFinite(coordenadas.lat) && Number.isFinite(coordenadas.lng) ? coordenadas : null;
}

/**
 * Destino de una ruta en coche hasta la sucursal: sus coordenadas (las del
 * mapa de Google de la sucursal, el más exacto para navegar); si no tiene,
 * la dirección o «Pier Repostería {sucursal}, {ciudad}».
 */
export function destinoSucursal(s: SucursalHorario, general: DireccionContacto, totalSucursales: number): { lat: number; lng: number } | string {
  const coordenadas = s.mapa ? coordenadasDeMapa(s.mapa) : null;
  if (coordenadas) return coordenadas;
  const ciudad = general.ciudad?.trim() ?? '';
  const direccion = direccionSucursal(s, general, totalSucursales);
  if (direccion) return ciudad && !direccion.includes(ciudad) ? unir(direccion, ciudad) : direccion;
  return unir(`Pier Repostería ${s.sucursal.trim()}`, ciudad);
}

/**
 * «Cómo llegar» en Google Maps, con lo primero que exista: la dirección (y
 * la ciudad); las coordenadas del mapa de la sucursal (el propio o el que
 * useBloque le asigna por posición); o «Pier Repostería {sucursal}, {ciudad}».
 */
export function enlaceComoLlegar(s: SucursalHorario, general: DireccionContacto, totalSucursales: number): string {
  const ciudad = general.ciudad?.trim() ?? '';
  const direccion = direccionSucursal(s, general, totalSucursales);
  let consulta: string;
  if (direccion) {
    consulta = ciudad && !direccion.includes(ciudad) ? unir(direccion, ciudad) : direccion;
  } else {
    const coordenadas = s.mapa ? coordenadasDeMapa(s.mapa) : null;
    consulta = coordenadas ? `${coordenadas.lat},${coordenadas.lng}` : unir(`Pier Repostería ${s.sucursal.trim()}`, ciudad);
  }
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(consulta)}`;
}
