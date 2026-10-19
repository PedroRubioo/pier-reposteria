import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronRight, Clock } from 'lucide-react';
import { useBloque, useContenidoSitio } from '../../sitio/ContenidoSitioProvider';
import type { EstadoPedido, PedidoCliente } from '../api/tipos';
import { Esqueleto } from '../componentes/Esqueleto';
import { InsigniaEstado } from '../componentes/InsigniaEstado';
import { Dialogo } from '../movimiento/Dialogo';
import { TARJETA } from '../movimiento/clases';
import { CURVA, DURACION, RESORTE } from '../movimiento/tokens';
import { etiquetaPedido, pasosPedido } from '../utilidades/estadosPedido';
import { BOTON_CHICO, BotonesContacto, EsqueletoSucursales, ListaSucursales, PuntoEstado } from './BloqueSucursales';
import { estadoCorto, sucursalesHoy, useAhora } from './tienda';

// Tarjeta de estado del Inicio (§3.2 y §3.3). Con pedido en curso: número,
// estado, barra de pasos y «Ver detalle» (abre ese pedido desplegado en Mis
// pedidos); con más de uno, «+1 en curso». Sin pedido: las sucursales,
// abiertas o cerradas en hora de Huejutla. En teléfono mide siempre 112 px
// (el esqueleto, el pedido o la tienda: nada brinca) y «Horarios y
// sucursales» abre una hoja; en los lados de escritorio lleva «Llamar» y
// «WhatsApp». El contenido cruza con opacidad cuando cambia.

interface Props {
  variante: 'telefono' | 'lado';
  /** Pedidos en curso, el más urgente primero */
  pedidos: readonly PedidoCliente[];
  /** Aún no responde la primera petición */
  cargando: boolean;
  /** La petición falló: no se sabe si hay pedido (se muestra la tienda) */
  sinRespuesta: boolean;
}

const CRUCE = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { duration: DURACION.corta, ease: CURVA.entrada } },
  exit: { opacity: 0, transition: { duration: DURACION.corta, ease: CURVA.salida } },
} as const;

/** Barra de pasos: se llena con scaleX hasta el paso alcanzado; el punto actual late cuando el estado cambia */
function BarraPasos({ pedido }: { pedido: PedidoCliente }) {
  const pasos = pasosPedido(pedido);
  const total = pasos.length;
  let alcanzado = 0;
  pasos.forEach((paso, i) => {
    if (paso.estado !== 'pendiente') alcanzado = i;
  });
  const fallido = pasos.some((paso) => paso.estado === 'fallido');
  const fraccion = total > 1 ? alcanzado / (total - 1) : 1;
  const actual = pasos[alcanzado];

  // Cuántas veces cambió el estado desde que se montó (estado derivado)
  const [ultimo, setUltimo] = useState<EstadoPedido>(pedido.estado);
  const [latidos, setLatidos] = useState(0);
  if (ultimo !== pedido.estado) {
    setUltimo(pedido.estado);
    setLatidos((n) => n + 1);
  }

  return (
    <div>
      <p className="sr-only">
        Paso {alcanzado + 1} de {total}: {actual?.texto}
      </p>
      <div aria-hidden="true" className="relative h-2.5">
        <div className="absolute inset-x-1 top-[3px] h-1 rounded-full bg-gray-200" />
        <motion.div
          className={`absolute inset-x-1 top-[3px] h-1 origin-left rounded-full ${fallido ? 'bg-red-700' : 'bg-emerald-600'}`}
          initial={{ scaleX: 0 }}
          animate={{ scaleX: fraccion }}
          transition={{ duration: DURACION.larga, ease: CURVA.estandar }}
        />
        {pasos.map((paso, i) => {
          const color =
            paso.estado === 'fallido'
              ? 'bg-red-700'
              : paso.estado === 'pendiente'
                ? 'bg-gray-300'
                : 'bg-emerald-600';
          const esActual = i === alcanzado;
          return (
            <motion.span
              key={esActual ? `${paso.clave}-${latidos}` : paso.clave}
              className={`absolute top-0 -ml-[5px] h-2.5 w-2.5 rounded-full ring-2 ring-white ${color}`}
              style={{ left: `calc(0.25rem + (100% - 0.5rem) * ${total > 1 ? i / (total - 1) : 0})` }}
              initial={esActual && latidos > 0 ? { scale: 1.8 } : false}
              animate={{ scale: 1 }}
              transition={RESORTE.rebote}
            />
          );
        })}
      </div>
    </div>
  );
}

