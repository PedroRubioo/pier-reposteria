import { useId } from 'react';
import { motion } from 'motion/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { PRESIONABLE } from '../movimiento/clases';
import { RESORTE } from '../movimiento/tokens';
import { useAnchoMinimo } from '../movimiento/useAnchoMinimo';
import { useMovimientoReducido } from '../movimiento/useMovimientoReducido';

// «Anterior · 1 2 3 … · Siguiente» (§4.2). La página actual lleva
// aria-current y un fondo que se desliza a la nueva. En teléfono se ven
// menos números (primera, actual y última) para que quepa a 360 px.

interface Props {
  pagina: number;
  total: number;
  onCambio: (pagina: number) => void;
}

function paginasVisibles(pagina: number, total: number, vecinos: number): (number | 'hueco')[] {
  const lista: (number | 'hueco')[] = [];
  for (let n = 1; n <= total; n++) {
    if (n === 1 || n === total || Math.abs(n - pagina) <= vecinos) lista.push(n);
    else if (lista[lista.length - 1] !== 'hueco') lista.push('hueco');
  }
  return lista;
}

const BOTON = `inline-flex h-11 min-w-11 items-center justify-center rounded-xl text-[15px] font-semibold disabled:cursor-not-allowed disabled:opacity-40 ${PRESIONABLE}`;

export function Paginacion({ pagina, total, onCambio }: Props) {
  const id = useId();
  const reducido = useMovimientoReducido();
  const amplio = useAnchoMinimo(640);
  if (total <= 1) return null;

  return (
    <nav aria-label="Páginas del catálogo" className="mt-8 flex items-center justify-center gap-1 sm:gap-2">
      <button
        type="button"
        onClick={() => onCambio(pagina - 1)}
        disabled={pagina <= 1}
        className={`${BOTON} gap-1 px-2 text-pier-verde-oscuro hover:bg-pier-verde/10 sm:px-3`}
      >
        <ChevronLeft size={18} aria-hidden="true" />
        <span className="sr-only sm:not-sr-only">Anterior</span>
      </button>
      <ol className="flex items-center gap-1">
        {paginasVisibles(pagina, total, amplio || total <= 5 ? 1 : 0).map((n, i) =>
          n === 'hueco' ? (
            <li key={`hueco-${i}`} aria-hidden="true" className="w-6 text-center text-gray-500">
              …
            </li>
          ) : (
            <li key={n}>
              <button
                type="button"
                onClick={() => onCambio(n)}
                aria-current={n === pagina ? 'page' : undefined}
                aria-label={`Página ${n}`}
                className={`${BOTON} relative px-3 tabular-nums ${n === pagina ? 'text-white' : 'text-gray-700 hover:bg-pier-verde/10'}`}
              >
                {n === pagina && (
                  <motion.span
                    layoutId={reducido ? undefined : `pagina-${id}`}
                    aria-hidden="true"
                    className="absolute inset-0 rounded-xl bg-pier-verde"
                    transition={RESORTE.ui}
                  />
                )}
                <span className="relative">{n}</span>
              </button>
            </li>
          ),
        )}
      </ol>
      <button
        type="button"
        onClick={() => onCambio(pagina + 1)}
        disabled={pagina >= total}
        className={`${BOTON} gap-1 px-2 text-pier-verde-oscuro hover:bg-pier-verde/10 sm:px-3`}
      >
        <span className="sr-only sm:not-sr-only">Siguiente</span>
        <ChevronRight size={18} aria-hidden="true" />
      </button>
    </nav>
  );
}
