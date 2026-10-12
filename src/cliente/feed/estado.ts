// Estado del feed del inicio y cómo se arma lo que se pinta: las
// publicaciones con una promoción después de cada 5 (como los anuncios de
// Facebook) y, al acabarse, las sugerencias en bloques de 6 con las
// promociones que falten. Ninguna promoción se repite. Es una función pura:
// da lo mismo con datos recién pedidos que con el feed restaurado de la
// memoria de la pestaña.
import type { CursorFeed, ProductoSugerido, PromocionFeed, PublicacionFeed } from './tipos';

export interface EstadoFeed {
  publicaciones: PublicacionFeed[];
  siguiente: CursorFeed | null;
  /** El servidor ya no tiene publicaciones más viejas */
  feed_terminado: boolean;
  promociones: PromocionFeed[];
  sugerencias: ProductoSugerido[];
  /** Última página de sugerencias pedida (0 = ninguna) */
  pagina_sugerencias: number;
  sugerencias_terminadas: boolean;
}

export const ESTADO_INICIAL: EstadoFeed = {
  publicaciones: [],
  siguiente: null,
  feed_terminado: false,
  promociones: [],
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

export interface Aviso {
  id: number;
  texto: string;
  tipo: TipoAviso;
}

/** Cambio a una publicación calculado sobre su valor más reciente */
export type CambioPublicacion = (publicacion: PublicacionFeed) => Partial<PublicacionFeed>;

/** Una promoción después de cada tantas publicaciones */
export const PUBLICACIONES_POR_PROMOCION = 5;
/** Productos por bloque de la rejilla "Te podría gustar" */
export const SUGERENCIAS_POR_BLOQUE = 6;

export type ElementoFeed =
  | { tipo: 'publicacion'; clave: string; publicacion: PublicacionFeed }
  | { tipo: 'promocion'; clave: string; promocion: PromocionFeed }
  | { tipo: 'sugerencias'; clave: string; productos: ProductoSugerido[]; primero: boolean };

export function componerFeed(estado: EstadoFeed): ElementoFeed[] {
  const elementos: ElementoFeed[] = [];
  const { promociones } = estado;
  let usadas = 0;

  // Las promociones se van tomando en orden y cada una sale una sola vez
  const intercalarPromocion = () => {
    if (usadas >= promociones.length) return;
    const promocion = promociones[usadas];
    usadas += 1;
    elementos.push({ tipo: 'promocion', clave: `promo-${promocion.id}`, promocion });
  };

  estado.publicaciones.forEach((publicacion, i) => {
    elementos.push({ tipo: 'publicacion', clave: `pub-${publicacion.id}`, publicacion });
    if ((i + 1) % PUBLICACIONES_POR_PROMOCION === 0) intercalarPromocion();
  });
  if (!estado.feed_terminado) return elementos;

  for (let i = 0; i < estado.sugerencias.length; i += SUGERENCIAS_POR_BLOQUE) {
    const productos = estado.sugerencias.slice(i, i + SUGERENCIAS_POR_BLOQUE);
    elementos.push({ tipo: 'sugerencias', clave: `sug-${productos[0].id}`, productos, primero: i === 0 });
    // Solo tras un bloque completo (o el último): si el bloque todavía va a
    // crecer con la siguiente página, la promoción no brinca de lugar
    if (productos.length === SUGERENCIAS_POR_BLOQUE || estado.sugerencias_terminadas) intercalarPromocion();
  }

  // Al final del todo salen las promociones que no alcanzaron lugar
  if (estado.sugerencias_terminadas) {
    while (usadas < promociones.length) intercalarPromocion();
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
