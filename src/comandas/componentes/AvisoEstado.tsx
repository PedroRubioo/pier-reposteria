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
      <div className="flex items-start gap-3 rounded-2xl border border-gray-300 bg-gray-50 p-4 anim-aparicion">
        <Ban size={22} className="mt-0.5 shrink-0 text-red-600" aria-hidden="true" />
        <div className="min-w-0">
          <p className="font-bold text-gray-800">Comanda cancelada · ya no hay que prepararla</p>
          {autor && <p className="text-sm text-gray-600">Canceló: {autor}</p>}
          {c.motivo_cancelacion && (
            <p className="mt-2 whitespace-pre-wrap text-sm text-gray-700 [overflow-wrap:anywhere]">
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
      <div className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 anim-aparicion">
        <PackageCheck size={22} className="mt-0.5 shrink-0 text-emerald-600" aria-hidden="true" />
        <div className="min-w-0">
          <p className="font-bold text-emerald-900">Comanda entregada</p>
          {autor && <p className="text-sm text-emerald-800">Entregó: {autor}</p>}
          {verDinero && c.saldo_cobrado !== null && (
            <p className="text-sm text-emerald-800">Al entregar se cobraron {moneda(c.saldo_cobrado)}.</p>
          )}
        </div>
      </div>
    );
  }

  const firma = areaPropia ? c.firmas[areaPropia] : null;
  if (areaPropia && firma?.vigente) {
    const autor = quienCuando(firma.usuario_nombre, firma.fecha);
    return (
      <div className="flex items-start gap-3 rounded-2xl border border-green-200 bg-green-50 p-4 anim-aparicion">
        <CircleCheck size={22} className="mt-0.5 shrink-0 text-green-600" aria-hidden="true" />
        <div className="min-w-0">
          <p className="font-bold text-green-900">
            {ETIQUETA_AREA[areaPropia]} ya confirmó la versión {firma.version ?? c.version}
          </p>
          {autor && <p className="text-sm text-green-800">{autor}</p>}
          <p className="text-sm text-green-800">Si la comanda cambia, te pediremos confirmar de nuevo.</p>
        </div>
      </div>
    );
  }

  return null;
};

export default AvisoEstado;
