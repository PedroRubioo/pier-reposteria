import { useId, useState } from 'react';
import { Link } from 'react-router-dom';
import { BellRing, ChevronRight, CircleCheck, Clock, RotateCw } from 'lucide-react';
import type { AreaProduccion, ResumenComanda } from '../tipos';
import { ESTILO_AREA, ESTILO_SEMAFORO, ETIQUETA_AREA, estadoFirma, horaLegible } from '../utilidades';
import { ChipSemaforo } from './Chips';
import { EsqueletoPendientes } from './Esqueletos';
import { diaCorto } from './presentacion';

const VISIBLES = 6;

interface PendientesConfirmacionProps {
  area: AreaProduccion;
  /** Ya filtradas (firma de su área no vigente) y ordenadas por urgencia; null mientras carga */
  comandas: ResumenComanda[] | null;
  /** Si la carga falló y aún no hay datos */
  error: string | null;
  base: string;
  volverA: string;
}

/** Para hornos y decoración: lo que les falta confirmar, lo más urgente arriba */
const PendientesConfirmacion = ({ area, comandas, error, base, volverA }: PendientesConfirmacionProps) => {
  const idTitulo = useId();
  const [verTodas, setVerTodas] = useState(false);
  const total = comandas?.length ?? 0;
  const visibles = comandas ? (verTodas ? comandas : comandas.slice(0, VISIBLES)) : [];

  return (
    <section aria-labelledby={idTitulo} className="tarjeta-admin p-4 anim-aparicion sm:p-5">
      <div className="flex items-start gap-3">
        <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${ESTILO_AREA[area].chip}`}>
          <BellRing size={20} aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <h3 id={idTitulo} className="text-lg font-bold text-gray-800">
            Pendientes de tu confirmación{comandas ? ` (${total})` : ''}
          </h3>
          <p className="text-sm text-gray-500">Ábrelas, léelas completas y toca «Enterado». Las más urgentes van primero.</p>
        </div>
      </div>

      {comandas === null ? (
        error ? (
          <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-inset ring-red-200">
            No pudimos cargar tus pendientes. {error}
          </p>
        ) : (
          <EsqueletoPendientes />
        )
      ) : total === 0 ? (
        <div className="mt-4 flex items-center gap-3 rounded-xl bg-green-50 px-4 py-3 text-green-800 ring-1 ring-inset ring-green-200">
          <CircleCheck size={22} className="shrink-0 text-green-600" aria-hidden="true" />
          <p className="text-sm">
            <span className="font-bold">¡Todo al día!</span> {ETIQUETA_AREA[area]} ya confirmó todas las comandas activas.
          </p>
        </div>
      ) : (
        <ul className="mt-4 space-y-2 lista-escalonada">
          {visibles.map((c) => {
            const refirma = estadoFirma(c.firmas[area]) === 'refirmar';
            return (
              <li key={c.id}>
                <Link
                  to={`${base}/comandas/${c.id}`}
                  state={{ volverA }}
                  className={`flex min-h-[4.5rem] items-stretch gap-3 rounded-xl border p-3 transition-colors presionable sm:p-4 ${
                    refirma ? 'border-amber-300 bg-amber-50/60 hover:bg-amber-50' : 'border-gray-200 bg-white hover:bg-gray-50'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`w-1.5 shrink-0 rounded-full ${c.semaforo ? ESTILO_SEMAFORO[c.semaforo].franja : 'bg-gray-300'}`}
                  />
                  <div className="min-w-0 flex-1 self-center">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="text-base font-bold tabular-nums text-gray-800">#{c.folio}</span>
                      <span className="text-sm font-semibold text-gray-700">
                        {diaCorto(c.fecha_entrega, c.dias_restantes)} · {horaLegible(c.hora_entrega)}
                      </span>
                      {c.semaforo && <ChipSemaforo semaforo={c.semaforo} />}
                    </div>
                    <p className="mt-1 line-clamp-1 text-sm text-gray-600 [overflow-wrap:anywhere]">{c.resumen}</p>
                    {refirma ? (
                      <p className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-900 ring-1 ring-inset ring-amber-300">
                        <RotateCw size={12} aria-hidden="true" /> Cambió · vuelve a confirmar
                      </p>
                    ) : (
                      <p className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-bold text-gray-700 ring-1 ring-inset ring-gray-200">
                        <Clock size={12} aria-hidden="true" /> Nueva · por confirmar
                      </p>
                    )}
                  </div>
                  <ChevronRight size={22} className="shrink-0 self-center text-gray-400" aria-hidden="true" />
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      {total > VISIBLES && (
        <button
          type="button"
          onClick={() => setVerTodas((valor) => !valor)}
          aria-expanded={verTodas}
          className="mt-3 min-h-[44px] w-full rounded-xl text-sm font-semibold text-gray-600 transition-colors hover:bg-gray-50"
        >
          {verTodas ? 'Ver menos' : `Ver las ${total} pendientes`}
        </button>
      )}
    </section>
  );
};

export default PendientesConfirmacion;
