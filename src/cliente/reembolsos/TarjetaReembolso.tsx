import { useId, useState } from 'react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronDown } from 'lucide-react';
import { aNumero } from '../api/tipos';
import { InsigniaEstado } from '../componentes/InsigniaEstado';
import { urlConAncho } from '../feed/api';
import { srcDe } from '../feed/imagenes';
import { Desplegable } from '../movimiento/Desplegable';
import { Dialogo } from '../movimiento/Dialogo';
import { PRESIONABLE, TARJETA } from '../movimiento/clases';
import { CURVA, DURACION, RESORTE, retrasoEscalon } from '../movimiento/tokens';
import { LineaTiempoPedido } from '../pedidos/LineaTiempoPedido';
import { dinero, fechaCorta, legible } from '../utilidades/texto';
import type { ReembolsoCliente } from './tipos';
import { etiquetaReembolso, origenAutomatico, pasosReembolso, textoMotivo } from './tipos';

// Tarjeta de una solicitud de reembolso (Diseno_Panel_Cliente.md §4.8). Lo
// distintivo en grande: el monto y el pedido. Toda la cabecera abre el
// detalle con un <button> estirado (antes un div onClick, y el contenido se
// cortaba con max-h-96): pasos, motivo, descripción, fotos, respuesta de la
// sucursal y justificación del rechazo.

interface Props {
  reembolso: ReembolsoCliente;
  abierto: boolean;
  /** Recién enviada: anillo dorado que se desvanece */
  resaltado: boolean;
  onAlternar: (id: number) => void;
}

export function TarjetaReembolso({ reembolso, abierto, resaltado, onAlternar }: Props) {
  const idDetalle = useId();
  const [foto, setFoto] = useState<string | null>(null);
  const [ultimaFoto, setUltimaFoto] = useState<string | null>(null);
  const etiqueta = etiquetaReembolso(reembolso.estado);
  const automatica = origenAutomatico(reembolso);
  const fotos = (reembolso.fotos_evidencia ?? []).filter((url) => typeof url === 'string' && url.length > 0);
  const descripcion = legible(reembolso.descripcion);
  const respuesta = legible(reembolso.respuesta_admin);
  const rechazo = legible(reembolso.justificacion_rechazo);

  const abrirFoto = (url: string) => {
    setFoto(url);
    setUltimaFoto(url);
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

      <div className="relative flex items-start justify-between gap-3 p-4 sm:p-5">
        <div className="min-w-0">
          <button
            type="button"
            aria-expanded={abierto}
            aria-controls={idDetalle}
            onClick={() => onAlternar(reembolso.id)}
            className="block text-left text-2xl font-semibold tabular-nums text-gray-900 after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-pier-verde"
          >
            {dinero(aNumero(reembolso.monto) ?? 0)}
            <span className="sr-only">
              , pedido #{reembolso.pedido_numero}, {etiqueta.texto}
            </span>
          </button>
          <p className="mt-0.5 text-[13px] tabular-nums text-gray-500">
            Pedido #{reembolso.pedido_numero} · {fechaCorta(reembolso.created_at)}
          </p>
          {automatica && <p className="mt-1 text-[13px] text-gray-700">{automatica}</p>}
        </div>
        <div className="flex shrink-0 flex-col items-end gap-2 pt-1">
          <InsigniaEstado tono={etiqueta.tono} texto={etiqueta.texto} />
          <motion.span aria-hidden="true" className="inline-flex text-gray-500" initial={false} animate={{ rotate: abierto ? 180 : 0 }} transition={RESORTE.ui}>
            <ChevronDown size={18} />
          </motion.span>
        </div>
      </div>

      <Desplegable abierto={abierto} id={idDetalle} className="border-t border-gray-100 px-4 pb-5 pt-4 sm:px-5">
        <div className="grid gap-6 md:grid-cols-[minmax(0,13rem)_minmax(0,1fr)] md:gap-8">
          <LineaTiempoPedido pasos={pasosReembolso(reembolso)} etiqueta={`Avance de la solicitud del pedido #${reembolso.pedido_numero}`} />

          <div className="min-w-0 space-y-5">
            {!automatica && (
              <Bloque titulo="Motivo">
                <p className="text-[14px] text-gray-800">{textoMotivo(reembolso.motivo)}</p>
              </Bloque>
            )}
            {!automatica && descripcion && (
              <Bloque titulo="Qué pasó">
                <p className="whitespace-pre-line break-words text-[14px] text-gray-700">{descripcion}</p>
              </Bloque>
            )}
            {fotos.length > 0 && (
              <Bloque titulo="Tus fotos">
                <ul className="flex flex-wrap gap-2">
                  {fotos.map((url, i) => (
                    <motion.li
                      key={url}
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ duration: DURACION.media, ease: CURVA.entrada, delay: retrasoEscalon(i) }}
                    >
                      <button
                        type="button"
                        onClick={() => abrirFoto(url)}
                        className={`block h-16 w-16 overflow-hidden rounded-xl bg-pier-arena ring-1 ring-black/5 ${PRESIONABLE}`}
                      >
                        <img src={urlConAncho(url, 160)} alt={`Ver foto ${i + 1} en grande`} loading="lazy" decoding="async" className="h-full w-full object-cover" />
                      </button>
                    </motion.li>
                  ))}
                </ul>
              </Bloque>
            )}
            {respuesta && (
              <Bloque titulo="Respuesta de la sucursal">
                <p className="whitespace-pre-line break-words text-[14px] text-gray-700">{respuesta}</p>
              </Bloque>
            )}
            {reembolso.estado === 'rechazado' && rechazo && (
              <Bloque titulo="Por qué se rechazó">
                <p className="whitespace-pre-line break-words text-[14px] text-gray-700">{rechazo}</p>
              </Bloque>
            )}
            <Link
              to={`/cliente/pedidos?pedido=${reembolso.pedido_id}`}
              className={`-ml-2 inline-flex h-9 items-center rounded-lg px-2 text-[14px] font-semibold text-pier-verde-oscuro hover:bg-pier-verde/10 ${PRESIONABLE}`}
            >
              Ver el pedido #{reembolso.pedido_numero}
            </Link>
          </div>
        </div>
      </Desplegable>

      <Dialogo abierto={foto !== null} onCerrar={() => setFoto(null)} titulo="Foto de tu solicitud" tamano="lg">
        {ultimaFoto && (
          <img
            src={srcDe(ultimaFoto)}
            alt={`Foto de la solicitud del pedido #${reembolso.pedido_numero}`}
            className="mx-auto max-h-[65vh] w-auto rounded-xl object-contain"
          />
        )}
      </Dialogo>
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
