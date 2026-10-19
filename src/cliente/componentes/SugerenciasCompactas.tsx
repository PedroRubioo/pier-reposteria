import { useId } from 'react';
import type { RespuestaSugerencias } from '../feed/tipos';
import { pedirApi } from '../api/http';
import { descuentoVigente, obtenerPromocionesActivas } from '../api/promociones';
import type { PromocionActiva } from '../api/tipos';
import { aNumero } from '../api/tipos';
import { useRecurso } from '../api/useRecurso';
import { ElementoAnimado, ListaAnimada } from '../movimiento/ListaAnimada';
import { TITULO_SECCION } from '../movimiento/clases';
import { legible } from '../utilidades/texto';
import { FichaProducto } from './Acompanantes';
import { Esqueleto } from './Esqueleto';

// Productos que se pueden agregar ahí mismo, para los estados vacíos
// (carrito, pedidos, favoritos): GET /api/publicaciones/sugerencias?pagina=1
// (solo activos, de categoría activa y con existencias; el motivo lo da el
// servidor). El precio aplica la promoción vigente, como el carrito. Si no
// hay nada o falla, no se muestra.

interface Props {
  /** Por defecto «Te podría gustar» */
  titulo?: string;
  /** Cuántos mostrar; por defecto 4 */
  limite?: number;
}

async function cargar(signal: AbortSignal): Promise<{ respuesta: RespuestaSugerencias; promos: PromocionActiva[] }> {
  const promos = obtenerPromocionesActivas(signal).catch(() => [] as PromocionActiva[]);
  const respuesta = await pedirApi<RespuestaSugerencias>('/api/publicaciones/sugerencias?pagina=1', { signal });
  return { respuesta, promos: await promos };
}

export function SugerenciasCompactas({ titulo = 'Te podría gustar', limite = 4 }: Props) {
  const idTitulo = useId();
  const { datos, cargando, error } = useRecurso(cargar, []);
  const productos = datos?.respuesta.productos.slice(0, limite) ?? [];

  if (error || (!cargando && productos.length === 0)) return null;

  return (
    <section aria-labelledby={idTitulo}>
      <h2 id={idTitulo} className={`${TITULO_SECCION} mb-4`}>
        {titulo}
      </h2>
      {cargando ? (
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {Array.from({ length: limite }, (_, i) => (
            <li key={i}>
              <Esqueleto className="h-[88px] w-full rounded-2xl" />
            </li>
          ))}
        </ul>
      ) : (
        <ListaAnimada como="ul" className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {productos.map((producto, i) => (
            <ElementoAnimado key={producto.id} indice={i}>
              <FichaProducto
                id={producto.id}
                nombre={legible(producto.nombre)}
                imagenUrl={producto.imagen_url}
                motivo={legible(producto.motivo)}
                precio={aNumero(producto.precio_chico) ?? 0}
                descuento={datos ? descuentoVigente(producto.id, datos.promos) : null}
                desde={producto.precio_grande !== null}
              />
            </ElementoAnimado>
          ))}
        </ListaAnimada>
      )}
    </section>
  );
}
