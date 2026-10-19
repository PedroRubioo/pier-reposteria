import { useCallback, useEffect, useRef, useState } from 'react';
import { useAutoRefresh } from '../../hooks/useAutoRefresh';
import { esCancelacion, mensajeError } from './http';

// Cargas con estado (Diseno_Panel_Cliente.md §4.0). La primera carga marca
// `cargando`; si falla, `error` (nunca un estado vacío: un 500 o el servidor
// dormido no deben verse como «no tienes nada»). Los refrescos (con
// useAutoRefresh, sin modificarlo) son silenciosos y conservan los datos si
// fallan. Aborta al desmontar o al cambiar las dependencias.

export interface Recurso<T> {
  datos: T | null;
  error: string | null;
  cargando: boolean;
  /** Vuelve a pedir: con datos, en silencio; sin datos (p. ej. «Reintentar»), con `cargando` */
  recargar: () => void;
  /** Cambia los datos en memoria (actualizaciones optimistas) sin volver a pedir */
  actualizar: (cambio: (datos: T) => T) => void;
}

interface OpcionesRecurso {
  /** Refresco automático silencioso cada N ms (también al volver a la pestaña) */
  refrescoMs?: number;
}

interface Estado<T> {
  datos: T | null;
  error: string | null;
  cargando: boolean;
}

/** Sin refresco pedido, el intervalo de useAutoRefresh queda en un día y el callback no hace nada */
const SIN_REFRESCO_MS = 86_400_000;

export function useRecurso<T>(
  cargar: (signal: AbortSignal) => Promise<T>,
  dependencias: readonly unknown[],
  opciones: OpcionesRecurso = {},
): Recurso<T> {
  const [estado, setEstado] = useState<Estado<T>>({ datos: null, error: null, cargando: true });
  const cargarRef = useRef(cargar);
  const estadoRef = useRef(estado);
  const enCurso = useRef<AbortController | null>(null);
  const refrescoMs = opciones.refrescoMs;

  useEffect(() => {
    cargarRef.current = cargar;
    estadoRef.current = estado;
  });

  const ejecutar = useCallback((silencioso: boolean) => {
    enCurso.current?.abort();
    const control = new AbortController();
    enCurso.current = control;
    if (!silencioso) {
      setEstado((previo) =>
        previo.cargando && previo.error === null ? previo : { datos: previo.datos, error: null, cargando: true },
      );
    }

    cargarRef.current(control.signal)
      .then((datos) => {
        if (control.signal.aborted) return;
        setEstado({ datos, error: null, cargando: false });
      })
      .catch((error: unknown) => {
        if (control.signal.aborted || esCancelacion(error)) return;
        setEstado((previo) =>
          silencioso && previo.datos !== null
            ? { ...previo, cargando: false }
            : { datos: previo.datos, error: mensajeError(error), cargando: false },
        );
      });
  }, []);

  // Primera carga y cada cambio de dependencias: un recurso nuevo
  useEffect(() => {
    setEstado((previo) =>
      previo.cargando && previo.datos === null && previo.error === null
        ? previo
        : { datos: null, error: null, cargando: true },
    );
    ejecutar(false);
    return () => enCurso.current?.abort();
    // Las dependencias las da quien llama, como en useEffect
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, dependencias);

  useAutoRefresh(() => {
    if (!refrescoMs || estadoRef.current.cargando) return;
    ejecutar(true);
  }, refrescoMs ?? SIN_REFRESCO_MS);

  const recargar = useCallback(() => {
    ejecutar(estadoRef.current.datos !== null);
  }, [ejecutar]);

  const actualizar = useCallback((cambio: (datos: T) => T) => {
    setEstado((previo) => (previo.datos === null ? previo : { ...previo, datos: cambio(previo.datos) }));
  }, []);

  return { datos: estado.datos, error: estado.error, cargando: estado.cargando, recargar, actualizar };
}
