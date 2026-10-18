import { BLOQUES, esIdBloque, IDS_BLOQUES, normalizarBloque, valorBase } from '../../../sitio/catalogo';
import type { ContenidoSitio, IdBloque, Seccion } from '../../../sitio/catalogo';
import type { ErrorCampoContenido } from '../../../sitio/api';
import { esObjeto, formaCompatible } from '../../../sitio/normalizar';
import type { IdPagina } from '../../../sitio/tipos';

// Estado del editor del sitio (Diseno_Editor_Sitio.md §3.3): el borrador
// (bloques editados y aún sin publicar), su copia en localStorage para que
// sobreviva a recargar, qué bloques cambiaron de verdad respecto a lo
// publicado y los errores que devolvió el backend campo por campo.

/** Paso de la ruta de un campo dentro de su bloque: clave de objeto o índice de lista */
export type Segmento = string | number;

/** Valor completo de cada bloque editado, tal como está en el formulario */
export type Borrador = Partial<Record<IdBloque, unknown>>;

/** Errores del backend de un bloque por ruta del campo ('tarjetas.2.titulo'; '' = el bloque entero) */
export type ErroresCampo = Readonly<Record<string, string>>;

export type ErroresBloques = Partial<Record<IdBloque, ErroresCampo>>;

/** ['tarjetas', 2, 'titulo'] → 'tarjetas.2.titulo': la forma del campo en los errores del backend */
export const rutaATexto = (ruta: readonly Segmento[]): string => ruta.join('.');

/** Copia de `valor` con `cambio` aplicado en `ruta` (el original no se toca) */
export function aplicarEnRuta(valor: unknown, ruta: readonly Segmento[], cambio: (actual: unknown) => unknown): unknown {
  if (ruta.length === 0) return cambio(valor);
  const [paso, ...resto] = ruta;
  if (typeof paso === 'number') {
    const lista: unknown[] = Array.isArray(valor) ? valor.slice() : [];
    lista[paso] = aplicarEnRuta(lista[paso], resto, cambio);
    return lista;
  }
  const objeto: Record<string, unknown> = esObjeto(valor) ? { ...valor } : {};
  objeto[paso] = aplicarEnRuta(objeto[paso], resto, cambio);
  return objeto;
}

// ---------------------------------------------------------------------
// Copia en localStorage
// ---------------------------------------------------------------------

const CLAVE_BORRADOR = 'pier_editor_sitio_borrador';
const VERSION_BORRADOR = 1;

/** Una clave por persona: dos cuentas de dirección en la misma computadora no mezclan borradores */
export const claveBorrador = (usuario: string | number | undefined): string =>
  usuario === undefined ? CLAVE_BORRADOR : `${CLAVE_BORRADOR}:${usuario}`;

/** Borrador guardado en este equipo; lo que no tenga la forma de su bloque se ignora */
export function leerBorradorGuardado(clave: string): Borrador {
  try {
    const crudo = localStorage.getItem(clave);
    if (!crudo) return {};
    const datos: unknown = JSON.parse(crudo);
    if (!esObjeto(datos) || datos.version !== VERSION_BORRADOR || !esObjeto(datos.bloques)) return {};
    const borrador: Borrador = {};
    for (const [id, valor] of Object.entries(datos.bloques)) {
      if (esIdBloque(id) && formaCompatible(BLOQUES[id].esquema, valor)) borrador[id] = normalizarBloque(id, valor);
    }
    return borrador;
  } catch {
    return {};
  }
}

export function guardarBorrador(clave: string, borrador: Borrador): void {
  try {
    if (Object.keys(borrador).length === 0) localStorage.removeItem(clave);
    else localStorage.setItem(clave, JSON.stringify({ version: VERSION_BORRADOR, bloques: borrador }));
  } catch {
    // Almacenamiento lleno o bloqueado: el borrador sigue en memoria
  }
}

// ---------------------------------------------------------------------
// Cambios y errores
// ---------------------------------------------------------------------

/**
 * Bloques del borrador que de verdad difieren de lo publicado (ambos
 * normalizados), en el orden del catálogo. Son los que se publican.
 */
export function bloquesCambiados(borrador: Borrador, contenido: ContenidoSitio): IdBloque[] {
  return IDS_BLOQUES.filter(
    (id) =>
      borrador[id] !== undefined &&
      JSON.stringify(normalizarBloque(id, borrador[id])) !== JSON.stringify(valorBase(id, contenido)),
  );
}

/** Errores de un 400 de PUT agrupados por bloque y ruta (el primero de cada campo) */
export function agruparErrores(errores: readonly ErrorCampoContenido[]): ErroresBloques {
  const agrupados: Partial<Record<IdBloque, Record<string, string>>> = {};
  for (const { bloque, campo, mensaje } of errores) {
    if (!esIdBloque(bloque)) continue;
    const delBloque = (agrupados[bloque] ??= {});
    if (delBloque[campo] === undefined) delBloque[campo] = mensaje;
  }
  return agrupados;
}

/**
 * Quita los errores de un campo que se acaba de editar. `conHijos`: también
 * los de adentro (al agregar, quitar o mover elementos los índices cambian).
 * Si no había nada que quitar devuelve el mismo objeto.
 */
export function quitarErrores(errores: ErroresBloques, id: IdBloque, ruta: string, conHijos: boolean): ErroresBloques {
  const delBloque = errores[id];
  if (!delBloque) return errores;
  const prefijo = `${ruta}.`;
  const restantes = Object.entries(delBloque).filter(
    ([campo]) => campo !== ruta && !(conHijos && (ruta === '' || campo.startsWith(prefijo))),
  );
  if (restantes.length === Object.keys(delBloque).length) return errores;
  const siguiente: ErroresBloques = { ...errores };
  if (restantes.length === 0) delete siguiente[id];
  else siguiente[id] = Object.fromEntries(restantes);
  return siguiente;
}

/** ¿La sección se ve en esa página? (la del pie, en todas) */
export const seccionVisibleEn = (seccion: Seccion, pagina: IdPagina | null): boolean =>
  seccion.pagina === null ||
  (pagina !== null && (seccion.pagina === pagina || (seccion.tambienEn?.includes(pagina) ?? false)));
