import { useId } from 'react';
import { Link } from 'react-router-dom';
import { pedirApi } from '../api/http';
import { descuentoVigente, obtenerPromocionesActivas } from '../api/promociones';
import type { PromocionActiva } from '../api/tipos';
import { aNumero } from '../api/tipos';
import { useRecurso } from '../api/useRecurso';
import { Aparecer } from '../movimiento/Aparecer';
import { ELEVABLE, TARJETA, TITULO_SECCION } from '../movimiento/clases';
import { retrasoEscalon } from '../movimiento/tokens';
import { legible } from '../utilidades/texto';
import { BotonAgregar } from './BotonAgregar';
import { Esqueleto } from './Esqueleto';
import { FotoProducto } from './FotoProducto';
import { Precio } from './Precio';

// «Para acompañar» en el detalle de un producto y en el carrito (§2.3).
// Reemplaza en el cliente a components/compartido/Recomendaciones.tsx (que
// se queda para la página pública) y su «% de afinidad» inventado: el motivo
// es real, «Lo llevan junto con {nombre}» si la recomendación sale de las
// compras (afinidad no null) o «De los más pedidos» si es el respaldo.
// En el carrito se consultan los 3 primeros productos. El precio aplica la
// promoción vigente, como el carrito. Si no hay nada o falla, no se muestra.

type Props =
  | {
      variante: 'detalle';
      productoId: number;
      /** Nombre legible del producto del detalle, para «Lo llevan junto con {nombre}» */
      nombre?: string;
    }
  | {
      variante: 'carrito';
      idsCarrito: number[];
      /** Nombre legible de cada producto del carrito (id → nombre), para el motivo */
      nombres?: Readonly<Record<number, string>>;
    };

interface Recomendacion {
  id: number;
  nombre: string;
  categoria: string;
  precio_chico: string;
  precio_grande: string | null;
  imagen_url: string | null;
  stock_online: number;
  afinidad: number | null;
}

interface Sugerencia {
  producto: Recomendacion;
  /** El producto del que sale la recomendación */
  baseId: number;
}

const MAXIMO = 3;

const pedirRecomendaciones = async (productoId: number, signal: AbortSignal): Promise<Recomendacion[]> => {
  const { recomendaciones } = await pedirApi<{ success: true; recomendaciones: Recomendacion[] }>(
    `/api/recomendaciones/${productoId}`,
    { signal },
  );
  return recomendaciones;
};

async function cargarSugerencias(props: Props, signal: AbortSignal): Promise<{ sugerencias: Sugerencia[]; promos: PromocionActiva[] }> {
  const promos = obtenerPromocionesActivas(signal).catch(() => [] as PromocionActiva[]);

  if (props.variante === 'detalle') {
    const lista = await pedirRecomendaciones(props.productoId, signal);
    return {
      sugerencias: lista.filter((r) => r.id !== props.productoId).slice(0, MAXIMO).map((producto) => ({ producto, baseId: props.productoId })),
      promos: await promos,
    };
  }

  const base = props.idsCarrito.slice(0, 3);
  if (base.length === 0) return { sugerencias: [], promos: [] };
  const respuestas = await Promise.all(base.map((id) => pedirRecomendaciones(id, signal).catch(() => null)));
  if (respuestas.every((r) => r === null)) throw new Error('Sin recomendaciones');

  const enCarrito = new Set(props.idsCarrito);
  const mejores = new Map<number, Sugerencia>();
  respuestas.forEach((lista, i) => {
    for (const producto of lista ?? []) {
      if (enCarrito.has(producto.id)) continue;
      const previa = mejores.get(producto.id);
      if (!previa || (producto.afinidad ?? -1) > (previa.producto.afinidad ?? -1)) mejores.set(producto.id, { producto, baseId: base[i] });
    }
  });
  const sugerencias = [...mejores.values()]
    .sort((a, b) => (b.producto.afinidad ?? -1) - (a.producto.afinidad ?? -1))
    .slice(0, MAXIMO);
  return { sugerencias, promos: await promos };
}

export function Acompanantes(props: Props) {
  const idTitulo = useId();
  const clave =
    props.variante === 'detalle' ? `p${props.productoId}` : `c${props.idsCarrito.slice(0, 3).join('-')}:${props.idsCarrito.length}`;
  const { datos, cargando, error } = useRecurso((signal) => cargarSugerencias(props, signal), [clave]);

  if (error || (!cargando && (!datos || datos.sugerencias.length === 0))) return null;

  const motivo = (sugerencia: Sugerencia): string => {
    if (sugerencia.producto.afinidad === null) return 'De los más pedidos';
    const base =
      props.variante === 'detalle' ? props.nombre : props.nombres?.[sugerencia.baseId];
    if (base) return `Lo llevan junto con ${base}`;
    return props.variante === 'detalle' ? 'Lo llevan junto con este producto' : 'Lo llevan junto con lo de tu carrito';
  };

  return (
    <section aria-labelledby={idTitulo}>
      <h2 id={idTitulo} className={`${TITULO_SECCION} mb-4`}>
        Para acompañar
      </h2>
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {cargando || !datos
          ? Array.from({ length: MAXIMO }, (_, i) => (
              <li key={i}>
                <Esqueleto className="h-[88px] w-full rounded-2xl" />
              </li>
            ))
          : datos.sugerencias.map((sugerencia, i) => (
              <Aparecer como="li" key={sugerencia.producto.id} retraso={retrasoEscalon(i)}>
                <FichaProducto
                  id={sugerencia.producto.id}
                  nombre={legible(sugerencia.producto.nombre)}
                  imagenUrl={sugerencia.producto.imagen_url}
                  motivo={motivo(sugerencia)}
                  precio={aNumero(sugerencia.producto.precio_chico) ?? 0}
                  descuento={descuentoVigente(sugerencia.producto.id, datos.promos)}
                  desde={sugerencia.producto.precio_grande !== null}
                />
              </Aparecer>
            ))}
      </ul>
    </section>
  );
}

interface PropsFicha {
  id: number;
  /** Ya legible */
  nombre: string;
  imagenUrl: string | null;
  /** Segunda línea: «Lo llevan junto con …», «Porque te gustó …» */
  motivo?: string;
  precio: number;
  descuento?: number | null;
  desde?: boolean;
}

/** Renglón-tarjeta de 88 px: foto de 64, nombre (enlace estirado), motivo, precio y «Agregar» de 44 px */
export function FichaProducto({ id, nombre, imagenUrl, motivo, precio, descuento = null, desde = false }: PropsFicha) {
  return (
    <div className={`group relative flex min-h-[88px] items-center gap-3 p-3 ${TARJETA} ${ELEVABLE}`}>
      <FotoProducto url={imagenUrl} nombre={nombre} tamanos="64px" compacta zoom className="h-16 w-16 shrink-0 rounded-xl" />
      <div className="min-w-0 flex-1">
        <h3 className="line-clamp-1 break-words text-[15px] font-semibold text-gray-900">
          <Link
            to={`/cliente/producto/${id}`}
            className="after:absolute after:inset-0 after:rounded-2xl after:content-[''] hover:text-pier-verde-oscuro focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-pier-verde/70"
          >
            {nombre}
          </Link>
        </h3>
        {motivo && <p className="line-clamp-1 break-words text-[13px] text-gray-500">{motivo}</p>}
        <Precio precio={precio} descuento={descuento} desde={desde} tamano="sm" />
      </div>
      <div className="relative z-10">
        <BotonAgregar productoId={id} nombre={nombre} imagenUrl={imagenUrl} variante="icono" />
      </div>
    </div>
  );
}
