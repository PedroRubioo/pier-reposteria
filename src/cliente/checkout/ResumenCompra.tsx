import { useId } from 'react';
import { etiquetaTemperatura } from '../../utils/temperatura';
import type { Carrito } from '../api/tipos';
import { FotoProducto } from '../componentes/FotoProducto';
import { MontoAnimado } from '../movimiento/MontoAnimado';
import { TARJETA, TITULO_TARJETA } from '../movimiento/clases';
import { dinero, legible } from '../utilidades/texto';

// Resumen del checkout: productos, subtotal, envío y total. El envío y el
// total cuentan del valor anterior al nuevo al cambiar de modalidad o de
// dirección. En el paso de pago manda el total que calculó el servidor.

interface Props {
  carrito: Carrito;
  /** null: a domicilio sin dirección elegida */
  envio: number | null;
  /** Total del intent (paso de pago); si no, subtotal + envío */
  totalServidor?: number;
}

export function ResumenCompra({ carrito, envio, totalServidor }: Props) {
  const idTitulo = useId();
  const total = totalServidor ?? carrito.total + (envio ?? 0);

  return (
    <section aria-labelledby={idTitulo} className={`${TARJETA} p-5`}>
      <h2 id={idTitulo} className="font-heading text-xl font-semibold text-gray-900">
        Tu pedido
      </h2>
      <ul className="mt-4 space-y-3">
        {carrito.items.map((item) => {
          const nombre = legible(item.nombre);
          return (
            <li key={item.carrito_item_id} className="flex items-center gap-3">
              <FotoProducto url={item.imagen_url} nombre={nombre} tamanos="48px" compacta className="h-12 w-12 shrink-0 rounded-xl" />
              <div className="min-w-0 flex-1">
                <p className={`${TITULO_TARJETA} line-clamp-2 break-words text-[14px]`}>{nombre}</p>
                <p className="text-[13px] tabular-nums text-gray-600">
                  {item.cantidad} × {dinero(item.precio_unitario)}
                  {item.precio_grande !== null ? ` · ${item.tamano === 'grande' ? 'Grande' : 'Chico'}` : ''}
                  {item.temperatura ? ` · ${etiquetaTemperatura(item.temperatura)}` : ''}
                </p>
              </div>
              <span className="shrink-0 text-[14px] font-semibold tabular-nums text-gray-900">{dinero(item.subtotal)}</span>
            </li>
          );
        })}
      </ul>
      <dl className="mt-5 space-y-2 border-t border-gray-100 pt-4 text-[15px]">
        <div className="flex items-center justify-between gap-3">
          <dt className="text-gray-700">Subtotal</dt>
          <dd className="font-semibold text-gray-900">
            <MontoAnimado valor={carrito.total} />
          </dd>
        </div>
        <div className="flex items-center justify-between gap-3">
          <dt className="text-gray-700">Envío</dt>
          <dd className="font-semibold text-gray-900">
            {envio === null ? (
              <span className="text-[13px] font-normal text-gray-600">Elige una dirección</span>
            ) : envio === 0 ? (
              'Gratis'
            ) : (
              <MontoAnimado valor={envio} />
            )}
          </dd>
        </div>
        <div className="flex items-center justify-between gap-3 border-t border-gray-100 pt-3">
          <dt className="font-semibold text-gray-900">Total</dt>
          <dd className="text-xl font-semibold text-pier-verde-oscuro">
            <MontoAnimado valor={total} />
          </dd>
        </div>
      </dl>
    </section>
  );
}
