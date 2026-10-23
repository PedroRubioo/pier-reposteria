// =====================================================================
// POST, PUT y DELETE de la API (Diseno_PWA.md §2.3, rutas 8 y 9):
//  8. las operaciones de ENCOLABLES: red o cola (202), ver cola.ts;
//  9. las demás: red; sin red, JSON 503 SIN_CONEXION_ACCION y nada se guarda.
// Autenticación, pagos y subidas pasan de largo (no se registran).
// =====================================================================
import { registerRoute } from 'workbox-routing';
import type { RouteHandlerCallbackOptions } from 'workbox-core/types';
import { buscarEncolable, pasaDeLargo } from '../rutasApi';
import { API_ORIGIN } from './nombres';
import { respuestaSinConexion } from './respuestas';
import { encolarOEnviar } from './cola';

const METODOS = ['POST', 'PUT', 'DELETE'] as const;

async function manejarMutacion({ request, url, event }: RouteHandlerCallbackOptions): Promise<Response> {
  const encolable = buscarEncolable(request.method, url.pathname);
  if (encolable) return encolarOEnviar(request, encolable, event);
  try {
    return await fetch(request);
  } catch {
    return respuestaSinConexion('SIN_CONEXION_ACCION');
  }
}

/** Rutas 8 y 9: un registerRoute por método */
export function registrarMutaciones(): void {
  for (const metodo of METODOS) {
    registerRoute(({ url }) => url.origin === API_ORIGIN && !pasaDeLargo(url.pathname), manejarMutacion, metodo);
  }
}
