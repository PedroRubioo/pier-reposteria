// src/components/UI/ScrollStack.tsx
// Versión simplificada de ScrollStack que funciona como sección dentro de una página

import React, { useEffect, useRef, useCallback } from 'react';
import type { ReactNode, CSSProperties } from 'react';

// ============================================
// ESTILOS
// ============================================
const cardBaseStyle: CSSProperties = {
  position: 'sticky',
  top: '15vh',
  transformOrigin: 'top center',
  willChange: 'transform',
  backfaceVisibility: 'hidden',
  borderRadius: '2rem',
  boxSizing: 'border-box',
  transition: 'transform 0.1s ease-out, box-shadow 0.3s ease',
};

// ============================================
// SCROLL STACK ITEM
// ============================================
export interface ScrollStackItemProps {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
}

export const ScrollStackItem: React.FC<ScrollStackItemProps> = ({ 
  children, 
  className = '',
  style = {}
}) => (
  <div 
    className={`scroll-stack-item ${className}`.trim()}
    style={{ ...cardBaseStyle, ...style }}
  >
    {children}
  </div>
);

// ============================================
// SCROLL STACK SECTION
// ============================================
interface ScrollStackProps {
  children: ReactNode;
  className?: string;
  cardHeight?: string;
  cardSpacing?: number;
  scaleReduction?: number;
  topOffset?: string;
}

const ScrollStack: React.FC<ScrollStackProps> = ({
  children,
  className = '',
  cardHeight = '420px',
  cardSpacing = 60,
  scaleReduction = 0.03,
  topOffset = '15vh',
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const cardsRef = useRef<HTMLElement[]>([]);

  const updateCards = useCallback(() => {
    if (!containerRef.current || !cardsRef.current.length) return;

    const containerRect = containerRef.current.getBoundingClientRect();
    const windowHeight = window.innerHeight;
    const topOffsetPx = (parseFloat(topOffset) / 100) * windowHeight;

    cardsRef.current.forEach((card, index) => {
      if (!card) return;

      const cardRect = card.getBoundingClientRect();
      const cardTop = cardRect.top;
      
      // Calcular progreso basado en posición del card
      const distanceFromTop = cardTop - topOffsetPx;
      const progress = Math.max(0, Math.min(1, -distanceFromTop / (windowHeight * 0.5)));
      
      // Escala: las tarjetas anteriores se hacen más pequeñas
      const scale = 1 - (progress * scaleReduction * (cardsRef.current.length - index));
      
      // Sombra dinámica
      const shadowIntensity = 0.1 + (progress * 0.15);
      
      // Aplicar transformaciones
      card.style.transform = `scale(${Math.max(0.85, Math.min(1, scale))})`;
      card.style.boxShadow = `0 ${10 + progress * 20}px ${30 + progress * 30}px rgba(0, 0, 0, ${shadowIntensity})`;
      card.style.zIndex = `${index + 1}`;
    });
  }, [topOffset, scaleReduction]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // Obtener todas las tarjetas
    const cards = Array.from(container.querySelectorAll('.scroll-stack-item')) as HTMLElement[];
    cardsRef.current = cards;

    // Aplicar estilos iniciales
    cards.forEach((card, index) => {
      card.style.top = topOffset;
      card.style.marginBottom = `${cardSpacing}px`;
      card.style.zIndex = `${index + 1}`;
      card.style.height = cardHeight;
    });

    // Listener de scroll
    const handleScroll = () => {
      requestAnimationFrame(updateCards);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    updateCards(); // Inicial

    return () => {
      window.removeEventListener('scroll', handleScroll);
    };
  }, [cardHeight, cardSpacing, topOffset, updateCards]);

  // Calcular altura del contenedor
  const childCount = React.Children.count(children);
  const containerHeight = `calc(${childCount} * (${cardHeight} + ${cardSpacing}px) + 50vh)`;

  return (
    <div 
      ref={containerRef}
      className={`scroll-stack-section ${className}`.trim()}
      style={{
        position: 'relative',
        minHeight: containerHeight,
        padding: '0 1rem',
      }}
    >
      <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
        {children}
      </div>
    </div>
  );
};

export default ScrollStack;