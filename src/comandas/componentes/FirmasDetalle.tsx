import type { AreaProduccion, DetalleComanda, FirmaArea } from '../tipos';
import { AREAS, estadoFirma, fechaHoraEvento } from '../utilidades';
import type { EstadoFirma } from '../utilidades';
import { ChipArea } from './Chips';
import { ESTILO_FIRMA, ICONO_FIRMA } from './presentacion';

interface FirmasDetalleProps {
  comanda: DetalleComanda;
  areaPropia: AreaProduccion | null;
}

const quienCuando = (firma: FirmaArea): string =>
  [firma.usuario_nombre, firma.fecha ? fechaHoraEvento(firma.fecha) : null].filter(Boolean).join(' · ');

function textos(estado: EstadoFirma, firma: FirmaArea, versionActual: number, activa: boolean): { titulo: string; detalle: string } {
  if (estado === 'vigente') {
    return { titulo: `Confirmó la versión ${firma.version ?? versionActual}`, detalle: quienCuando(firma) };
  }
  if (estado === 'refirmar') {
    return {
      titulo: activa
        ? `Confirmó la v${firma.version}, falta la v${versionActual}`
        : `Confirmó la v${firma.version}, no la v${versionActual}`,
      detalle: `Última confirmación: ${quienCuando(firma)}`,
    };
  }
  return activa
    ? { titulo: 'Pendiente', detalle: 'Aún no confirma de enterado.' }
    : { titulo: 'Sin confirmar', detalle: 'No llegó a confirmar esta comanda.' };
}

/** Firmas por área en dos columnas, con las confirmaciones anteriores a la mano */
const FirmasDetalle = ({ comanda: c, areaPropia }: FirmasDetalleProps) => (
  <div className="grid gap-3 sm:grid-cols-2">
    {AREAS.map((area) => {
      const firma = c.firmas[area];
      const estado = estadoFirma(firma);
      const Icono = ICONO_FIRMA[estado];
      const { titulo, detalle } = textos(estado, firma, c.version, c.estado === 'activa');
      // La más reciente ya se describe arriba; las demás quedan como registro
      const anteriores = c.confirmaciones.filter((conf) => conf.area === area).slice(1);

      return (
        <div key={area} className={`rounded-xl border p-4 ${ESTILO_FIRMA[estado].caja}`}>
          <div className="flex items-center justify-between gap-2">
            <ChipArea area={area} />
            {areaPropia === area && (
              <span className="text-[11px] font-semibold uppercase tracking-wider text-gray-500">Tu área</span>
            )}
          </div>
          <p className="mt-3 flex items-start gap-2 font-bold">
            <Icono size={19} className={`mt-0.5 shrink-0 ${ESTILO_FIRMA[estado].icono}`} aria-hidden="true" />
            {titulo}
          </p>
          {detalle && <p className="mt-1 pl-7 text-sm opacity-90">{detalle}</p>}
          {anteriores.length > 0 && (
            <details className="mt-3 pl-7 text-sm">
              <summary className="cursor-pointer select-none text-xs font-semibold text-gray-600">
                Confirmaciones anteriores ({anteriores.length})
              </summary>
              <ul className="mt-2 space-y-1 text-xs text-gray-600">
                {anteriores.map((conf) => (
                  <li key={conf.id}>
                    Versión {conf.version} · {conf.usuario_nombre} · {fechaHoraEvento(conf.created_at)}
                  </li>
                ))}
              </ul>
            </details>
          )}
        </div>
      );
    })}
  </div>
);

export default FirmasDetalle;
