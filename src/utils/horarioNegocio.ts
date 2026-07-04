// Horario de operación de Pier Repostería (única fuente para validaciones).
// Fuera de este rango no se agendan recolecciones ni envíos.
export const HORA_APERTURA = 8;  // 8:00 AM
export const HORA_CIERRE = 21;   // 9:00 PM

export const HORARIO_TEXTO = '8:00 AM - 9:00 PM';
export const HORA_MIN_INPUT = '08:00';
export const HORA_MAX_INPUT = '21:00';

export const dentroDeHorario = (fecha: Date = new Date()): boolean => {
  const h = fecha.getHours();
  return h >= HORA_APERTURA && h < HORA_CIERRE;
};
