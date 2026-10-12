// Memoria del feed en sessionStorage. Al irse a otra página (p. ej. abrir un
// producto) se guarda lo cargado y la posición; al volver antes de 10
// minutos el feed sigue donde se dejó en vez de empezar de cero. Se lee una
// sola vez: si después se recarga la pestaña, llega un feed nuevo. Todo con
// try/catch: en modo privado o con el almacenamiento bloqueado simplemente
// no hay memoria.
import type { EstadoFeed } from './estado';
import type { PosicionFeed } from './posicion';
import type { CursorFeed, ProductoSugerido, PromocionFeed, PublicacionFeed } from './tipos';

const CLAVE_MEMORIA = 'pier_feed_inicio';
const VERSION_MEMORIA = 1;
const VIGENCIA_MS = 10 * 60 * 1000;

export interface MemoriaFeed {
  estado: EstadoFeed;
  posicion: PosicionFeed;
}

const esObjeto = (valor: unknown): valor is Record<string, unknown> =>
  typeof valor === 'object' && valor !== null && !Array.isArray(valor);

const esNumero = (valor: unknown): valor is number => typeof valor === 'number' && Number.isFinite(valor);

/** Lista de objetos con id numérico (lo mínimo para pintarlos sin romper) */
function listaConId<T>(valor: unknown): T[] | null {
  if (!Array.isArray(valor)) return null;
  return valor.every((elemento) => esObjeto(elemento) && esNumero(elemento.id)) ? (valor as T[]) : null;
}

function leerCursor(valor: unknown): CursorFeed | null | undefined {
  if (valor === null) return null;
  if (esObjeto(valor) && typeof valor.antes === 'string' && esNumero(valor.antes_id)) {
    return { antes: valor.antes, antes_id: valor.antes_id };
  }
  return undefined;
}

function leerEstado(valor: unknown): EstadoFeed | null {
  if (!esObjeto(valor)) return null;
  const publicaciones = listaConId<PublicacionFeed>(valor.publicaciones);
  const promociones = listaConId<PromocionFeed>(valor.promociones);
  const sugerencias = listaConId<ProductoSugerido>(valor.sugerencias);
  const siguiente = leerCursor(valor.siguiente);
  if (!publicaciones || !promociones || !sugerencias || siguiente === undefined) return null;
  if (typeof valor.feed_terminado !== 'boolean' || typeof valor.sugerencias_terminadas !== 'boolean') return null;
  if (!esNumero(valor.pagina_sugerencias)) return null;
  return {
    publicaciones,
    siguiente,
    feed_terminado: valor.feed_terminado,
    promociones,
    sugerencias,
    pagina_sugerencias: valor.pagina_sugerencias,
    sugerencias_terminadas: valor.sugerencias_terminadas,
  };
}

function leerPosicion(valor: unknown): PosicionFeed | null {
  if (!esObjeto(valor) || !esNumero(valor.desplazamiento) || !esNumero(valor.scroll_y)) return null;
  if (valor.ancla !== null && typeof valor.ancla !== 'string') return null;
  return { ancla: valor.ancla, desplazamiento: valor.desplazamiento, scroll_y: valor.scroll_y };
}

/** El feed que dejó esta misma persona hace menos de 10 min, o null */
export function leerMemoria(usuario: string): MemoriaFeed | null {
  if (!usuario) return null;
  try {
    const crudo = sessionStorage.getItem(CLAVE_MEMORIA);
    if (!crudo) return null;
    const datos: unknown = JSON.parse(crudo);
    // Otra cuenta en la misma pestaña no hereda el feed (ni sus corazones)
    if (!esObjeto(datos) || datos.version !== VERSION_MEMORIA || datos.usuario !== usuario) return null;
    const edad = Date.now() - (esNumero(datos.guardado_en) ? datos.guardado_en : 0);
    if (edad < 0 || edad > VIGENCIA_MS) return null;
    const estado = leerEstado(datos.estado);
    const posicion = leerPosicion(datos.posicion);
    return estado && posicion ? { estado, posicion } : null;
  } catch {
    return null;
  }
}

export function guardarMemoria(usuario: string, memoria: MemoriaFeed): void {
  if (!usuario) return;
  try {
    sessionStorage.setItem(
      CLAVE_MEMORIA,
      JSON.stringify({ version: VERSION_MEMORIA, usuario, guardado_en: Date.now(), ...memoria }),
    );
  } catch {
    // sin espacio o sin almacenamiento: al volver, el feed empieza de cero
  }
}

export function borrarMemoria(): void {
  try {
    sessionStorage.removeItem(CLAVE_MEMORIA);
  } catch {
    // sin almacenamiento disponible: no hay nada que borrar
  }
}
