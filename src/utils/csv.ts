// CSV para abrir en Excel (Reportes de ventas y Bitácora).

// BOM: Excel abre el UTF-8 con los acentos correctos
const BOM_UTF8 = String.fromCharCode(0xfeff);

// Celdas siempre entre comillas. Contra inyección de fórmulas: un texto que
// empieza con = + - @ (o tabulador / retorno) la hoja de cálculo lo ejecuta;
// con un apóstrofo delante queda como texto. Los números van tal cual (un
// monto negativo sigue siendo número).
const INICIO_DE_FORMULA = /^[=+\-@\t\r]/;

export type CeldaCsv = string | number | null;

const celdaCsv = (valor: CeldaCsv): string => {
  if (valor === null) return '""';
  if (typeof valor === 'number') return `"${valor}"`;
  const seguro = INICIO_DE_FORMULA.test(valor) ? `'${valor}` : valor;
  return `"${seguro.replaceAll('"', '""')}"`;
};

export const lineaCsv = (celdas: readonly CeldaCsv[]): string => celdas.map(celdaCsv).join(',');

/** Descarga las líneas (ya armadas con lineaCsv) como archivo .csv */
export const descargarCsv = (nombreArchivo: string, lineas: readonly string[]): void => {
  const blob = new Blob([BOM_UTF8 + lineas.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.download = nombreArchivo;
  enlace.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
};
