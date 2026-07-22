import { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useLocation } from 'react-router-dom';
import type { ReactNode } from 'react';

// Transición de entrada/salida entre páginas: la página saliente se
// desvanece hacia arriba y la entrante aparece desde abajo. Se monta en
// los layouts envolviendo su <Outlet/>, así aplica a todas las rutas.
// MotionConfig (en App) respeta prefers-reduced-motion automáticamente.
const TransicionPagina = ({ children }: { children: ReactNode }) => {
  const location = useLocation();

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
        {children}
      </motion.div>
    </AnimatePresence>
  );
};

export default TransicionPagina;
