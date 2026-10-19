import { useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { motion } from 'motion/react';
import { Star } from 'lucide-react';
import { RESORTE } from '../movimiento/tokens';

// Elegir de 1 a 5 estrellas: un grupo de radio (flechas del teclado, Inicio
// y Fin), con vista previa al pasar el cursor y el texto de cada valor. La
// elegida hace «pop».

interface Props {
  /** 0 = sin elegir */
  valor: number;
  onCambio: (n: number) => void;
  /** Nombre del grupo para el lector de pantalla: «Tu calificación» */
  etiqueta: string;
}

const TEXTOS = ['Malo', 'Regular', 'Bueno', 'Muy bueno', 'Excelente'];

export function SelectorEstrellas({ valor, onCambio, etiqueta }: Props) {
  const [vista, setVista] = useState<number | null>(null);
  const botones = useRef<(HTMLButtonElement | null)[]>([]);
  const mostrado = vista ?? valor;

  const elegir = (n: number) => {
    const limitado = Math.min(5, Math.max(1, n));
    onCambio(limitado);
    botones.current[limitado - 1]?.focus();
  };

  const alTeclear = (e: KeyboardEvent<HTMLButtonElement>, n: number) => {
    const actual = valor || n;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault();
      elegir(actual + 1);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault();
      elegir(actual - 1);
    } else if (e.key === 'Home') {
      e.preventDefault();
      elegir(1);
    } else if (e.key === 'End') {
      e.preventDefault();
      elegir(5);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <div role="radiogroup" aria-label={etiqueta} className="flex items-center" onMouseLeave={() => setVista(null)}>
        {[1, 2, 3, 4, 5].map((n) => {
          const elegida = valor === n;
          const llena = n <= mostrado;
          return (
            <button
              key={n}
              ref={(boton) => {
                botones.current[n - 1] = boton;
              }}
              type="button"
              role="radio"
              aria-checked={elegida}
              aria-label={`${n} de 5: ${TEXTOS[n - 1]}`}
              tabIndex={elegida || (valor === 0 && n === 1) ? 0 : -1}
              onClick={() => elegir(n)}
              onKeyDown={(e) => alTeclear(e, n)}
              onMouseEnter={() => setVista(n)}
              className="flex h-11 w-11 items-center justify-center rounded-xl hover:bg-amber-50"
            >
              <motion.span
                key={elegida ? `elegida-${valor}` : 'normal'}
                className="inline-flex"
                initial={elegida ? { scale: 0.6 } : false}
                animate={{ scale: 1 }}
                transition={RESORTE.rebote}
              >
                <Star
                  size={28}
                  aria-hidden="true"
                  className={`transition-colors duration-150 ${llena ? 'fill-amber-400 text-amber-400' : 'fill-transparent text-gray-400'}`}
                />
              </motion.span>
            </button>
          );
        })}
      </div>
      <span aria-hidden="true" className="min-w-[5.5rem] text-[14px] font-medium text-gray-700">
        {mostrado > 0 ? TEXTOS[mostrado - 1] : ''}
      </span>
    </div>
  );
}
