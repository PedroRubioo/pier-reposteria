// Cifrado de los respaldos de la base (Pier Repostería).
//
// El repositorio es público: cualquier usuario de GitHub puede bajar los
// artefactos de Actions. Por eso el respaldo nunca se sube en claro; se cifra
// con AES-256-GCM (cifra y además detecta cualquier alteración) y una llave
// derivada con scrypt de la frase BACKUP_ENCRYPTION_KEY, que vive solo en los
// secretos de GitHub y en las variables del servidor (Render).
//
// Formato del archivo .enc:
//   "PIERBK01" (8 bytes) | sal (16) | iv (12) | datos cifrados | etiqueta GCM (16)
// Los primeros 36 bytes también se autentican (AAD).
// El backend descifra el mismo formato en utils/cifradoRespaldo.js.
//
// Uso (Node 18 o más nuevo; la frase va en la variable, nunca en la línea):
//   BACKUP_ENCRYPTION_KEY=... node cifrado.mjs cifrar    respaldo.sql.gz respaldo.sql.gz.enc
//   BACKUP_ENCRYPTION_KEY=... node cifrado.mjs descifrar respaldo.sql.gz.enc respaldo.sql.gz
//
// Para restaurar a mano un respaldo completo:
//   1. Descifra el .dump.enc con el comando de arriba.
//   2. pg_restore --clean --if-exists --no-owner -d "<url de la base>" respaldo.dump
//      (o el .sql.gz: descifra, descomprime y córrelo con psql -f).

import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';

const MAGICO = Buffer.from('PIERBK01', 'ascii');
const LARGO_SAL = 16;
const LARGO_IV = 12;
const LARGO_ETIQUETA = 16;
const LARGO_ENCABEZADO = MAGICO.length + LARGO_SAL + LARGO_IV;
const LARGO_MINIMO_FRASE = 32;

function llaveDe(frase, sal) {
  return scryptSync(frase, sal, 32, { N: 2 ** 15, r: 8, p: 1, maxmem: 64 * 1024 * 1024 });
}

function cifrar(datos, frase) {
  const sal = randomBytes(LARGO_SAL);
  const iv = randomBytes(LARGO_IV);
  const encabezado = Buffer.concat([MAGICO, sal, iv]);
  const cifrador = createCipheriv('aes-256-gcm', llaveDe(frase, sal), iv);
  cifrador.setAAD(encabezado);
  const cuerpo = Buffer.concat([cifrador.update(datos), cifrador.final()]);
  return Buffer.concat([encabezado, cuerpo, cifrador.getAuthTag()]);
}

function descifrar(archivo, frase) {
  if (archivo.length < LARGO_ENCABEZADO + LARGO_ETIQUETA || !archivo.subarray(0, MAGICO.length).equals(MAGICO)) {
    throw new Error('El archivo no es un respaldo cifrado de Pier (PIERBK01)');
  }
  const encabezado = archivo.subarray(0, LARGO_ENCABEZADO);
  const sal = archivo.subarray(MAGICO.length, MAGICO.length + LARGO_SAL);
  const iv = archivo.subarray(MAGICO.length + LARGO_SAL, LARGO_ENCABEZADO);
  const etiqueta = archivo.subarray(archivo.length - LARGO_ETIQUETA);
  const descifrador = createDecipheriv('aes-256-gcm', llaveDe(frase, sal), iv);
  descifrador.setAAD(encabezado);
  descifrador.setAuthTag(etiqueta);
  try {
    return Buffer.concat([descifrador.update(archivo.subarray(LARGO_ENCABEZADO, archivo.length - LARGO_ETIQUETA)), descifrador.final()]);
  } catch {
    throw new Error('No se pudo descifrar: la llave no es la correcta o el archivo está dañado');
  }
}

function principal() {
  const [accion, entrada, salida] = process.argv.slice(2);
  if (!['cifrar', 'descifrar'].includes(accion) || !entrada || !salida) {
    console.error('Uso: node cifrado.mjs cifrar|descifrar <entrada> <salida>');
    process.exit(2);
  }
  const frase = process.env.BACKUP_ENCRYPTION_KEY ?? '';
  if (frase.length < LARGO_MINIMO_FRASE) {
    console.error(`Falta BACKUP_ENCRYPTION_KEY o tiene menos de ${LARGO_MINIMO_FRASE} caracteres: no se cifra ni se sube nada en claro.`);
    process.exit(3);
  }
  try {
    const datos = readFileSync(entrada);
    writeFileSync(salida, accion === 'cifrar' ? cifrar(datos, frase) : descifrar(datos, frase));
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  }
}

principal();
