import { AnimatePresence, motion } from 'motion/react';
import { Link } from 'react-router-dom';
import { CheckCheck } from 'lucide-react';
import type { Notificacion } from '../api/tipos';
import { haceCuanto } from '../feed/formatos';
import { PRESIONABLE } from '../movimiento/clases';
import { CURVA, DURACION, RESORTE } from '../movimiento/tokens';
import { useAnchoMinimo } from '../movimiento/useAnchoMinimo';
import { iconoNotificacion } from '../utilidades/notificaciones';
import { legible } from '../utilidades/texto';

// Panel de la campana: las 6 notificaciones más recientes, «Marcar todas»
// arriba y «Ver todas» abajo (aunque no haya avisos). Popover bajo la
// campana desde 1024 px; en teléfono y tableta, panel a lo ancho bajo el
// encabezado (su contenedor es el <header> fijo). Los datos y las acciones
// los maneja EncabezadoCliente.

export type EstadoCarga = 'cargando' | 'listo' | 'error';

interface Props {
  id: string;
  abierto: boolean;
  notificaciones: Notificacion[];
  noLeidas: number;
  estado: EstadoCarga;
  /** Tocar una: se marca leída y se va a su destino */
  onElegir: (notificacion: Notificacion) => void;
  onMarcarTodas: () => void;
  onReintentar: () => void;
  onCerrar: () => void;
}

const VISIBLES = 6;

export default function PanelNotificaciones({
  id,
  abierto,
  notificaciones,
  noLeidas,
  estado,
  onElegir,
  onMarcarTodas,
  onReintentar,
  onCerrar,
}: Props) {
  const escritorio = useAnchoMinimo(1024);
  const recientes = notificaciones.slice(0, VISIBLES);

  return (
    <AnimatePresence>
      {abierto && (
        <motion.div
          key="panel"
          id={id}
          role="region"
          aria-label="Notificaciones recientes"
          className="absolute inset-x-0 top-20 z-50 lg:inset-x-auto lg:right-0 lg:top-full lg:mt-2 lg:w-96"
          style={{ transformOrigin: 'top right' }}
          initial={escritorio ? { opacity: 0, scale: 0.96 } : { opacity: 0, y: -8 }}
          animate={{ opacity: 1, scale: 1, y: 0, transition: RESORTE.ui }}
          exit={{ opacity: 0, transition: { duration: DURACION.toque, ease: CURVA.salida } }}
        >
          <div className="flex max-h-[calc(100dvh-5rem)] flex-col overflow-hidden border-t border-gray-100 bg-white shadow-xl lg:max-h-[min(36rem,calc(100dvh-6rem))] lg:rounded-2xl lg:border-0 lg:ring-1 lg:ring-black/5">
            <div className="flex shrink-0 items-center justify-between gap-3 border-b border-gray-100 px-4 py-3">
              <div>
                <p className="text-[15px] font-semibold text-gray-900">Notificaciones</p>
                <p className="text-[13px] text-gray-600">
                  {noLeidas > 0 ? `${noLeidas} sin leer` : estado === 'listo' ? 'Todas leídas' : ' '}
                </p>
              </div>
              {noLeidas > 0 && (
                <button
                  type="button"
                  onClick={onMarcarTodas}
                  className={`-mr-1 inline-flex h-11 items-center gap-1.5 rounded-xl px-2.5 text-[14px] font-semibold text-pier-verde-oscuro hover:bg-pier-verde/10 ${PRESIONABLE}`}
                >
                  <CheckCheck size={16} aria-hidden="true" />
                  Marcar todas
                </button>
              )}
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
              {estado === 'cargando' && notificaciones.length === 0 ? (
                <ul aria-hidden="true" className="divide-y divide-gray-100">
                  {[0, 1, 2].map((i) => (
                    <li key={i} className="flex gap-3 px-4 py-3">
                      <span className="esqueleto mt-0.5 h-4 w-4 shrink-0 rounded" />
                      <span className="flex-1 space-y-2">
                        <span className="esqueleto block h-3.5 w-2/3" />
                        <span className="esqueleto block h-3 w-full" />
                      </span>
                    </li>
                  ))}
                </ul>
              ) : estado === 'error' && notificaciones.length === 0 ? (
                <div className="px-4 py-8 text-center">
                  <p className="text-[14px] text-gray-700">No pudimos cargar tus notificaciones.</p>
                  <button
                    type="button"
                    onClick={onReintentar}
                    className={`mt-3 inline-flex h-11 items-center rounded-xl px-4 text-[14px] font-semibold text-pier-verde-oscuro ring-1 ring-pier-verde/30 hover:bg-pier-verde/5 ${PRESIONABLE}`}
                  >
                    Reintentar
                  </button>
                </div>
              ) : recientes.length === 0 ? (
                <p className="px-4 py-8 text-center text-[14px] text-gray-600">No tienes notificaciones.</p>
              ) : (
                <ul className="divide-y divide-gray-100">
                  {recientes.map((notificacion) => {
                    const Icono = iconoNotificacion(notificacion.tipo);
                    return (
                      <li key={notificacion.id}>
                        <button
                          type="button"
                          onClick={() => onElegir(notificacion)}
                          className={`flex w-full items-start gap-3 px-4 py-3 text-left transition-colors duration-150 hover:bg-pier-arena/70 ${
                            notificacion.leida ? '' : 'bg-pier-verde/5'
                          }`}
                        >
                          <Icono size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-gray-500" />
                          <span className="min-w-0 flex-1">
                            <span
                              className={`block text-[14px] leading-snug ${notificacion.leida ? 'font-medium text-gray-700' : 'font-semibold text-gray-900'}`}
                            >
                              {legible(notificacion.titulo)}
                            </span>
                            <span className="mt-0.5 line-clamp-2 block text-[13px] text-gray-600">{legible(notificacion.mensaje)}</span>
                            <span className="mt-1 block text-[12px] text-gray-500">{haceCuanto(notificacion.created_at)}</span>
                          </span>
                          {!notificacion.leida && (
                            <>
                              <span aria-hidden="true" className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-pier-verde" />
                              <span className="sr-only">Sin leer</span>
                            </>
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            <div className="shrink-0 border-t border-gray-100 p-2">
              <Link
                to="/cliente/notificaciones"
                onClick={onCerrar}
                className={`flex h-11 items-center justify-center rounded-xl text-[14px] font-semibold text-pier-verde-oscuro hover:bg-pier-verde/10 ${PRESIONABLE}`}
              >
                Ver todas
              </Link>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
