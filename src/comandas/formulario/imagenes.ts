// Revisión de las imágenes de referencia ANTES de subirlas: mismos tipos y
// el mismo límite de 10 MB que acepta POST /api/comandas/imagenes, para
// avisar al momento en lugar de esperar a que el servidor las rechace.

export const MAX_BYTES_IMAGEN = 10 * 1024 * 1024;

/** Para el atributo accept del selector de archivos */
export const ACEPTA_IMAGENES = 'image/jpeg,image/png,image/webp,image/gif,image/heic,image/heif,.heic,.heif';

const TIPO_POR_EXTENSION: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  gif: 'image/gif',
  heic: 'image/heic',
  heif: 'image/heif',
};

const TIPOS_ACEPTADOS = new Set(Object.values(TIPO_POR_EXTENSION));

const extension = (nombre: string): string => {
  const punto = nombre.lastIndexOf('.');
  return punto < 0 ? '' : nombre.slice(punto + 1).toLowerCase();
};

/** Algunos navegadores no reconocen HEIC y dejan el tipo vacío: se deduce de la extensión */
const tipoDe = (archivo: File): string =>
  archivo.type ? archivo.type.toLowerCase() : (TIPO_POR_EXTENSION[extension(archivo.name)] ?? '');

/** Por qué no se puede subir un archivo, o null si está bien */
export function problemaArchivo(archivo: File): string | null {
  if (!TIPOS_ACEPTADOS.has(tipoDe(archivo))) {
    return `«${archivo.name}» no es una imagen que se pueda subir (usa JPG, PNG, WEBP, GIF o HEIC)`;
  }
  if (archivo.size === 0) return `«${archivo.name}» está vacío`;
  if (archivo.size > MAX_BYTES_IMAGEN) {
    return `«${archivo.name}» pesa ${(archivo.size / 1_048_576).toFixed(1)} MB; el máximo es 10 MB`;
  }
  return null;
}

/**
 * El archivo con su tipo correcto. Sin tipo, el navegador lo manda como
 * application/octet-stream y el servidor lo rechazaría aunque sea una foto.
 */
export function conTipo(archivo: File): File {
  if (archivo.type) return archivo;
  const tipo = tipoDe(archivo);
  return tipo ? new File([archivo], archivo.name, { type: tipo, lastModified: archivo.lastModified }) : archivo;
}
