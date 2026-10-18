import type { CambioCampo, EventoHistorial } from '../tipos';
import { fechaHoraEvento } from '../utilidades';
import { CambiosLista } from './CajaCambios';
import { ESTILO_EVENTO, ETIQUETA_EVENTO, ICONO_EVENTO, cambiosVisibles } from './presentacion';

interface HistorialComandaProps {
  /** El más reciente primero */
  historial: EventoHistorial[];
  /** Quien cobra ve también los cambios de precios, descuento y anticipo */
  verDinero: boolean;
}

interface EventoVisible {
  evento: EventoHistorial;
  /** Los cambios que esta persona puede ver */
  cambios: CambioCampo[];
  /** Una edición que sube la versión es un cambio para producción */
  nuevaVersion: boolean;
}

/**
 * Los eventos con lo que esta persona puede ver. Para producción, una edición
 * que solo cambió dinero no pasó: se omite en lugar de dejar un "Se modificó"
 * vacío (el servidor ya no se la manda; esto cubre que llegara).
 */
function eventosVisibles(historial: EventoHistorial[], verDinero: boolean): EventoVisible[] {
  return historial.flatMap((evento, i) => {
    const anterior = historial[i + 1];
    const todos = Array.isArray(evento.cambios) ? evento.cambios : [];
    const cambios = cambiosVisibles(todos, verDinero);
    const nuevaVersion = evento.evento === 'modificada' && anterior !== undefined && evento.version > anterior.version;
    const soloDinero = evento.evento === 'modificada' && !nuevaVersion && todos.length > 0 && cambios.length === 0;
    return soloDinero ? [] : [{ evento, cambios, nuevaVersion }];
  });
}

/** Línea de tiempo (lo más reciente arriba) con lo que cambió en cada edición */
const HistorialComanda = ({ historial, verDinero }: HistorialComandaProps) => {
  const eventos = eventosVisibles(historial, verDinero);
  if (eventos.length === 0) {
    return <p className="text-sm text-stone-500">Aún no hay movimientos registrados.</p>;
  }

  return (
    <ol className="space-y-6">
      {eventos.map(({ evento, cambios, nuevaVersion }, i) => {
        const Icono = ICONO_EVENTO[evento.evento];
        const esModificacion = evento.evento === 'modificada';
        const ultimo = i === eventos.length - 1;

        return (
          <li key={evento.id} className="relative pl-12">
            {!ultimo && <span aria-hidden="true" className="absolute -bottom-6 left-[19px] top-10 w-px bg-stone-200" />}
            <span
              className={`absolute left-0 top-0 flex h-10 w-10 items-center justify-center rounded-full border border-stone-200 bg-white ${ESTILO_EVENTO[evento.evento]}`}
            >
              <Icono size={18} aria-hidden="true" />
            </span>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 pt-0.5">
              <p className="font-semibold text-stone-800">{ETIQUETA_EVENTO[evento.evento]}</p>
              <span className="rounded-full bg-stone-100 px-2 py-0.5 text-xs font-semibold text-stone-600">
                Versión {evento.version}
              </span>
              {esModificacion && (
                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                    nuevaVersion ? 'bg-amber-100 text-amber-800' : 'bg-stone-100 text-stone-500'
                  }`}
                >
                  {/* Para producción, lo que queda de una edición sin nueva versión es del cliente */}
                  {nuevaVersion
                    ? 'Producción vuelve a confirmar'
                    : verDinero
                      ? 'Solo datos del cliente o del cobro'
                      : 'Solo datos del cliente'}
                </span>
              )}
            </div>
            <p className="text-sm text-stone-500">
              {evento.usuario_nombre} · <time dateTime={evento.created_at}>{fechaHoraEvento(evento.created_at)}</time>
            </p>
            {cambios.length > 0 && (
              <div className="mt-2 rounded-xl bg-stone-50 p-3 ring-1 ring-inset ring-stone-100">
                <CambiosLista cambios={cambios} />
              </div>
            )}
          </li>
        );
      })}
    </ol>
  );
};

export default HistorialComanda;
