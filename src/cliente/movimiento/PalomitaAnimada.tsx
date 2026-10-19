import { motion } from 'motion/react';
import { useMovimientoReducido } from './useMovimientoReducido';
import { CURVA, DURACION, RESORTE } from './tokens';

// Confirmación: un círculo que entra con resorte y una palomita que se
// dibuja. Toma el color del texto (currentColor): verde por defecto y
// blanca dentro de un botón primario. Con movimiento reducido se dibuja
// completa desde el principio. Decorativa: el texto de al lado dice qué pasó.

interface Props {
  /** Px de lado; por defecto 48 */
  tamano?: number;
  /** Clases extra; un color de texto (text-*) cambia el del círculo y la palomita */
  className?: string;
}

export function PalomitaAnimada({ tamano = 48, className }: Props) {
  const reducido = useMovimientoReducido();
  const trazo = tamano < 28 ? 3 : 2.5;

  return (
    <span
      aria-hidden="true"
      className={`relative inline-flex shrink-0 items-center justify-center ${className ?? 'text-pier-verde'}`}
      style={{ width: tamano, height: tamano }}
    >
      <motion.span
        className="absolute inset-0 rounded-full bg-current opacity-10"
        initial={reducido ? false : { scale: 0.6 }}
        animate={{ scale: 1 }}
        transition={RESORTE.rebote}
      />
      <svg viewBox="0 0 24 24" width={tamano * 0.6} height={tamano * 0.6} className="relative">
        <motion.path
          d="M5 12.5l4.2 4.2L19 7"
          fill="none"
          stroke="currentColor"
          strokeWidth={trazo}
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={reducido ? false : { pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: DURACION.larga, delay: 0.1, ease: CURVA.estandar }}
        />
      </svg>
    </span>
  );
}
