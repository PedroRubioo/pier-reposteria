import type { DefinicionBloque, DefinicionPagina, DefinicionSeccion, IdPagina } from './tipos';
import { formaCompatible, normalizarCampo } from './normalizar';
import { BLOQUES_INICIO } from './bloques/inicio';
import type { InicioFavoritos, InicioPorQue, InicioPromo, InicioTestimonios, SlideCarrusel } from './bloques/inicio';
import { BLOQUES_NOSOTROS } from './bloques/nosotros';
import type { Estadistica, HitoRecorrido, MiembroEquipo, MisionDetalle, NosotrosHistoria } from './bloques/nosotros';
import { BLOQUES_CONOCENOS } from './bloques/conocenos';
import type { FotoGaleria, Perspectiva, VisitaLocal } from './bloques/conocenos';
import { BLOQUES_FAQ } from './bloques/faq';
import type { PreguntaFrecuente } from './bloques/faq';
import { BLOQUES_CONTACTO } from './bloques/contacto';
import type { DireccionContacto, RedesSociales, SucursalHorario } from './bloques/contacto';
import { BLOQUES_LEGALES } from './bloques/legales';
import { BLOQUES_PIE } from './bloques/pie';
import type { MarcaPie } from './bloques/pie';
import type { LlamadoFinal } from './bloques/comunes';

// Catálogo del editor del sitio (Diseno_Editor_Sitio.md §1.1 y §3.1): todos
// los bloques con su tipo, las secciones de cada página y las páginas del
// editor. Es la única fuente de los ids: el backend tiene el mismo catálogo
// (utils/contenidoSitio.js) y valida cada valor campo por campo.

/** Tipo del valor de cada bloque, tal como lo devuelve useBloque */
export interface BloquesSitio {
  'inicio.carrusel': SlideCarrusel[];
  'inicio.por_que': InicioPorQue;
  'inicio.favoritos': InicioFavoritos;
  'inicio.promo': InicioPromo;
  'inicio.testimonios': InicioTestimonios;
  'inicio.llamado': LlamadoFinal;
  'nosotros.historia': NosotrosHistoria;
  'nosotros.estadisticas': Estadistica[];
  'nosotros.mision': string;
  'nosotros.mision_detalle': MisionDetalle;
  'nosotros.valores': string[];
  'nosotros.timeline': HitoRecorrido[];
  'nosotros.equipo': MiembroEquipo[];
  'nosotros.cta': LlamadoFinal;
  'conocenos.galeria': FotoGaleria[];
  'conocenos.perspectivas': Perspectiva[];
  'conocenos.visita': VisitaLocal;
  'faq.preguntas': PreguntaFrecuente[];
  'contacto.telefono': string;
  'contacto.whatsapp': string;
  'contacto.email': string;
  'contacto.direccion': DireccionContacto;
  'contacto.horarios': SucursalHorario[];
  'contacto.redes_sociales': RedesSociales;
  'legales.privacidad': string;
  'legales.terminos': string;
  'legales.reembolsos': string;
  'pie.marca': MarcaPie;
}

export type IdBloque = keyof BloquesSitio;

/** Valores tal como los manda GET /api/contenido (contenido: { [bloque]: valor }) */
export type ContenidoSitio = Readonly<Record<string, unknown>>;

// Record mapeado: si falta un bloque o su valor por defecto no tiene el
// tipo de BloquesSitio, el compilador lo marca
export const BLOQUES: { readonly [K in IdBloque]: DefinicionBloque<BloquesSitio[K]> } = {
  ...BLOQUES_INICIO,
  ...BLOQUES_NOSOTROS,
  ...BLOQUES_CONOCENOS,
  ...BLOQUES_FAQ,
  ...BLOQUES_CONTACTO,
  ...BLOQUES_LEGALES,
  ...BLOQUES_PIE,
};

export const IDS_BLOQUES = Object.keys(BLOQUES) as IdBloque[];

export const esIdBloque = (id: string): id is IdBloque => Object.prototype.hasOwnProperty.call(BLOQUES, id);

// ---------------------------------------------------------------------
// Páginas y secciones
// ---------------------------------------------------------------------

/** Páginas del editor, en el orden de su barra superior */
export const PAGINAS_EDITOR: readonly DefinicionPagina[] = [
  { id: 'inicio', etiqueta: 'Inicio', ruta: '/' },
  { id: 'nosotros', etiqueta: 'Nosotros', ruta: '/nosotros' },
  { id: 'conocenos', etiqueta: 'Nuestro local', ruta: '/conocenos' },
  { id: 'faq', etiqueta: 'Preguntas frecuentes', ruta: '/preguntas-frecuentes' },
  { id: 'contacto', etiqueta: 'Contacto', ruta: '/contacto' },
  { id: 'legales', etiqueta: 'Legales', ruta: '/legales' },
];