function ContenidoPedido({ pedido, extra, variante }: { pedido: PedidoCliente; extra: number; variante: Props['variante'] }) {
  const etiqueta = etiquetaPedido(pedido);
  const verDetalle = (
    <Link
      to={`/cliente/pedidos?pedido=${pedido.id}`}
      className="group inline-flex shrink-0 items-center gap-0.5 rounded-md text-[13px] font-semibold text-pier-verde-oscuro after:absolute after:inset-0 after:rounded-2xl after:content-[''] hover:underline focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-pier-verde/70"
    >
      Ver detalle
      <ChevronRight size={16} aria-hidden="true" className="transition-transform duration-150 ease-out motion-safe:group-hover:translate-x-0.5" />
    </Link>
  );
  const masEnCurso =
    extra > 0 ? (
      <Link
        to="/cliente/pedidos"
        className="relative z-10 shrink-0 rounded-md text-[13px] font-semibold text-pier-verde-oscuro hover:underline"
      >
        +{extra} en curso
      </Link>
    ) : null;

  if (variante === 'telefono') {
    return (
      <div className="flex h-full flex-col justify-between">
        <div className="flex items-baseline justify-between gap-3">
          <p className="min-w-0 truncate text-[15px] font-semibold text-gray-900">Pedido #{pedido.numero}</p>
          {verDetalle}
        </div>
        <div className="flex items-center justify-between gap-3">
          <span className="min-w-0 overflow-hidden">
            <InsigniaEstado tono={etiqueta.tono} texto={etiqueta.texto} />
          </span>
          {masEnCurso}
        </div>
        <BarraPasos pedido={pedido} />
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      <p className="truncate text-[15px] font-semibold text-gray-900">Pedido #{pedido.numero}</p>
      <InsigniaEstado tono={etiqueta.tono} texto={etiqueta.texto} />
      <BarraPasos pedido={pedido} />
      <div className="flex items-center justify-between gap-3 pt-0.5">
        {verDetalle}
        {masEnCurso}
      </div>
    </div>
  );
}

function ContenidoTienda({ variante, sinPedidos }: { variante: Props['variante']; sinPedidos: boolean }) {
  const bloque = useBloque('contacto.horarios');
  const { cargando } = useContenidoSitio();
  const ahora = useAhora();
  const [abierta, setAbierta] = useState(false);
  const sucursales = sucursalesHoy(bloque, ahora);

  if (variante === 'telefono') {
    return (
      <div className="flex h-full flex-col justify-between">
        {cargando ? (
          <div aria-hidden="true" className="space-y-2 pt-1">
            <Esqueleto className="h-3.5 w-11/12" />
            <Esqueleto className="h-3.5 w-4/5" />
          </div>
        ) : (
          <ul className="space-y-1">
            {sucursales.slice(0, 2).map((s, i) => (
              <li key={`${s.nombre}-${i}`} className="flex min-w-0 items-center gap-2 text-[13px] leading-5 text-gray-700">
                <PuntoEstado abierta={s.estado?.abierta ?? false} />
                <span className="min-w-0 truncate">
                  <span className="font-semibold text-gray-900">{s.nombre}</span> · {estadoCorto(s)}
                </span>
              </li>
            ))}
          </ul>
        )}
        <button
          type="button"
          onClick={() => setAbierta(true)}
          aria-haspopup="dialog"
          className={`${BOTON_CHICO} self-start`}
        >
          <Clock size={16} aria-hidden="true" />
          Horarios y sucursales
        </button>
        <Dialogo abierto={abierta} onCerrar={() => setAbierta(false)} titulo="Horarios y sucursales" variante="hoja" pie={<BotonesContacto className="w-full justify-end" />}>
          {cargando ? <EsqueletoSucursales cantidad={Math.max(1, bloque.length)} /> : <ListaSucursales sucursales={sucursales} />}
        </Dialogo>
      </div>
    );
  }

  return (
    <div>
      {sinPedidos && <p className="mb-2.5 text-[13px] text-gray-600">Sin pedidos en curso</p>}
      {cargando ? (
        <EsqueletoSucursales cantidad={Math.max(1, bloque.length)} />
      ) : (
        <ul className="space-y-2.5">
          {sucursales.map((s, i) => (
            <li key={`${s.nombre}-${i}`}>
              <p className="text-[15px] font-semibold leading-5 text-gray-900">{s.nombre}</p>
              <p className="mt-0.5 flex items-center gap-1.5 text-[13px] leading-5 text-gray-700">
                {s.estado && <PuntoEstado abierta={s.estado.abierta} />}
                {s.estado ? s.estado.texto : s.horario}
              </p>
            </li>
          ))}
        </ul>
      )}
      {!cargando && <BotonesContacto className="mt-3.5" />}
    </div>
  );
}

function EsqueletoTarjeta({ variante }: { variante: Props['variante'] }) {
  return (
    <div aria-hidden="true" className={variante === 'telefono' ? 'flex h-full flex-col justify-between' : 'space-y-3'}>
      <Esqueleto className="h-4 w-3/5" />
      <Esqueleto className="h-3.5 w-2/5" />
      <Esqueleto className="h-2.5 w-full" />
      {variante === 'lado' && <Esqueleto className="h-9 w-2/3 !rounded-xl" />}
    </div>
  );
}

export function TarjetaEstado({ variante, pedidos, cargando, sinRespuesta }: Props) {
  const pedido = pedidos[0] ?? null;
  const clave = cargando ? 'cargando' : pedido ? `pedido-${pedido.id}` : 'tienda';
  return (
    <div
      className={`relative ${TARJETA} ${variante === 'telefono' ? 'h-[112px]' : 'min-h-[148px]'}`}
      aria-busy={cargando || undefined}
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={clave} {...CRUCE} className={`${variante === 'telefono' ? 'h-full px-4 py-3.5' : 'p-4'}`}>
          {cargando ? (
            <>
              <span className="sr-only">Cargando tus pedidos…</span>
              <EsqueletoTarjeta variante={variante} />
            </>
          ) : pedido ? (
            <ContenidoPedido pedido={pedido} extra={pedidos.length - 1} variante={variante} />
          ) : (
            <ContenidoTienda variante={variante} sinPedidos={!sinRespuesta} />
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
