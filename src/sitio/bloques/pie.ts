import type { DefinicionBloque } from '../tipos';
import { grupo, textoLargo } from './comunes';

// Bloque del pie de página (todas las páginas públicas). El resto del pie
// (redes, dirección, teléfono, correo y horarios) sale de los bloques de
// contacto. El valor por defecto es EXACTAMENTE el texto que mostraba
// PieDePaginaPublico.tsx.

export interface MarcaPie {
  descripcion: string;
}

const marca: DefinicionBloque<MarcaPie> = {
  id: 'pie.marca',
  etiqueta: 'Descripción de la marca',
  pagina: null,
  esquema: grupo('Descripción de la marca', {
    descripcion: textoLargo('Texto bajo el logotipo', 240, { renglones: 3 }),
  }),
  defecto: {
    descripcion:
      'Endulzando momentos especiales en Huejutla de Reyes desde hace más de 15 años con productos artesanales de calidad premium.',
  },
};

export const BLOQUES_PIE = {
  'pie.marca': marca,
} as const;
