import type { Tamano } from '../api/tipos';

// Datos y reglas de la compra en el detalle (§4.3), compartidos por la
// tarjeta de compra y la barra inferior del teléfono.

/** Los datos del producto que usan la compra y la barra */
export interface InfoCompra {
  id: number;
  /** Ya legible */
  nombre: string;
  imagenUrl: string | null;
  precioChico: number;
  precioGrande: number | null;
  /** Porcentaje vigente o null */
  descuento: number | null;
  existencias: number;
}

/** El carrito acepta hasta 100 piezas de un producto y tamaño */
const TOPE_CARRITO = 100;

/** «Quedan N» se muestra con 5 o menos */
export const POCAS_EXISTENCIAS = 5;

/** Precio sin descuento del tamaño elegido */
export const precioDelTamano = (info: InfoCompra, tamano: Tamano): number =>
  tamano === 'grande' && info.precioGrande !== null ? info.precioGrande : info.precioChico;

/** Tope de la cantidad: las existencias reales (y el máximo del carrito) */
export const topeCantidad = (info: InfoCompra): number => Math.max(1, Math.min(info.existencias, TOPE_CARRITO));
