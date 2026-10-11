import { useEffect, useState } from 'react';

/** Marca de tiempo que avanza sola, para textos como "Actualizado hace 2 min" */
export function useAhora(intervaloMs = 15000): number {
  const [ahora, setAhora] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setAhora(Date.now()), intervaloMs);
    return () => window.clearInterval(id);
  }, [intervaloMs]);

  return ahora;
}
