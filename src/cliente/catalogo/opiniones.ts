import type { ResenaApi } from '../api/tipos';
import type { TonoEstado } from '../utilidades/estadosPedido';
import { legible } from '../utilidades/texto';

// Textos y reglas de las opiniones del detalle (§4.3), sin React.

export const textoOpiniones = (total: number): string => (total === 1 ? '1 opinión' : `${total} opiniones`);

const UN_DECIMAL = new Intl.NumberFormat('es-MX', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/** «4.8» (el promedio del servidor, con un decimal) */
export const formatoPromedio = (promedio: number): string => UN_DECIMAL.format(promedio);

/** Estado de la opinión propia: publicada, en revisión o no publicada (con el motivo del equipo) */
export function estadoMiOpinion(resena: ResenaApi): { tono: TonoEstado; texto: string; detalle: string | null } {
  if (resena.estado === 'pendiente') {
    return {
      tono: 'curso',
      texto: 'En revisión',
      detalle:
        resena.rating <= 3
          ? 'Las de 1 a 3 estrellas las revisa el equipo antes de publicarlas.'
          : 'El equipo la revisa antes de publicarla.',
    };
  }
  if (resena.estado === 'rechazada') {
    const motivo = legible(resena.motivo_rechazo);
    return { tono: 'problema', texto: 'No publicada', detalle: motivo ? `Motivo: ${motivo}` : null };
  }
  return { tono: 'listo', texto: 'Publicada', detalle: null };
}

/** Lo que se confirma al guardar, según lo que decidió el servidor (§5.8) */
export const confirmacionGuardada = (resena: ResenaApi): string =>
  resena.estado === 'aprobada'
    ? 'Listo: tu opinión ya está publicada.'
    : 'Recibimos tu opinión. El equipo la revisa antes de publicarla.';
