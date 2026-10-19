import { useEffect, useRef } from 'react';
import { useMovimientoReducido } from './useMovimientoReducido';
import { DURACION } from './tokens';

// Papelitos que caen una sola vez (solo en el comprobante del pago). Van en
// una capa que no recibe clics y que el lector de pantalla ignora; el padre
// debe ser `relative`. Con movimiento reducido no se monta nada.

const COLORES = ['bg-pier-dorado', 'bg-pier-verde', 'bg-pier-arena-oscuro'] as const;
const TOTAL = 16;

// Posiciones fijas por índice (sin azar en el render): repartidas a lo
// ancho, caen de 80 a 140 px y giran hacia un lado o al otro
const PAPELITOS = Array.from({ length: TOTAL }, (_, i) => ({
  izquierda: 6 + ((i * 37) % 88),
  arriba: (i * 13) % 24,
  caida: 80 + ((i * 23) % 61),
  deriva: ((i * 29) % 41) - 20,
  giro: (i % 2 === 0 ? 1 : -1) * (160 + ((i * 47) % 200)),
  retraso: (i % 8) * 25,
  color: COLORES[i % COLORES.length],
}));

export function Celebracion() {
  const reducido = useMovimientoReducido();
  if (reducido) return null;
  return <Papelitos />;
}

function Papelitos() {
  const capa = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const piezas = Array.from(capa.current?.children ?? []);
    const animaciones = piezas.map((pieza, i) => {
      const p = PAPELITOS[i];
      return pieza.animate(
        [
          { transform: 'translate(0, 0) rotate(0deg)', opacity: 1 },
          { transform: `translate(${p.deriva}px, ${p.caida}px) rotate(${p.giro}deg)`, opacity: 0 },
        ],
        { duration: DURACION.celebracion * 1000, delay: p.retraso, easing: 'cubic-bezier(.2,0,0,1)', fill: 'forwards' },
      );
    });
    return () => animaciones.forEach((animacion) => animacion.cancel());
  }, []);

  return (
    <div ref={capa} aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      {PAPELITOS.map((p, i) => (
        <span
          key={i}
          className={`absolute h-2.5 w-1.5 rounded-[1px] ${p.color}`}
          style={{ left: `${p.izquierda}%`, top: `${p.arriba}%` }}
        />
      ))}
    </div>
  );
}
