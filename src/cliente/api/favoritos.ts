import { ErrorApi, pedirApi } from './http';

// Favoritos del cliente (GET /api/favoritos/ids, POST y DELETE
// /api/favoritos/:productoId). Quitar uno que ya no estaba (404) cuenta
// como logrado: el estado que se quería ya es el del servidor.

export async function obtenerIdsFavoritos(signal?: AbortSignal): Promise<number[]> {
  const { ids } = await pedirApi<{ success: true; ids: number[] }>('/api/favoritos/ids', { signal });
  return ids;
}

export async function guardarFavorito(productoId: number): Promise<void> {
  await pedirApi<{ success: true }>(`/api/favoritos/${productoId}`, { metodo: 'POST' });
}

export async function quitarFavorito(productoId: number): Promise<void> {
  try {
    await pedirApi<{ success: true }>(`/api/favoritos/${productoId}`, { metodo: 'DELETE' });
  } catch (error) {
    if (error instanceof ErrorApi && error.status === 404) return;
    throw error;
  }
}
