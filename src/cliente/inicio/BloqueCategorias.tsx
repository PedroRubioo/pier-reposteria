import { useId, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import type { Categoria } from '../api/tipos';
import { Esqueleto } from '../componentes/Esqueleto';
import { ElementoAnimado, ListaAnimada } from '../movimiento/ListaAnimada';
import { TARJETA } from '../movimiento/clases';
import { RESORTE } from '../movimiento/tokens';
import { useMovimientoReducido } from '../movimiento/useMovimientoReducido';
import { legible } from '../utilidades/texto';
import { BloqueLado } from './BloqueLado';

// Categorías del Inicio (§3.3): las activas de /api/categorias, en su orden.
// Cada una abre el catálogo filtrado (/cliente/productos?categoria=…). En
// teléfono, tableta y el centro de 1024-1279 px es una fila de pestañas de
// alto fijo (44 px) que se desplaza a lo ancho; en el lado izquierdo, una
// lista de texto compacta (dos o tres por renglón). El subrayado se desliza
// al pasar el cursor (o al llegar con el teclado). Vacío o con error no se pinta.

interface Props {
  categorias: readonly Categoria[] | null;
  cargando: boolean;
  variante: 'fila' | 'lado';
  retraso?: number;
}

interface CategoriaVisible {
  id: number;
  nombre: string;
}

const enlaceCategoria = (nombre: string): string =>
  `/cliente/productos?${new URLSearchParams({ categoria: nombre }).toString()}`;

const CLASE_FILA =
  'flex h-11 items-stretch gap-1 overflow-x-auto overscroll-x-contain border-b border-gray-200 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden';

function FilaCategorias({ lista }: { lista: readonly CategoriaVisible[] }) {
  const id = useId();
  const reducido = useMovimientoReducido();
  const [marcada, setMarcada] = useState<number | null>(null);

  return (
    <nav aria-label="Categorías" onPointerLeave={() => setMarcada(null)}>
      <ListaAnimada como="ul" className={CLASE_FILA}>
        {lista.map((categoria, i) => (
          <ElementoAnimado key={categoria.id} indice={i} className="shrink-0">
            <Link
              to={enlaceCategoria(categoria.nombre)}
              onPointerEnter={() => setMarcada(categoria.id)}
              onFocus={() => setMarcada(categoria.id)}
              onBlur={() => setMarcada((actual) => (actual === categoria.id ? null : actual))}
              className="relative flex h-full items-center whitespace-nowrap rounded-t-lg px-3 text-[14px] font-semibold text-gray-700 transition-colors duration-150 hover:text-pier-verde-oscuro focus-visible:bg-pier-verde/10 focus-visible:text-pier-verde-oscuro focus-visible:outline-none"
            >
              {categoria.nombre}
              {marcada === categoria.id && (
                <motion.span
                  // Con movimiento reducido aparece en su lugar (sin deslizarse)
                  layoutId={reducido ? undefined : `subrayado-categorias-${id}`}
                  aria-hidden="true"
                  className="absolute inset-x-3 bottom-0 h-0.5 rounded-full bg-pier-verde"
                  transition={RESORTE.ui}
                />
              )}
            </Link>
          </ElementoAnimado>
        ))}
      </ListaAnimada>
    </nav>
  );
}

/**
 * En el lado, texto que fluye en renglones de dos o tres: en una rejilla de
 * 2 columnas fijas, a 240 px «Acompañamientos» se partía a media palabra
 */
function ListaLado({ lista }: { lista: readonly CategoriaVisible[] }) {
  return (
    <div className={`px-4 py-3 ${TARJETA}`}>
      <ListaAnimada como="ul" className="flex flex-wrap gap-x-4 gap-y-0.5">
        {lista.map((categoria, i) => (
          <ElementoAnimado key={categoria.id} indice={i} className="min-w-0 max-w-full">
            <Link
              to={enlaceCategoria(categoria.nombre)}
              className="group inline-flex max-w-full rounded-md py-1.5 text-[14px] font-medium text-gray-700 hover:text-pier-verde-oscuro"
            >
              <span className="relative min-w-0 break-words">
                {categoria.nombre}
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 -bottom-0.5 h-px origin-left scale-x-0 bg-pier-verde transition-transform duration-200 ease-out group-hover:scale-x-100 group-focus-visible:scale-x-100 motion-reduce:transition-none"
                />
              </span>
            </Link>
          </ElementoAnimado>
        ))}
      </ListaAnimada>
    </div>
  );
}

export function BloqueCategorias({ categorias, cargando, variante, retraso = 0 }: Props) {
  if (cargando) {
    return variante === 'fila' ? (
      <div aria-hidden="true" className="flex h-11 items-center gap-6 overflow-hidden border-b border-gray-200 px-3">
        {['w-14', 'w-[72px]', 'w-12', 'w-16', 'w-14'].map((ancho, i) => (
          <Esqueleto key={i} className={`h-3.5 shrink-0 ${ancho}`} />
        ))}
      </div>
    ) : (
      <BloqueLado titulo="Categorías" retraso={retraso}>
        <div aria-hidden="true" className={`flex flex-wrap gap-x-4 gap-y-3 px-4 py-4 ${TARJETA}`}>
          {['w-16', 'w-24', 'w-10', 'w-16', 'w-20', 'w-14'].map((ancho, i) => (
            <Esqueleto key={i} className={`h-3.5 ${ancho}`} />
          ))}
        </div>
      </BloqueLado>
    );
  }

  const lista: CategoriaVisible[] = (categorias ?? [])
    .filter((categoria) => categoria.activo)
    .sort((a, b) => a.orden - b.orden)
    .map((categoria) => ({ id: categoria.id, nombre: legible(categoria.nombre) }))
    .filter((categoria) => categoria.nombre !== '');
  if (lista.length === 0) return null;

  return variante === 'fila' ? (
    <FilaCategorias lista={lista} />
  ) : (
    <BloqueLado titulo="Categorías" retraso={retraso}>
      <ListaLado lista={lista} />
    </BloqueLado>
  );
}
