// Formatos del feed del inicio: hace cuánto se publicó, precios, cuándo
// termina una promoción, el recorte de textos largos ("Ver más") y las
// iniciales de los avatares.

const MINUTO = 60_000;
const HORA = 60 * MINUTO;
const DIA = 24 * HORA;

/** "hace un momento", "hace 5 min", "hace 3 h", "hace 2 días" o la fecha */
export function haceCuanto(iso: string, ahora: number = Date.now()): string {
  const fecha = new Date(iso);
  const diferencia = ahora - fecha.getTime();
  if (Number.isNaN(diferencia)) return '';
  // Un reloj del servidor adelantado no debe dar "hace -1 min"
  if (diferencia < MINUTO) return 'hace un momento';
  if (diferencia < HORA) return `hace ${Math.floor(diferencia / MINUTO)} min`;
  if (diferencia < DIA) return `hace ${Math.floor(diferencia / HORA)} h`;
  const dias = Math.floor(diferencia / DIA);
  if (dias < 7) return dias === 1 ? 'hace 1 día' : `hace ${dias} días`;
  const mismoAnio = fecha.getFullYear() === new Date(ahora).getFullYear();
  return fecha.toLocaleDateString('es-MX', mismoAnio ? { day: 'numeric', month: 'long' } : { day: 'numeric', month: 'long', year: 'numeric' });
}

/** Fecha y hora completas (para el title de <time>) */
export function fechaCompleta(iso: string): string {
  const fecha = new Date(iso);
  return Number.isNaN(fecha.getTime()) ? '' : fecha.toLocaleString('es-MX', { dateStyle: 'long', timeStyle: 'short' });
}

/** "$350" o "$297.50" (los montos llegan como texto con 2 decimales) */
export function formatearPrecio(monto: string | number): string {
  const valor = typeof monto === 'number' ? monto : parseFloat(monto);
  if (!Number.isFinite(valor)) return '';
  const decimales = Number.isInteger(valor) ? 0 : 2;
  return `$${valor.toLocaleString('es-MX', { minimumFractionDigits: decimales, maximumFractionDigits: 2 })}`;
}

const inicioDelDia = (fecha: Date): number => new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate()).getTime();

/** "Termina hoy", "Termina mañana" o "Termina en N días" (días de calendario) */
export function textoTermina(fechaFin: string | null, ahora: Date = new Date()): string | null {
  if (!fechaFin) return null;
  const fin = new Date(fechaFin);
  if (Number.isNaN(fin.getTime())) return null;
  if (fin.getTime() <= ahora.getTime()) return 'Ya terminó';
  const dias = Math.round((inicioDelDia(fin) - inicioDelDia(ahora)) / DIA);
  if (dias <= 0) return 'Termina hoy';
  if (dias === 1) return 'Termina mañana';
  return `Termina en ${dias} días`;
}

/**
 * Versión corta de un texto largo para el "Ver más", o null si se puede
 * mostrar completo. Corta en la última palabra antes del límite y nunca a
 * la mitad de un emoji. Si lo que sobra es poquito, no recorta.
 */
export function recortarTexto(texto: string, maxCaracteres = 300, maxLineas = 5): string | null {
  const lineas = texto.split('\n');
  if (lineas.length <= maxLineas && texto.length <= maxCaracteres * 1.15) return null;
  let recorte = lineas.slice(0, maxLineas).join('\n');
  if (recorte.length > maxCaracteres) {
    const espacio = recorte.lastIndexOf(' ', maxCaracteres);
    let corte = espacio > maxCaracteres * 0.6 ? espacio : maxCaracteres;
    const codigo = recorte.charCodeAt(corte - 1);
    if (codigo >= 0xd800 && codigo <= 0xdbff) corte -= 1;
    recorte = recorte.slice(0, corte);
  }
  recorte = recorte.trimEnd();
  return recorte.length < texto.trimEnd().length ? recorte : null;
}

/** Iniciales para el avatar: "Ana L." → "AL" */
export function iniciales(nombre: string): string {
  const letras = nombre
    .split(/\s+/)
    .filter(Boolean)
    .map((parte) => Array.from(parte)[0] ?? '')
    .join('');
  return Array.from(letras).slice(0, 2).join('').toUpperCase() || '?';
}
