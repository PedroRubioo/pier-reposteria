import type { Campo } from './tipos';

// Normalización guiada por el esquema: deja cualquier valor (un borrador a
// medio escribir, uno publicado, uno de claves viejas) con la forma exacta de
// su campo, para pintarlo sin sorpresas: textos que son texto, listas que son
// listas, íconos y estilos que existen. No valida reglas de negocio (largos,
// formatos, nube de Cloudinary): eso lo hace el backend al publicar y sus
// errores se muestran junto a cada campo.

export const esObjeto = (valor: unknown): valor is Record<string, unknown> =>
  typeof valor === 'object' && valor !== null && !Array.isArray(valor);

/** Enlace de un botón: ruta interna del sitio (la misma regla del backend) */
export const PATRON_ENLACE = /^\/[a-z0-9/_-]*$/;
export const MAX_ENLACE = 80;

/** Mapa de Google para insertar (la misma regla del backend) */
export const PATRON_MAPA = /^https:\/\/www\.google\.com\/maps\/embed\?/;
export const MAX_MAPA = 1000;

// "//algo" se rechaza aparte: React Router lo trataría como enlace externo
export const esEnlaceInterno = (valor: string): boolean =>
  valor.length <= MAX_ENLACE && PATRON_ENLACE.test(valor) && !valor.includes('//');

export const esUrlMapa = (valor: string): boolean => valor.length <= MAX_MAPA && PATRON_MAPA.test(valor);

/**
 * Caracteres de un texto como los cuenta el backend para sus límites: sin
 * espacios en las orillas y un emoji cuenta como uno (no como dos unidades
 * UTF-16). Para los contadores del editor.
 */
export const contarCaracteres = (texto: string): number =>
  Array.from(texto.replace(/\r\n?/g, '\n').normalize('NFC').trim()).length;

/**
 * Del código que da Google Maps en "Compartir → Insertar un mapa" (el
 * <iframe> completo) saca la URL embed; si ya es la URL, la devuelve igual.
 */
