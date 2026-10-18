import type { LucideIcon } from 'lucide-react';

// Tipos del editor del sitio (Diseno_Editor_Sitio.md §3.1).
//
// El contenido editable se guarda por BLOQUES ("<seccion>.<clave>" de
// core.tblconfiguracion_sistema). Cada bloque declara su esquema: la forma
// de su valor campo por campo. Ese esquema sirve para tres cosas: generar el
// formulario del editor (etiquetas, ayudas, límites, tamaño de foto),
// normalizar lo que se pinta y documentar lo que el backend vuelve a validar.
// Las SECCIONES agrupan los bloques que se editan juntos y son lo que el
// visitante ve como una parte de la página (data-seccion).

/** Páginas públicas que se editan desde Dirección → Editor del sitio */
export type IdPagina = 'inicio' | 'nosotros' | 'conocenos' | 'faq' | 'contacto' | 'legales';

export interface DefinicionPagina {
  id: IdPagina;
  /** Nombre en la barra del editor */
  etiqueta: string;
  /** Ruta pública que se carga en la vista previa */
  ruta: string;
}

// ---------------------------------------------------------------------
// Campos del esquema
// ---------------------------------------------------------------------

interface CampoBase {
  /** Nombre visible del campo en el formulario */
  etiqueta: string;
  /** Texto de ayuda bajo el campo */
  ayuda?: string;
  /** Puede quedar vacío; vacío = el campo no se guarda */
  opcional?: boolean;
}

/** Formatos de texto corto con regla propia (la valida el backend) */
export type FormatoTexto = 'correo' | 'telefono' | 'url';

/** Texto de un renglón */
export interface CampoTexto extends CampoBase {
  tipo: 'texto';
  /** Máximo de caracteres */
  max: number;
  /** correo: correo válido · telefono: 10 dígitos · url: empieza con https:// */
  formato?: FormatoTexto;
}

/** Texto de varios renglones (los saltos de línea se respetan) */
export interface CampoTextoLargo extends CampoBase {
  tipo: 'texto_largo';
  max: number;
  /** Alto sugerido del cuadro de texto, en renglones */
  renglones?: number;
}

/** Número entero entre min y max */
export interface CampoNumero extends CampoBase {
  tipo: 'numero';
  min: number;
  max: number;
}

/** Año de 4 dígitos; se guarda como número (p. ej. 2009) */
export interface CampoAnio extends CampoBase {
  tipo: 'anio';
  min: number;
  max: number;
}

export interface CampoBooleano extends CampoBase {
  tipo: 'booleano';
}

export interface TamanoRecomendado {
  ancho: number;
  alto: number;
  /** Cómo se le explica a dirección, p. ej. "Horizontal, 1920 × 1080 px" */
  descripcion: string;
}

/**
 * Foto: "local:<archivo>" (una de IMAGENES_LOCALES) o la URL de Cloudinary
 * que devuelve POST /api/contenido/imagen.
 */
export interface CampoImagen extends CampoBase {
  tipo: 'imagen';
  recomendado: TamanoRecomendado;
}

/** Ruta interna del sitio: ^/[a-z0-9/_-]*$ (≤ 80), p. ej. /productos */
export interface CampoEnlace extends CampoBase {
  tipo: 'enlace';
}

/** Mapa de Google para insertar: ^https://www.google.com/maps/embed? (≤ 1000) */
export interface CampoMapa extends CampoBase {
  tipo: 'mapa';
}

export interface OpcionIcono {
  /** Lo que se guarda: el nombre del ícono en lucide-react */
  valor: string;
  /** Nombre legible para el selector */
  nombre: string;
  Icono: LucideIcon;
}

/** Ícono de una lista cerrada */
export interface CampoIcono extends CampoBase {
  tipo: 'icono';
  opciones: readonly OpcionIcono[];
}

export interface OpcionEstilo {
  /** Lo que se guarda */
  valor: string;
  /** Nombre legible para el selector */
  nombre: string;
  /** Colores (hex) del juego: fondo de la tarjeta, texto y acento */
  fondo: string;
  texto: string;
  acento: string;
}

/** Juego de colores de una lista cerrada */
export interface CampoEstilo extends CampoBase {
  tipo: 'estilo';
  opciones: readonly OpcionEstilo[];
}

/** Objeto con subcampos (p. ej. un botón { texto, enlace }); el orden de `campos` es el del formulario */
export interface CampoGrupo extends CampoBase {
  tipo: 'grupo';
  campos: Readonly<Record<string, Campo>>;
}

/** Lista de elementos con agregar, quitar y reordenar */
export interface CampoLista extends CampoBase {
  tipo: 'lista';
  /** Mínimo y máximo de elementos (min === max: tamaño fijo) */
  min: number;
  max: number;
  /** Forma de cada elemento: un grupo con subcampos o un texto corto */
  elemento: CampoGrupo | CampoTexto;
  /** Cómo se llama un elemento en los botones ("Agregar pregunta") */
  nombreElemento: string;
  /** Subcampo que titula cada elemento en la lista plegada */
  campoTitulo?: string;
}

export type Campo =
  | CampoTexto
  | CampoTextoLargo
  | CampoNumero
  | CampoAnio
  | CampoBooleano
  | CampoImagen
  | CampoEnlace
  | CampoMapa
  | CampoIcono
  | CampoEstilo
  | CampoGrupo
  | CampoLista;

export type TipoCampo = Campo['tipo'];

// ---------------------------------------------------------------------
// Bloques y secciones
// ---------------------------------------------------------------------

export interface DefinicionBloque<T> {
  /** "<seccion>.<clave>" de core.tblconfiguracion_sistema */
  id: string;
  /** Nombre del bloque en el editor (y en la bitácora) */
  etiqueta: string;
  /** Página dueña del bloque; null = aparece en todas (pie de página) */
  pagina: IdPagina | null;
  esquema: Campo;
  /** EXACTAMENTE lo que la página mostraba antes del editor */
  defecto: T;
  /**
   * Solo para pintar: completa lo que no se guarda (p. ej. un hito del
   * recorrido sin foto toma la foto por posición). Nunca se publica.
   */
  completar?: (valor: T) => T;
  /**
   * Punto de partida del formulario: pone lo que la página ya pinta por
   * posición y debe viajar con su elemento al quitarlo o moverlo (p. ej. el
   * mapa de cada sucursal). Se publica con el primer cambio del bloque.
   */
  inicial?: (valor: T) => T;
  /**
   * Valor inicial a partir de claves viejas de la base cuando el bloque
   * todavía no se ha guardado (p. ej. nosotros.galeria_local).
   */
  legado?: (contenido: Readonly<Record<string, unknown>>) => unknown;
}

export interface DefinicionSeccion<B extends string = string> {
  /** Lo que llevan data-seccion y los mensajes del editor */
  id: string;
  /** Nombre visible: "Editar · <etiqueta>" */
  etiqueta: string;
  /** Página del editor en cuyo índice aparece; null = en todas (pie) */
  pagina: IdPagina | null;
  /** Otras páginas que también la muestran (p. ej. las sucursales en Inicio) */
  tambienEn?: readonly IdPagina[];
  /** Bloques que edita su formulario, en orden */
  bloques: readonly B[];
}
