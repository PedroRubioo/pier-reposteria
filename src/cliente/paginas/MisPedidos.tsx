import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { mensajeError } from '../api/http';
import type { PedidoCliente } from '../api/tipos';
import { useAvisos } from '../componentes/Avisos';
import { EncabezadoPagina } from '../componentes/EncabezadoPagina';
import { Esqueleto } from '../componentes/Esqueleto';
import { EstadoError } from '../componentes/EstadoError';
import { EstadoVacio } from '../componentes/EstadoVacio';
import { Segmentado } from '../componentes/Segmentado';
import { SugerenciasCompactas } from '../componentes/SugerenciasCompactas';
import { CONTENEDOR } from '../layout/contenedor';
import { BotonMovimiento } from '../movimiento/BotonMovimiento';
import { ElementoAnimado, ListaAnimada } from '../movimiento/ListaAnimada';
import { estaEnCurso } from '../utilidades/estadosPedido';
import { fechaCorta } from '../utilidades/texto';
import { DialogoCancelarPedido } from '../pedidos/DialogoCancelarPedido';
import { GRUPOS, enGrupo, esGrupo, grupoDe, leerIdEnlace } from '../pedidos/grupos';
import type { GrupoPedidos } from '../pedidos/grupos';
import { TarjetaPedidoCliente } from '../pedidos/TarjetaPedidoCliente';
import { usePedidosCliente } from '../pedidos/usePedidosCliente';

// Mis pedidos (Diseno_Panel_Cliente.md §4.6). La lista completa llega una
// vez; cada 15 s solo se piden los pedidos en curso (usePedidosCliente).
// Filtros por grupo con contador de toda la lista; se pintan 20 tarjetas
// por filtro y «Ver más» agrega 20. ?pedido={id} elige su filtro, lo pinta
// aunque esté más allá de los 20, lo abre, lo lleva a la vista y lo resalta.

/** Tarjetas por tanda */
const LOTE = 20;
/** Con más tarjetas pintadas, las que quedan no se reacomodan con layout (§2.6) */
const MAX_LAYOUT = 30;
const RESALTADO_MS = 1500;

const filtroInicial = (pedidos: PedidoCliente[]): GrupoPedidos =>
  pedidos.some((pedido) => estaEnCurso(pedido.estado)) ? 'en_curso' : 'todos';

