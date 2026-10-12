import { memo, useId } from 'react';
import { Link } from 'react-router-dom';
import { Clock, Loader2, ShoppingCart, Tag } from 'lucide-react';
import type { PromocionFeed } from './tipos';
import type { Avisar } from './estado';
import AvatarMarca from './AvatarMarca';
import ImagenProducto from './ImagenProducto';
import { useAgregarAlCarrito } from './carrito';
import { formatearPrecio, textoTermina } from './formatos';

// Promoción intercalada en el feed, rotulada "Promoción" como los anuncios
// de Facebook. "Ver producto" y la foto llevan al producto (nunca al id de
// la promoción); "Agregar" lo pone en el carrito con el precio que aplica
// el carrito mismo.

const TAMANOS = '(min-width: 704px) 640px, calc(100vw - 32px)';

interface Props {
  promocion: PromocionFeed;
  /** Lugar en el feed (aria-posinset) */
  posicion?: number;
  onAviso: Avisar;
}

function TarjetaPromocion({ promocion, posicion, onAviso }: Props) {
  const idTitulo = useId();
  // El lector de pantalla la anuncia como "Promoción <título>", igual que se ve
  const idRotulo = useId();
  const { agregando, agregar } = useAgregarAlCarrito(onAviso);
  const { producto } = promocion;
  const rutaProducto = `/cliente/producto/${producto.id}`;
  const descuento = promocion.descuento_porcentaje ? Math.round(parseFloat(promocion.descuento_porcentaje)) : 0;
  const conDescuento = parseFloat(promocion.precio_promocion) < parseFloat(promocion.precio_normal);
  const termina = textoTermina(promocion.fecha_fin);

  return (
    <article
      aria-labelledby={`${idRotulo} ${idTitulo}`}
      aria-posinset={posicion}
      aria-setsize={posicion === undefined ? undefined : -1}
      className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-black/5"
    >
      <header className="flex items-center gap-3 px-4 py-3">
        <AvatarMarca />
        <div className="min-w-0">
          <p className="font-semibold leading-tight text-gray-900">Pier Repostería</p>
          <p id={idRotulo} className="flex items-center gap-1 text-xs font-medium text-gray-500">
            <Tag size={12} aria-hidden="true" />
            Promoción
          </p>
        </div>
      </header>

      {/* La foto también lleva al producto; para el teclado basta "Ver producto" */}
      <Link
        to={rutaProducto}
        tabIndex={-1}
        aria-hidden="true"
        className="group relative block aspect-[4/3] overflow-hidden bg-pier-arena"
      >
        <ImagenProducto
          url={producto.imagen_url}
          tamanos={TAMANOS}
          className="transition-transform duration-500 motion-safe:group-hover:scale-[1.03]"
        />
        {descuento > 0 && (
          <span className="absolute left-3 top-3 rounded-full bg-red-600 px-3 py-1 text-sm font-bold text-white shadow">
            -{descuento}%
          </span>
        )}
        {promocion.etiqueta && (
          <span className="absolute right-3 top-3 rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-gray-800 shadow">
            {promocion.etiqueta}
          </span>
        )}
      </Link>

      <div className="p-4">
        {producto.categoria && (
          <p className="text-xs font-semibold uppercase tracking-wide text-pier-verde-oscuro">{producto.categoria}</p>
        )}
        <h3 id={idTitulo} className="mt-0.5 font-heading text-xl font-bold leading-snug text-gray-900">
          {promocion.titulo}
        </h3>
        {promocion.subtitulo && <p className="mt-1 text-sm text-gray-600">{promocion.subtitulo}</p>}
        {promocion.titulo.trim().toLowerCase() !== producto.nombre.trim().toLowerCase() && (
          <p className="mt-1 text-sm text-gray-500">{producto.nombre}</p>
        )}

        <div className="mt-3 flex flex-wrap items-baseline gap-x-2 gap-y-1">
          <span className={`text-2xl font-bold ${conDescuento ? 'text-red-600' : 'text-pier-verde-oscuro'}`}>
            {conDescuento && <span className="sr-only">Precio con descuento: </span>}
            {formatearPrecio(promocion.precio_promocion)}
          </span>
          {conDescuento && (
            <span className="text-sm text-gray-500 line-through">
              <span className="sr-only">Precio normal: </span>
              {formatearPrecio(promocion.precio_normal)}
            </span>
          )}
        </div>
        {termina && (
          <p className="mt-1.5 flex items-center gap-1 text-xs font-medium text-amber-700">
            <Clock size={13} aria-hidden="true" />
            {termina}
          </p>
        )}

        <div className="mt-4 grid grid-cols-2 gap-2">
          <Link
            to={rutaProducto}
            className="presionable flex items-center justify-center rounded-xl border border-pier-verde/40 px-3 py-2.5 text-sm font-semibold text-pier-verde-oscuro transition-colors hover:bg-pier-verde/5"
          >
            Ver producto
          </Link>
          <button
            type="button"
            onClick={() => void agregar(producto.id)}
            disabled={agregando === producto.id}
            aria-label={`Agregar ${producto.nombre} al carrito`}
            className="presionable flex items-center justify-center gap-1.5 rounded-xl bg-pier-verde px-3 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-pier-verde-oscuro disabled:opacity-60"
          >
            {agregando === producto.id ? (
              <Loader2 size={16} className="motion-safe:animate-spin" aria-hidden="true" />
            ) : (
              <ShoppingCart size={16} aria-hidden="true" />
            )}
            Agregar
          </button>
        </div>
      </div>
    </article>
  );
}

export default memo(TarjetaPromocion);
