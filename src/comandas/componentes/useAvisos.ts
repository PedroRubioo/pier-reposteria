import { useCallback, useEffect, useRef, useState } from 'react';

// Avisos breves (toasts) de las pantallas de comandas. Se muestran en
// RegionAvisos, que es una región viva: el lector de pantalla los anuncia.

export type TipoAviso = 'exito' | 'error' | 'info';

export interface Aviso {
  id: number;
  mensaje: string;
  tipo: TipoAviso;
  /** Lista opcional, p. ej. las advertencias que devuelve el backend */
  detalles: string[];
}

/** Lo que dura en pantalla: un error o una lista de advertencias necesitan más tiempo de lectura */
const duracion = (aviso: Aviso): number => {
  if (aviso.detalles.length > 0) return 10000;
  return aviso.tipo === 'exito' ? 4500 : 7000;
};

export function useAvisos() {
  const [aviso, setAviso] = useState<Aviso | null>(null);
  const consecutivo = useRef(0);

  const cerrar = useCallback(() => setAviso(null), []);

  const mostrar = useCallback((mensaje: string, tipo: TipoAviso = 'exito', detalles: string[] = []) => {
    consecutivo.current += 1;
    setAviso({ id: consecutivo.current, mensaje, tipo, detalles });
  }, []);

  // Cada aviso se retira solo; uno nuevo reinicia la cuenta
  useEffect(() => {
    if (!aviso) return;
    const temporizador = window.setTimeout(() => setAviso(null), duracion(aviso));
    return () => window.clearTimeout(temporizador);
  }, [aviso]);

  return { aviso, mostrar, cerrar };
}
