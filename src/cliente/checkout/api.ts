import { pedirApi } from '../api/http';
import { aNumero } from '../api/tipos';
import { legible } from '../utilidades/texto';
import type { ColoniaCobertura, Direccion, IntentCreado, Modalidad } from './tipos';

// Llamadas del checkout: libreta de direcciones, colonias con cobertura y el
// intent de pago (Diseno_Panel_Cliente.md §4.5). El registro del pedido
// después de cobrar vive en pagoPendiente.ts.

interface DireccionCruda {
  id: number;
  alias: string;
  calle_numero: string;
  colonia: string;
  referencias: string | null;
  telefono_contacto: string | null;
  lat: string | number | null;
  lng: string | number | null;
  zona_nombre: string | null;
  tarifa: string | number | null;
}

const aDireccion = (d: DireccionCruda): Direccion => ({
  id: d.id,
  alias: legible(d.alias),
  calle_numero: legible(d.calle_numero),
  colonia: legible(d.colonia),
  referencias: legible(d.referencias) || null,
  telefono_contacto: d.telefono_contacto ? d.telefono_contacto.trim() : null,
  lat: aNumero(d.lat),
  lng: aNumero(d.lng),
  zona_nombre: legible(d.zona_nombre) || null,
  tarifa: aNumero(d.tarifa),
});

export async function obtenerDirecciones(signal?: AbortSignal): Promise<Direccion[]> {
  const { direcciones } = await pedirApi<{ success: true; direcciones: DireccionCruda[] }>('/api/direcciones', { signal });
  return direcciones.map(aDireccion);
}

export interface DatosDireccion {
  alias: string;
  calle_numero: string;
  colonia: string;
  referencias: string;
  telefono_contacto: string;
  lat: number;
  lng: number;
}

/** POST (nueva) o PUT (editar). Devuelve el id guardado */
export async function guardarDireccion(datos: DatosDireccion, id: number | null): Promise<number> {
  const { direccion } = await pedirApi<{ success: true; direccion: { id: number } }>(
    id === null ? '/api/direcciones' : `/api/direcciones/${id}`,
    { metodo: id === null ? 'POST' : 'PUT', cuerpo: datos },
  );
  return direccion.id;
}

export async function borrarDireccion(id: number): Promise<void> {
  await pedirApi<{ success: true }>(`/api/direcciones/${id}`, { metodo: 'DELETE' });
}

interface ColoniaCruda {
  colonia: string;
  zona: string;
  tarifa: string | number;
}

/** GET /api/zonas-envio/colonias (público) */
export async function obtenerColonias(signal?: AbortSignal): Promise<ColoniaCobertura[]> {
  const { colonias } = await pedirApi<{ success: true; colonias: ColoniaCruda[] }>('/api/zonas-envio/colonias', { signal });
  return colonias.map((c) => ({ colonia: legible(c.colonia), zona: legible(c.zona), tarifa: aNumero(c.tarifa) ?? 0 }));
}

interface IntentCrudo {
  success: true;
  clientSecret: string;
  publishableKey: string;
  subtotal: number | string;
  costo_envio: number | string;
  total: number | string;
  por_confirmar?: boolean;
  productos_por_confirmar?: string[];
}

/** POST /api/pagos/crear-intent: el servidor calcula subtotal, envío y total */
export async function crearIntent(datos: {
  tipo_entrega: Modalidad;
  direccion_id: number | null;
  horario_recogida: string | null;
}): Promise<IntentCreado> {
  const r = await pedirApi<IntentCrudo>('/api/pagos/crear-intent', { metodo: 'POST', cuerpo: datos });
  return {
    clientSecret: r.clientSecret,
    publishableKey: r.publishableKey,
    subtotal: aNumero(r.subtotal) ?? 0,
    costo_envio: aNumero(r.costo_envio) ?? 0,
    total: aNumero(r.total) ?? 0,
    por_confirmar: r.por_confirmar === true,
    productos_por_confirmar: (r.productos_por_confirmar ?? []).map((nombre) => legible(nombre)),
  };
}
