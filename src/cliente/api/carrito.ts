import { pedirApi } from './http';
import { aNumero } from './tipos';
import type { Carrito, ItemCarrito, Tamano, TipoPromocion } from './tipos';

// Llamadas del carrito (Diseno_Panel_Cliente.md §4.0 y §5.4). Cada cambio
// avisa al encabezado con el evento 'pier:carrito-actualizado' y el total de
// piezas que devuelve el servidor (`count`): el globo cambia sin esperar el
// refresco de 30 s. Si el servidor no manda `count`, el detalle va en null y
// el encabezado vuelve a pedir /api/carrito/count.

export const EVENTO_CARRITO = 'pier:carrito-actualizado';

export interface DetalleEventoCarrito {
  count: number | null;
}

export interface CambioCarrito {
  message: string;
  /** Piezas en el carrito después del cambio (null si el servidor no lo mandó) */
  count: number | null;
}

/** Avisa al encabezado que el carrito cambió (p. ej. 0 después de pagar) */
export function avisarCarritoActualizado(count: number | null): void {
  window.dispatchEvent(new CustomEvent<DetalleEventoCarrito>(EVENTO_CARRITO, { detail: { count } }));
}

interface RespuestaCambio {
  success: true;
  message?: string;
  count?: number;
}

const aCambio = (respuesta: RespuestaCambio): CambioCarrito => {
  const count = typeof respuesta.count === 'number' ? respuesta.count : null;
  avisarCarritoActualizado(count);
  return { message: respuesta.message ?? '', count };
};

export async function agregarAlCarrito(datos: {
  producto_id: number;
  cantidad: number;
  tamano: Tamano;
}): Promise<CambioCarrito> {
  return aCambio(await pedirApi<RespuestaCambio>('/api/carrito', { metodo: 'POST', cuerpo: datos }));
}

export async function cambiarCantidad(itemId: number, cantidad: number): Promise<CambioCarrito> {
  return aCambio(await pedirApi<RespuestaCambio>(`/api/carrito/${itemId}`, { metodo: 'PUT', cuerpo: { cantidad } }));
}

export async function quitarDelCarrito(itemId: number): Promise<CambioCarrito> {
  return aCambio(await pedirApi<RespuestaCambio>(`/api/carrito/${itemId}`, { metodo: 'DELETE' }));
}

// Renglón tal como llega (NUMERIC como texto)
type ItemCarritoCrudo = Omit<ItemCarrito, 'precio_chico' | 'precio_grande' | 'promo_descuento' | 'promo_precio_oferta' | 'promo_tipo'> & {
  precio_chico: string | number;
  precio_grande: string | number | null;
  promo_descuento: string | number | null;
  promo_precio_oferta: string | number | null;
  promo_tipo: TipoPromocion | null;
};

interface RespuestaCarrito {
  success: true;
  carrito: Omit<Carrito, 'items'> & { items: ItemCarritoCrudo[] };
}

/** GET /api/carrito con los NUMERIC ya convertidos a número */
export async function obtenerCarrito(signal?: AbortSignal): Promise<Carrito> {
  const { carrito } = await pedirApi<RespuestaCarrito>('/api/carrito', { signal });
  return {
    ...carrito,
    hay_problemas: carrito.hay_problemas === true,
    items: carrito.items.map((item) => ({
      ...item,
      // La columna admite null: los renglones viejos sin tamaño son chicos
      tamano: item.tamano === 'grande' ? 'grande' : 'chico',
      precio_chico: aNumero(item.precio_chico) ?? 0,
      precio_grande: aNumero(item.precio_grande),
      promo_descuento: aNumero(item.promo_descuento),
      promo_precio_oferta: aNumero(item.promo_precio_oferta),
    })),
  };
}