export function extraerUrlMapa(texto: string): string {
  const encontrada = /https:\/\/www\.google\.com\/maps\/embed\?[^"'\s<>]+/.exec(texto);
  return encontrada ? encontrada[0].replaceAll('&amp;', '&') : texto.trim();
}

const aTexto = (valor: unknown): string | null => {
  if (typeof valor === 'string') return valor;
  if (typeof valor === 'number' && Number.isFinite(valor)) return String(valor);
  return null;
};

const aNumero = (valor: unknown): number | null => {
  if (typeof valor === 'number') return Number.isFinite(valor) ? valor : null;
  if (typeof valor === 'string' && valor.trim() !== '') {
    const numero = Number(valor);
    return Number.isFinite(numero) ? numero : null;
  }
  return null;
};

// 'true'/'false' en texto: así guardaban algunos booleanos los editores viejos
const aBooleano = (valor: unknown): boolean | null => {
  if (typeof valor === 'boolean') return valor;
  if (valor === 'true') return true;
  if (valor === 'false') return false;
  return null;
};

/** ¿El valor tiene al menos la forma raíz del campo (lista, objeto, texto…)? */
export function formaCompatible(campo: Campo, valor: unknown): boolean {
  switch (campo.tipo) {
    case 'lista':
      return Array.isArray(valor);
    case 'grupo':
      return esObjeto(valor);
    case 'numero':
    case 'anio':
      return aNumero(valor) !== null;
    case 'booleano':
      return aBooleano(valor) !== null;
    default:
      return aTexto(valor) !== null;
  }
}

/** Valor de un campo nuevo (p. ej. al agregar un elemento a una lista) */
export function valorNuevo(campo: Campo): unknown {
  switch (campo.tipo) {
    case 'texto':
    case 'texto_largo':
    case 'imagen':
    case 'enlace':
    case 'mapa':
      return campo.opcional ? undefined : '';
    case 'numero':
    case 'anio':
      return campo.min;
    case 'booleano':
      return false;
    case 'icono':
    case 'estilo':
      return campo.opciones[0]?.valor ?? '';
    case 'grupo': {
      const objeto: Record<string, unknown> = {};
      for (const [clave, subcampo] of Object.entries(campo.campos)) {
        const valor = valorNuevo(subcampo);
        if (valor !== undefined) objeto[clave] = valor;
      }
      return objeto;
    }
    case 'lista':
      return Array.from({ length: campo.min }, () => valorNuevo(campo.elemento));
  }
}

/**
 * Valor con la forma exacta del campo.
 *
 * `respaldo` es el valor por defecto en esa misma posición: llena lo que
 * falte o no tenga la forma correcta. Dentro de un objeto que sí llegó, un
 * campo OPCIONAL ausente significa "vacío" y no se rellena (si dirección
 * quitó el Instagram, no reaparece el de siempre). Un opcional vacío se omite.
 * Las claves que el esquema no conoce se descartan.
 *
 * `paraMostrar` (solo al pintar): un enlace que no es ruta interna se vuelve
 * "/" y un mapa que no es de Google se omite, para que un borrador a medio
 * escribir nunca llegue a un href o al src de un iframe.
 */
export function normalizarCampo(campo: Campo, valor: unknown, respaldo?: unknown, paraMostrar = false): unknown {
  switch (campo.tipo) {
    case 'texto':
    case 'texto_largo':
    case 'imagen':
    case 'enlace':
    case 'mapa': {
      const texto = aTexto(valor) ?? aTexto(respaldo);
      if (texto === null || (campo.opcional && texto.trim() === '')) return campo.opcional ? undefined : '';
      if (paraMostrar && campo.tipo === 'enlace' && !esEnlaceInterno(texto)) return '/';
      if (paraMostrar && campo.tipo === 'mapa' && !esUrlMapa(texto)) return campo.opcional ? undefined : '';
      return texto;
    }
    case 'numero':
    case 'anio': {
      const entero = Math.round(aNumero(valor) ?? aNumero(respaldo) ?? campo.min);
      // El año no se recorta: a medio escribir ("20") se ve tal cual
      return campo.tipo === 'numero' ? Math.min(campo.max, Math.max(campo.min, entero)) : entero;
    }
    case 'booleano':
      return aBooleano(valor) ?? aBooleano(respaldo) ?? false;
    case 'icono':
    case 'estilo': {
      const opciones = campo.opciones;
      const existe = (v: unknown): v is string => typeof v === 'string' && opciones.some((o) => o.valor === v);
      if (existe(valor)) return valor;
      if (existe(respaldo)) return respaldo;
      return opciones[0]?.valor ?? '';
    }
    case 'grupo': {
      const propio = esObjeto(valor) ? valor : null;
      const base = esObjeto(respaldo) ? respaldo : {};
      const fuente = propio ?? base;
      const objeto: Record<string, unknown> = {};
      for (const [clave, subcampo] of Object.entries(campo.campos)) {
        const respaldoCampo = propio && subcampo.opcional ? undefined : base[clave];
        const normalizado = normalizarCampo(subcampo, fuente[clave], respaldoCampo, paraMostrar);
        if (normalizado !== undefined) objeto[clave] = normalizado;
      }
      return objeto;
    }
    case 'lista': {
      const propia: unknown[] | null = Array.isArray(valor) ? valor : null;
      const base: unknown[] = Array.isArray(respaldo) ? respaldo : [];
      const elemento = campo.elemento;
      const elementos = (propia ?? base)
        .filter((e) => formaCompatible(elemento, e))
        .slice(0, campo.max)
        .map((e) => normalizarCampo(elemento, e, undefined, paraMostrar));
      if (campo.min === campo.max) {
        // Tamaño fijo (p. ej. las 5 frases del recorrido): lo que falte sale del respaldo
        for (let i = elementos.length; i < campo.min; i += 1) {
          elementos.push(normalizarCampo(elemento, base[i], undefined, paraMostrar));
        }
      } else if (propia && elementos.length < campo.min && base.length >= campo.min) {
        return normalizarCampo(campo, base, undefined, paraMostrar);
      }
      return elementos;
    }
  }
}
