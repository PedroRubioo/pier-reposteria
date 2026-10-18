import { Package } from 'lucide-react';
import type { ItemProducto } from '../tipos';
import { moneda } from '../utilidades';
import { miniatura } from './presentacion';

interface ListaProductosProps {
  productos: ItemProducto[];
  verDinero: boolean;
}

/**
 * Productos del catálogo: cantidad, tamaño, categoría e indicaciones. En
 * teléfono el precio va debajo del nombre para que el nombre y las
 * indicaciones usen todo el ancho; desde tableta, a la derecha. Sin precio
 * (producción lo recibe en null) el renglón queda solo con lo de producir.
 */
const ListaProductos = ({ productos, verDinero }: ListaProductosProps) => (
  <ul className="divide-y divide-stone-100">
    {productos.map((p) => (
      <li key={p.id} className="flex gap-3 py-3 first:pt-0 last:pb-0">
        {p.imagen_url ? (
          <img
            src={miniatura(p.imagen_url, 112)}
            alt=""
            loading="lazy"
            className="h-14 w-14 shrink-0 rounded-xl bg-stone-100 object-cover"
          />
        ) : (
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-stone-100 text-stone-400">
            <Package size={20} aria-hidden="true" />
          </div>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex flex-col gap-x-4 gap-y-0.5 sm:flex-row sm:items-start sm:justify-between">
            <p className="min-w-0 font-semibold text-stone-800 [overflow-wrap:anywhere]">
              <span className="tabular-nums">{p.cantidad} ×</span> {p.nombre}
            </p>
            {verDinero && p.precio_unitario !== null && p.subtotal !== null && (
              <p className="shrink-0 text-sm tabular-nums sm:text-right">
                <span className="font-semibold text-stone-800">{moneda(p.subtotal)}</span>
                <span className="text-xs text-stone-400 sm:block">
                  <span className="sm:hidden"> · </span>
                  {moneda(p.precio_unitario)} c/u
                </span>
              </p>
            )}
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-stone-500">
            <span className="rounded-full bg-stone-100 px-2 py-0.5 font-semibold text-stone-600">
              {p.tamano_catalogo === 'grande' ? 'Grande' : 'Chico'}
            </span>
            {p.categoria && <span>{p.categoria}</span>}
          </div>
          {p.indicaciones && (
            <p className="mt-2 whitespace-pre-wrap rounded-lg bg-amber-50 px-3 py-2 text-sm text-stone-800 ring-1 ring-inset ring-amber-100 [overflow-wrap:anywhere]">
              <span className="font-semibold text-amber-800">Indicaciones: </span>
              {p.indicaciones}
            </p>
          )}
        </div>
      </li>
    ))}
  </ul>
);

export default ListaProductos;
