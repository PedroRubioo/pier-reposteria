import { AnimatePresence, motion } from 'motion/react';
import type { ReactNode } from 'react';
import { CURVA, DURACION } from './tokens';

// Contenido que se abre y se cierra (detalle de un pedido, una sección de
// filtros, un aviso). Entra bajando 6 px con opacidad y sale con opacidad.
// NO anima la altura (solo transform y opacidad): si hay que reacomodar a
// los hermanos, la lista padre usa layout="position" (≤ 30 elementos).
//
// El `id` es el destino de aria-controls del botón que lo abre: vive en un
// contenedor que existe siempre, aunque esté cerrado. Ese contenedor es
// `display: contents`: cerrado no ocupa lugar (ni un hueco de gap).

interface Props {
  abierto: boolean;
  id: string;
  /** Clases del contenido (márgenes, rellenos…); se aplican solo abierto */
  className?: string;
  children: ReactNode;
}

export function Desplegable({ abierto, id, className, children }: Props) {
  return (
    <div id={id} className="contents">
      <AnimatePresence initial={false}>
        {abierto && (
          <motion.div
            key="contenido"
            className={className}
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0, transition: { duration: DURACION.media, ease: CURVA.entrada } }}
            exit={{ opacity: 0, transition: { duration: DURACION.corta, ease: CURVA.salida } }}
          >
            {children}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
