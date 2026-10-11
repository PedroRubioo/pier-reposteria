import type { EventoHistorial } from '../tipos';
import { fechaHoraEvento } from '../utilidades';
import { CambiosLista } from './CajaCambios';
import { ESTILO_EVENTO, ETIQUETA_EVENTO, ICONO_EVENTO, cambiosVisibles } from './presentacion';

interface HistorialComandaProps {
  /** El más reciente primero */
  historial: EventoHistorial[];
  /** Quien cobra ve también los cambios de precios, descuento y anticipo */
  verDinero: boolean;
}

/** Línea de tiempo (lo más reciente arriba) con lo que cambió en cada edición */
const HistorialComanda = ({ historial, verDinero }: HistorialComandaProps) => {
  if (historial.length === 0) {
    return <p className="text-sm text-gray-500">Aún no hay movimientos registrados.</p>;
  }

  return (
    <ol className="space-y-6">
      {historial.map((evento, i) => {
        const Icono = ICONO_EVENTO[evento.evento];
        const anterior = historial[i + 1];
        const cambios = cambiosVisibles(Array.isArray(evento.cambios) ? evento.cambios : [], verDinero);
        const esModificacion = evento.evento === 'modificada';
        // Una edición que sube la versión es un cambio para producción
        const nuevaVersion = esModificacion && anterior !== undefined && evento.version > anterior.version;
        const ultimo = i === historial.length - 1;

        return (
          <li key={evento.id} className="relative pl-12">
            {!ultimo && <span aria-hidden="true" className="absolute -bottom-6 left-[19px] top-10 w-px bg-gray-200" />}
            <span
              className={`absolute left-0 top-0 flex h-10 w-10 items-center justify-center rounded-full ring-4 ring-white ${ESTILO_EVENTO[evento.evento]}`}
            >
              <Icono size={18} aria-hidden="true" />
            </span>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 pt-0.5">
              <p className="font-semibold text-gray-800">{ETIQUETA_EVENTO[evento.evento]}</p>
              <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-semibold text-gray-600">
                Versión {evento.version}
              </span>
              {esModificacion && (
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                    nuevaVersion ? 'bg-amber-100 text-amber-800' : 'bg-gray-100 text-gray-500'
                  }`}
                >
                  {nuevaVersion ? 'Producción vuelve a confirmar' : 'Solo datos del cliente o del cobro'}
                </span>
              )}
            </div>
            <p className="text-sm text-gray-500">
              {evento.usuario_nombre} · <time dateTime={evento.created_at}>{fechaHoraEvento(evento.created_at)}</time>
            </p>
            {cambios.length > 0 && (
              <div className="mt-2 rounded-xl bg-gray-50 p-3 ring-1 ring-inset ring-gray-100">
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
