import { urlConAncho } from './api';

// Imágenes responsivas del feed: Cloudinary entrega cada foto al ancho que
// pide el navegador (480, 800 o 1200 px) en vez del original de 1600 px.

const ANCHOS = [480, 800, 1200] as const;

const esDeCloudinary = (url: string): boolean => url.startsWith('https://res.cloudinary.com/');

/** srcset con los tres anchos, o undefined si la imagen no es de Cloudinary */
export const srcsetDe = (url: string): string | undefined =>
  esDeCloudinary(url) ? ANCHOS.map((ancho) => `${urlConAncho(url, ancho)} ${ancho}w`).join(', ') : undefined;

/** src por defecto (800 px) para navegadores que ignoran srcset */
export const srcDe = (url: string): string => (esDeCloudinary(url) ? urlConAncho(url, 800) : url);
