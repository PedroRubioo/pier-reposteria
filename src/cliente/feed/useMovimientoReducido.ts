import { useEffect, useState } from 'react';

// true si la persona pidió reducir el movimiento en su sistema. Se actualiza
// si lo cambia con la página abierta. Lo usan el carrusel (sin deslizamiento
// suave) y los videos (nunca se reproducen solos).

const CONSULTA = '(prefers-reduced-motion: reduce)';

const consultar = (): boolean =>
  typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia(CONSULTA).matches;

export function useMovimientoReducido(): boolean {
  const [reducido, setReducido] = useState(consultar);

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const consulta = window.matchMedia(CONSULTA);
    const alCambiar = () => setReducido(consulta.matches);
    consulta.addEventListener('change', alCambiar);
    return () => consulta.removeEventListener('change', alCambiar);
  }, []);

  return reducido;
}
