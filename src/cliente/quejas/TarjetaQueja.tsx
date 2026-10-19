import { useId, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { ChevronDown, MessageSquareText } from 'lucide-react';
import { InsigniaEstado } from '../componentes/InsigniaEstado';
import { TARJETA } from '../movimiento/clases';
import { Desplegable } from '../movimiento/Desplegable';
import { RESORTE } from '../movimiento/tokens';
import type { TonoEstado } from '../utilidades/estadosPedido';
import { fechaCorta, legible } from '../utilidades/texto';

// Una queja o sugerencia del cliente (Diseno_Panel_Cliente.md §4.11): el
// ticket y el asunto en grande, el estado y «Queja · Producto» como texto.
// Al desplegarla: los pasos Enviada → En proceso → Resuelta, la descripción,
// el pedido (por su número, con enlace) y la respuesta de Pier, que se ve
// siempre que exista (el personal ya responde sin cerrar la queja).

export type TipoQueja = 'queja' | 'sugerencia' | 'comentario';
export type CategoriaQueja = 'producto' | 'servicio' | 'plataforma' | 'otro';
export type EstadoQueja = 'pendiente' | 'en_proceso' | 'resuelto';

/** Fila de GET /api/quejas/mis-quejas (q.* + pedido_numero) o de POST /api/quejas */
export interface Queja {
  id: number;
  ticket: string;
  pedido_id: number | null;
  tipo: TipoQueja;
  categoria: CategoriaQueja;
  asunto: string;
  descripcion: string;
  estado: EstadoQueja;
  respuesta: string | null;
  created_at: string;
  updated_at: string;
  /** Solo en mis-quejas */
  pedido_numero?: string | null;
}

const ESTADOS: Record<EstadoQueja, { texto: string; tono: TonoEstado }> = {
  pendiente: { texto: 'Pendiente', tono: 'curso' },
  en_proceso: { texto: 'En proceso', tono: 'curso' },
  resuelto: { texto: 'Resuelta', tono: 'listo' },
};

const TIPOS: Record<TipoQueja, string> = { queja: 'Queja', sugerencia: 'Sugerencia', comentario: 'Comentario' };
const CATEGORIAS: Record<CategoriaQueja, string> = {
  producto: 'Producto',
  servicio: 'Servicio',
  plataforma: 'Plataforma',
  otro: 'Otro',
};

const PASOS = [
  { clave: 'pendiente', texto: 'Enviada' },
  { clave: 'en_proceso', texto: 'En proceso' },
  { clave: 'resuelto', texto: 'Resuelta' },
] as const;

function Pasos({ estado, creada }: { estado: EstadoQueja; creada: string }) {
  const actual = PASOS.findIndex((paso) => paso.clave === estado);
  return (
    <ol className="grid grid-cols-3 gap-2" aria-label="Seguimiento">
      {PASOS.map((paso, indice) => {
        const hecho = indice < actual || estado === 'resuelto';
        const enCurso = indice === actual && estado !== 'resuelto';
        return (
          <li key={paso.clave} className="relative flex flex-col gap-1.5">
            <span className="flex items-center gap-2">
              <motion.span
                aria-hidden="true"
                className={`h-3 w-3 shrink-0 rounded-full ${
                  hecho ? 'bg-emerald-600' : enCurso ? 'bg-amber-500 ring-4 ring-amber-500/20' : 'bg-gray-200'
                }`}
                initial={{ scale: 0.4, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ ...RESORTE.rebote, delay: 0.06 + indice * 0.05 }}
              />
              {indice < PASOS.length - 1 && (
                <span aria-hidden="true" className={`h-0.5 flex-1 rounded-full ${indice < actual || estado === 'resuelto' ? 'bg-emerald-600' : 'bg-gray-200'}`} />
              )}
            </span>
            <span className={`text-[13px] ${hecho || enCurso ? 'font-semibold text-gray-900' : 'text-gray-500'}`}>
              {paso.texto}
              {indice === 0 && <span className="block font-normal text-gray-500">{fechaCorta(creada)}</span>}
              <span className="sr-only">{hecho ? ' (hecho)' : enCurso ? ' (en curso)' : ' (pendiente)'}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

interface Props {
  queja: Queja;
  /** La recién enviada: entra resaltada y el resalte se desvanece */
  resaltada?: boolean;
}

export function TarjetaQueja({ queja, resaltada = false }: Props) {
  const [abierta, setAbierta] = useState(false);
  const idDetalle = useId();
  const estado = ESTADOS[queja.estado] ?? ESTADOS.pendiente;
  const asunto = legible(queja.asunto);
  const descripcion = legible(queja.descripcion);
  const respuesta = legible(queja.respuesta);
  const numeroPedido = legible(queja.pedido_numero);
  const tipo = `${TIPOS[queja.tipo] ?? 'Queja'} · ${CATEGORIAS[queja.categoria] ?? 'Otro'}`;

  return (
    <article className={`relative ${TARJETA}`}>
      {resaltada && (
        <motion.span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-2xl bg-pier-dorado-claro/40 ring-2 ring-pier-dorado"
          initial={{ opacity: 1 }}
          animate={{ opacity: 0 }}
          transition={{ delay: 1.4, duration: 1.2, ease: 'easeOut' }}
        />
      )}
      <button
        type="button"
        onClick={() => setAbierta((valor) => !valor)}
        aria-expanded={abierta}
        aria-controls={idDetalle}
        className="relative flex w-full items-start gap-3 rounded-2xl p-4 text-left transition-colors duration-150 hover:bg-gray-50/80 sm:p-5"
      >
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
            <span className="font-mono text-[13px] text-gray-600">{queja.ticket}</span>
            <InsigniaEstado tono={estado.tono} texto={estado.texto} />
          </span>
          <span className="mt-1.5 block break-words text-[17px] font-semibold leading-snug text-gray-900">{asunto}</span>
          <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-gray-500">
            <span>{tipo}</span>
            <span aria-hidden="true">·</span>
            <time dateTime={queja.created_at}>{fechaCorta(queja.created_at)}</time>
          </span>
          {respuesta && (
            <span className="mt-1.5 flex items-center gap-1 text-[13px] font-medium text-pier-verde-oscuro">
              <MessageSquareText size={14} aria-hidden="true" />
              Pier respondió
            </span>
          )}
        </span>
        <motion.span
          aria-hidden="true"
          className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center text-gray-500"
          initial={false}
          animate={{ rotate: abierta ? 180 : 0 }}
          transition={RESORTE.ui}
        >
          <ChevronDown size={18} />
        </motion.span>
      </button>

      <Desplegable abierto={abierta} id={idDetalle} className="relative space-y-4 border-t border-gray-100 px-4 pb-5 pt-4 sm:px-5">
        <Pasos estado={queja.estado} creada={queja.created_at} />
        <div>
          <p className="text-[13px] font-semibold text-gray-700">Descripción</p>
          <p className="mt-0.5 whitespace-pre-line break-words text-[15px] text-gray-800">{descripcion}</p>
        </div>
        {queja.pedido_id !== null && (
          <div>
            <p className="text-[13px] font-semibold text-gray-700">Pedido</p>
            <Link
              to={`/cliente/pedidos?pedido=${queja.pedido_id}`}
              className="mt-0.5 inline-block rounded-sm text-[15px] font-semibold text-pier-verde-oscuro underline-offset-2 hover:underline"
            >
              {numeroPedido ? `#${numeroPedido}` : 'Ver el pedido'}
            </Link>
          </div>
        )}
        {respuesta ? (
          <div className="rounded-xl bg-pier-arena px-3.5 py-3">
            <p className="text-[13px] font-semibold text-pier-verde-oscuro">Respuesta de Pier</p>
            <p className="mt-0.5 whitespace-pre-line break-words text-[15px] text-gray-800">{respuesta}</p>
          </div>
        ) : (
          <p className="text-[14px] text-gray-600">
            {queja.estado === 'resuelto'
              ? 'El equipo la marcó como resuelta sin dejar respuesta.'
              : queja.estado === 'en_proceso'
                ? 'El equipo la está revisando. Te avisamos en tus notificaciones cuando la resuelva.'
                : 'Aún sin respuesta. Te avisamos en tus notificaciones cuando el equipo la atienda.'}
          </p>
        )}
      </Desplegable>
    </article>
  );
}
