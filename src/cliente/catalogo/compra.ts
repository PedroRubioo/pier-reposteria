import type { Tamano, Temperatura } from '../api/tipos';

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
  /** Bebida que se sirve fría o caliente (el cliente elige) */
  opcionTemperatura: boolean;
  /** Precio de la fría si es distinto; null: cuesta lo mismo que la caliente */
  precioFrioChico: number | null;
  precioFrioGrande: number | null;
}

/** El carrito acepta hasta 100 piezas de un producto y tamaño */
const TOPE_CARRITO = 100;

/** «Quedan N» se muestra con 5 o menos */
export const POCAS_EXISTENCIAS = 5;

/** Precio sin descuento del tamaño (y la temperatura) elegidos: la fría puede costar distinto */
export function precioDelTamano(info: InfoCompra, tamano: Tamano, temperatura: Temperatura | null = null): number {
  const grande = tamano === 'grande' && info.precioGrande !== null;
  if (temperatura === 'fria' && info.opcionTemperatura && info.precioFrioChico !== null) {
    if (!grande) return info.precioFrioChico;
    if (info.precioFrioGrande !== null) return info.precioFrioGrande;
  }
  return grande && info.precioGrande !== null ? info.precioGrande : info.precioChico;
}

/** Lo ya agregado en esta vista: tamaño y temperatura («Comprar ahora» no lo duplica) */
export const claveCompra = (tamano: Tamano, temperatura: Temperatura | null): string => `${tamano}-${temperatura ?? 'sin'}`;

/** Tope de la cantidad: las existencias reales (y el máximo del carrito) */
export const topeCantidad = (info: InfoCompra): number => Math.max(1, Math.min(info.existencias, TOPE_CARRITO));
