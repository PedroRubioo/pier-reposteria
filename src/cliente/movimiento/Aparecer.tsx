import { motion } from 'motion/react';
import type { ReactNode } from 'react';
import { CURVA, DURACION } from './tokens';

// Un bloque que sube 10 px y aparece: al montar (alMontar) o la primera vez
// que entra en pantalla. Se pone POR ELEMENTO, nunca en un contenedor
// gigante: con amount 0.01 basta que asome un píxel, así nada se queda
// invisible (el error de los observadores caseros con threshold 0.1).

// Mapa fijo: nada de motion.create en cada render
const ETIQUETAS = {
  div: motion.div,
  section: motion.section,
  li: motion.li,
  article: motion.article,
  header: motion.header,
  aside: motion.aside,
} as const;

export interface PropsAparecer {
  /** Etiqueta HTML; por defecto 'div' */
  como?: keyof typeof ETIQUETAS;
  /** Segundos; por defecto 0 */
  retraso?: number;
  /** Px de subida; por defecto 10 */
  distancia?: number;
  /** true: anima al montar; false (por defecto): al entrar en pantalla */
  alMontar?: boolean;
  className?: string;
  id?: string;
  'aria-labelledby'?: string;
  children: ReactNode;
}

export function Aparecer({
  como = 'div',
  retraso = 0,
  distancia = 10,
  alMontar = false,
  className,
  id,
  'aria-labelledby': etiquetadoPor,
  children,
}: PropsAparecer) {
  const Etiqueta = ETIQUETAS[como] as typeof motion.div;
  const transicion = { duration: DURACION.media, ease: CURVA.entrada, delay: retraso };

  if (alMontar) {
    return (
      <Etiqueta
        id={id}
        className={className}
        aria-labelledby={etiquetadoPor}
        initial={{ opacity: 0, y: distancia }}
        animate={{ opacity: 1, y: 0 }}
        transition={transicion}
      >
        {children}
      </Etiqueta>
    );
  }

  return (
    <Etiqueta
      id={id}
      className={className}
      aria-labelledby={etiquetadoPor}
      initial={{ opacity: 0, y: distancia }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.01, margin: '0px 0px -8% 0px' }}
      transition={transicion}
    >
      {children}
    </Etiqueta>
  );
}