export const esIdPagina = (id: string): id is IdPagina => PAGINAS_EDITOR.some((pagina) => pagina.id === id);

/** Página del editor de una ruta pública ('/nosotros' → 'nosotros'); null si no se edita */
export function paginaDeRuta(ruta: string): IdPagina | null {
  const limpia = ruta.length > 1 ? ruta.replace(/\/+$/, '') : ruta;
  return PAGINAS_EDITOR.find((pagina) => pagina.ruta === limpia)?.id ?? null;
}

/**
 * Secciones: lo que el visitante ve como una parte de la página (cada una
 * envuelta en <SeccionEditable seccion="…">) y el formulario que abre su
 * botón "Editar". En el orden en que aparecen en su página. Cada bloque
 * pertenece a exactamente una sección.
 */
export const SECCIONES = {
  // Inicio
  'inicio-carrusel': { id: 'inicio-carrusel', etiqueta: 'Carrusel principal', pagina: 'inicio', bloques: ['inicio.carrusel'] },
  'inicio-promo': { id: 'inicio-promo', etiqueta: 'Promoción', pagina: 'inicio', bloques: ['inicio.promo'] },
  'inicio-por-que': { id: 'inicio-por-que', etiqueta: '¿Por qué elegirnos?', pagina: 'inicio', bloques: ['inicio.por_que'] },
  'inicio-favoritos': { id: 'inicio-favoritos', etiqueta: 'Nuestros favoritos', pagina: 'inicio', bloques: ['inicio.favoritos'] },
  'inicio-testimonios': { id: 'inicio-testimonios', etiqueta: 'Testimonios', pagina: 'inicio', bloques: ['inicio.testimonios'] },
  'inicio-llamado': { id: 'inicio-llamado', etiqueta: 'Llamado final', pagina: 'inicio', bloques: ['inicio.llamado'] },
  // Nosotros
  'nosotros-historia': { id: 'nosotros-historia', etiqueta: 'Historia', pagina: 'nosotros', bloques: ['nosotros.historia'] },
  'nosotros-estadisticas': { id: 'nosotros-estadisticas', etiqueta: 'Estadísticas', pagina: 'nosotros', bloques: ['nosotros.estadisticas'] },
  'nosotros-mision': {
    id: 'nosotros-mision',
    etiqueta: 'Misión',
    pagina: 'nosotros',
    bloques: ['nosotros.mision', 'nosotros.mision_detalle'],
  },
  'nosotros-valores': { id: 'nosotros-valores', etiqueta: 'Valores', pagina: 'nosotros', bloques: ['nosotros.valores'] },
  'nosotros-recorrido': { id: 'nosotros-recorrido', etiqueta: 'Nuestro recorrido', pagina: 'nosotros', bloques: ['nosotros.timeline'] },
  'nosotros-equipo': { id: 'nosotros-equipo', etiqueta: 'Equipo', pagina: 'nosotros', bloques: ['nosotros.equipo'] },
  'nosotros-llamado': { id: 'nosotros-llamado', etiqueta: 'Llamado final', pagina: 'nosotros', bloques: ['nosotros.cta'] },
  // Nuestro local
  'conocenos-recorrido': {
    id: 'conocenos-recorrido',
    etiqueta: 'Recorrido del local',
    pagina: 'conocenos',
    bloques: ['conocenos.galeria', 'conocenos.perspectivas'],
  },
  'conocenos-visita': { id: 'conocenos-visita', etiqueta: 'Visita nuestro local', pagina: 'conocenos', bloques: ['conocenos.visita'] },
  // Preguntas frecuentes
  'faq-preguntas': { id: 'faq-preguntas', etiqueta: 'Preguntas', pagina: 'faq', bloques: ['faq.preguntas'] },
  // Contacto (también en Inicio, FAQ, Legales y el pie)
  'contacto-datos': {
    id: 'contacto-datos',
    etiqueta: 'Datos de contacto',
    pagina: 'contacto',
    tambienEn: ['faq', 'legales'],
    bloques: ['contacto.telefono', 'contacto.whatsapp', 'contacto.email', 'contacto.direccion'],
  },
  'contacto-sucursales': {
    id: 'contacto-sucursales',
    etiqueta: 'Sucursales y horarios',
    pagina: 'contacto',
    tambienEn: ['inicio'],
    bloques: ['contacto.horarios'],
  },
  // Legales: una sección por pestaña
  'legales-privacidad': { id: 'legales-privacidad', etiqueta: 'Aviso de privacidad', pagina: 'legales', bloques: ['legales.privacidad'] },
  'legales-terminos': { id: 'legales-terminos', etiqueta: 'Términos y condiciones', pagina: 'legales', bloques: ['legales.terminos'] },
  'legales-reembolsos': { id: 'legales-reembolsos', etiqueta: 'Política de reembolsos', pagina: 'legales', bloques: ['legales.reembolsos'] },
  // Todas las páginas
  pie: { id: 'pie', etiqueta: 'Pie de página', pagina: null, bloques: ['pie.marca', 'contacto.redes_sociales'] },
} as const satisfies Record<string, DefinicionSeccion<IdBloque>>;

