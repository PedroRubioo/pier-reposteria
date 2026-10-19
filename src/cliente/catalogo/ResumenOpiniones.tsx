import { motion } from 'motion/react';
import { Star } from 'lucide-react';
import { Estrellas } from '../componentes/Estrellas';
import { PRESIONABLE } from '../movimiento/clases';
import { CURVA, DURACION } from '../movimiento/tokens';
import { ESTRELLAS } from './api';
import type { Distribucion, Estrella } from './api';
import { formatoPromedio, textoOpiniones } from './opiniones';

// Resumen de las opiniones del detalle (§4.3): promedio, total y
// distribución tal como los calcula el servidor con TODAS las aprobadas
// (antes se contaban las 10 que trae el detalle y, con 11, no cuadraba).
// Las barras crecen (scaleX) al entrar en pantalla, escalonadas 0.04 s; con
// movimiento reducido quedan de golpe en su largo. Un renglón con opiniones
// abre «Todas las opiniones» filtrado en esa calificación.

interface Props {
  promedio: number;
  total: number;
  distribucion: Distribucion;
  onVerEstrella: (estrella: Estrella) => void;
}

export function ResumenOpiniones({ promedio, total, distribucion, onVerEstrella }: Props) {
  return (
    <div>
      <div className="flex items-center gap-4">
        <p className="font-heading text-[44px] font-semibold leading-none tabular-nums text-gray-900">
          <span className="sr-only">Promedio: </span>
          {formatoPromedio(promedio)}
        </p>
        <div>
          <Estrellas valor={promedio} tamano={18} animar />
          <p className="mt-1 text-[13px] text-gray-600">{textoOpiniones(total)}</p>
        </div>
      </div>

      <ul className="mt-4 space-y-0.5" aria-label="Opiniones por calificación">
        {ESTRELLAS.map((estrella, i) => {
          const cantidad = distribucion[estrella];
          const descripcion = `${estrella} ${estrella === 1 ? 'estrella' : 'estrellas'}: ${textoOpiniones(cantidad)}`;
          const renglon = (
            <>
              <span aria-hidden="true" className="inline-flex w-7 shrink-0 items-center gap-1 text-[13px] font-semibold tabular-nums text-gray-700">
                {estrella}
                <Star size={12} className="fill-amber-400 text-amber-400" />
              </span>
              <span aria-hidden="true" className="relative h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-gray-100">
                <motion.span
                  className="absolute inset-0 origin-left bg-amber-400"
                  initial={{ scaleX: 0 }}
                  whileInView={{ scaleX: total > 0 ? cantidad / total : 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: DURACION.larga, ease: CURVA.entrada, delay: i * 0.04 }}
                />
              </span>
              <span aria-hidden="true" className="w-8 shrink-0 text-right text-[13px] tabular-nums text-gray-600">
                {cantidad}
              </span>
            </>
          );
          return (
            <li key={estrella}>
              {cantidad > 0 ? (
                <button
                  type="button"
                  onClick={() => onVerEstrella(estrella)}
                  aria-label={`Ver ${descripcion}`}
                  className={`-mx-2 flex h-10 w-[calc(100%+1rem)] items-center gap-3 rounded-lg px-2 hover:bg-pier-verde/10 ${PRESIONABLE}`}
                >
                  {renglon}
                </button>
              ) : (
                <div className="flex h-10 items-center gap-3">
                  <span className="sr-only">{descripcion}</span>
                  {renglon}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
