import { Link } from 'react-router-dom';
import { Cake, Clock, Images, RotateCw } from 'lucide-react';
import type { AreaProduccion, ResumenComanda } from '../tipos';
import { ESTILO_SEMAFORO, aNumero, estadoFirma, fechaCorta, horaLegible, moneda } from '../utilidades';
import { ChipEstado, ChipSemaforo, FirmasCompactas } from './Chips';
import { ESTILO_ESTADO, horaDeEvento } from './presentacion';

interface TarjetaComandaProps {
  comanda: ResumenComanda;
  enlace: string;
  /** Agenda con su vista y búsqueda, para que "Volver" regrese al mismo lugar */
  volverA: string;
  /** Saldo por cobrar: solo para quien captura (a producción además le llega en null) */
  mostrarSaldo: boolean;
  /** Área del usuario de producción: marca si le toca confirmar */
  areaPropia: AreaProduccion | null;
}

/** Tarjeta de la agenda: franja del semáforo, folio, hora, cliente, resumen y firmas */
const TarjetaComanda = ({ comanda: c, enlace, volverA, mostrarSaldo, areaPropia }: TarjetaComandaProps) => {
  const activa = c.estado === 'activa';
  const franja = c.semaforo ? ESTILO_SEMAFORO[c.semaforo].franja : ESTILO_ESTADO[c.estado].franja;
  // Sin saldo no hay línea de cobro: ni "Por cobrar" ni "Pagada por completo"
  const saldo = mostrarSaldo && activa && c.saldo !== null ? aNumero(c.saldo) : null;
  const firmaPropia = activa && areaPropia ? estadoFirma(c.firmas[areaPropia]) : null;
  const momento = c.estado === 'entregada' ? c.entregada_at : c.estado === 'cancelada' ? c.cancelada_at : null;
  const verFirmas = c.estado !== 'cancelada';
  const hayPie = verFirmas || c.num_imagenes > 0 || saldo !== null;

  return (
    <Link
      to={enlace}
      state={{ volverA }}
      className="tarjeta-admin tarjeta-admin-hover presionable relative flex h-full flex-col overflow-hidden"
    >
      <span aria-hidden="true" className={`absolute inset-y-0 left-0 w-1.5 ${franja}`} />
      <div className="flex flex-1 flex-col gap-2 p-4 pl-5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
              <span className="text-lg font-bold tabular-nums text-stone-800">#{c.folio}</span>
              {activa && (
                <span className="inline-flex items-center gap-1 text-sm font-semibold text-stone-700">
                  <Clock size={14} className="text-stone-400" aria-hidden="true" />
                  {horaLegible(c.hora_entrega)}
                </span>
              )}
            </p>
            <p className="truncate font-semibold text-stone-800">{c.cliente_nombre}</p>
          </div>
          {c.semaforo ? <ChipSemaforo semaforo={c.semaforo} /> : <ChipEstado estado={c.estado} />}
        </div>

        {firmaPropia === 'refirmar' && (
          <p className="inline-flex w-fit items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-900 ring-1 ring-inset ring-amber-300">
            <RotateCw size={12} aria-hidden="true" /> Cambió · vuelve a confirmar
          </p>
        )}
        {firmaPropia === 'pendiente' && (
          <p className="inline-flex w-fit items-center gap-1 rounded-full bg-stone-100 px-2.5 py-0.5 text-xs font-bold text-stone-700 ring-1 ring-inset ring-stone-200">
            <Clock size={12} aria-hidden="true" /> Por confirmar
          </p>
        )}

        <p className="line-clamp-2 text-sm text-stone-600 [overflow-wrap:anywhere]">
          {c.tiene_pastel && <Cake size={14} className="mr-1 inline-block -translate-y-px text-stone-400" aria-hidden="true" />}
          {c.resumen}
        </p>

        {!activa && (
          <p className="text-xs text-stone-500">
            Entrega programada: {fechaCorta(c.fecha_entrega)} · {horaLegible(c.hora_entrega)}
            {momento && (
              <>
                {' '}· {c.estado === 'entregada' ? 'entregada' : 'cancelada'} a las {horaDeEvento(momento)}
              </>
            )}
          </p>
        )}

        {hayPie && (
          <div className="mt-auto space-y-2 border-t border-stone-100 pt-3">
            {(verFirmas || c.num_imagenes > 0) && (
              <div className="flex flex-wrap items-center gap-1.5">
                {verFirmas && <FirmasCompactas firmas={c.firmas} />}
                {c.num_imagenes > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-stone-100 px-2 py-0.5 text-xs font-semibold text-stone-600">
                    <Images size={12} aria-hidden="true" />
                    {c.num_imagenes}
                    <span className="sr-only">{c.num_imagenes === 1 ? ' imagen' : ' imágenes'} de referencia</span>
                  </span>
                )}
              </div>
            )}
            {saldo !== null && (
              <p className={`text-sm font-semibold tabular-nums ${saldo > 0 ? 'text-amber-800' : 'text-oliva-700'}`}>
                {saldo > 0 ? `Por cobrar ${moneda(saldo)}` : 'Pagada por completo'}
              </p>
            )}
          </div>
        )}
      </div>
    </Link>
  );
};

export default TarjetaComanda;
