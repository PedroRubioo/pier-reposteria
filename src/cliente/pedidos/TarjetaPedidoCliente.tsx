import { useEffect, useId, useRef, useState } from 'react';
import { etiquetaTemperatura } from '../../utils/temperatura';
import type { ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronDown } from 'lucide-react';
import { agregarAlCarrito } from '../api/carrito';
import { mensajeError } from '../api/http';
import type { PedidoCliente } from '../api/tipos';
import { aNumero } from '../api/tipos';
import { useAvisos } from '../componentes/Avisos';
import { FotoProducto } from '../componentes/FotoProducto';
import { InsigniaEstado } from '../componentes/InsigniaEstado';
import { srcDe } from '../feed/imagenes';
import { BotonMovimiento } from '../movimiento/BotonMovimiento';
import { Desplegable } from '../movimiento/Desplegable';
import { Dialogo } from '../movimiento/Dialogo';
import { BOTON_FANTASMA, BOTON_SECUNDARIO, PRESIONABLE, TARJETA } from '../movimiento/clases';
import { RESORTE } from '../movimiento/tokens';
import { volarAlCarrito } from '../movimiento/volarAlCarrito';
import { enlacesContacto } from '../utilidades/contacto';
import { estaEnCurso, etiquetaPedido, pasosPedido } from '../utilidades/estadosPedido';
import { leerNotas } from '../utilidades/notasPedido';
import { dinero, fechaCorta, fechaLarga, hora, legible } from '../utilidades/texto';
import { ESTADO_REEMBOLSO_TEXTO, puedeCancelar, puedePedirReembolso } from './grupos';
import { LineaTiempoPedido } from './LineaTiempoPedido';

// Tarjeta de un pedido en Mis pedidos (Diseno_Panel_Cliente.md §4.6). Lo que
// la distingue va en grande: las fotos de sus productos (hasta 3,
// superpuestas) y la fecha con hora, en hora de Huejutla. Toda la cabecera
// abre el detalle con un <button> estirado (antes era un div onClick):
// avance, productos, recogida o entrega, pago y acciones.

const EXITO_MS = 1600;
/** Fotos superpuestas: la del primer producto encima */
const CAPAS_FOTO = ['z-[3]', 'z-[2]', 'z-[1]'];

interface Props {
  pedido: PedidoCliente;
  abierto: boolean;
  /** Llegó por un enlace (?pedido=): anillo dorado que se desvanece */
  resaltado: boolean;
  onAlternar: (id: number) => void;
  onCancelar: (pedido: PedidoCliente) => void;
}

type Fila = [etiqueta: string, valor: string | null];

/** «a las 10:00 a. m.» · «a la 1:30 p. m.» */
const aLaHora = (fecha: string): string => {
  const texto = hora(fecha);
  return `${texto.startsWith('1:') ? 'a la' : 'a las'} ${texto}`;
};

const fechaConHora = (fecha: string | null): string | null => (fecha ? `${fechaLarga(fecha)}, ${hora(fecha)}` : null);

const textoTamano = (tamano: string | null): string | null => {
  if (!tamano) return null;
  if (tamano === 'chico') return 'Chico';
  if (tamano === 'grande') return 'Grande';
  return legible(tamano) || null;
};

const textoPago = (estado: PedidoCliente['estado_pago']): string | null => {
  switch (estado) {
    case 'pagado':
      return 'Pagado con tarjeta';
    case 'reembolsado':
      return 'Reembolsado';
    case 'pendiente':
      return 'Pago pendiente';
    case 'fallido':
      return 'El pago no se completó';
    default:
      return null;
  }
};

/** Teléfono legible («771 000 0011») o como llegó */
const telefonoLegible = (telefono: string | null | undefined): string | null => {
  const texto = legible(telefono);
  return texto ? (enlacesContacto(texto)?.texto ?? texto) : null;
};

const conValor = (filas: Fila[]): [string, string][] => filas.filter((fila): fila is [string, string] => Boolean(fila[1]));

