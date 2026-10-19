import { precioConDescuento } from '../api/promociones';
import { dinero } from '../utilidades/texto';

// Precio de un producto (§1.2). Con descuento, el precio sale de
// precioConDescuento (la fórmula del cobro, pesos enteros) y el anterior
// queda tachado al lado. «Desde» cuando hay tamaño grande.

interface Props {
  /** Precio sin descuento (el del tamaño chico, o el del tamaño elegido) */
  precio: number;
  /** Porcentaje vigente (descuentoVigente) o null */
  descuento?: number | null;
  desde?: boolean;
  /** sm 13 px (renglones) · md 15 px (tarjetas) · lg 24 px (detalle) */
  tamano?: 'sm' | 'md' | 'lg';
}

const TAMANOS = {
  sm: { precio: 'text-[13px]', anterior: 'text-[12px]', desde: 'text-[12px]' },
  md: { precio: 'text-[15px]', anterior: 'text-[13px]', desde: 'text-[13px]' },
  lg: { precio: 'text-2xl', anterior: 'text-[15px]', desde: 'text-[15px]' },
} as const;

export function Precio({ precio, descuento = null, desde = false, tamano = 'md' }: Props) {
  const medida = TAMANOS[tamano];
  const conDescuento = descuento !== null && descuento > 0;
  const final = precioConDescuento(precio, conDescuento ? descuento : null);

  return (
    <span className="inline-flex flex-wrap items-baseline gap-x-1.5">
      {desde && <span className={`${medida.desde} text-gray-600`}>Desde</span>}
      <span className={`${medida.precio} font-semibold tabular-nums text-pier-verde-oscuro`}>{dinero(final)}</span>
      {conDescuento && (
        <span className={`${medida.anterior} tabular-nums text-gray-500 line-through`}>
          <span className="sr-only">Antes </span>
          {dinero(precio)}
        </span>
      )}
    </span>
  );
}
