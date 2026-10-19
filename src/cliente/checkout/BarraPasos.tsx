import { Check } from 'lucide-react';
import { motion } from 'motion/react';
import { CURVA, DURACION, RESORTE } from '../movimiento/tokens';

// «Entrega · Pago · Listo». La línea entre dos pasos se llena (scaleX) al
// terminar el primero y el punto del paso actual hace «pop» al llegar.

const PASOS = ['Entrega', 'Pago', 'Listo'] as const;

export function BarraPasos({ paso }: { paso: 1 | 2 | 3 }) {
  return (
    <nav aria-label="Pasos del pedido" className="mb-6 sm:mb-8">
      <ol className="flex items-center">
        {PASOS.map((texto, i) => {
          const numero = i + 1;
          const hecho = paso > numero || paso === 3;
          const actual = paso === numero && paso !== 3;
          const estado = hecho ? 'hecho' : actual ? 'actual' : 'pendiente';
          return (
            <li key={texto} className={`flex items-center ${i < PASOS.length - 1 ? 'flex-1' : ''}`}>
              <span className="flex shrink-0 items-center gap-2" aria-current={actual ? 'step' : undefined}>
                <motion.span
                  key={estado}
                  aria-hidden="true"
                  initial={estado === 'pendiente' ? false : { scale: 0.6 }}
                  animate={{ scale: 1 }}
                  transition={RESORTE.rebote}
                  className={`flex h-8 w-8 items-center justify-center rounded-full text-[13px] font-semibold tabular-nums ${
                    estado === 'pendiente' ? 'bg-white text-gray-600 ring-1 ring-gray-300' : 'bg-pier-verde text-white'
                  }`}
                >
                  {hecho ? <Check size={16} strokeWidth={2.5} /> : numero}
                </motion.span>
                <span className={`text-[13px] font-semibold sm:text-[14px] ${estado === 'pendiente' ? 'text-gray-600' : 'text-gray-900'}`}>
                  {texto}
                  <span className="sr-only">{hecho ? ', hecho' : actual ? ', paso actual' : ''}</span>
                </span>
              </span>
              {i < PASOS.length - 1 && (
                <span aria-hidden="true" className="mx-2 h-0.5 min-w-4 flex-1 overflow-hidden rounded-full bg-gray-300/70 sm:mx-4">
                  <motion.span
                    className="block h-full w-full origin-left bg-pier-verde"
                    initial={false}
                    animate={{ scaleX: paso > numero ? 1 : 0 }}
                    transition={{ duration: DURACION.larga, ease: CURVA.estandar }}
                  />
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
