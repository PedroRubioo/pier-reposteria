import { esObjeto } from './normalizar';

// Vista previa del editor del sitio (Diseno_Editor_Sitio.md §3.1).
//
// El editor (/direccion/sitio) carga la página pública REAL en un iframe con
// ?editor=1. El modo se activa solo si la página está dentro de un iframe del
// MISMO origen y la URL trae editor=1 al cargar; se decide una vez y dura lo
// que dure el documento (aunque dentro del iframe se navegue a otra página).
// En ese modo ninguna redirección por sesión saca a la página pública.
//
// Protocolo postMessage (siempre con targetOrigin = el propio origen y
// verificando event.origin === location.origin al recibir):
//   padre → iframe  { tipo: 'pier-editor:borrador', bloques }   borrador COMPLETO (reemplaza al anterior)
//                   { tipo: 'pier-editor:ir-a', seccion }        lleva a esa sección
//                   { tipo: 'pier-editor:resaltar', seccion | null }
//                   { tipo: 'pier-editor:tema', tema | null }    tema de temporada a probar (id del
//                                                                catálogo; null: el que está publicado)
//   iframe → padre  { tipo: 'pier-editor:lista' }                al montar: el padre responde con el borrador
//                   { tipo: 'pier-editor:editar', seccion }      clic en "Editar · <sección>"
//                   { tipo: 'pier-editor:navego', ruta }         al montar y en cada cambio de ruta (pathname)

export const PARAMETRO_EDITOR = 'editor';

/** Alto que tapa el encabezado público fijo: al llevar a una sección se deja libre */
export const MARGEN_ENCABEZADO = 96;

function detectarVistaPrevia(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    if (window.self === window.top) return false;
    // Leer la ubicación de un padre de otro origen lanza una excepción
    if (window.parent.location.origin !== window.location.origin) return false;
  } catch {
    return false;
  }
  return new URLSearchParams(window.location.search).get(PARAMETRO_EDITOR) === '1';
}

/** true solo dentro del iframe del editor (mismo origen y ?editor=1 al cargar) */
export const ES_VISTA_PREVIA = detectarVistaPrevia();

/** URL de la vista previa de una ruta pública: '/nosotros' → '/nosotros?editor=1' */
export const rutaVistaPrevia = (ruta: string): string =>
  `${ruta}${ruta.includes('?') ? '&' : '?'}${PARAMETRO_EDITOR}=1`;

export type MensajeAlIframe =
  | { tipo: 'pier-editor:borrador'; bloques: Record<string, unknown> }
  | { tipo: 'pier-editor:ir-a'; seccion: string }
  | { tipo: 'pier-editor:resaltar'; seccion: string | null }
  | { tipo: 'pier-editor:tema'; tema: string | null };

export type MensajeAlPadre =
  | { tipo: 'pier-editor:lista' }
  | { tipo: 'pier-editor:editar'; seccion: string }
  | { tipo: 'pier-editor:navego'; ruta: string };

/**
 * Mensaje del editor recibido en el iframe. null si no viene del mismo
 * origen, no lo mandó la ventana padre o no tiene la forma del protocolo.
 */
export function leerMensajeAlIframe(evento: MessageEvent): MensajeAlIframe | null {
  if (evento.origin !== window.location.origin || evento.source !== window.parent) return null;
  const dato: unknown = evento.data;
  if (!esObjeto(dato)) return null;
  switch (dato.tipo) {
    case 'pier-editor:borrador':
      return esObjeto(dato.bloques) ? { tipo: 'pier-editor:borrador', bloques: dato.bloques } : null;
    case 'pier-editor:ir-a':
      return typeof dato.seccion === 'string' ? { tipo: 'pier-editor:ir-a', seccion: dato.seccion } : null;
    case 'pier-editor:resaltar':
      return typeof dato.seccion === 'string' || dato.seccion === null
        ? { tipo: 'pier-editor:resaltar', seccion: dato.seccion }
        : null;
    case 'pier-editor:tema':
      return typeof dato.tema === 'string' || dato.tema === null ? { tipo: 'pier-editor:tema', tema: dato.tema } : null;
    default:
      return null;
  }
}

/**
 * Mensaje del iframe recibido en el editor. `iframe` es el contentWindow de
 * la vista previa: se ignora lo que mande cualquier otra ventana. null si no
 * viene del mismo origen o no tiene la forma del protocolo.
 */
export function leerMensajeAlPadre(evento: MessageEvent, iframe: Window | null | undefined): MensajeAlPadre | null {
  if (evento.origin !== window.location.origin || !iframe || evento.source !== iframe) return null;
  const dato: unknown = evento.data;
  if (!esObjeto(dato)) return null;
  switch (dato.tipo) {
    case 'pier-editor:lista':
      return { tipo: 'pier-editor:lista' };
    case 'pier-editor:editar':
      return typeof dato.seccion === 'string' ? { tipo: 'pier-editor:editar', seccion: dato.seccion } : null;
    case 'pier-editor:navego':
      return typeof dato.ruta === 'string' ? { tipo: 'pier-editor:navego', ruta: dato.ruta } : null;
    default:
      return null;
  }
}

/** Del iframe al editor (solo tiene efecto en vista previa) */
export function enviarAlPadre(mensaje: MensajeAlPadre): void {
  if (!ES_VISTA_PREVIA) return;
  window.parent.postMessage(mensaje, window.location.origin);
}

/** Del editor al iframe: `destino` es iframe.contentWindow */
export function enviarAlIframe(destino: Window | null | undefined, mensaje: MensajeAlIframe): void {
  destino?.postMessage(mensaje, window.location.origin);
}