export function TarjetaPedidoCliente({ pedido, abierto, resaltado, onAlternar, onCancelar }: Props) {
  const idDetalle = useId();
  const navigate = useNavigate();
  const { avisar } = useAvisos();
  const fotosRef = useRef<HTMLDivElement>(null);
  const botonRepetirRef = useRef<HTMLButtonElement>(null);
  const temporizador = useRef<number | null>(null);
  const [repitiendo, setRepitiendo] = useState<'listo' | 'cargando' | 'exito'>('listo');
  const [verFoto, setVerFoto] = useState(false);

  useEffect(
    () => () => {
      if (temporizador.current !== null) window.clearTimeout(temporizador.current);
    },
    [],
  );

  const items = pedido.items ?? [];
  const etiqueta = etiquetaPedido(pedido);
  const domicilio = pedido.tipo_entrega === 'domicilio';
  const terminado = pedido.estado === 'completado' || pedido.estado === 'entregado';
  const notas = leerNotas(pedido.notas);
  const total = aNumero(pedido.total) ?? 0;
  const primero = items[0] ? legible(items[0].nombre) : '';
  const resumen =
    items.length === 0 ? `Pedido #${pedido.numero}` : items.length === 1 ? primero : `${primero} y ${items.length - 1} más`;

  // Para cuándo es (solo mientras sigue en curso)
  const programado = domicilio ? pedido.horario_entrega : pedido.horario_recogida;
  const cuando =
    programado && estaEnCurso(pedido.estado) && pedido.estado !== 'entrega_fallida'
      ? `${domicilio ? 'Para entregar el' : 'Para recoger el'} ${fechaLarga(programado)} ${aLaHora(programado)}`
      : null;

  const direccion = pedido.direccion_entrega;
  const entrega = pedido.entrega;
  const reembolso = pedido.reembolso;
  const costoEnvio = aNumero(pedido.costo_envio) ?? 0;
  const pago = textoPago(pedido.estado_pago);
  const notaCancelacion = pedido.estado === 'cancelado' ? legible(pedido.nota_cancelacion) : '';

  const filasEntrega = conValor(
    domicilio
      ? [
          ['Dirección', direccion ? [legible(direccion.calle_numero), legible(direccion.colonia)].filter(Boolean).join(', ') : null],
          ['Referencias', legible(direccion?.referencias) || null],
          ['Teléfono', telefonoLegible(direccion?.telefono)],
          ['Cuándo', fechaConHora(pedido.horario_entrega)],
          ['Repartidor', legible(entrega?.repartidor) || null],
          ['Recibió', legible(entrega?.recibio_nombre) || null],
        ]
      : [
          ['Dónde', notas.sucursal ?? null],
          ['Quién recoge', notas.recoge ?? null],
          ['Teléfono', telefonoLegible(notas.telefono)],
          ['Cuándo', fechaConHora(pedido.horario_recogida)],
        ],
  );
  const hayPago = Boolean(pago) || domicilio || Boolean(reembolso) || Boolean(notaCancelacion);

  const repetible = items.length > 0 && !estaEnCurso(pedido.estado);

  const volverAPedir = async () => {
    if (repitiendo === 'cargando') return;
    setRepitiendo('cargando');
    let agregados = 0;
    let primerError: string | null = null;
    // Uno por uno: las existencias se cuentan por producto, sumando tamaños
    for (const item of items) {
      if (item.producto_id === null) {
        primerError ??= `«${legible(item.nombre)}» ya no está disponible`;
        continue;
      }
      try {
        await agregarAlCarrito({
          producto_id: item.producto_id,
          cantidad: item.cantidad,
          tamano: item.tamano === 'grande' ? 'grande' : 'chico',
          // La misma temperatura; si no se eligió, la web vuelve a preguntar
          temperatura: item.temperatura === 'caliente' || item.temperatura === 'fria' ? item.temperatura : null,
        });
        agregados += 1;
      } catch (error) {
        primerError ??= mensajeError(error);
      }
    }

    if (agregados === 0) {
      setRepitiendo('listo');
      avisar(primerError ?? 'No pudimos agregar los productos. Inténtalo de nuevo.', 'error');
      return;
    }

    // El vuelo sale de las fotos si se ven; si no, del botón
    const fotos = fotosRef.current?.getBoundingClientRect();
    const fotosVisibles = fotos !== undefined && fotos.bottom > 0 && fotos.top < window.innerHeight;
    volarAlCarrito(fotosVisibles ? fotosRef.current : botonRepetirRef.current, items.find((item) => item.imagen_url)?.imagen_url ?? null);
    setRepitiendo('exito');
    temporizador.current = window.setTimeout(() => setRepitiendo('listo'), EXITO_MS);

    const irAlCarrito = { accion: { texto: 'Ver carrito', alPulsar: () => navigate('/cliente/carrito') } };
    if (agregados === items.length) {
      avisar(items.length === 1 ? 'Agregamos el producto a tu carrito' : `Agregamos los ${items.length} productos a tu carrito`, 'exito', irAlCarrito);
    } else {
      avisar(`Agregamos ${agregados} de ${items.length}; ${primerError ?? 'los demás ya no están disponibles'}`, 'info', irAlCarrito);
    }
  };

  return (
    <div className={`relative ${TARJETA} transition-shadow duration-200 ease-out [@media(hover:hover)]:hover:shadow-md`}>
      <AnimatePresence>
        {resaltado && (
          <motion.span
            key="resaltado"
            aria-hidden="true"
            className="pointer-events-none absolute -inset-1 z-10 rounded-[20px] ring-4 ring-pier-dorado"
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 1, 1, 0] }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.5, times: [0, 0.12, 0.7, 1] }}
          />
        )}
      </AnimatePresence>

      {/* Cabecera: el botón del título se estira sobre toda ella (after:inset-0) */}
      <div className="relative flex items-start gap-3 p-4 sm:gap-4 sm:p-5">
        {/* La primera foto va encima; los clics pasan al botón estirado de la cabecera */}
        <div ref={fotosRef} aria-hidden="true" className="pointer-events-none flex shrink-0 items-center">
          {(items.length > 0 ? items.slice(0, 3) : [null]).map((item, i) => (
            <FotoProducto
              key={i}
              url={item?.imagen_url ?? null}
              nombre={item ? legible(item.nombre) : 'Pier'}
              tamanos="56px"
              compacta
              className={`h-11 w-11 rounded-xl ring-2 ring-white sm:h-14 sm:w-14 ${CAPAS_FOTO[i] ?? ''} ${i > 0 ? '-ml-5 sm:-ml-6' : ''}`}
            />
          ))}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <button
                type="button"
                aria-expanded={abierto}
                aria-controls={idDetalle}
                onClick={() => onAlternar(pedido.id)}
                className="block max-w-full text-left text-[15px] font-semibold text-gray-900 after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-pier-verde"
              >
                <span className="line-clamp-2 break-words">{resumen}</span>
                <span className="sr-only">
                  , pedido #{pedido.numero}, {etiqueta.texto}
                </span>
              </button>
              <p className="mt-0.5 text-[13px] tabular-nums text-gray-500">
                #{pedido.numero} · {fechaCorta(pedido.created_at)}, {hora(pedido.created_at)}
              </p>
            </div>
            <p className="shrink-0 text-[15px] font-semibold tabular-nums text-pier-verde-oscuro">{dinero(total)}</p>
          </div>
          <div className="mt-2 flex items-center justify-between gap-3">
            <InsigniaEstado tono={etiqueta.tono} texto={etiqueta.texto} />
            <motion.span
              aria-hidden="true"
              className="inline-flex text-gray-500"
              initial={false}
              animate={{ rotate: abierto ? 180 : 0 }}
              transition={RESORTE.ui}
            >
              <ChevronDown size={18} />
            </motion.span>
          </div>
          {cuando && <p className="mt-1.5 text-[13px] text-gray-700">{cuando}</p>}
        </div>
      </div>

      <Desplegable abierto={abierto} id={idDetalle} className="border-t border-gray-100 px-4 pb-5 pt-4 sm:px-5">
        <div className="grid gap-6 md:grid-cols-[minmax(0,14rem)_minmax(0,1fr)] md:gap-8">
          <LineaTiempoPedido pasos={pasosPedido(pedido)} etiqueta={`Avance del pedido #${pedido.numero}`} />

          <div className="min-w-0 space-y-5">
            <Bloque titulo="Productos">
              {items.length === 0 ? (
                <p className="text-[14px] text-gray-500">Este pedido no tiene productos registrados.</p>
              ) : (
                <ul className="divide-y divide-gray-100">
                  {items.map((item, i) => {
                    const tamano = [textoTamano(item.tamano), etiquetaTemperatura(item.temperatura)].filter(Boolean).join(' · ');
                    return (
                      <li key={`${item.producto_id ?? 'sin-id'}-${i}`} className="flex items-start justify-between gap-3 py-2 first:pt-0 last:pb-0">
                        <span className="min-w-0">
                          <span className="block text-[15px] text-gray-900">
                            <span className="tabular-nums">{item.cantidad}</span> × {legible(item.nombre)}
                          </span>
                          {tamano && <span className="block text-[13px] text-gray-500">{tamano}</span>}
                        </span>
                        <span className="flex shrink-0 flex-col items-end">
                          <span className="text-[15px] tabular-nums text-gray-800">{dinero(item.subtotal)}</span>
                          {terminado && item.producto_id !== null && (
                            <Link
                              to={`/cliente/producto/${item.producto_id}#tu-opinion`}
                              className={`-mr-2 inline-flex h-9 items-center rounded-lg px-2 text-[13px] font-semibold text-pier-verde-oscuro hover:bg-pier-verde/10 ${PRESIONABLE}`}
                            >
                              Opinar
                              <span className="sr-only"> sobre {legible(item.nombre)}</span>
                            </Link>
                          )}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Bloque>

            {(filasEntrega.length > 0 || entrega?.evidencia_url) && (
              <Bloque titulo={domicilio ? 'Entrega a domicilio' : 'Recogida'}>
                <dl className="space-y-1 text-[14px]">
                  {filasEntrega.map(([nombre, valor]) => (
                    <div key={nombre} className="flex flex-wrap gap-x-1.5">
                      <dt className="text-gray-500">{nombre}:</dt>
                      <dd className="min-w-0 break-words text-gray-800">{valor}</dd>
                    </div>
                  ))}
                </dl>
                {entrega?.evidencia_url && (
                  <button
                    type="button"
                    onClick={() => setVerFoto(true)}
                    className={`-ml-2 mt-1 inline-flex h-9 items-center rounded-lg px-2 text-[14px] font-semibold text-pier-verde-oscuro hover:bg-pier-verde/10 ${PRESIONABLE}`}
                  >
                    Ver foto de la entrega
                  </button>
                )}
              </Bloque>
            )}

            {hayPago && (
              <Bloque titulo="Pago">
                <ul className="space-y-1 text-[14px] text-gray-700">
                  {pago && <li>{pago}</li>}
                  {domicilio && <li>{costoEnvio > 0 ? `Envío de ${dinero(costoEnvio)}` : 'Envío sin costo'}</li>}
                  {reembolso && (
                    <li>
                      Reembolso: {ESTADO_REEMBOLSO_TEXTO[reembolso.estado] ?? legible(reembolso.estado)} ·{' '}
                      <Link to="/cliente/reembolsos" className="font-semibold text-pier-verde-oscuro underline-offset-2 hover:underline">
                        Ver solicitudes
                      </Link>
                    </li>
                  )}
                  {notaCancelacion && <li>{notaCancelacion}</li>}
                </ul>
              </Bloque>
            )}

            {notas.notas && (
              <Bloque titulo="Tus notas">
                <p className="whitespace-pre-line break-words text-[14px] text-gray-700">{notas.notas}</p>
              </Bloque>
            )}

            <div className="flex flex-wrap gap-2 pt-1">
              {repetible && (
                <BotonMovimiento
                  ref={botonRepetirRef}
                  onClick={() => void volverAPedir()}
                  cargando={repitiendo === 'cargando'}
                  exito={repitiendo === 'exito'}
                  textoExito="Agregado"
                >
                  Volver a pedir
                </BotonMovimiento>
              )}
              {puedePedirReembolso(pedido) && (
                <Link to={`/cliente/reembolsos?pedido=${pedido.id}`} className={BOTON_SECUNDARIO}>
                  Solicitar reembolso
                </Link>
              )}
              {puedeCancelar(pedido) && (
                <BotonMovimiento variante="secundario" onClick={() => onCancelar(pedido)}>
                  Cancelar pedido
                </BotonMovimiento>
              )}
              <Link to={`/cliente/quejas?pedido=${pedido.id}`} className={BOTON_FANTASMA}>
                Reportar un problema
              </Link>
            </div>
          </div>
        </div>
      </Desplegable>

      {entrega?.evidencia_url && (
        <Dialogo abierto={verFoto} onCerrar={() => setVerFoto(false)} titulo="Foto de la entrega" tamano="lg">
          <img
            src={srcDe(entrega.evidencia_url)}
            alt={`Foto que tomó el repartidor al entregar el pedido #${pedido.numero}`}
            className="mx-auto max-h-[65vh] w-auto rounded-xl object-contain"
          />
        </Dialogo>
      )}
    </div>
  );
}

function Bloque({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <div>
      <p className="mb-1.5 text-[13px] font-semibold text-gray-600">{titulo}</p>
      {children}
    </div>
  );
}
