import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

interface EncabezadoPaginaProps {
  /** El único h1 de la página */
  titulo: string;
  /** Línea gris bajo el título (p. ej. la fecha o qué se ve aquí) */
  subtitulo?: ReactNode;
  /** Botones o controles alineados a la derecha (p. ej. un Segmentado o un Boton) */
  acciones?: ReactNode;
  /** @deprecated Ya no se pinta (el panel va sin íconos en el encabezado); se acepta para no romper páginas viejas */
  icono?: LucideIcon;
  /** @deprecated Ya no se pinta; se acepta para no romper páginas viejas */
  acento?: string;
}

// Encabezado estándar de las páginas de los paneles (contrato §1): h1 y
// subtítulo a la izquierda, acciones a la derecha y una línea fina debajo.
// Sin ícono ni animación de entrada.
const EncabezadoPagina = ({ titulo, subtitulo, acciones }: EncabezadoPaginaProps) => (
  <div className="flex flex-col gap-4 border-b border-stone-200 pb-5 sm:flex-row sm:items-end sm:justify-between">
    <div className="min-w-0">
      <h1 className="font-heading text-[1.625rem] font-semibold leading-tight text-stone-900">{titulo}</h1>
      {subtitulo && <p className="mt-1 text-sm text-stone-500">{subtitulo}</p>}
    </div>
    {acciones && <div className="flex flex-wrap items-center gap-2">{acciones}</div>}
  </div>
);

export default EncabezadoPagina;
