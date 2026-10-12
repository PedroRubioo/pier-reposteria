import { memo, useId } from 'react';
import { Link } from 'react-router-dom';
import { Loader2, ShoppingCart, Sparkles } from 'lucide-react';
import type { ProductoSugerido } from './tipos';
import type { Avisar } from './estado';
import ImagenProducto from './ImagenProducto';
import { useAgregarAlCarrito } from './carrito';
import { formatearPrecio } from './formatos';

// Rejilla "Te podría gustar" que sigue al acabarse las publicaciones:
// productos afines a lo que la persona ha comprado y luego los más pedidos.
// Cada bloque trae hasta 6; solo el primero lleva el título.

/** 2 columnas en teléfono, 3 desde 640 px, dentro de la columna del feed */
const TAMANOS = '(min-width: 704px) 200px, (min-width: 640px) 30vw, 45vw';

interface Props {
  productos: ProductoSugerido[];
  conTitulo: boolean;
  /** Lugar en el feed (aria-posinset) */
  posicion?: number;
  onAviso: Avisar;
}

function BloqueSugerencias({ productos, conTitulo, posicion, onAviso }: Props) {
  const idTitulo = useId();
  const { agregando, agregar } = useAgregarAlCarrito(onAviso);

  return (
    <article
      aria-labelledby={conTitulo ? idTitulo : undefined}
      aria-label={conTitulo ? undefined : 'Más productos que te podrían gustar'}
      aria-posinset={posicion}
      aria-setsize={posicion === undefined ? undefined : -1}
    >
      {conTitulo && (
        <div className="mb-3 flex items-center gap-2.5 px-1 pt-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-pier-verde/10 text-pier-verde-oscuro" aria-hidden="true">
            <Sparkles size={18} />
          </span>
          <div>
            <h3 id={idTitulo} className="font-heading text-lg font-bold leading-tight text-gray-900">
              Te podría gustar
            </h3>
            <p className="text-xs text-gray-500">Más delicias de nuestro catálogo</p>
          </div>
        </div>
      )}

      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {productos.map((producto) => (
          <li
            key={producto.id}
            className="flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-black/5"
          >
            <Link to={`/cliente/producto/${producto.id}`} className="group block">
              <div className="aspect-square overflow-hidden bg-pier-arena">
                <ImagenProducto
                  url={producto.imagen_url}
                  tamanos={TAMANOS}
                  className="transition-transform duration-500 motion-safe:group-hover:scale-105"
                />
              </div>
              <div className="px-3 pt-2.5">
                <p className="line-clamp-1 text-[11px] font-medium text-pier-verde-oscuro" title={producto.motivo}>
                  {producto.motivo}
                </p>
                <h4 className="mt-0.5 line-clamp-2 text-sm font-semibold leading-snug text-gray-800 group-hover:text-pier-verde-oscuro">
                  {producto.nombre}
                </h4>
              </div>
            </Link>
            <div className="mt-auto px-3 pb-3 pt-1.5">
              <p className="font-bold text-pier-verde-oscuro">{formatearPrecio(producto.precio_chico)}</p>
              <button
                type="button"
                onClick={() => void agregar(producto.id)}
                disabled={agregando === producto.id}
                aria-label={`Agregar ${producto.nombre} al carrito`}
                className="presionable mt-2 flex w-full items-center justify-center gap-1.5 rounded-xl bg-pier-verde py-2 text-sm font-semibold text-white transition-colors hover:bg-pier-verde-oscuro disabled:opacity-60"
              >
                {agregando === producto.id ? (
                  <Loader2 size={15} className="motion-safe:animate-spin" aria-hidden="true" />
                ) : (
                  <ShoppingCart size={15} aria-hidden="true" />
                )}
                Agregar
              </button>
            </div>
          </li>
        ))}
      </ul>
    </article>
  );
}

export default memo(BloqueSugerencias);
