import { Link } from 'react-router-dom';
import { BotonAgregar } from '../componentes/BotonAgregar';
import { FotoProducto } from '../componentes/FotoProducto';
import { Precio } from '../componentes/Precio';
import { ELEVABLE, TARJETA } from '../movimiento/clases';
import type { DatosRenglon } from './useDatosInicio';

// Tarjeta compacta de una promoción en los lados del Inicio (§3.3; reemplaza
// a feed/TarjetaPromocion): foto 4:3 con «−N %», nombre (toda la tarjeta
// enlaza al producto), precio con descuento y el anterior tachado, cuándo
// termina y «Agregar» (1 pieza, chico). Se eleva con el cursor y la foto se
// acerca.

/** Columna de 300 px (1024), 288 (1280), 336 (1536) o media de 440 (desde 1800) */
const TAMANOS = '(min-width: 1800px) 210px, (min-width: 1536px) 336px, (min-width: 1280px) 288px, 300px';

export function TarjetaProductoCompacta({ renglon }: { renglon: DatosRenglon }) {
  const { id, nombre, imagenUrl, precio, descuento, dato, insignia } = renglon;
  return (
    <article className={`group relative flex h-full flex-col ${TARJETA} ${ELEVABLE}`}>
      <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden rounded-t-2xl">
        <FotoProducto url={imagenUrl} nombre={nombre} tamanos={TAMANOS} zoom className="h-full w-full" />
        {insignia && (
          <span className="absolute left-2.5 top-2.5 rounded-md bg-pier-dorado px-2 py-0.5 text-xs font-semibold text-gray-900">
            {insignia}
          </span>
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1 p-3">
        <h3 className="line-clamp-2 break-words text-[15px] font-semibold leading-snug text-gray-900">
          <Link
            to={`/cliente/producto/${id}`}
            className="rounded-sm after:absolute after:inset-0 after:rounded-2xl after:content-[''] hover:text-pier-verde-oscuro focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-pier-verde/70"
          >
            {nombre}
          </Link>
        </h3>
        {dato && <p className="text-[13px] text-gray-600">{dato.charAt(0).toUpperCase() + dato.slice(1)}</p>}
        <div className="mt-auto flex items-end justify-between gap-2 pt-1">
          <Precio precio={precio} descuento={descuento} />
          <div className="relative z-10">
            <BotonAgregar productoId={id} nombre={nombre} imagenUrl={imagenUrl} variante="icono" />
          </div>
        </div>
      </div>
    </article>
  );
}
