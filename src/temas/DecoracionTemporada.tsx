import { useMemo } from 'react';
import { useTema } from './TemaProvider';
import type { DecoracionTema } from './catalogo';

// Partículas por decoración: emojis ligeros, sin assets ni librerías
const PARTICULAS: Record<Exclude<DecoracionTema, 'ninguna'>, string[]> = {
  corazones: ['💗', '💕', '❤️'],
  petalos: ['🌸', '🌷', '💮'],
  flores: ['💐', '🌷', '💜'],
  sol: ['☀️', '🍦', '🌴'],
  fiesta: ['🎉', '🎊', '🇲🇽'],
  cempasuchil: ['🏵️', '💀', '🕯️'],
  nieve: ['❄️', '⛄', '✨'],
  coronas: ['👑', '✨', '⭐'],
};

const CANTIDAD = 14;

interface Particula {
  simbolo: string;
  izquierda: number;
  retraso: number;
  duracion: number;
  tamano: number;
}

// Capa decorativa de temporada: partículas cayendo muy sutiles sobre el
// sitio público/cliente. No captura clics y se apaga si el usuario tiene
// activada la reducción de movimiento.
const DecoracionTemporada = () => {
  const { tema } = useTema();

  const particulas = useMemo<Particula[]>(() => {
    if (tema.decoracion === 'ninguna') return [];
    const simbolos = PARTICULAS[tema.decoracion];
    // Distribución determinista (sin Math.random) para render estable
    return Array.from({ length: CANTIDAD }, (_, i) => ({
      simbolo: simbolos[i % simbolos.length],
      izquierda: (i * 73) % 100,
      retraso: (i * 1.7) % 12,
      duracion: 14 + ((i * 3) % 10),
      tamano: 14 + ((i * 5) % 12),
    }));
  }, [tema.decoracion]);

  if (particulas.length === 0) return null;

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[5] overflow-hidden motion-reduce:hidden">
      {particulas.map((p, i) => (
        <span
          key={`${tema.id}-${i}`}
          className="absolute -top-8 animate-caida-temporada select-none"
          style={{
            left: `${p.izquierda}%`,
            animationDelay: `${p.retraso}s`,
            animationDuration: `${p.duracion}s`,
            fontSize: `${p.tamano}px`,
            opacity: 0.5,
          }}
        >
          {p.simbolo}
        </span>
      ))}
    </div>
  );
};

export default DecoracionTemporada;
