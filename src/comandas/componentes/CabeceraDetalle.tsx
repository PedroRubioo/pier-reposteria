import { useId } from 'react';
import type { ReactNode } from 'react';
import { CalendarDays, Store } from 'lucide-react';
import type { DetalleComanda } from '../tipos';
import {
  ESTILO_SEMAFORO,
  ETIQUETA_SEMAFORO,
  fechaHoraEvento,
  fechaLarga,
  horaLegible,
  textoDiasRestantes,
} from '../utilidades';
import { ChipEstado, ChipSemaforo, FirmasCompactas } from './Chips';
import { ESTILO_ESTADO } from './presentacion';

interface CabeceraDetalleProps {
  comanda: DetalleComanda;
  /** Botones de captura (editar, imprimir, entregar, cancelar) */
  acciones?: ReactNode;
}

/** Folio grande, estado, semáforo con los días que faltan y la fecha y hora de entrega */
const CabeceraDetalle = ({ comanda: c, acciones }: CabeceraDetalleProps) => {
  const idFolio = useId();
  const franja = c.semaforo ? ESTILO_SEMAFORO[c.semaforo].franja : ESTILO_ESTADO[c.estado].franja;

  return (
    <section aria-labelledby={idFolio} className="tarjeta-admin overflow-hidden">
      <div aria-hidden="true" className={`h-2 ${franja}`} />
      <div className="p-5 sm:p-6">
        <div className="flex flex-col gap-5 md:flex-row md:items-start md:justify-between">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wider text-stone-400">Comanda</p>
            {/* El folio es el título de la página de detalle: su único h1 */}
            <h1 id={idFolio} className="mt-1 text-5xl font-bold leading-none tabular-nums text-stone-900">
              #{c.folio}
            </h1>
            <p className="mt-2 text-lg font-semibold text-stone-700 [overflow-wrap:anywhere]">{c.cliente_nombre}</p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <ChipEstado estado={c.estado} grande />
              {c.semaforo && (
                <ChipSemaforo
                  semaforo={c.semaforo}
                  texto={`${ETIQUETA_SEMAFORO[c.semaforo]} · ${textoDiasRestantes(c.dias_restantes)}`}
                  grande
                />
              )}
              <span className="inline-flex items-center rounded-full bg-stone-100 px-3 py-1 text-sm font-semibold text-stone-600">
                Versión {c.version}
              </span>
            </div>
          </div>

          <div className="rounded-2xl bg-stone-50 p-4 ring-1 ring-inset ring-stone-100 md:min-w-[17rem]">
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-stone-500">
              <CalendarDays size={14} aria-hidden="true" /> Entrega
            </p>
            <p className="mt-1 text-lg font-bold text-stone-800 first-letter:uppercase">
              {fechaLarga(c.fecha_entrega, new Date().getFullYear())}
            </p>
            <p className="text-3xl font-bold tabular-nums text-stone-900">{horaLegible(c.hora_entrega)}</p>
            <p className="mt-1 flex items-center gap-1 text-xs text-stone-500">
              <Store size={12} aria-hidden="true" /> Sucursal {c.sucursal}
            </p>
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <p className="text-sm text-stone-500">
            Tomada por <span className="font-semibold text-stone-700">{c.tomado_por.nombre}</span> ·{' '}
            {fechaHoraEvento(c.created_at)}
          </p>
          {c.estado !== 'cancelada' && <FirmasCompactas firmas={c.firmas} />}
        </div>

        {acciones && <div className="mt-5 border-t border-stone-100 pt-5">{acciones}</div>}
      </div>
    </section>
  );
};

export default CabeceraDetalle;
