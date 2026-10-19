import { useEffect, useRef } from 'react';
import { animate, motion, useMotionValue, useTransform } from 'motion/react';
import { dinero } from '../utilidades/texto';
import { useMovimientoReducido } from './useMovimientoReducido';
import { CURVA, DURACION } from './tokens';

// Monto que cuenta del valor anterior al nuevo (subtotal, envío, total). El
// texto animado es decorativo; el lector de pantalla oye el valor final. Con
// movimiento reducido se fija de golpe. Mientras cuenta muestra pesos
// enteros; al llegar, el valor exacto (con centavos si los tiene).

interface Props {
  valor: number;
  className?: string;
}

export function MontoAnimado({ valor, className }: Props) {
  const reducido = useMovimientoReducido();
  const cuenta = useMotionValue(valor);
  const objetivo = useRef(valor);
  const texto = useTransform(cuenta, (actual) =>
    dinero(Math.abs(actual - objetivo.current) < 0.005 ? objetivo.current : Math.round(actual)),
  );

  useEffect(() => {
    objetivo.current = valor;
    if (reducido) {
      cuenta.set(valor);
      return;
    }
    const control = animate(cuenta, valor, { duration: DURACION.larga, ease: CURVA.estandar });
    return () => control.stop();
  }, [valor, reducido, cuenta]);

  return (
    <span className={`tabular-nums ${className ?? ''}`}>
      <motion.span aria-hidden="true">{texto}</motion.span>
      <span className="sr-only">{dinero(valor)}</span>
    </span>
  );
}
