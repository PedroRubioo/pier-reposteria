import type { AreaProduccion, EstadoComanda, FirmasComanda, Semaforo } from '../tipos';
import { AREAS, ESTILO_SEMAFORO, ETIQUETA_AREA, ETIQUETA_SEMAFORO, estadoFirma } from '../utilidades';
import { ESTILO_ESTADO, ESTILO_FIRMA, ETIQUETA_ESTADO, ICONO_FIRMA, TEXTO_FIRMA } from './presentacion';

const TAMANO_CHICO = 'px-2.5 py-0.5 text-xs';
const TAMANO_GRANDE = 'px-3 py-1 text-sm';

interface ChipSemaforoProps {
  semaforo: Semaforo;
  /** Texto en lugar de la etiqueta (p. ej. "Urgente · Es mañana") */
  texto?: string;
  grande?: boolean;
}

/** Semáforo de entrega: color fijo + punto + texto (no depende solo del color) */
export function ChipSemaforo({ semaforo, texto, grande = false }: ChipSemaforoProps) {
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full font-semibold ${grande ? TAMANO_GRANDE : TAMANO_CHICO} ${ESTILO_SEMAFORO[semaforo].chip}`}
    >
      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-current" aria-hidden="true" />
      {texto ?? ETIQUETA_SEMAFORO[semaforo]}
    </span>
  );
}

export function ChipEstado({ estado, grande = false }: { estado: EstadoComanda; grande?: boolean }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full font-semibold ${grande ? TAMANO_GRANDE : TAMANO_CHICO} ${ESTILO_ESTADO[estado].chip}`}
    >
      {ETIQUETA_ESTADO[estado]}
    </span>
  );
}

/** Nombre del área en neutro: el color queda para el estado de su firma (contrato §1) */
export function ChipArea({ area }: { area: AreaProduccion }) {
  return (
    <span className="inline-flex items-center rounded-md bg-white/80 px-2.5 py-0.5 text-xs font-bold text-stone-700 ring-1 ring-inset ring-stone-200">
      {ETIQUETA_AREA[area]}
    </span>
  );
}

/** Hornos y Decoración: ✓ confirmó · pendiente · ↻ falta re-confirmar */
export function FirmasCompactas({ firmas }: { firmas: FirmasComanda }) {
  return (
    <ul className="flex flex-wrap gap-1.5" aria-label="Confirmación de producción">
      {AREAS.map((area) => {
        const estado = estadoFirma(firmas[area]);
        const Icono = ICONO_FIRMA[estado];
        return (
          <li
            key={area}
            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ${ESTILO_FIRMA[estado].chip}`}
          >
            <Icono size={12} className="shrink-0" aria-hidden="true" />
            {ETIQUETA_AREA[area]}
            {estado === 'vigente' ? (
              <span className="sr-only"> confirmó</span>
            ) : (
              <span className="font-medium">· {TEXTO_FIRMA[estado]}</span>
            )}
          </li>
        );
      })}
    </ul>
  );
}
