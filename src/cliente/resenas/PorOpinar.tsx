import { useId } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { FotoProducto } from '../componentes/FotoProducto';
import { ELEVABLE, TARJETA, TITULO_SECCION } from '../movimiento/clases';
import { ElementoAnimado, ListaAnimada } from '../movimiento/ListaAnimada';
import { fechaCorta } from '../utilidades/texto';
import type { PorOpinarItem } from './pendientes';

// «Te falta opinar» (Diseno_Panel_Cliente.md §4.10): hasta 4 productos
// recibidos sin opinión propia (pendientesDeOpinar). Cada tarjeta es un
// enlace al formulario de opinión del detalle del producto (#tu-opinion).

export function PorOpinar({ items }: { items: readonly PorOpinarItem[] }) {
  const idTitulo = useId();

  return (
    <section aria-labelledby={idTitulo}>
      <h2 id={idTitulo} className={TITULO_SECCION}>
        Te falta opinar
      </h2>
      <p className="mt-1 text-[14px] text-gray-600">Productos de tus pedidos recibidos que aún no calificas.</p>
      <ListaAnimada como="ul" className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1">
        {items.map((item, indice) => (
          <ElementoAnimado key={item.productoId} indice={indice}>
            <Link
              to={`/cliente/producto/${item.productoId}#tu-opinion`}
              className={`group flex min-h-[88px] items-center gap-3 p-3 ${TARJETA} ${ELEVABLE}`}
            >
              <FotoProducto
                url={item.imagenUrl}
                nombre={item.nombre}
                tamanos="64px"
                compacta
                zoom
                className="h-16 w-16 shrink-0 rounded-xl"
              />
              <span className="min-w-0 flex-1">
                <span className="line-clamp-2 break-words text-[15px] font-semibold leading-snug text-gray-900">{item.nombre}</span>
                <span className="mt-0.5 block text-[13px] text-gray-500">Pedido del {fechaCorta(item.fechaPedido)}</span>
              </span>
              <span className="inline-flex shrink-0 items-center gap-1 rounded-xl px-2 py-2 text-[14px] font-semibold text-pier-verde-oscuro transition-colors duration-150 group-hover:bg-pier-verde/10">
                Opinar
                <ArrowRight
                  size={16}
                  aria-hidden="true"
                  className="transition-transform duration-150 ease-out motion-safe:group-hover:translate-x-1"
                />
              </span>
            </Link>
          </ElementoAnimado>
        ))}
      </ListaAnimada>
    </section>
  );
}
