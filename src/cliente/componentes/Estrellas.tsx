import { motion } from 'motion/react';
import { Star } from 'lucide-react';
import { RESORTE } from '../movimiento/tokens';

// Calificación de 0 a 5 con medias estrellas reales (relleno recortado).
// Para el lector de pantalla es una imagen: «4.6 de 5». Con `animar`, las
// estrellas se llenan en cascada la primera vez que entran en pantalla.

interface Props {
  valor: number;
  /** Px; por defecto 16 */
  tamano?: number;
  animar?: boolean;
}

const formato = new Intl.NumberFormat('es-MX', { maximumFractionDigits: 1 });

export function Estrellas({ valor, tamano = 16, animar = false }: Props) {
  const seguro = Math.min(5, Math.max(0, Number.isFinite(valor) ? valor : 0));

  return (
    <span role="img" aria-label={`${formato.format(seguro)} de 5`} className="inline-flex items-center gap-0.5">
      {[0, 1, 2, 3, 4].map((i) => {
        const relleno = Math.min(1, Math.max(0, seguro - i));
        return (
          <span key={i} className="relative inline-block shrink-0" style={{ width: tamano, height: tamano }}>
            <Star size={tamano} aria-hidden="true" className="absolute inset-0 fill-gray-200 text-gray-200" />
            {relleno > 0 && (
              <motion.span
                className="absolute inset-y-0 left-0 overflow-hidden"
                style={{ width: `${relleno * 100}%` }}
                initial={animar ? { scale: 0.6, opacity: 0 } : false}
                whileInView={animar ? { scale: 1, opacity: 1 } : undefined}
                viewport={{ once: true }}
                transition={{ ...RESORTE.rebote, delay: i * 0.05 }}
              >
                <Star size={tamano} aria-hidden="true" className="max-w-none fill-amber-400 text-amber-400" />
              </motion.span>
            )}
          </span>
        );
      })}
    </span>
  );
}
