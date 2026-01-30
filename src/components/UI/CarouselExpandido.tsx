"use client";
import { useState, useCallback, useEffect, useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

export interface SlideData {
  title: string;
  button: string;
  src: string;
  subtitle?: string;
}

interface CarouselExpandidoProps {
  slides: SlideData[];
  autoplay?: boolean;
  autoplayInterval?: number;
}

export default function CarouselExpandido({ 
  slides, 
  autoplay = true, 
  autoplayInterval = 5000 
}: CarouselExpandidoProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);
  const [contentKey, setContentKey] = useState(0);
  const sliderRef = useRef<HTMLUListElement>(null);

  // Obtener el orden de los slides basado en currentIndex
  const getOrderedSlides = useCallback(() => {
    const ordered = [];
    for (let i = 0; i < slides.length; i++) {
      const index = (currentIndex + i) % slides.length;
      ordered.push({ ...slides[index], originalIndex: index });
    }
    return ordered;
  }, [currentIndex, slides]);

  const handleNext = useCallback(() => {
    if (isAnimating) return;
    setIsAnimating(true);
    setCurrentIndex((prev) => (prev + 1) % slides.length);
    setContentKey(prev => prev + 1);
    setTimeout(() => setIsAnimating(false), 750);
  }, [isAnimating, slides.length]);

  const handlePrev = useCallback(() => {
    if (isAnimating) return;
    setIsAnimating(true);
    setCurrentIndex((prev) => (prev - 1 + slides.length) % slides.length);
    setContentKey(prev => prev + 1);
    setTimeout(() => setIsAnimating(false), 750);
  }, [isAnimating, slides.length]);

  // Autoplay
  useEffect(() => {
    if (!autoplay) return;
    
    const interval = setInterval(() => {
      handleNext();
    }, autoplayInterval);

    return () => clearInterval(interval);
  }, [autoplay, autoplayInterval, handleNext]);

  const orderedSlides = getOrderedSlides();

  return (
    <div className="relative w-full h-full overflow-hidden bg-black">
      {/* Slides */}
      <ul ref={sliderRef} className="relative w-full h-full m-0 p-0">
        {orderedSlides.map((item, position) => (
          <li
            key={item.originalIndex}
            className="item absolute list-none bg-cover bg-center"
            data-position={position}
            style={{
              backgroundImage: `url('${item.src}')`,
              // Posiciones según el CSS original
              ...(position === 0 ? {
                left: 0,
                top: 0,
                width: '100%',
                height: '100%',
                transform: 'none',
                borderRadius: 0,
                zIndex: 1,
                opacity: 1,
              } : position === 1 ? {
                left: 0,
                top: 0,
                width: '100%',
                height: '100%',
                transform: 'none',
                borderRadius: 0,
                zIndex: 2,
                opacity: 1,
              } : position === 2 ? {
                left: '50%',
                top: '50%',
                width: '200px',
                height: '300px',
                transform: 'translateY(-50%)',
                borderRadius: '20px',
                zIndex: 3,
                boxShadow: '0 20px 30px rgba(255,255,255,0.3) inset',
              } : position === 3 ? {
                left: 'calc(50% + 220px)',
                top: '50%',
                width: '200px',
                height: '300px',
                transform: 'translateY(-50%)',
                borderRadius: '20px',
                zIndex: 3,
                boxShadow: '0 20px 30px rgba(255,255,255,0.3) inset',
              } : position === 4 ? {
                left: 'calc(50% + 440px)',
                top: '50%',
                width: '200px',
                height: '300px',
                transform: 'translateY(-50%)',
                borderRadius: '20px',
                zIndex: 3,
                boxShadow: '0 20px 30px rgba(255,255,255,0.3) inset',
              } : {
                left: 'calc(50% + 660px)',
                top: '50%',
                width: '200px',
                height: '300px',
                transform: 'translateY(-50%)',
                borderRadius: '20px',
                zIndex: 3,
                opacity: 0,
              }),
              transition: 'transform 0.1s, left 0.75s, top 0.75s, width 0.75s, height 0.75s, border-radius 0.75s, opacity 0.75s',
            }}
          >
            {/* Contenido - Solo visible en el slide activo (position 1) */}
            {position === 1 && (
              <>
                {/* Gradiente oscuro DENTRO del slide */}
                <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/30 to-transparent z-[1]" />
                <div className="absolute bottom-0 left-0 w-full h-1/2 bg-gradient-to-t from-black/50 to-transparent z-[1]" />
                
                <div
                  key={contentKey}
                  className="content absolute top-1/2 left-6 md:left-12 -translate-y-1/2 text-white max-w-[90%] md:max-w-[min(30vw,400px)] z-[2]"
                  style={{
                    textShadow: "0 3px 8px rgba(0,0,0,0.5)",
                  }}
                >
                  <h2 className="font-heading font-bold text-3xl sm:text-4xl md:text-5xl lg:text-6xl uppercase mb-2 md:mb-4">
                    {item.title}
                  </h2>
                  {item.subtitle && (
                    <p className="text-sm sm:text-base md:text-lg lg:text-xl leading-relaxed mb-4 md:mb-6 text-white/90">
                      {item.subtitle}
                    </p>
                  )}
                  <button className="bg-pier-verde/80 backdrop-blur-sm text-white border-2 border-pier-dorado rounded-lg px-4 py-2 md:px-6 md:py-3 text-sm md:text-base font-semibold hover:bg-pier-verde transition-all cursor-pointer hover:scale-105">
                    {item.button}
                  </button>
                </div>
              </>
            )}
          </li>
        ))}
      </ul>

      {/* Navegación */}
      <nav className="absolute bottom-6 md:bottom-8 left-1/2 -translate-x-1/2 z-10 flex gap-2 md:gap-3">
        <button
          onClick={handlePrev}
          disabled={isAnimating}
          className="w-10 h-10 md:w-12 md:h-12 bg-white/50 hover:bg-white/70 text-pier-verde-oscuro border-2 border-pier-verde/30 rounded-full flex items-center justify-center cursor-pointer transition-all disabled:opacity-50 disabled:cursor-not-allowed hover:scale-110"
          aria-label="Slide anterior"
        >
          <ChevronLeft className="w-5 h-5 md:w-6 md:h-6" />
        </button>
        <button
          onClick={handleNext}
          disabled={isAnimating}
          className="w-10 h-10 md:w-12 md:h-12 bg-white/50 hover:bg-white/70 text-pier-verde-oscuro border-2 border-pier-verde/30 rounded-full flex items-center justify-center cursor-pointer transition-all disabled:opacity-50 disabled:cursor-not-allowed hover:scale-110"
          aria-label="Siguiente slide"
        >
          <ChevronRight className="w-5 h-5 md:w-6 md:h-6" />
        </button>
      </nav>

      {/* Indicadores de posición */}
      <div className="absolute bottom-20 md:bottom-24 left-1/2 -translate-x-1/2 z-10 flex gap-2">
        {slides.map((_, idx) => {
          const isActive = idx === currentIndex;
          
          return (
            <button
              key={idx}
              onClick={() => {
                if (!isAnimating && idx !== currentIndex) {
                  setIsAnimating(true);
                  setCurrentIndex(idx);
                  setContentKey(prev => prev + 1);
                  setTimeout(() => setIsAnimating(false), 750);
                }
              }}
              className={`h-1.5 rounded-full transition-all duration-500 ${
                isActive 
                  ? "w-8 bg-pier-dorado" 
                  : "w-1.5 bg-white/50 hover:bg-white/70"
              }`}
            />
          );
        })}
      </div>
    </div>
  );
}