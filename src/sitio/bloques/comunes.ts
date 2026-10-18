import type {
  Campo, CampoEnlace, CampoGrupo, CampoImagen, CampoLista, CampoMapa, CampoTexto, CampoTextoLargo,
  TamanoRecomendado,
} from '../tipos';

// Piezas que comparten los catálogos de cada página: constructores cortos de
// campos (para que cada bloque se lea como una lista de etiquetas y límites),
// los tamaños de foto recomendados y el "llamado final" con dos botones que
// usan Inicio y Nosotros.

type Opciones<C, Fijas extends keyof C> = Omit<Partial<C>, 'tipo' | 'etiqueta' | Fijas>;

export const texto = (etiqueta: string, max: number, opciones: Opciones<CampoTexto, 'max'> = {}): CampoTexto => ({
  tipo: 'texto', etiqueta, max, ...opciones,
});

export const textoLargo = (
  etiqueta: string,
  max: number,
  opciones: Opciones<CampoTextoLargo, 'max'> = {},
): CampoTextoLargo => ({ tipo: 'texto_largo', etiqueta, max, ...opciones });

export const imagen = (
  etiqueta: string,
  recomendado: TamanoRecomendado,
  opciones: Opciones<CampoImagen, 'recomendado'> = {},
): CampoImagen => ({ tipo: 'imagen', etiqueta, recomendado, ...opciones });

export const enlace = (etiqueta: string, opciones: Opciones<CampoEnlace, never> = {}): CampoEnlace => ({
  tipo: 'enlace',
  etiqueta,
  ayuda: 'Una página del sitio, p. ej. /productos o /contacto.',
  ...opciones,
});

export const mapa = (etiqueta: string, opciones: Opciones<CampoMapa, never> = {}): CampoMapa => ({
  tipo: 'mapa',
  etiqueta,
  ayuda: 'En Google Maps: Compartir → Insertar un mapa → copia el enlace que empieza con https://www.google.com/maps/embed?',
  ...opciones,
});

export const grupo = (
  etiqueta: string,
  campos: Record<string, Campo>,
  opciones: Opciones<CampoGrupo, 'campos'> = {},
): CampoGrupo => ({ tipo: 'grupo', etiqueta, campos, ...opciones });

export const lista = (
  etiqueta: string,
  elemento: CampoGrupo | CampoTexto,
  limites: Pick<CampoLista, 'min' | 'max' | 'nombreElemento'> & Pick<Partial<CampoLista>, 'campoTitulo' | 'ayuda'>,
): CampoLista => ({ tipo: 'lista', etiqueta, elemento, ...limites });

/** Tamaños de foto recomendados (el backend reduce todo a 2000 px como máximo) */
export const TAMANOS = {
  horizontal: { ancho: 1920, alto: 1080, descripcion: 'Horizontal, 1920 × 1080 px' },
  cuadrada: { ancho: 1200, alto: 1200, descripcion: 'Cuadrada, 1200 × 1200 px' },
  horizontal43: { ancho: 1200, alto: 900, descripcion: 'Horizontal 4:3, 1200 × 900 px' },
  galeria: { ancho: 1600, alto: 1200, descripcion: 'Horizontal 4:3, 1600 × 1200 px' },
  retrato: { ancho: 600, alto: 600, descripcion: 'Cuadrada, 600 × 600 px (se recorta en círculo)' },
  mision: { ancho: 1200, alto: 1000, descripcion: 'Casi cuadrada, 1200 × 1000 px' },
} as const satisfies Record<string, TamanoRecomendado>;

// ---------------------------------------------------------------------
// Llamado final con dos botones (inicio.llamado y nosotros.cta)
// ---------------------------------------------------------------------

export interface BotonEnlace {
  texto: string;
  /** Ruta interna, p. ej. /productos */
  enlace: string;
}

export interface LlamadoFinal {
  titulo: string;
  texto: string;
  boton_1: BotonEnlace;
  boton_2: BotonEnlace;
}

const boton = (etiqueta: string): CampoGrupo =>
  grupo(etiqueta, { texto: texto('Texto del botón', 30), enlace: enlace('Enlace del botón') });

export const esquemaLlamado = (etiqueta: string): CampoGrupo =>
  grupo(etiqueta, {
    titulo: texto('Título', 80),
    texto: textoLargo('Texto', 200, { renglones: 3 }),
    boton_1: boton('Botón principal'),
    boton_2: boton('Botón secundario'),
  });
