import { useId } from 'react';
import { Link } from 'react-router-dom';
import { TriangleAlert } from 'lucide-react';
import type { ResumenComanda } from '../tipos';
import { horaLegible } from '../utilidades';
import { areasSinConfirmar, diaCorto, esUrgenteSinFirmas, listaAreas, ordenarPorUrgencia } from './presentacion';

const MAXIMO = 8;

interface BannerUrgentesProps {
  /** Todas las comandas activas */
  comandas: ResumenComanda[];
  base: string;
  volverA: string;
}

/** Para quien captura: vencidas o en rojo a las que aún les falta el Enterado de producción */
const BannerUrgentes = ({ comandas, base, volverA }: BannerUrgentesProps) => {
  const idTitulo = useId();
  const urgentes = comandas.filter(esUrgenteSinFirmas).sort(ordenarPorUrgencia);
  if (urgentes.length === 0) return null;
  const total = urgentes.length;

  return (
    <section
      aria-labelledby={idTitulo}
      className="rounded-2xl border border-red-200 bg-gradient-to-r from-red-50 to-orange-50 p-4 anim-aparicion sm:p-5"
    >
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-100 text-red-600">
          <TriangleAlert size={20} aria-hidden="true" />
        </div>
        <div className="min-w-0 flex-1">
          <h3 id={idTitulo} className="font-bold text-red-800">
            {total === 1
              ? 'Una comanda urgente sigue sin confirmación de producción'
              : `${total} comandas urgentes siguen sin confirmación de producción`}
          </h3>
          <p className="mt-0.5 text-sm text-red-700">
            Están por entregarse o ya vencieron. Avisa a cocina para que las revisen y den su «Enterado».
          </p>
          <ul className="mt-3 flex flex-wrap gap-2">
            {urgentes.slice(0, MAXIMO).map((c) => {
              const faltan = areasSinConfirmar(c.firmas);
              return (
                <li key={c.id} className="max-w-full">
                  <Link
                    to={`${base}/comandas/${c.id}`}
                    state={{ volverA }}
                    className="inline-block max-w-full rounded-lg bg-white/90 px-3 py-3 text-xs leading-4 text-red-700 ring-1 ring-inset ring-red-200 transition-colors hover:bg-white presionable"
                  >
                    <span className="font-bold tabular-nums text-red-800">#{c.folio}</span>
                    {' · '}
                    {diaCorto(c.fecha_entrega, c.dias_restantes)} {horaLegible(c.hora_entrega)}
                    {' · '}
                    {faltan.length > 1 ? 'faltan' : 'falta'} {listaAreas(faltan)}
                  </Link>
                </li>
              );
            })}
            {total > MAXIMO && (
              <li className="self-center text-xs font-semibold text-red-700">y {total - MAXIMO} más</li>
            )}
          </ul>
        </div>
      </div>
    </section>
  );
};

export default BannerUrgentes;
