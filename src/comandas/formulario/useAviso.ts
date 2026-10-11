import { useCallback, useEffect, useRef, useState } from 'react';

// Estado de los avisos flotantes (toasts) de las pantallas de comandas.
// Se cierran solos; los que traen acción (p. ej. "Deshacer") duran más
// para dar tiempo de usarla.

export type TipoAviso = 'exito' | 'error' | 'info';

export interface AccionAviso {
  etiqueta: string;
  alHacer: () => void;
}

export interface EstadoAviso {
  id: number;
  mensaje: string;
  tipo: TipoAviso;
  accion: AccionAviso | null;
}

const duracion = (aviso: EstadoAviso): number => (aviso.accion ? 7000 : aviso.tipo === 'error' ? 6000 : 3500);

export function useAviso() {
  const [aviso, setAviso] = useState<EstadoAviso | null>(null);
  const consecutivo = useRef(0);

  const mostrar = useCallback((mensaje: string, tipo: TipoAviso = 'exito', accion: AccionAviso | null = null) => {
    consecutivo.current += 1;
    setAviso({ id: consecutivo.current, mensaje, tipo, accion });
  }, []);

  const cerrar = useCallback(() => setAviso(null), []);

  useEffect(() => {
    if (!aviso) return;
    const temporizador = window.setTimeout(() => {
      setAviso((actual) => (actual?.id === aviso.id ? null : actual));
    }, duracion(aviso));
    return () => window.clearTimeout(temporizador);
  }, [aviso]);

  return { aviso, mostrar, cerrar };
}
