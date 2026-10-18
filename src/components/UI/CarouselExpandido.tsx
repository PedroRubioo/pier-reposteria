"use client";
import { useState, useCallback, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight } from "lucide-react";

export interface SlideData {
  title: string;
  button: string;
  /** Ruta interna a la que lleva el botón (p. ej. /productos) */
  enlace: string;
  /** URL de la foto; vacía = la diapositiva queda sin foto */
  src: string;
  subtitle?: string;
}

interface CarouselExpandidoProps {
  slides: SlideData[];
  autoplay?: boolean;
  autoplayInterval?: number;
}

// ============================================
// CONFIGURACIÓN RESPONSIVE
// ============================================
const getConfig = (width: number) => {
  if (width < 650) {
    return {
      thumbWidth: 130,
      thumbHeight: 220,
      thumbGap: 20,
    };
  } else if (width < 900) {
    return {
      thumbWidth: 160,
      thumbHeight: 270,
      thumbGap: 24,
    };
  }
  return {
    thumbWidth: 200,
    thumbHeight: 300,
    thumbGap: 28,
  };
};

export default function CarouselExpandido({ 
  slides, 
  autoplay = true, 
  autoplayInterval = 5000 
}: CarouselExpandidoProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [progress, setProgress] = useState(0);
  const [config, setConfig] = useState(getConfig(typeof window !== 'undefined' ? window.innerWidth : 1200));
  const containerRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number | null>(null);

  // Actualizar config en resize
  useEffect(() => {
    const handleResize = () => {
      setConfig(getConfig(window.innerWidth));
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // ============================================
  // NAVEGACIÓN
  // ============================================
  const handleNext = useCallback(() => {
    if (isAnimating) return;
    setIsAnimating(true);
    setCurrentIndex(prev => (prev + 1) % slides.length);
    setProgress(0);
    
    setTimeout(() => setIsAnimating(false), 750);
  }, [isAnimating, slides.length]);

  const handlePrev = useCallback(() => {
    if (isAnimating) return;
    setIsAnimating(true);
    setCurrentIndex(prev => (prev - 1 + slides.length) % slides.length);
    setProgress(0);
    
    setTimeout(() => setIsAnimating(false), 750);
  }, [isAnimating, slides.length]);

  const goToSlide = useCallback((index: number) => {
    if (isAnimating || index === currentIndex) return;
    setIsAnimating(true);
    setCurrentIndex(index);
    setProgress(0);
    
    setTimeout(() => setIsAnimating(false), 750);
  }, [isAnimating, currentIndex]);

  // ============================================
  // AUTOPLAY
  // ============================================
  useEffect(() => {
    if (!autoplay || isPaused || isAnimating) return;

    const startTime = Date.now();
    const duration = autoplayInterval;

    const updateProgress = () => {
      const elapsed = Date.now() - startTime;
      const newProgress = Math.min((elapsed / duration) * 100, 100);
      
      setProgress(newProgress);

      if (newProgress >= 100) {
        handleNext();
      } else {
        rafRef.current = requestAnimationFrame(updateProgress);
      }
    };

    rafRef.current = requestAnimationFrame(updateProgress);

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [autoplay, autoplayInterval, isPaused, isAnimating, handleNext, currentIndex]);

  // ============================================
  // CALCULAR POSICIÓN DE CADA SLIDE
  // ============================================
  // Desde el editor del sitio pueden quitarse diapositivas: el índice se
  // acota a las que hay para que el indicador activo no se pierda
  const indiceActual = slides.length > 0 ? currentIndex % slides.length : 0;

  const getSlidePosition = (slideIndex: number) => {
    // Con una sola diapositiva, esa es la activa (el cálculo de abajo la
    // dejaría como "anterior", oculta)
    if (slides.length === 1) return 1;
    // La posición 1 (la activa) es la diapositiva del índice actual: así al
    // cargar se ve la Diapositiva 1 del editor y el punto N muestra la N
    // (antes la activa era la siguiente y todo quedaba corrido por uno)
    const diff = slideIndex - indiceActual + 1;
    const normalizedDiff = ((diff % slides.length) + slides.length) % slides.length;
    return normalizedDiff;
  };

  // ============================================
  // RENDER
  // ============================================
  return (
    <div 
      ref={containerRef}
      className="relative w-full h-full overflow-hidden bg-black"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      {/* Slides */}
      <ul className="relative w-full h-full m-0 p-0 list-none">
        {slides.map((item, index) => {
          const position = getSlidePosition(index);
          const isActiveContent = position === 1;
          const isThumbnail = position >= 2;

          // Calcular estilos según posición
          let styles: React.CSSProperties = {};
          
          if (position === 0) {
            // Slide anterior (saliente hacia la izquierda)
            styles = {
              left: '-50%',
              top: 0,
              width: '100%',
              height: '100%',
              transform: 'scale(0.8)',
              borderRadius: '30px',
              opacity: 0,
              zIndex: 5,
            };
          } else if (position === 1) {
            // Slide activo (entrando desde la derecha)
            styles = {
              left: 0,
              top: 0,
              width: '100%',
              height: '100%',
              transform: 'scale(1)',
              borderRadius: 0,
              opacity: 1,
              zIndex: 10,
            };
          } else if (position === 2) {
            // Primer thumbnail
            styles = {
              left: '50%',
              top: '50%',
              width: `${config.thumbWidth}px`,
              height: `${config.thumbHeight}px`,
              transform: 'translateY(-50%) scale(1)',
              borderRadius: '20px',
              zIndex: 20,
              boxShadow: '0 20px 40px rgba(0,0,0,0.4), 0 0 0 1px rgba(255,255,255,0.1)',
              opacity: 1,
            };
          } else if (position === 3) {
            // Segundo thumbnail
            styles = {
              left: `calc(50% + ${config.thumbWidth + config.thumbGap}px)`,
              top: '50%',
              width: `${config.thumbWidth}px`,
              height: `${config.thumbHeight}px`,
              transform: 'translateY(-50%) scale(1)',
              borderRadius: '20px',
              zIndex: 19,
              boxShadow: '0 20px 40px rgba(0,0,0,0.4), 0 0 0 1px rgba(255,255,255,0.1)',
              opacity: 1,
            };
          } else if (position === 4) {
            // Tercer thumbnail
            styles = {
              left: `calc(50% + ${(config.thumbWidth + config.thumbGap) * 2}px)`,
              top: '50%',
              width: `${config.thumbWidth}px`,
              height: `${config.thumbHeight}px`,
              transform: 'translateY(-50%) scale(1)',
              borderRadius: '20px',
              zIndex: 18,
              boxShadow: '0 20px 40px rgba(0,0,0,0.4), 0 0 0 1px rgba(255,255,255,0.1)',
              opacity: 0.8,
            };
          } else {
            // Ocultos
            styles = {
              left: `calc(50% + ${(config.thumbWidth + config.thumbGap) * 3}px)`,
              top: '50%',
              width: `${config.thumbWidth}px`,
              height: `${config.thumbHeight}px`,
              transform: 'translateY(-50%) scale(0.9)',
              borderRadius: '20px',
              zIndex: 1,
              opacity: 0,
            };
          }

          return (
            <li
              // Key por posición: dos diapositivas pueden compartir foto (o
              // no tener ninguna mientras se editan), así que el src no es único
              key={index}
              className="absolute bg-cover bg-center"
              onClick={() => isThumbnail && !isAnimating && handleNext()}
              style={{
                backgroundImage: item.src ? `url('${item.src}')` : undefined,
                transition: 'all 0.75s cubic-bezier(0.25, 0.46, 0.45, 0.94)',
                ...styles,
              }}
            >
              {/* Overlay para thumbnails */}
              {isThumbnail && (
                <div className="absolute inset-0 bg-black/20 hover:bg-transparent transition-colors duration-300 rounded-[20px]" />
              )}
              
              {/* Inner shadow para thumbnails */}
              {isThumbnail && (
                <div 
                  className="absolute inset-0 rounded-[20px] pointer-events-none"
                  style={{
                    boxShadow: 'inset 0 20px 30px rgba(255,255,255,0.15)',
                  }}
                />
              )}
              
              {/* Contenido del slide activo */}
              {isActiveContent && (
                <>
                  {/* Gradientes */}
                  <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/40 to-transparent z-[1]" />
                  <div className="absolute bottom-0 left-0 w-full h-1/3 bg-gradient-to-t from-black/60 to-transparent z-[1]" />
                  
                  {/* Contenido con animación */}
                  <div
                    className="absolute top-1/2 left-4 sm:left-8 md:left-12 lg:left-16 
                               -translate-y-1/2 text-white z-[2]
                               max-w-[85%] sm:max-w-[400px] md:max-w-[450px]
                               animate-content-show"
                  >
                    <h2 
                      className="font-heading font-bold text-3xl sm:text-4xl md:text-5xl lg:text-6xl 
                                 uppercase mb-3 md:mb-4 leading-tight"
                      style={{ textShadow: '0 4px 20px rgba(0,0,0,0.7)' }}
                    >
                      {item.title}
                    </h2>
                    {item.subtitle && (
                      <p className="text-base sm:text-lg md:text-xl 
                                    leading-relaxed mb-5 md:mb-8 text-white/90">
                        {item.subtitle}
                      </p>
                    )}
                    {/* Enlace con el aspecto del botón de siempre: w-fit
                        conserva el ancho ajustado al texto que tenía el <button> */}
                    <Link
                      to={item.enlace}
                      className="bg-pier-verde/90 backdrop-blur-sm text-white
                                 border-2 border-pier-dorado rounded-xl
                                 px-5 py-2.5 md:px-7 md:py-3.5 text-sm md:text-base font-semibold
                                 hover:bg-pier-verde hover:scale-105 hover:shadow-xl
                                 transition-all duration-300
                                 flex w-fit items-center gap-2 group"
                    >
                      {item.button}
                      <ChevronRight className="w-4 h-4 md:w-5 md:h-5
                                               group-hover:translate-x-1 transition-transform" />
                    </Link>
                  </div>
                </>
              )}
            </li>
          );
        })}
      </ul>

      {/* Navegación */}
      <nav className="absolute bottom-6 md:bottom-10 left-1/2 -translate-x-1/2 z-30 flex gap-3">
        <button
          onClick={handlePrev}
          disabled={isAnimating}
          className="w-11 h-11 md:w-12 md:h-12 
                     bg-white/30 backdrop-blur-md hover:bg-white/50
                     text-pier-verde-oscuro border-2 border-white/50 
                     rounded-full flex items-center justify-center
                     transition-all duration-300 
                     disabled:opacity-50 disabled:cursor-not-allowed
                     hover:scale-110 active:scale-95"
          aria-label="Slide anterior"
        >
          <ChevronLeft className="w-5 h-5 md:w-6 md:h-6" />
        </button>
        <button
          onClick={handleNext}
          disabled={isAnimating}
          className="w-11 h-11 md:w-12 md:h-12 
                     bg-white/30 backdrop-blur-md hover:bg-white/50
                     text-pier-verde-oscuro border-2 border-white/50 
                     rounded-full flex items-center justify-center
                     transition-all duration-300 
                     disabled:opacity-50 disabled:cursor-not-allowed
                     hover:scale-110 active:scale-95"
          aria-label="Siguiente slide"
        >
          <ChevronRight className="w-5 h-5 md:w-6 md:h-6" />
        </button>
      </nav>

      {/* Indicadores */}
      {/* El punto visible mide 8x6 px, por debajo del mínimo de 24x24 que
          pide WCAG para un objetivo táctil. El botón es la zona de 24x24 y
          el punto va dentro como <span>: el diseño no cambia, pero el área
          que se puede tocar sí. */}
      <div className="absolute bottom-20 md:bottom-24 left-1/2 -translate-x-1/2 z-30 flex">
        {slides.map((_, idx) => {
          const isActive = idx === indiceActual;

          return (
            <button
              key={idx}
              onClick={() => goToSlide(idx)}
              disabled={isAnimating}
              className="group h-6 min-w-6 px-1 flex items-center justify-center"
              aria-label={`Ir al slide ${idx + 1}`}
              aria-current={isActive ? 'true' : undefined}
            >
              <span
                className={`
                  block h-1.5 rounded-full transition-all duration-500
                  ${isActive
                    ? "w-10 bg-pier-dorado"
                    : "w-2 bg-white/40 group-hover:bg-white/70"
                  }
                `}
              />
            </button>
          );
        })}
      </div>

      {/* Barra de progreso */}
      {autoplay && !isPaused && (
        <div className="absolute bottom-0 left-0 w-full h-1 bg-white/10 z-30">
          <div 
            className="h-full bg-gradient-to-r from-pier-dorado to-pier-verde transition-none"
            style={{ width: `${progress}%` }}
          />
        </div>
      )}

      {/* Styles */}
      <style>{`
        @keyframes content-show {
          0% {
            opacity: 0;
            filter: blur(5px);
            transform: translateY(calc(-50% + 40px));
          }
          100% {
            opacity: 1;
            filter: blur(0);
            transform: translateY(-50%);
          }
        }
        .animate-content-show {
          animation: content-show 0.75s ease-in-out 0.3s forwards;
          opacity: 0;
        }
      `}</style>
    </div>
  );
}