export type IdSeccion = keyof typeof SECCIONES;

export type Seccion = DefinicionSeccion<IdBloque> & { id: IdSeccion };

export const LISTA_SECCIONES: readonly Seccion[] = Object.values(SECCIONES);

export const esIdSeccion = (id: string): id is IdSeccion => Object.prototype.hasOwnProperty.call(SECCIONES, id);

/**
 * Índice de secciones de una página del editor: las suyas, luego las de
 * otra página que también se ven en ella (p. ej. las sucursales en Inicio) y
 * al final el pie, que está en todas.
 */
export function seccionesDePagina(pagina: IdPagina): Seccion[] {
  const propias = LISTA_SECCIONES.filter((seccion) => seccion.pagina === pagina);
  const compartidas = LISTA_SECCIONES.filter(
    (seccion) => seccion.pagina !== pagina && seccion.pagina !== null && seccion.tambienEn?.includes(pagina),
  );
  const generales = LISTA_SECCIONES.filter((seccion) => seccion.pagina === null);
  return [...propias, ...compartidas, ...generales];
}

const SECCION_DE_BLOQUE = new Map<IdBloque, IdSeccion>(
  LISTA_SECCIONES.flatMap((seccion) => seccion.bloques.map((bloque): [IdBloque, IdSeccion] => [bloque, seccion.id])),
);

/** Sección que edita un bloque (p. ej. para abrir la de un error del backend) */
export const seccionDeBloque = (id: IdBloque): IdSeccion | null => SECCION_DE_BLOQUE.get(id) ?? null;

/** Rutas internas que se ofrecen en los campos de enlace */
export const ENLACES_SUGERIDOS: readonly { ruta: string; nombre: string }[] = [
  { ruta: '/productos', nombre: 'Productos' },
  { ruta: '/nosotros', nombre: 'Nosotros' },
  { ruta: '/conocenos', nombre: 'Nuestro local' },
  { ruta: '/contacto', nombre: 'Contacto' },
  { ruta: '/preguntas-frecuentes', nombre: 'Preguntas frecuentes' },
  { ruta: '/legales', nombre: 'Legales' },
  { ruta: '/registro', nombre: 'Crear cuenta' },
  { ruta: '/login', nombre: 'Iniciar sesión' },
  { ruta: '/', nombre: 'Inicio' },
];

// ---------------------------------------------------------------------
// Valores
// ---------------------------------------------------------------------

/** borrador (si tiene la forma) ?? publicado ?? claves viejas ?? defecto */
function fuenteDe(id: IdBloque, contenido: ContenidoSitio, borrador?: unknown): unknown {
  const { esquema, defecto, legado } = BLOQUES[id];
  if (borrador !== undefined && formaCompatible(esquema, borrador)) return borrador;
  const publicado = contenido[id];
  if (formaCompatible(esquema, publicado)) return publicado;
  const viejo = legado?.(contenido);
  if (viejo !== undefined && formaCompatible(esquema, viejo)) return viejo;
  return defecto;
}

/**
 * Forma exacta del bloque: tipos correctos, claves desconocidas fuera,
 * opcionales vacíos omitidos. Es lo que se manda en PUT /api/contenido.
 */
export function normalizarBloque<K extends IdBloque>(id: K, valor: unknown): BloquesSitio[K] {
  const { esquema, defecto } = BLOQUES[id];
  return normalizarCampo(esquema, valor, defecto) as BloquesSitio[K];
}

/**
 * Punto de partida del formulario del editor: lo publicado (o lo de las
 * claves viejas, o el valor por defecto), normalizado y SIN completar (un
 * hito sin foto sigue sin foto: dirección ve que no eligió una). Solo lo que
 * su `inicial` agrega (los mapas de las sucursales) entra desde aquí.
 */
export function valorBase<K extends IdBloque>(id: K, contenido: ContenidoSitio): BloquesSitio[K] {
  const definicion = BLOQUES[id];
  const valor = normalizarBloque(id, fuenteDe(id, contenido));
  return definicion.inicial ? definicion.inicial(valor) : valor;
}

/**
 * Lo que se pinta: borrador (solo en vista previa) ?? publicado ?? defecto,
 * normalizado para mostrar y completado (foto por posición, mapa actual…).
 */
export function resolverBloque<K extends IdBloque>(id: K, contenido: ContenidoSitio, borrador?: unknown): BloquesSitio[K] {
  const definicion = BLOQUES[id];
  const valor = normalizarCampo(definicion.esquema, fuenteDe(id, contenido, borrador), definicion.defecto, true) as BloquesSitio[K];
  return definicion.completar ? definicion.completar(valor) : valor;
}
