import { pedirApi } from './http';
import { aNumero } from './tipos';
import type { PromocionActiva } from './tipos';

// Precio con promoción: la MISMA regla que el carrito y el cobro
// (Diseno_Panel_Cliente.md §4.0 y §5.3). Por producto, la promoción activa
// vigente con mayor descuento; el precio se redondea a pesos enteros
// (carritoRoutes.js:30). Si una pantalla calculara distinto, el catálogo
// diría $297.50 y el carrito cobraría $298.

/** GET /api/promociones/activas (público) */
export async function obtenerPromocionesActivas(signal?: AbortSignal): Promise<PromocionActiva[]> {
  const { promociones } = await pedirApi<{ success: true; promociones: PromocionActiva[] }>('/api/promociones/activas', {
    signal,
  });
  return promociones;
}

const vigente = (promo: PromocionActiva, ahora: number): boolean => {
  if (promo.estado !== 'activa') return false;
  const inicio = promo.fecha_inicio ? Date.parse(promo.fecha_inicio) : Number.NaN;
  const fin = promo.fecha_fin ? Date.parse(promo.fecha_fin) : Number.NaN;
  return !(inicio > ahora) && !(fin <= ahora);
};

/** El mayor descuento_porcentaje vigente de ese producto, o null. precio_oferta se ignora: el cobro solo aplica el porcentaje */
export function descuentoVigente(productoId: number, promos: readonly PromocionActiva[]): number | null {
  const ahora = Date.now();
  let mayor: number | null = null;
  for (const promo of promos) {
    if (promo.producto_id !== productoId || !vigente(promo, ahora)) continue;
    const descuento = aNumero(promo.descuento_porcentaje);
    if (descuento !== null && descuento > 0 && (mayor === null || descuento > mayor)) mayor = descuento;
  }
  return mayor;
}

/** La fórmula del carrito y del cobro: pesos enteros */
export function precioConDescuento(precio: number, descuento: number | null): number {
  return descuento ? Math.round(precio * (1 - descuento / 100)) : precio;
}
