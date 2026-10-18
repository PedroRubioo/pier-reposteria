import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

// Aviso antes de salir del editor con cambios sin publicar.
//  - Cerrar o recargar la pestaña: el aviso nativo del navegador (beforeunload).
//  - Un enlace de la app (menú lateral, encabezado): la app usa BrowserRouter,
//    sin useBlocker, así que el clic se intercepta en fase de captura y el
//    editor pregunta con su propio diálogo; si se confirma, se navega.
// El borrador sigue guardado en este equipo aunque se salga.

export interface AvisoSalida {
  /** Ruta a la que se quería ir mientras se espera la confirmación */
  destino: string | null;
  confirmar: () => void;
  cancelar: () => void;
}

export function useAvisoSalida(activo: boolean): AvisoSalida {
  const navigate = useNavigate();
  const [destino, setDestino] = useState<string | null>(null);

  useEffect(() => {
    if (!activo) return;

    const antesDeDescargar = (evento: BeforeUnloadEvent) => {
      evento.preventDefault();
      // Navegadores que aún piden returnValue para mostrar el aviso
      evento.returnValue = '';
    };

    const alHacerClic = (evento: MouseEvent) => {
      if (evento.defaultPrevented || evento.button !== 0) return;
      if (evento.metaKey || evento.ctrlKey || evento.shiftKey || evento.altKey) return;
      const objetivo = evento.target;
      if (!(objetivo instanceof Element)) return;
      const enlace = objetivo.closest('a[href]');
      if (!(enlace instanceof HTMLAnchorElement) || enlace.hasAttribute('download')) return;
      if (enlace.target && enlace.target !== '_self') return;
      const url = new URL(enlace.href, window.location.href);
      // Otro sitio: lo cubre beforeunload
      if (url.origin !== window.location.origin) return;
      if (url.pathname === window.location.pathname) return;
      evento.preventDefault();
      evento.stopPropagation();
      setDestino(`${url.pathname}${url.search}${url.hash}`);
    };

    window.addEventListener('beforeunload', antesDeDescargar);
    document.addEventListener('click', alHacerClic, true);
    return () => {
      window.removeEventListener('beforeunload', antesDeDescargar);
      document.removeEventListener('click', alHacerClic, true);
    };
  }, [activo]);

  const confirmar = useCallback(() => {
    setDestino(null);
    if (destino) navigate(destino);
  }, [destino, navigate]);

  const cancelar = useCallback(() => setDestino(null), []);

  return { destino, confirmar, cancelar };
}
