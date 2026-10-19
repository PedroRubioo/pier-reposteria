import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { pedirApi } from '../api/http';
import type { PedidoCliente } from '../api/tipos';
import { useRecurso } from '../api/useRecurso';
import { EncabezadoPagina } from '../componentes/EncabezadoPagina';
import { Esqueleto } from '../componentes/Esqueleto';
import { EstadoError } from '../componentes/EstadoError';
import { EstadoVacio } from '../componentes/EstadoVacio';
import { CONTENEDOR } from '../layout/contenedor';
import { BotonMovimiento } from '../movimiento/BotonMovimiento';
import { TARJETA } from '../movimiento/clases';
import { ElementoAnimado, ListaAnimada } from '../movimiento/ListaAnimada';
import { NumeroAnimado } from '../movimiento/NumeroAnimado';
import { FormularioQueja } from '../quejas/FormularioQueja';
import { TarjetaQueja } from '../quejas/TarjetaQueja';
import type { Queja } from '../quejas/TarjetaQueja';

// Quejas y sugerencias (Diseno_Panel_Cliente.md §4.11): cada queja con su
// ticket, su estado y, al desplegarla, la respuesta de Pier. El formulario
// va en una hoja; /cliente/quejas?pedido={id} la abre con ese pedido elegido
// (lo usa Mis pedidos). Los pedidos del selector se piden una sola vez y
// solo al abrir el formulario: con unos 1,200 pedidos la lista pesa unos
// 770 kB y la mayoría de las visitas no escribe una queja (§0).

const cargarQuejas = async (signal: AbortSignal): Promise<Queja[]> =>
  (await pedirApi<{ success: true; quejas: Queja[] }>('/api/quejas/mis-quejas', { signal })).quejas;

const cargarPedidos = async (signal: AbortSignal): Promise<PedidoCliente[]> =>
  (await pedirApi<{ success: true; pedidos: PedidoCliente[] }>('/api/pedidos/mis-pedidos', { signal })).pedidos;

const SIN_PEDIDOS: Promise<null> = Promise.resolve(null);

interface EstadoFormulario {
  abierto: boolean;
  /** Cambia en cada apertura: el formulario empieza en blanco */
  apertura: number;
  pedidoInicial: number | null;
}

function EsqueletoQuejas() {
  return (
    <div aria-busy="true">
      <p className="sr-only">Cargando tus quejas</p>
      <ul className="grid gap-3 sm:gap-4">
        {[0, 1, 2].map((i) => (
          <li key={i} className={`${TARJETA} space-y-2.5 p-4 sm:p-5`}>
            <div className="flex justify-between">
              <Esqueleto className="h-3.5 w-36 rounded" />
              <Esqueleto className="h-3.5 w-20 rounded" />
            </div>
            <Esqueleto className="h-5 w-3/5 rounded" />
            <Esqueleto className="h-3 w-2/5 rounded" />
          </li>
        ))}
      </ul>
    </div>
  );
}

const Quejas = () => {
  const [parametros, setParametros] = useSearchParams();
  const quejas = useRecurso(cargarQuejas, []);
  const [conPedidos, setConPedidos] = useState(false);
  const pedidos = useRecurso<PedidoCliente[] | null>(
    (signal) => (conPedidos ? cargarPedidos(signal) : SIN_PEDIDOS),
    [conPedidos],
  );
  const [formulario, setFormulario] = useState<EstadoFormulario>({ abierto: false, apertura: 0, pedidoInicial: null });
  const [resaltada, setResaltada] = useState<number | null>(null);

  const abrir = (pedidoInicial: number | null) => {
    setConPedidos(true);
    // Si la vez anterior no cargaron, se vuelven a pedir
    if (pedidos.error !== null) pedidos.recargar();
    setFormulario((previo) => ({ abierto: true, apertura: previo.apertura + 1, pedidoInicial }));
  };

  // ?pedido={id} abre el formulario con ese pedido; el parámetro se quita
  // (así cerrar y recargar no lo vuelve a abrir)
  const pedidoParametro = parametros.get('pedido');
  useEffect(() => {
    if (pedidoParametro === null) return;
    const id = Number(pedidoParametro);
    if (Number.isInteger(id) && id > 0) {
      setConPedidos(true);
      setFormulario((previo) => ({ abierto: true, apertura: previo.apertura + 1, pedidoInicial: id }));
    }
    setParametros(
      (actuales) => {
        const siguientes = new URLSearchParams(actuales);
        siguientes.delete('pedido');
        return siguientes;
      },
      { replace: true },
    );
  }, [pedidoParametro, setParametros]);

  const alEnviar = (queja: Queja) => {
    if (quejas.datos === null) {
      quejas.recargar();
      return;
    }
    quejas.actualizar((lista) => [queja, ...lista.filter((otra) => otra.id !== queja.id)]);
    setResaltada(queja.id);
  };

  const lista = quejas.datos ?? [];
  const abiertas = lista.filter((queja) => queja.estado !== 'resuelto').length;
  const resueltas = lista.length - abiertas;

  let detalle;
  if (quejas.datos === null) {
    detalle = quejas.cargando ? <Esqueleto className="h-[22px] w-48 rounded" /> : undefined;
  } else if (lista.length > 0) {
    detalle = (
      <span>
        <NumeroAnimado valor={abiertas} /> {abiertas === 1 ? 'abierta' : 'abiertas'} · <NumeroAnimado valor={resueltas} />{' '}
        {resueltas === 1 ? 'resuelta' : 'resueltas'}
      </span>
    );
  }

  let contenido;
  if (quejas.datos === null && quejas.cargando) {
    contenido = <EsqueletoQuejas />;
  } else if (quejas.datos === null) {
    contenido = (
      <EstadoError
        titulo="No pudimos cargar tus quejas"
        mensaje={quejas.error ?? 'Revisa tu conexión y vuelve a intentarlo.'}
        onReintentar={quejas.recargar}
      />
    );
  } else if (lista.length === 0) {
    contenido = (
      <EstadoVacio
        titulo="Aún no nos escribes."
        texto="Si algo no salió bien o tienes una idea para mejorar, cuéntanos: cada mensaje recibe un número de seguimiento."
        accion={{ texto: 'Escribir una queja o sugerencia', alPulsar: () => abrir(null) }}
      />
    );
  } else {
    contenido = (
      <ListaAnimada como="ul" className="grid gap-3 sm:gap-4">
        {lista.map((queja, indice) => (
          <ElementoAnimado key={queja.id} indice={indice} layout={lista.length <= 30}>
            <TarjetaQueja queja={queja} resaltada={queja.id === resaltada} />
          </ElementoAnimado>
        ))}
      </ListaAnimada>
    );
  }

  return (
    <div className={`${CONTENEDOR} py-6 sm:py-8`}>
      <div className="mx-auto max-w-4xl">
        <EncabezadoPagina
          titulo="Quejas y sugerencias"
          detalle={detalle}
          acciones={
            <BotonMovimiento onClick={() => abrir(null)}>
              Escribir una queja o sugerencia
            </BotonMovimiento>
          }
        />
        {contenido}
      </div>

      <FormularioQueja
        key={formulario.apertura}
        abierto={formulario.abierto}
        onCerrar={() => setFormulario((previo) => ({ ...previo, abierto: false }))}
        pedidos={pedidos.datos}
        cargandoPedidos={pedidos.datos === null && pedidos.error === null}
        pedidoInicial={formulario.pedidoInicial}
        alEnviar={alEnviar}
      />
    </div>
  );
};

export default Quejas;
