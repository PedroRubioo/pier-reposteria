import { useMemo, useState } from 'react';
import { pedirApi } from '../api/http';
import type { EstadoResena, PedidoCliente } from '../api/tipos';
import { useRecurso } from '../api/useRecurso';
import { AvisoParcial } from '../catalogo/AvisoParcial';
import { EncabezadoPagina } from '../componentes/EncabezadoPagina';
import { Esqueleto } from '../componentes/Esqueleto';
import { EstadoError } from '../componentes/EstadoError';
import { EstadoVacio } from '../componentes/EstadoVacio';
import { Segmentado } from '../componentes/Segmentado';
import { CONTENEDOR } from '../layout/contenedor';
import { Aparecer } from '../movimiento/Aparecer';
import { TARJETA } from '../movimiento/clases';
import { ElementoAnimado, ListaAnimada } from '../movimiento/ListaAnimada';
import { pendientesDeOpinar } from '../resenas/pendientes';
import { PorOpinar } from '../resenas/PorOpinar';
import { TarjetaResena } from '../resenas/TarjetaResena';
import type { MiResena } from '../resenas/TarjetaResena';

// Mis opiniones (Diseno_Panel_Cliente.md §4.10): «Te falta opinar» con los
// productos recibidos sin calificar, el filtro por estado y cada opinión con
// su estado, la respuesta de Pier y «Editar». Los pedidos se piden una vez
// (sin refresco) junto con las opiniones: así «Te falta opinar» no empuja la
// lista cuando llega (en teléfono va arriba; desde 1024 px, a la derecha).

type Filtro = 'todas' | EstadoResena;

const FILTROS: readonly Filtro[] = ['todas', 'aprobada', 'pendiente', 'rechazada'];
const esFiltro = (valor: string): valor is Filtro => (FILTROS as readonly string[]).includes(valor);

const SIN_RESULTADOS: Record<Filtro, string> = {
  todas: 'Aún no escribes opiniones.',
  aprobada: 'Aún no tienes opiniones publicadas.',
  pendiente: 'No tienes opiniones en revisión.',
  rechazada: 'Todas tus opiniones se publicaron.',
};

interface DatosOpiniones {
  resenas: MiResena[];
  /** null si no se pudieron cargar: la página sigue sin «Te falta opinar» */
  pedidos: PedidoCliente[] | null;
}

async function cargarOpiniones(signal: AbortSignal): Promise<DatosOpiniones> {
  const pedidos = pedirApi<{ success: true; pedidos: PedidoCliente[] }>('/api/pedidos/mis-pedidos', { signal })
    .then((respuesta) => respuesta.pedidos)
    .catch(() => null);
  const { resenas } = await pedirApi<{ success: true; resenas: MiResena[] }>('/api/resenas/mis-resenas', { signal });
  return { resenas, pedidos: await pedidos };
}

const formatoPromedio = new Intl.NumberFormat('es-MX', { maximumFractionDigits: 1 });

function EsqueletoOpiniones() {
  return (
    <div aria-busy="true" className="max-w-4xl">
      <p className="sr-only">Cargando tus opiniones</p>
      <Esqueleto className="mb-4 h-11 w-full max-w-md rounded-xl" />
      <ul className="grid gap-3 sm:gap-4">
        {[0, 1, 2].map((i) => (
          <li key={i} className={`${TARJETA} p-4 sm:p-5`}>
            <div className="flex gap-3 sm:gap-4">
              <Esqueleto className="h-16 w-16 shrink-0 rounded-xl" />
              <div className="flex-1 space-y-2 pt-1">
                <Esqueleto className="h-4 w-1/2 rounded" />
                <Esqueleto className="h-3 w-1/3 rounded" />
              </div>
            </div>
            <Esqueleto className="mt-4 h-3 w-full rounded" />
            <Esqueleto className="mt-2 h-3 w-4/5 rounded" />
          </li>
        ))}
      </ul>
    </div>
  );
}

