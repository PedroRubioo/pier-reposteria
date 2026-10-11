import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useLocation, useOutlet } from 'react-router-dom';
import type { ReactNode } from 'react';

// Transición de entrada/salida entre páginas: la página saliente se
// desvanece hacia arriba y la entrante aparece desde abajo. Se monta en
// los layouts en lugar del <Outlet/>, así aplica a todas las rutas.
// MotionConfig (en App) respeta prefers-reduced-motion automáticamente.
//
// La página se toma con useOutlet() y cada contenedor congela la que tenía
// al montarse. Con un <Outlet/> adentro, durante los 0.3 s de salida el
// contenedor que se va pintaba YA la página nueva: cada página se montaba
// dos veces al navegar (pedía sus datos dos veces) y lo que viaja una sola
// vez en la navegación (p. ej. el aviso al guardar) se lo quedaba la copia
// que desaparecía.

/** La página de la ruta con la que se montó su contenedor */
function PaginaCongelada({ pagina }: { pagina: ReactNode }) {
  const [fija] = useState(pagina);
  return <>{fija}</>;
}

const TransicionPagina = () => {
  const location = useLocation();
  const pagina = useOutlet();

  // Al cambiar de página, el scroll arranca arriba (sin pelear con las
  // páginas que ya hacen su propio scroll suave)
  useEffect(() => { window.scrollTo(0, 0); }, [location.pathname]);

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={location.pathname}
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -10 }}
        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
      >
        <PaginaCongelada pagina={pagina} />
      </motion.div>
    </AnimatePresence>
  );
};

export default TransicionPagina;
