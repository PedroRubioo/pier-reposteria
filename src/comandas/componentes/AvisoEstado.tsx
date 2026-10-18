import { Ban, CircleCheck, PackageCheck } from 'lucide-react';
import type { AreaProduccion, DetalleComanda } from '../tipos';
import { ETIQUETA_AREA, fechaHoraEvento, moneda } from '../utilidades';

interface AvisoEstadoProps {
  comanda: DetalleComanda;
  /** Área del usuario si es de producción */
  areaPropia: AreaProduccion | null;
  verDinero: boolean;
}

/** "Rosa Martínez · 8 oct 2026, 4:10 p.m." (sin punto final: la hora ya termina en "p.m.") */
const quienCuando = (nombre: string | null, fecha: string | null): string =>
  [nombre, fecha ? fechaHoraEvento(fecha) : null].filter(Boolean).join(' · ');

/** Recuadro arriba del detalle: cancelada, entregada o "tu área ya confirmó" */
const AvisoEstado = ({ comanda: c, areaPropia, verDinero }: AvisoEstadoProps) => {
  if (c.estado === 'cancelada') {
    const autor = quienCuando(c.cancelada_por_nombre, c.cancelada_at);
    return (
      <div className="flex items-start gap-3 rounded-xl border border-stone-300 bg-stone-50 p-4">
        <Ban size={22} className="mt-0.5 shrink-0 text-red-700" aria-hidden="true" />
        <div className="min-w-0">
          <p className="font-bold text-stone-800">Comanda cancelada · ya no hay que prepararla</p>
          {autor && <p className="text-sm text-stone-600">Canceló: {autor}</p>}
          {c.motivo_cancelacion && (
            <p className="mt-2 whitespace-pre-wrap text-sm text-stone-700 [overflow-wrap:anywhere]">
              <span className="font-semibold">Motivo:</span> {c.motivo_cancelacion}
            </p>
          )}
        </div>
      </div>
    );
  }

  if (c.estado === 'entregada') {
    const autor = quienCuando(c.entregada_por_nombre, c.entregada_at);
    return (
      <div className="flex items-start gap-3 rounded-xl border border-oliva-200 bg-oliva-50 p-4">
        <PackageCheck size={22} className="mt-0.5 shrink-0 text-oliva-600" aria-hidden="true" />
        <div className="min-w-0">
          <p className="font-bold text-oliva-900">Comanda entregada</p>
          {autor && <p className="text-sm text-oliva-800">Entregó: {autor}</p>}
          {verDinero && c.saldo_cobrado !== null && (
            <p className="text-sm text-oliva-800">Al entregar se cobraron {moneda(c.saldo_cobrado)}.</p>
          )}
        </div>
      </div>
    );
  }

  const firma = areaPropia ? c.firmas[areaPropia] : null;
  if (areaPropia && firma?.vigente) {
    const autor = quienCuando(firma.usuario_nombre, firma.fecha);
    return (
      <div className="flex items-start gap-3 rounded-xl border border-oliva-200 bg-oliva-50 p-4">
        <CircleCheck size={22} className="mt-0.5 shrink-0 text-oliva-600" aria-hidden="true" />
        <div className="min-w-0">
          <p className="font-bold text-oliva-900">
            {ETIQUETA_AREA[areaPropia]} ya confirmó la versión {firma.version ?? c.version}
          </p>
          {autor && <p className="text-sm text-oliva-800">{autor}</p>}
          <p className="text-sm text-oliva-800">Si la comanda cambia, te pediremos confirmar de nuevo.</p>
        </div>
      </div>
    );
  }

  return null;
};

export default AvisoEstado;
