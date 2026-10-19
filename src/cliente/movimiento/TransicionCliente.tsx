import { useState } from 'react';
import type { ReactNode } from 'react';
import { AnimatePresence, motion, useIsPresent } from 'motion/react';
import { useLocation, useOutlet } from 'react-router-dom';
import { CURVA, DURACION } from './tokens';

// Transición de página propia del cliente (Diseno_Panel_Cliente.md §2.3,
// punto 12). Reemplaza a components/TransicionPagina SOLO en LayoutCliente
// (aquella la siguen usando público, repartidor y producción).
//
// - Salida corta (0.12 s, solo opacidad) y entrada de 0.28 s: antes sumaba
//   0.6 s por navegación.
// - El scroll sube AL TERMINAR la salida y sin animación (behavior
//   'instant' le gana a scroll-behavior: smooth): así el feed mide su
//   posición antes de irse y la restaura al volver, sin pelear con el
//   desplazamiento suave.
// - Solo cambia con la ruta: ?query y #hash en la misma página no animan.
// - La página que sale no recibe clics (pointer-events-none, 0.12 s).
// - Cada contenedor congela la página con la que se montó (como
//   TransicionPagina.tsx:19-22): sin eso, la página nueva se montaría dos
//   veces al navegar (una en el contenedor que sale).

export function TransicionCliente() {
  const location = useLocation();
  const pagina = useOutlet();

  return (
    <AnimatePresence
      mode="wait"
      onExitComplete={() => window.scrollTo({ top: 0, left: 0, behavior: 'instant' })}
    >
      <PaginaAnimada key={location.pathname} pagina={pagina} />
    </AnimatePresence>
  );
}

function PaginaAnimada({ pagina }: { pagina: ReactNode }) {
  const [fija] = useState(pagina);
  const presente = useIsPresent();

  return (
    <motion.div
      className={presente ? undefined : 'pointer-events-none'}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0, transition: { duration: DURACION.media, ease: CURVA.entrada } }}
      exit={{ opacity: 0, transition: { duration: DURACION.toque, ease: CURVA.salida } }}
    >
      {fija}
    </motion.div>
  );
}
