import { useCallback, useEffect, useRef, useState } from 'react';

// Avisos breves (toasts) de la página de publicaciones. Se muestran en
// RegionAvisos, que es una región viva: el lector de pantalla los anuncia.

export type TipoAviso = 'exito' | 'error' | 'info';

export interface Aviso {
  id: number;
  mensaje: string;
  tipo: TipoAviso;
}

export type MostrarAviso = (mensaje: string, tipo?: TipoAviso) => void;

export function useAvisos() {
  const [aviso, setAviso] = useState<Aviso | null>(null);
  const consecutivo = useRef(0);

  const cerrar = useCallback(() => setAviso(null), []);

  const mostrar = useCallback<MostrarAviso>((mensaje, tipo = 'exito') => {
    consecutivo.current += 1;
    setAviso({ id: consecutivo.current, mensaje, tipo });
  }, []);

  // Cada aviso se retira solo (un error dura más: hay que leerlo); uno nuevo reinicia la cuenta
  useEffect(() => {
    if (!aviso) return;
    const temporizador = window.setTimeout(() => setAviso(null), aviso.tipo === 'exito' ? 4500 : 7000);
    return () => window.clearTimeout(temporizador);
  }, [aviso]);

  return { aviso, mostrar, cerrar };
}
