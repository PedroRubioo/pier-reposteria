import { motion } from 'motion/react';
import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

interface EncabezadoPaginaProps {
  titulo: string;
  subtitulo?: string;
  icono?: LucideIcon;
  /** Clases del chip del icono, con el acento del módulo
   *  (p. ej. "bg-pier-verde/10 text-pier-verde-oscuro") */
  acento?: string;
  /** Botones o controles alineados a la derecha */
  acciones?: ReactNode;
}

// Encabezado estándar de las páginas de administración: mismo orden y
// jerarquía en todos los módulos, con entrada animada sutil.
const EncabezadoPagina = ({ titulo, subtitulo, icono: Icono, acento = 'bg-pier-verde/10 text-pier-verde-oscuro', acciones }: EncabezadoPaginaProps) => (
  <motion.div
    initial={{ opacity: 0, y: 10 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
    className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
  >
    <div className="flex items-center gap-3">
      {Icono && (
        <div className={`w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 ${acento}`}>
          <Icono size={22} />
        </div>
      )}
      <div>
        <h2 className="text-2xl font-bold text-gray-800 leading-tight">{titulo}</h2>
        {subtitulo && <p className="text-sm text-gray-500 mt-0.5">{subtitulo}</p>}
      </div>
    </div>
    {acciones && <div className="flex items-center gap-2 flex-wrap">{acciones}</div>}
  </motion.div>
);

export default EncabezadoPagina;
