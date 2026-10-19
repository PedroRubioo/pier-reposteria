import { useState } from 'react';
import { motion } from 'motion/react';
import { RotateCw } from 'lucide-react';
import { Aparecer } from '../movimiento/Aparecer';
import { PRESIONABLE } from '../movimiento/clases';
import { CURVA, DURACION } from '../movimiento/tokens';

// Una parte de la página no cargó (las promociones, los favoritos, las
// categorías…) pero lo demás sí: un renglón que dice qué faltó y
// «Reintentar», en lugar de fingir que no hay nada o tumbar la página.

interface Props {
  /** Qué faltó y qué significa: «No pudimos revisar las promociones de hoy…» */
  texto: string;
  onReintentar: () => void;
  className?: string;
}

export function AvisoParcial({ texto, onReintentar, className = '' }: Props) {
  const [vueltas, setVueltas] = useState(0);

  return (
    <Aparecer className={className}>
      <div
        role="status"
        className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-xl bg-amber-50 px-3 py-1.5 ring-1 ring-amber-200"
      >
        <p className="py-1.5 text-[13px] text-gray-800">{texto}</p>
        <button
          type="button"
          onClick={() => {
            setVueltas((n) => n + 1);
            onReintentar();
          }}
          className={`-mr-1 inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-[13px] font-semibold text-pier-verde-oscuro hover:bg-pier-verde/10 ${PRESIONABLE}`}
        >
          <motion.span
            aria-hidden="true"
            className="inline-flex"
            animate={{ rotate: vueltas * 360 }}
            transition={{ duration: DURACION.larga, ease: CURVA.estandar }}
          >
            <RotateCw size={14} />
          </motion.span>
          Reintentar
        </button>
      </div>
    </Aparecer>
  );
}