export default function MisPedidos() {
  const { avisar } = useAvisos();
  const { datos: pedidos, error, cargando, recargar, cancelar } = usePedidosCliente();
  const [parametros] = useSearchParams();
  const enlace = leerIdEnlace(parametros.get('pedido'));

  const [filtro, setFiltro] = useState<GrupoPedidos | null>(null);
  const [cantidad, setCantidad] = useState(LOTE);
  /** Primer índice de la última tanda: «Ver más» escalona desde su primer elemento */
  const [inicioLote, setInicioLote] = useState(0);
  const [abiertos, setAbiertos] = useState<ReadonlySet<number>>(() => new Set());
  const [resaltado, setResaltado] = useState<number | null>(null);
  const [enlaceAtendido, setEnlaceAtendido] = useState<number | null>(null);
  const [dialogo, setDialogo] = useState<{ pedido: PedidoCliente | null; abierto: boolean }>({ pedido: null, abierto: false });
  const [cancelando, setCancelando] = useState(false);
  /** Pedidos que un refresco sacó del filtro activo: siguen a la vista hasta cambiar de filtro */
  const [retenidos, setRetenidos] = useState<ReadonlySet<number>>(() => new Set());
  const [pedidosVistos, setPedidosVistos] = useState(pedidos);
  const filtrosRef = useRef<HTMLDivElement>(null);

  const soltarRetenidos = () => setRetenidos((previos) => (previos.size === 0 ? previos : new Set()));

  // Si un refresco cambia de grupo a un pedido que se veía (se entregó o se
  // canceló con «En curso» elegido), la tarjeta no desaparece: se queda con su
  // estado nuevo («Entregado» y «Solicitar reembolso»). Estado derivado, en el render.
  if (pedidos !== pedidosVistos) {
    setPedidosVistos(pedidos);
    if (pedidos && pedidosVistos && filtro !== null && filtro !== 'todos') {
      const seVeian = new Set(pedidosVistos.filter((p) => enGrupo(p, filtro)).map((p) => p.id));
      const salieron = pedidos.filter((p) => seVeian.has(p.id) && !enGrupo(p, filtro)).map((p) => p.id);
      if (salieron.length > 0) setRetenidos((previos) => new Set([...previos, ...salieron]));
    }
  }

  // En cuanto llega la lista: el enlace profundo o el filtro inicial
  // («En curso» si hay alguno; si no, «Todos»). Estado derivado, en el render.
  if (pedidos) {
    const objetivo = enlace !== null && enlace !== enlaceAtendido ? pedidos.find((p) => p.id === enlace) : undefined;
    if (enlace !== null && enlace !== enlaceAtendido) setEnlaceAtendido(enlace);
    if (objetivo) {
      const grupo = grupoDe(objetivo);
      const posicion = pedidos.filter((p) => enGrupo(p, grupo)).findIndex((p) => p.id === objetivo.id);
      setFiltro(grupo);
      soltarRetenidos();
      setCantidad(Math.max(LOTE, Math.ceil((posicion + 1) / LOTE) * LOTE));
      setInicioLote(0);
      setAbiertos((previos) => new Set(previos).add(objetivo.id));
      setResaltado(objetivo.id);
    } else if (filtro === null) {
      setFiltro(filtroInicial(pedidos));
    }
  }

  // En teléfono los cuatro filtros no caben: el activo se desplaza a la vista.
  // Solo se mueve el carril (scrollLeft): scrollIntoView también movería el
  // punto de partida del Tab en Chrome y el primer Tab se saltaría el encabezado.
  const hayLista = Boolean(pedidos && pedidos.length > 0);
  useEffect(() => {
    if (!hayLista) return;
    const boton = filtrosRef.current?.querySelector<HTMLElement>('[aria-pressed="true"]');
    const carril = boton?.parentElement;
    if (!boton || !carril) return;
    const b = boton.getBoundingClientRect();
    const c = carril.getBoundingClientRect();
    if (b.left < c.left) carril.scrollLeft -= c.left - b.left;
    else if (b.right > c.right) carril.scrollLeft += b.right - c.right;
  }, [filtro, hayLista]);

  // El pedido del enlace se lleva a la vista y el anillo se quita después
  useEffect(() => {
    if (resaltado === null) return;
    document.getElementById(`pedido-${resaltado}`)?.scrollIntoView({ block: 'center' });
    const temporizador = window.setTimeout(() => setResaltado(null), RESALTADO_MS);
    return () => window.clearTimeout(temporizador);
  }, [resaltado]);

  const alternar = useCallback((id: number) => {
    setAbiertos((previos) => {
      const siguientes = new Set(previos);
      if (siguientes.has(id)) siguientes.delete(id);
      else siguientes.add(id);
      return siguientes;
    });
  }, []);

  const pedirCancelacion = useCallback((pedido: PedidoCliente) => setDialogo({ pedido, abierto: true }), []);

  const confirmarCancelacion = async () => {
    const pedido = dialogo.pedido;
    if (!pedido || cancelando) return;
    setCancelando(true);
    try {
      const respuesta = await cancelar(pedido);
      avisar(respuesta.message || 'Pedido cancelado', 'exito');
    } catch (e) {
      // Puede que un repartidor lo haya tomado justo antes: se vuelve a pedir la lista
      avisar(mensajeError(e), 'error');
      recargar();
    } finally {
      setCancelando(false);
      setDialogo((actual) => ({ ...actual, abierto: false }));
    }
  };

  const cambiarFiltro = (valor: string) => {
    if (!esGrupo(valor)) return;
    setFiltro(valor);
    soltarRetenidos();
    setCantidad(LOTE);
    setInicioLote(0);
  };

  const verMas = () => {
    setInicioLote(cantidad);
    setCantidad((actual) => actual + LOTE);
  };

  const grupo = filtro ?? 'todos';
  const lista = pedidos ?? [];
  const filtrados = lista.filter((pedido) => enGrupo(pedido, grupo) || retenidos.has(pedido.id));
  const pintados = filtrados.slice(0, cantidad);
  const contar = (valor: GrupoPedidos) => lista.filter((pedido) => enGrupo(pedido, valor)).length;
  const enCurso = contar('en_curso');

  // Sin pedidos no hay línea de datos: el estado vacío ya lo dice
  const detalle = !pedidos ? (
    cargando ? <Esqueleto className="h-5 w-56 max-w-full rounded-md" /> : undefined
  ) : pedidos.length === 0 ? undefined : (
    `${enCurso > 0 ? `${enCurso} en curso` : 'Ninguno en curso'} · el último, el ${fechaCorta(pedidos[0].created_at)}`
  );

  return (
    <div className={`${CONTENEDOR} py-6 sm:py-8`}>
      <div className="mx-auto max-w-4xl">
        <EncabezadoPagina titulo="Mis pedidos" detalle={detalle} />

        {!pedidos ? (
          cargando ? (
            <EsqueletoPedidos />
          ) : (
            <EstadoError
              titulo="No pudimos cargar tus pedidos"
              mensaje={error ?? 'Revisa tu conexión y vuelve a intentarlo.'}
              onReintentar={recargar}
            />
          )
        ) : pedidos.length === 0 ? (
          <EstadoVacio
            titulo="Aún no tienes pedidos."
            texto="Cuando pagues uno, aquí verás cómo va: preparación, recogida o entrega."
            accion={{ texto: 'Ver productos', a: '/cliente/productos' }}
          >
            <SugerenciasCompactas />
          </EstadoVacio>
        ) : (
          <>
            <div ref={filtrosRef} className="mb-5">
              <Segmentado
                etiqueta="Filtrar pedidos"
                valor={grupo}
                onCambio={cambiarFiltro}
                opciones={GRUPOS.map((g) => ({ valor: g.valor, texto: g.texto, contador: contar(g.valor) }))}
              />
            </div>

            {filtrados.length === 0 ? (
              <EstadoVacio
                titulo={GRUPOS.find((g) => g.valor === grupo)?.vacio ?? 'No hay pedidos aquí'}
                accion={grupo === 'todos' ? undefined : { texto: 'Ver todos', alPulsar: () => cambiarFiltro('todos') }}
              />
            ) : (
              <ListaAnimada como="ul" className="space-y-3">
                {pintados.map((pedido, i) => (
                  <ElementoAnimado
                    key={pedido.id}
                    id={`pedido-${pedido.id}`}
                    indice={i >= inicioLote ? i - inicioLote : i}
                    layout={pintados.length <= MAX_LAYOUT}
                    className="scroll-mt-28"
                  >
                    <TarjetaPedidoCliente
                      pedido={pedido}
                      abierto={abiertos.has(pedido.id)}
                      resaltado={resaltado === pedido.id}
                      onAlternar={alternar}
                      onCancelar={pedirCancelacion}
                    />
                  </ElementoAnimado>
                ))}
              </ListaAnimada>
            )}

            {filtrados.length > pintados.length && (
              <div className="mt-6 flex flex-col items-center gap-2">
                <p className="text-[13px] tabular-nums text-gray-500">
                  {pintados.length} de {filtrados.length} pedidos
                </p>
                <BotonMovimiento variante="secundario" onClick={verMas}>
                  Ver más
                </BotonMovimiento>
              </div>
            )}
          </>
        )}
      </div>

      <DialogoCancelarPedido
        pedido={dialogo.pedido}
        abierto={dialogo.abierto}
        cancelando={cancelando}
        onCerrar={() => setDialogo((actual) => ({ ...actual, abierto: false }))}
        onConfirmar={() => void confirmarCancelacion()}
      />
    </div>
  );
}

/** Silueta de la página mientras llega la lista: filtros y cuatro tarjetas del mismo alto */
function EsqueletoPedidos() {
  return (
    <div aria-busy="true">
      <span className="sr-only">Cargando tus pedidos…</span>
      <Esqueleto className="mb-5 h-11 w-full max-w-md rounded-xl" />
      <div className="space-y-3">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="flex gap-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5 sm:gap-4 sm:p-5">
            <Esqueleto className="h-11 w-20 shrink-0 rounded-xl sm:h-14 sm:w-24" />
            <div className="min-w-0 flex-1 space-y-2">
              <Esqueleto className="h-4 w-2/3 rounded-md" />
              <Esqueleto className="h-3.5 w-1/2 rounded-md" />
              <Esqueleto className="h-3.5 w-1/3 rounded-md" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