const Resenas = () => {
  const { datos, error, cargando, recargar } = useRecurso(cargarOpiniones, []);
  const [filtro, setFiltro] = useState<Filtro>('todas');

  const resenas = useMemo(() => datos?.resenas ?? [], [datos]);
  const porOpinar = useMemo(() => {
    if (!datos?.pedidos) return [];
    return pendientesDeOpinar(datos.pedidos, new Set(datos.resenas.map((resena) => resena.producto_id)));
  }, [datos]);

  const cuenta = { aprobada: 0, pendiente: 0, rechazada: 0 };
  for (const resena of resenas) if (resena.estado in cuenta) cuenta[resena.estado] += 1;
  const visibles = filtro === 'todas' ? resenas : resenas.filter((resena) => resena.estado === filtro);
  const promedio = resenas.length > 0 ? resenas.reduce((suma, resena) => suma + resena.rating, 0) / resenas.length : 0;

  let detalle;
  if (datos === null) {
    detalle = cargando ? <Esqueleto className="h-[22px] w-52 rounded" /> : undefined;
  } else if (resenas.length > 0) {
    detalle = `${resenas.length} ${resenas.length === 1 ? 'opinión' : 'opiniones'} · promedio ${formatoPromedio.format(promedio)}`;
  }

  let contenido;
  if (datos === null && cargando) {
    contenido = <EsqueletoOpiniones />;
  } else if (datos === null) {
    contenido = (
      <EstadoError
        titulo="No pudimos cargar tus opiniones"
        mensaje={error ?? 'Revisa tu conexión y vuelve a intentarlo.'}
        onReintentar={recargar}
      />
    );
  } else {
    // Sin la lista de pedidos no se sabe qué falta calificar: se dice y se
    // ofrece «Reintentar», sin afirmar que aún no hay pedidos
    const sinPedidos = datos.pedidos === null;
    const lista =
      resenas.length === 0 ? (
        <EstadoVacio
          titulo="Aún no escribes opiniones."
          texto={
            porOpinar.length > 0
              ? 'Califica los productos que ya recibiste: tu opinión aparece en el producto.'
              : sinPedidos
                ? 'Aquí verás las opiniones que escribas de los productos que recibas.'
                : 'Cuando recibas un pedido, aquí verás qué productos puedes calificar.'
          }
          accion={porOpinar.length > 0 ? undefined : { texto: 'Ver productos', a: '/cliente/productos' }}
        />
      ) : (
        <>
          <div className="mb-4">
            <Segmentado
              etiqueta="Filtrar opiniones"
              valor={filtro}
              onCambio={(valor) => {
                if (esFiltro(valor)) setFiltro(valor);
              }}
              opciones={[
                { valor: 'todas', texto: 'Todas', contador: resenas.length },
                { valor: 'aprobada', texto: 'Publicadas', contador: cuenta.aprobada },
                { valor: 'pendiente', texto: 'En revisión', contador: cuenta.pendiente },
                { valor: 'rechazada', texto: 'No publicadas', contador: cuenta.rechazada },
              ]}
            />
          </div>
          {visibles.length === 0 ? (
            <Aparecer alMontar>
              <p className={`${TARJETA} px-5 py-8 text-center text-[15px] text-gray-600`}>{SIN_RESULTADOS[filtro]}</p>
            </Aparecer>
          ) : (
            <ListaAnimada como="ul" className="grid gap-3 sm:gap-4">
              {visibles.map((resena, indice) => (
                <ElementoAnimado key={resena.id} indice={indice} layout={visibles.length <= 30}>
                  <TarjetaResena resena={resena} />
                </ElementoAnimado>
              ))}
            </ListaAnimada>
          )}
        </>
      );

    contenido =
      porOpinar.length > 0 ? (
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start xl:grid-cols-[minmax(0,1fr)_360px]">
          <aside className="lg:sticky lg:top-24 lg:col-start-2 lg:row-start-1">
            <PorOpinar items={porOpinar} />
          </aside>
          <div className="min-w-0 lg:col-start-1 lg:row-start-1">{lista}</div>
        </div>
      ) : (
        <div className="max-w-4xl">
          {sinPedidos && (
            <AvisoParcial
              className="mb-4"
              texto="No pudimos revisar tus pedidos para «Te falta opinar»."
              onReintentar={recargar}
            />
          )}
          {lista}
        </div>
      );
  }

  return (
    <div className={`${CONTENEDOR} py-6 sm:py-8`}>
      <div className="mx-auto max-w-6xl">
        <EncabezadoPagina titulo="Mis opiniones" detalle={detalle} />
        {contenido}
      </div>
    </div>
  );
};

export default Resenas;
