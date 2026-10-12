// Textos y fechas de la página de publicaciones: "hace cuánto", fechas
// legibles, plurales y duraciones. Fechas con la zona del negocio.

const ZONA = 'America/Mexico_City';

/** "Ahora", "Hace 5 min", "Hace 3 h", "Hace 2 días" y, pasada una semana, la fecha */
export function haceCuanto(iso: string, ahora: number = Date.now()): string {
  const instante = new Date(iso).getTime();
  if (Number.isNaN(instante)) return '';
  const minutos = Math.floor((ahora - instante) / 60000);
  if (minutos < 1) return 'Ahora';
  if (minutos < 60) return `Hace ${minutos} min`;
  const horas = Math.floor(minutos / 60);
  if (horas < 24) return `Hace ${horas} h`;
  const dias = Math.floor(horas / 24);
  if (dias < 7) return `Hace ${dias} día${dias === 1 ? '' : 's'}`;
  return new Date(iso).toLocaleDateString('es-MX', { timeZone: ZONA, day: 'numeric', month: 'long' });
}

/** Lo mismo dentro de una frase: "Editada hace 5 min", "Editada ahora", "Editada el 3 de octubre" */
export function haceCuantoEnFrase(iso: string): string {
  const texto = haceCuanto(iso);
  if (texto === 'Ahora') return 'ahora';
  return texto.startsWith('Hace') ? texto.toLowerCase() : `el ${texto}`;
}

/** "3 oct 2026, 14:20" */
export const fechaHora = (iso: string): string =>
  new Date(iso).toLocaleString('es-MX', {
    timeZone: ZONA,
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

/** "1 comentario", "3 comentarios" */
export const plural = (n: number, uno: string, varios: string): string => `${n} ${n === 1 ? uno : varios}`;

/** Segundos → "2:05" */
export function duracionLegible(segundos: number): string {
  const total = Math.max(0, Math.round(segundos));
  const minutos = Math.floor(total / 60);
  return `${minutos}:${String(total % 60).padStart(2, '0')}`;
}

/** Megabytes con un decimal ("12.4 MB") */
export const megas = (bytes: number): string => `${(bytes / 1_048_576).toFixed(1)} MB`;

/** Iniciales para el avatar de quien no tiene foto ("Ana López" → "AL") */
export function iniciales(nombre: string): string {
  const partes = nombre.trim().split(/\s+/).filter(Boolean);
  const letras = partes.slice(0, 2).map((p) => p.charAt(0).toUpperCase());
  return letras.join('') || '?';
}

/** Primeras palabras de un texto, para nombrar una publicación en avisos y diálogos */
export function extracto(texto: string | null, largo = 90): string {
  const limpio = (texto ?? '').replace(/\s+/g, ' ').trim();
  if (limpio.length <= largo) return limpio;
  return `${limpio.slice(0, largo).trimEnd()}…`;
}
