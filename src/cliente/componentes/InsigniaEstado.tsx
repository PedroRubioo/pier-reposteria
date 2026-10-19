import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type { TonoEstado } from '../utilidades/estadosPedido';
import { DURACION, RESORTE } from '../movimiento/tokens';
import { useMovimientoReducido } from '../movimiento/useMovimientoReducido';

// Estado de un pedido, reembolso, queja o reseña: punto de 8 px y texto.
// Cuatro tonos FIJOS de Tailwind (no pier-*: los temas de temporada vuelven
// rosa o morado a pier-verde). Cuando el estado cambia en un refresco, el
// texto cruza con opacidad y el punto late una vez.

const PUNTOS: Record<TonoEstado, string> = {
  curso: 'bg-amber-500',
  listo: 'bg-emerald-600',
  cerrado: 'bg-stone-400',
  problema: 'bg-red-700',
};

interface Props {
  tono: TonoEstado;
  texto: string;
}

export function InsigniaEstado({ tono, texto }: Props) {
  const reducido = useMovimientoReducido();
  // Cuántas veces cambió el texto desde que se montó (estado derivado)
  const [ultimo, setUltimo] = useState(texto);
  const [latidos, setLatidos] = useState(0);
  if (ultimo !== texto) {
    setUltimo(texto);
    setLatidos((n) => n + 1);
  }

  return (
    <span className="relative inline-flex items-center gap-1.5 text-[13px] font-medium text-gray-800">
      <motion.span
        key={latidos}
        aria-hidden="true"
        className={`h-2 w-2 shrink-0 rounded-full ${PUNTOS[tono]}`}
        initial={latidos > 0 && !reducido ? { scale: 1.9 } : false}
        animate={{ scale: 1 }}
        transition={RESORTE.rebote}
      />
      <span className="relative inline-grid">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={texto}
            className="whitespace-nowrap"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: DURACION.corta }}
          >
            {texto}
          </motion.span>
        </AnimatePresence>
      </span>
    </span>
  );
}
