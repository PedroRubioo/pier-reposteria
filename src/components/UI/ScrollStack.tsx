// src/components/UI/ScrollStack.tsx
// ScrollStack con GSAP ScrollTrigger
// Usa un solo pin en el contenedor (igual que CafeScrollAnimado3D)
// y controla las cards via translateY dentro del timeline
// Esto elimina el bounce causado por múltiples pins con spacers

import React, { useEffect, useRef } from 'react';
import type { ReactNode, CSSProperties } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

// ============================================
// TIPOS
// ============================================
export interface ScrollStackItemProps {
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
}

interface ScrollStackProps {
  children: ReactNode;
  className?: string;
  /** Escala de la card comprimida en el stack */
  baseScale?: number;
  /** Incremento de escala por card */
  itemScale?: number;
  /** Separación vertical entre cards apiladas (px) */
  stackGap?: number;
  /** Posición vertical donde se fijan (% de viewport) */
  stackPosition?: string;
  /** Oscurecimiento por profundidad (0-1) */
  dimAmount?: number;
  /** Altura de cada card */
  cardHeight?: string;
  /** Altura total de scroll (controla la velocidad del efecto) */
  scrollLength?: string;
  /** Callback al completar el stack */
  onStackComplete?: () => void;
}

// ============================================
// SCROLL STACK ITEM
// ============================================
export const ScrollStackItem: React.FC<ScrollStackItemProps> = ({
  children,
  className = '',
  style = {},
}) => (
  <div
    className={`scroll-stack-card ${className}`.trim()}
    style={{
      position: 'absolute',
      left: 0,
      width: '100%',
      padding: '2rem',
      borderRadius: '2rem',
      boxSizing: 'border-box',
      boxShadow: '0 10px 50px rgba(0, 0, 0, 0.08)',
      transformOrigin: 'top center',
      willChange: 'transform',
      backfaceVisibility: 'hidden',
      WebkitBackfaceVisibility: 'hidden',
      overflow: 'hidden',
      ...style,
    }}
  >
    {children}
    {/* Dim overlay */}
    <div
      className="scroll-stack-dim"
      style={{
        position: 'absolute',
        inset: 0,
        backgroundColor: 'rgba(0,0,0,0.45)',
        opacity: 0,
        borderRadius: 'inherit',
        pointerEvents: 'none',
        willChange: 'opacity',
      }}
    />
  </div>
);

// ============================================
// SCROLL STACK
// ============================================
const ScrollStack: React.FC<ScrollStackProps> = ({
  children,
  className = '',
  baseScale = 0.85,
  itemScale = 0.03,
  stackGap = 28,
  stackPosition = '18%',
  dimAmount = 0.55,
  cardHeight = '22rem',
  scrollLength = '350vh',
  onStackComplete,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const stickyRef = useRef<HTMLDivElement>(null);
  const cardsWrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    const sticky = stickyRef.current;
    const cardsWrapper = cardsWrapperRef.current;
    if (!container || !sticky || !cardsWrapper) return;

    const cards = gsap.utils.toArray<HTMLElement>(
      cardsWrapper.querySelectorAll('.scroll-stack-card')
    );
    const dims = gsap.utils.toArray<HTMLElement>(
      cardsWrapper.querySelectorAll('.scroll-stack-dim')
    );
    const totalCards = cards.length;
    if (totalCards === 0) return;

    const vh = window.innerHeight;
    const stackPosFraction = parseFloat(stackPosition) / 100;
    const stackPosPx = stackPosFraction * vh;
    const cardHeightPx = parseFloat(cardHeight) * 16; // rem to px

    // Posición inicial: primera card en stackPosition, las demás abajo fuera de vista
    cards.forEach((card, i) => {
      card.style.height = cardHeight;
      card.style.zIndex = `${totalCards + i}`;

      if (i === 0) {
        // Primera card empieza en su posición de stack
        gsap.set(card, {
          top: `${stackPosPx}px`,
          scale: 1,
        });
      } else {
        // Las demás empiezan debajo del viewport
        gsap.set(card, {
          top: `${vh + (i - 1) * cardHeightPx * 0.3}px`,
          scale: 1,
        });
      }

      gsap.set(dims[i], { opacity: 0 });
    });

    const ctx = gsap.context(() => {
      // Un solo timeline maestro vinculado al scroll del contenedor
      const masterTl = gsap.timeline({
        scrollTrigger: {
          trigger: container,
          start: 'top top',
          end: 'bottom bottom',
          scrub: true,
          pin: sticky,
          anticipatePin: 1,
          invalidateOnRefresh: true,
        },
      });

      // Cada card tiene un segmento en el timeline
      const segmentSize = 1 / totalCards;

      cards.forEach((card, i) => {
        const targetScale = baseScale + i * itemScale;
        const stackY = stackPosPx + i * stackGap;

        if (i > 0) {
          // Segmento: la card sube desde abajo hasta su posición de stack
          const enterStart = (i - 1) * segmentSize + segmentSize * 0.3;
          const enterEnd = i * segmentSize;

          masterTl.fromTo(card,
            { top: vh + 20 },
            { top: stackY, ease: 'none', duration: enterEnd - enterStart },
            enterStart
          );
        }

        if (i < totalCards - 1) {
          // La card actual se comprime cuando la siguiente sube
          const compressStart = i * segmentSize + segmentSize * 0.3;
          const compressEnd = (i + 1) * segmentSize;

          // Scale down
          masterTl.to(card, {
            scale: targetScale,
            top: stackPosPx + i * stackGap,
            ease: 'none',
            duration: compressEnd - compressStart,
          }, compressStart);

          // Dim
          if (dims[i] && dimAmount > 0) {
            masterTl.to(dims[i], {
              opacity: dimAmount * 0.35,
              ease: 'none',
              duration: compressEnd - compressStart,
            }, compressStart);
          }
        }

        // Dim progresivo para cards más profundas
        if (i < totalCards - 2 && dims[i] && dimAmount > 0) {
          for (let j = i + 2; j < totalCards; j++) {
            const depth = j - i;
            const targetDim = Math.min(0.8, dimAmount * depth * 0.35);
            const deepStart = (j - 1) * segmentSize + segmentSize * 0.3;
            const deepEnd = j * segmentSize;

            masterTl.to(dims[i], {
              opacity: targetDim,
              ease: 'none',
              duration: deepEnd - deepStart,
            }, deepStart);
          }
        }
      });

      // Callback
      if (onStackComplete) {
        masterTl.call(() => onStackComplete(), [], 0.95);
      }

    }, container);

    return () => ctx.revert();
  }, [baseScale, itemScale, stackGap, stackPosition, dimAmount, cardHeight, scrollLength, onStackComplete]);

  return (
    <div
      ref={containerRef}
      className={`scroll-stack-wrapper ${className}`.trim()}
      style={{ height: scrollLength }}
    >
      {/* Un solo sticky container — sin múltiples pins */}
      <div
        ref={stickyRef}
        className="h-screen w-full overflow-hidden"
      >
        <div
          ref={cardsWrapperRef}
          className="relative w-full h-full"
          style={{
            maxWidth: '56rem',
            marginInline: 'auto',
            padding: '0 1.5rem',
          }}
        >
          {children}
        </div>
      </div>
    </div>
  );
};

export default ScrollStack;