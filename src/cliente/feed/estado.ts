// Estado del feed del inicio y cómo se arma lo que se pinta: las
// publicaciones y, al acabarse, las sugerencias en bloques de 6. Las
// promociones ya no se intercalan: se ven arriba (teléfono) o al lado
// (escritorio) en el Inicio. Es una función pura: da lo mismo con datos
// recién pedidos que con el feed restaurado de la memoria de la pestaña.
import type { CursorFeed, ProductoSugerido, PublicacionFeed } from './tipos';

export interface EstadoFeed {
  publicaciones: PublicacionFeed[];
  siguiente: CursorFeed | null;
  /** El servidor ya no tiene publicaciones más viejas */
  feed_terminado: boolean;
  sugerencias: ProductoSugerido[];
  /** Última página de sugerencias pedida (0 = ninguna) */
  pagina_sugerencias: number;
  sugerencias_terminadas: boolean;
}

export const ESTADO_INICIAL: EstadoFeed = {
  publicaciones: [],
  siguiente: null,
  feed_terminado: false,
  sugerencias: [],
  pagina_sugerencias: 0,
  sugerencias_terminadas: false,
};

export type FaseFeed = 'publicaciones' | 'sugerencias' | 'fin';

export const faseDe = (estado: EstadoFeed): FaseFeed =>
  !estado.feed_terminado ? 'publicaciones' : !estado.sugerencias_terminadas ? 'sugerencias' : 'fin';

/** Ya llegó la primera página del feed (aunque viniera vacía) */
export const feedIniciado = (estado: EstadoFeed): boolean =>
  estado.publicaciones.length > 0 || estado.feed_terminado;

export type TipoAviso = 'exito' | 'error';
export type Avisar = (texto: string, tipo: TipoAviso) => void;

/** Cambio a una publicación calculado sobre su valor más reciente */
export type CambioPublicacion = (publicacion: PublicacionFeed) => Partial<PublicacionFeed>;

/** Productos por bloque de la rejilla de sugerencias */
export const SUGERENCIAS_POR_BLOQUE = 6;

export type ElementoFeed =
  | { tipo: 'publicacion'; clave: string; publicacion: PublicacionFeed }
  | { tipo: 'sugerencias'; clave: string; productos: ProductoSugerido[]; primero: boolean };

export function componerFeed(estado: EstadoFeed): ElementoFeed[] {
  const elementos: ElementoFeed[] = estado.publicaciones.map((publicacion) => ({
    tipo: 'publicacion',
    clave: `pub-${publicacion.id}`,
    publicacion,
  }));
  if (!estado.feed_terminado) return elementos;

  // La clave es la del primer producto del bloque: si la siguiente página
  // completa un bloque a medias, el bloque crece en su lugar (no se vuelve a montar)
  for (let i = 0; i < estado.sugerencias.length; i += SUGERENCIAS_POR_BLOQUE) {
    const productos = estado.sugerencias.slice(i, i + SUGERENCIAS_POR_BLOQUE);
    elementos.push({ tipo: 'sugerencias', clave: `sug-${productos[0].id}`, productos, primero: i === 0 });
  }
  return elementos;
}

/**
 * Agrega a `base` los elementos nuevos que no estén ya (por id) ni en
 * `excluir`, respetando el orden. Devuelve la misma lista si no hubo nada
 * nuevo.
 */
export function unirSinRepetir<T extends { id: number }>(base: T[], nuevos: T[], excluir: Iterable<number> = []): T[] {
  const vistos = new Set<number>(excluir);
  base.forEach((elemento) => vistos.add(elemento.id));
  const agregados: T[] = [];
  for (const elemento of nuevos) {
    if (vistos.has(elemento.id)) continue;
    vistos.add(elemento.id);
    agregados.push(elemento);
  }
  return agregados.length > 0 ? [...base, ...agregados] : base;
}
