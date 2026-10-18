import { useCallback, useEffect, useState } from 'react';

// Peticiones de las páginas técnicas del grupo Sistema (Seguridad BD y
// Monitoreo BD): llevan el token de la sesión y, si algo falla, devuelven un
// mensaje en español (el del servidor o uno claro), nunca un "HTTP 500" suelto.

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export const SIN_CONEXION = 'No hay conexión con el servidor. Revisa tu internet e inténtalo de nuevo.';

export type Cuerpo = Record<string, unknown>;

export const esObjeto = (valor: unknown): valor is Cuerpo =>
  typeof valor === 'object' && valor !== null && !Array.isArray(valor);

export const mensajeDe = (error: unknown): string => (error instanceof Error ? error.message : SIN_CONEXION);

/** La respuesta JSON si salió bien; si no, un Error con el mensaje para mostrar */
export async function pedirJson(ruta: string, opciones: RequestInit = {}): Promise<Cuerpo> {
  let respuesta: Response;
  try {
    respuesta = await fetch(`${API_URL}${ruta}`, {
      ...opciones,
      headers: {
        Authorization: `Bearer ${localStorage.getItem('pierreposteria_token')}`,
        'Content-Type': 'application/json',
      },
    });
  } catch (error) {
    if (opciones.signal?.aborted) throw error;
    throw new Error(SIN_CONEXION);
  }
  const datos: unknown = await respuesta.json().catch(() => null);
  const cuerpo = esObjeto(datos) ? datos : {};
  if (!respuesta.ok || cuerpo.success === false) {
    const mensaje = typeof cuerpo.message === 'string' ? cuerpo.message : '';
    throw new Error(mensaje || `El servidor respondió con un error (${respuesta.status}).`);
  }
  return cuerpo;
}

/** Lista que viene en `cuerpo[llave]` (vacía si no llegó) */
export const listaDe = <T>(cuerpo: Cuerpo, llave: string): T[] => {
  const valor = cuerpo[llave];
  return Array.isArray(valor) ? (valor as T[]) : [];
};

export interface Consulta<T> {
  /** null hasta la primera respuesta buena; al recargar se conserva lo anterior */
  datos: T | null;
  error: string | null;
  cargando: boolean;
  recargar: () => void;
}

/**
 * GET al montar y con recargar(). Con `ruta` null no pide nada (p. ej. una
 * pestaña cerrada) y conserva lo último que tenía. `leer` saca los datos del
 * cuerpo y debe ser estable (definida fuera del componente).
 */
export function useConsulta<T>(ruta: string | null, leer: (cuerpo: Cuerpo) => T): Consulta<T> {
  const [datos, setDatos] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(ruta !== null);
  const [vuelta, setVuelta] = useState(0);

  useEffect(() => {
    if (ruta === null) return;
    const control = new AbortController();
    setCargando(true);
    setError(null);
    pedirJson(ruta, { signal: control.signal })
      .then((cuerpo) => setDatos(leer(cuerpo)))
      .catch((causa: unknown) => {
        if (!control.signal.aborted) setError(mensajeDe(causa));
      })
      .finally(() => {
        if (!control.signal.aborted) setCargando(false);
      });
    return () => control.abort();
  }, [ruta, leer, vuelta]);

  const recargar = useCallback(() => setVuelta((n) => n + 1), []);

  return { datos, error, cargando, recargar };
}
