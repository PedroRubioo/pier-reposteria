import { useId } from 'react';
import { Link } from 'react-router-dom';
import { descuentoVigente } from '../api/promociones';
import { aNumero } from '../api/tipos';
import type { PromocionActiva } from '../api/tipos';
import { FotoProducto } from '../componentes/FotoProducto';
import { Precio } from '../componentes/Precio';
import { Aparecer } from '../movimiento/Aparecer';
import { ELEVABLE, TARJETA, TITULO_SECCION } from '../movimiento/clases';
import { retrasoEscalon } from '../movimiento/tokens';
import { legible } from '../utilidades/texto';
import type { RelacionadoApi } from './api';

// Relacionados del detalle (§4.3): los que manda la API (misma categoría,
// activos), con su foto o la tarjeta tipográfica y el precio que cobra el
// carrito («Desde» solo si hay tamaño grande). Toda la tarjeta lleva al
// producto (enlace estirado). Entran con Aparecer, escalonados.

interface Props {
  productos: readonly RelacionadoApi[];
  promos: readonly PromocionActiva[];
  /** Categoría ya legible: «Más de Pasteles» */
  categoria: string;
}

const TAMANOS = '(min-width: 1800px) 380px, (min-width: 640px) 25vw, 50vw';

export function Relacionados({ productos, promos, categoria }: Props) {
  const idTitulo = useId();
  if (productos.length === 0) return null;

  return (
    <section aria-labelledby={idTitulo}>
      <Aparecer>
        <h2 id={idTitulo} className={`${TITULO_SECCION} mb-4`}>
          {categoria ? `Más de ${categoria}` : 'Más productos'}
        </h2>
      </Aparecer>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        {productos.map((producto, i) => {
          const nombre = legible(producto.nombre);
          return (
            <Aparecer como="li" key={producto.id} retraso={retrasoEscalon(i)}>
              <article className={`group relative flex h-full flex-col overflow-hidden ${TARJETA} ${ELEVABLE}`}>
                <FotoProducto url={producto.imagen_url} nombre={nombre} tamanos={TAMANOS} zoom className="aspect-square w-full" />
                <div className="flex flex-1 flex-col gap-1.5 p-3 sm:p-4">
                  <h3 className="line-clamp-2 text-[15px] font-semibold leading-snug text-gray-900">
                    <Link
                      to={`/cliente/producto/${producto.id}`}
                      className="rounded-sm after:absolute after:inset-0 after:rounded-2xl after:content-[''] hover:text-pier-verde-oscuro focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-pier-verde/70"
                    >
                      {nombre}
                    </Link>
                  </h3>
                  <div className="mt-auto">
                    <Precio
                      precio={aNumero(producto.precio_chico) ?? 0}
                      descuento={descuentoVigente(producto.id, promos)}
                      desde={aNumero(producto.precio_grande) !== null}
                    />
                  </div>
                </div>
              </article>
            </Aparecer>
          );
        })}
      </ul>
    </section>
  );
}
