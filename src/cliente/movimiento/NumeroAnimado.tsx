import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useMovimientoReducido } from './useMovimientoReducido';
import { CURVA, DURACION } from './tokens';

// Rueda vertical para contadores, cantidades y totales cortos: el número
// nuevo entra desde abajo si sube y desde arriba si baja. Con movimiento
// reducido cambia de golpe. El lector de pantalla oye solo el valor final.

interface Props {
  valor: number;
  formato?: (n: number) => string;
  className?: string;
}

const VARIANTES = {
  entra: (direccion: number) => ({ y: `${direccion * 60}%`, opacity: 0 }),
  centro: { y: '0%', opacity: 1 },
  sale: (direccion: number) => ({ y: `${direccion * -60}%`, opacity: 0 }),
};

export function NumeroAnimado({ valor, formato, className }: Props) {
  const reducido = useMovimientoReducido();
  // Dirección del último cambio (estado derivado: se ajusta en el render)
  const [ultimo, setUltimo] = useState({ valor, direccion: 1 });
  if (ultimo.valor !== valor) setUltimo({ valor, direccion: valor > ultimo.valor ? 1 : -1 });
  const direccion = ultimo.valor !== valor ? (valor > ultimo.valor ? 1 : -1) : ultimo.direccion;

  const texto = formato ? formato(valor) : String(valor);

  if (reducido) return <span className={`tabular-nums ${className ?? ''}`}>{texto}</span>;

  return (
    <span className={`relative inline-flex overflow-hidden tabular-nums ${className ?? ''}`}>
      <span className="sr-only">{texto}</span>
      <AnimatePresence mode="popLayout" initial={false} custom={direccion}>
        <motion.span
          key={valor}
          aria-hidden="true"
          className="inline-block"
          custom={direccion}
          variants={VARIANTES}
          initial="entra"
          animate="centro"
          exit="sale"
          transition={{ duration: DURACION.corta, ease: CURVA.estandar }}
        >
          {texto}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}
