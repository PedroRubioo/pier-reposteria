import { legible } from './texto';

// Formato fijo de las notas de un pedido para recoger (lo escribe el
// checkout y lo leen Mis pedidos, el Inicio y el comprobante). Antes el
// nombre y el teléfono de quien recoge se pedían y nunca se enviaban, y la
// sucursal salía siempre como «Sucursal Principal».
//
//   Sucursal: Sucursal Aviacion · Recoge: Ana López · Tel. 7710000011
//   (y, si el cliente escribió notas, un salto de línea y las notas)

const SEPARADOR = ' · ';
const PREFIJO_SUCURSAL = 'Sucursal: ';
const PREFIJO_RECOGE = 'Recoge: ';
const PREFIJO_TELEFONO = 'Tel. ';

export interface DatosNotas {
  sucursal: string;
  recoge: string;
  telefono: string;
  /** Lo que escribió el cliente (opcional) */
  notas?: string;
}

export function componerNotas({ sucursal, recoge, telefono, notas }: DatosNotas): string {
  const encabezado = `${PREFIJO_SUCURSAL}${sucursal.trim()}${SEPARADOR}${PREFIJO_RECOGE}${recoge.trim()}${SEPARADOR}${PREFIJO_TELEFONO}${telefono.trim()}`;
  const libres = notas?.trim();
  return libres ? `${encabezado}\n${libres}` : encabezado;
}

export interface NotasLeidas {
  sucursal?: string;
  recoge?: string;
  telefono?: string;
  /** Las notas del cliente ('' si no hay) */
  notas: string;
}

/** Separa el encabezado de las notas libres (ya con legible). Si la primera línea no empieza con «Sucursal: », todo es `notas` */
export function leerNotas(notas: string | null | undefined): NotasLeidas {
  const texto = legible(notas);
  const [primera, ...resto] = texto.split('\n');
  if (!primera.startsWith(PREFIJO_SUCURSAL)) return { notas: texto };

  const leidas: NotasLeidas = { notas: resto.join('\n').trim() };
  for (const parte of primera.split(SEPARADOR)) {
    if (parte.startsWith(PREFIJO_SUCURSAL)) leidas.sucursal = parte.slice(PREFIJO_SUCURSAL.length).trim() || undefined;
    else if (parte.startsWith(PREFIJO_RECOGE)) leidas.recoge = parte.slice(PREFIJO_RECOGE.length).trim() || undefined;
    else if (parte.startsWith(PREFIJO_TELEFONO)) leidas.telefono = parte.slice(PREFIJO_TELEFONO.length).trim() || undefined;
  }
  return leidas;
}
