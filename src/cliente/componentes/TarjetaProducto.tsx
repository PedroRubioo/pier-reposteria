import { Link } from 'react-router-dom';
import type { ProductoTarjeta } from '../api/tipos';
import { ELEVABLE, TARJETA } from '../movimiento/clases';
import { legible } from '../utilidades/texto';
import { BotonAgregar, BotonAvisame } from './BotonAgregar';
import { CorazonFavorito } from './CorazonFavorito';
import { Estrellas } from './Estrellas';
import { FotoProducto } from './FotoProducto';
import { Precio } from './Precio';

// Tarjeta de producto del catálogo, favoritos y relacionados (§2.3).
// Patrón de enlace estirado: el nombre es un Link cuyo ::after cubre toda
// la tarjeta (se abre tocando la foto o el nombre, también en pantallas
// táctiles y con teclado); el corazón y el botón quedan encima (z-10).
// Una sola insignia sobre la foto: Agotado > −N % > Nuevo. Agotado ofrece
// «Avísame» en lugar de «Agregar».

interface Props {
  producto: ProductoTarjeta;
  favorito: boolean;
  onFavorito: (activo: boolean) => void;
  /** rejilla (por defecto): foto cuadrada arriba · lista: foto de 96 px a la izquierda */
  variante?: 'rejilla' | 'lista';
}

const TAMANOS_REJILLA = '(min-width: 1800px) 300px, (min-width: 1280px) 25vw, (min-width: 640px) 33vw, 50vw';

function Insignia({ producto }: { producto: ProductoTarjeta }) {
  const base = 'absolute left-2.5 top-2.5 rounded-md px-2 py-0.5 text-xs font-semibold';
  if (producto.stock_online <= 0) return <span className={`${base} bg-gray-900/80 text-white`}>Agotado</span>;
  if (producto.descuento !== null && producto.descuento > 0) {
    return <span className={`${base} bg-pier-dorado text-gray-900`}>−{Math.round(producto.descuento)} %</span>;
  }
  if (producto.es_nuevo) return <span className={`${base} bg-pier-verde text-white`}>Nuevo</span>;
  return null;
}

export function TarjetaProducto({ producto, favorito, onFavorito, variante = 'rejilla' }: Props) {
  const nombre = legible(producto.nombre);
  const datos = [legible(producto.categoria), legible(producto.sabor)].filter(Boolean).join(' · ');
  const agotado = producto.stock_online <= 0;
  const enlace = `/cliente/producto/${producto.id}`;
  const lista = variante === 'lista';

  const calificacion =
    producto.reviews > 0 ? (
      <span className="flex items-center gap-1.5 text-[13px] text-gray-600">
        <Estrellas valor={producto.rating} tamano={13} />
        <span aria-hidden="true" className="tabular-nums">
          ({producto.reviews})
        </span>
        <span className="sr-only">{producto.reviews === 1 ? '1 opinión' : `${producto.reviews} opiniones`}</span>
      </span>
    ) : null;

  const accion = agotado ? (
    // «Avísame» → «Anotado» con palomita (si no cabe junto al precio, baja de renglón)
    <BotonAvisame productoId={producto.id} nombre={nombre} variante="compacto" />
  ) : (
    <BotonAgregar productoId={producto.id} nombre={nombre} imagenUrl={producto.imagen_url} variante={lista ? 'compacto' : 'icono'} />
  );

  return (
    <article className={`group relative flex h-full ${lista ? 'flex-row gap-3 p-3' : 'flex-col'} ${TARJETA} ${ELEVABLE}`}>
      <div
        className={`relative shrink-0 overflow-hidden ${lista ? 'h-24 w-24 rounded-xl' : 'aspect-square w-full rounded-t-2xl'}`}
      >
        <FotoProducto
          url={producto.imagen_url}
          nombre={nombre}
          tamanos={lista ? '96px' : TAMANOS_REJILLA}
          zoom
          className={`h-full w-full ${agotado ? 'opacity-70' : ''}`}
        />
        {!lista && <Insignia producto={producto} />}
        {!lista && (
          <div className="absolute right-2 top-2 z-10">
            <CorazonFavorito productoId={producto.id} nombre={nombre} activo={favorito} onCambio={onFavorito} />
          </div>
        )}
      </div>

      <div className={`flex min-w-0 flex-1 flex-col gap-1 ${lista ? '' : 'p-3 sm:p-4'}`}>
        {datos && <p className="line-clamp-1 break-words text-[13px] text-gray-500">{datos}</p>}
        <h3 className="line-clamp-2 text-[15px] font-semibold leading-snug text-gray-900">
          <Link
            to={enlace}
            className="rounded-sm after:absolute after:inset-0 after:rounded-2xl after:content-[''] hover:text-pier-verde-oscuro focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-pier-verde/70"
          >
            {nombre}
          </Link>
        </h3>
        {calificacion}
        {lista && (agotado || (producto.descuento !== null && producto.descuento > 0) || producto.es_nuevo) && (
          <p className="text-[13px] font-semibold text-gray-700">
            {agotado ? 'Agotado' : producto.descuento ? `−${Math.round(producto.descuento)} % hoy` : 'Nuevo'}
          </p>
        )}
        <div className="mt-auto flex flex-wrap items-end justify-between gap-2 pt-2">
          <Precio precio={producto.precio_chico} descuento={producto.descuento} desde={producto.precio_grande !== null} />
          <div className="relative z-10 flex items-center gap-1">
            {lista && (
              <CorazonFavorito productoId={producto.id} nombre={nombre} activo={favorito} onCambio={onFavorito} tamano="sm" />
            )}
            {accion}
          </div>
        </div>
      </div>
    </article>
  );
}
