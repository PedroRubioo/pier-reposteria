import { useCallback, useState } from 'react';
import { URL_API, avisarCarritoActualizado, leerToken } from './api';
import type { Avisar } from './estado';

// "Agregar" desde el feed (promociones y sugerencias): el mismo POST
// /api/carrito del catálogo, 1 pieza chica. Al lograrlo avisa al encabezado
// para que el contador del carrito cambie al instante.

/** Devuelve el mensaje del servidor; lanza Error con un texto para la persona */
export async function agregarAlCarrito(productoId: number): Promise<string> {
  const cabeceras: Record<string, string> = { 'Content-Type': 'application/json' };
  const token = leerToken();
  if (token) cabeceras.Authorization = `Bearer ${token}`;

  let respuesta: Response;
  try {
    respuesta = await fetch(`${URL_API}/api/carrito`, {
      method: 'POST',
      headers: cabeceras,
      body: JSON.stringify({ producto_id: productoId, cantidad: 1, tamano: 'chico' }),
    });
  } catch {
    throw new Error('No hay conexión con el servidor. Revisa tu internet e inténtalo de nuevo.');
  }

  let datos: Record<string, unknown> = {};
  try {
    datos = (await respuesta.json()) as Record<string, unknown>;
  } catch {
    datos = {};
  }
  const mensaje = typeof datos.message === 'string' ? datos.message : '';

  if (!respuesta.ok || datos.success !== true) {
    if (respuesta.status === 401) throw new Error('Tu sesión terminó. Vuelve a iniciar sesión.');
    throw new Error(mensaje || 'No se pudo agregar al carrito. Inténtalo de nuevo.');
  }
  avisarCarritoActualizado();
  return mensaje || 'Se agregó al carrito';
}

/** Estado del botón "Agregar": qué producto se está agregando (o null) */
export function useAgregarAlCarrito(onAviso: Avisar) {
  const [agregando, setAgregando] = useState<number | null>(null);

  const agregar = useCallback(
    async (productoId: number) => {
      setAgregando(productoId);
      try {
        onAviso(await agregarAlCarrito(productoId), 'exito');
      } catch (error) {
        onAviso(error instanceof Error ? error.message : 'No se pudo agregar al carrito.', 'error');
      } finally {
        setAgregando(null);
      }
    },
    [onAviso],
  );

  return { agregando, agregar };
}
