import { useEffect, useRef } from 'react';

// Refresco automático de datos SIN recargar la página:
//  - vuelve a pedir los datos cada `intervaloMs` mientras la pestaña esté visible
//  - refresca de inmediato al regresar a la pestaña (focus/visibility)
// El callback debe ser una carga "silenciosa" (que no prenda spinners) para
// que los datos cambien sin parpadeos.
export function useAutoRefresh(callback: () => void | Promise<void>, intervaloMs = 20000) {
  const cbRef = useRef(callback);

  useEffect(() => {
    cbRef.current = callback;
  }, [callback]);

  useEffect(() => {
    const refrescar = () => {
      if (document.visibilityState === 'visible') cbRef.current();
    };
    const alVolver = () => {
      if (document.visibilityState === 'visible') cbRef.current();
    };
    const id = setInterval(refrescar, intervaloMs);
    document.addEventListener('visibilitychange', alVolver);
    window.addEventListener('focus', alVolver);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', alVolver);
      window.removeEventListener('focus', alVolver);
    };
  }, [intervaloMs]);
}
