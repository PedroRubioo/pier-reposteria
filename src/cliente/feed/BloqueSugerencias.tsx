import { memo, useId } from 'react';
import { Link } from 'react-router-dom';
import { aNumero } from '../api/tipos';
import { BotonAgregar } from '../componentes/BotonAgregar';
import { FotoProducto } from '../componentes/FotoProducto';
import { Precio } from '../componentes/Precio';
import { ELEVABLE, TARJETA } from '../movimiento/clases';
import { legible } from '../utilidades/texto';
import type { ProductoSugerido } from './tipos';

// Rejilla de sugerencias que sigue al acabarse las publicaciones: productos
// afines a lo que la persona ha comprado y luego los más pedidos (el motivo
// lo da el servidor). Cada bloque trae hasta 6; solo el primero lleva el
// título. Toda la tarjeta enlaza al producto (enlace estirado) y «Agregar»
// lleva 1 pieza chica al carrito con el vuelo, el aviso y el globo del
// encabezado de BotonAgregar. El precio es el que cobra el carrito: con la
// promoción vigente del producto, si la tiene.

/** 2 columnas en teléfono, 3 desde 640 px, dentro de la columna del feed (680 px como máximo) */
const TAMANOS = '(min-width: 1024px) 216px, (min-width: 640px) 30vw, 45vw';

interface Props {
  productos: ProductoSugerido[];
  conTitulo: boolean;
  /** Lugar en el feed (aria-posinset) */
  posicion?: number;
  /** Descuento vigente por producto (el mismo que aplica el carrito) */
  descuentos?: ReadonlyMap<number, number>;
}

function BloqueSugerencias({ productos, conTitulo, posicion, descuentos }: Props) {
  const idTitulo = useId();

  return (
    <article
      aria-labelledby={conTitulo ? idTitulo : undefined}
      aria-label={conTitulo ? undefined : 'Más productos que te podrían gustar'}
      aria-posinset={posicion}
      aria-setsize={posicion === undefined ? undefined : -1}
    >
      {conTitulo && (
        <h3 id={idTitulo} className="mb-3 px-1 pt-2 font-heading text-lg font-semibold leading-tight text-gray-900">
          También te podría gustar
        </h3>
      )}

      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {productos.map((producto) => {
          const nombre = legible(producto.nombre);
          const motivo = legible(producto.motivo);
          const descuento = descuentos?.get(producto.id) ?? null;
          return (
            <li key={producto.id} className={`group relative flex flex-col ${TARJETA} ${ELEVABLE}`}>
              <div className="relative shrink-0">
                <FotoProducto
                  url={producto.imagen_url}
                  nombre={nombre}
                  tamanos={TAMANOS}
                  zoom
                  className="aspect-square w-full rounded-t-2xl"
                />
                {descuento !== null && (
                  <span className="absolute left-2 top-2 rounded-md bg-pier-dorado px-2 py-0.5 text-xs font-semibold text-gray-900">
                    −{Math.round(descuento)} %
                  </span>
                )}
              </div>
              <div className="flex min-w-0 flex-1 flex-col px-3 pb-3 pt-2.5">
                {motivo && (
                  <p className="truncate text-[13px] text-gray-600" title={motivo}>
                    {motivo}
                  </p>
                )}
                <h4 className="mt-0.5 line-clamp-2 break-words text-[15px] font-semibold leading-snug text-gray-900">
                  <Link
                    to={`/cliente/producto/${producto.id}`}
                    className="rounded-sm after:absolute after:inset-0 after:rounded-2xl after:content-[''] hover:text-pier-verde-oscuro focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-pier-verde/70"
                  >
                    {nombre}
                  </Link>
                </h4>
                <div className="mt-auto flex items-end justify-between gap-2 pt-2">
                  <Precio
                    precio={aNumero(producto.precio_chico) ?? 0}
                    descuento={descuento}
                    desde={aNumero(producto.precio_grande) !== null}
                    tamano="sm"
                  />
                  <div className="relative z-10">
                    <BotonAgregar productoId={producto.id} nombre={nombre} imagenUrl={producto.imagen_url} variante="icono" />
                  </div>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </article>
  );
}

export default memo(BloqueSugerencias);
