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

// ============================================
// TRANSICIÓN
// ============================================
// La diapositiva que llega crece desde su miniatura hasta cubrir a la que
// estaba, que se queda quieta debajo y se oculta ya cubierta: nunca se ve el
// fondo del contenedor.
const DURACION_MS = 800;
const CURVA = 'cubic-bezier(0.65, 0, 0.35, 1)';
// El z-index NO se anima: si bajara poco a poco, la que se va podría quedar
// unos instantes encima de la que llega
const TRANSICION = ['left', 'top', 'width', 'height', 'transform', 'border-radius', 'box-shadow', 'opacity', 'visibility']
  .map((propiedad) => `${propiedad} ${DURACION_MS}ms ${CURVA}`)
  .join(', ');
const SOMBRA_MINIATURA = '0 20px 40px rgba(0,0,0,0.4), 0 0 0 1px rgba(255,255,255,0.1)';

// 'siguiente': la nueva crece encima de la actual. 'anterior': la nueva ya
// está completa debajo y la actual se encoge hasta la primera miniatura.
type Direccion = 'siguiente' | 'anterior';
type Rol = 'activo' | 'saliente' | 'miniatura' | 'oculta';

/**
 * Lugar de cada diapositiva respecto a la activa: 1 = activa, 0 = la
 * anterior (oculta), 2-4 = miniaturas en orden, 5 o más = ocultas
 */
const posicionDe = (slideIndex: number, activo: number, total: number) => {
  // Con una sola diapositiva, esa es la activa (el cálculo de abajo la
  // dejaría como "anterior", oculta)
  if (total === 1) return 1;
  // La posición 1 (la activa) es la diapositiva del índice actual: así al
  // cargar se ve la Diapositiva 1 del editor y el punto N muestra la N
  // (antes la activa era la siguiente y todo quedaba corrido por uno)
  const diff = slideIndex - activo + 1;
  return ((diff % total) + total) % total;
};

export default function CarouselExpandido({
  slides,
  autoplay = true,
  autoplayInterval = 5000
}: CarouselExpandidoProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  // La que estaba activa: se queda debajo mientras la nueva la cubre
  const [saliente, setSaliente] = useState<number | null>(null);
  const [direccion, setDireccion] = useState<Direccion>('siguiente');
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
  const irA = useCallback((destino: number, dir: Direccion) => {
    if (isAnimating || slides.length < 2) return;
    const actual = currentIndex % slides.length;
    if (destino === actual) return;
    setDireccion(dir);
    setSaliente(actual);
    setCurrentIndex(destino);
    setIsAnimating(true);
    setProgress(0);

    setTimeout(() => setIsAnimating(false), DURACION_MS);
  }, [isAnimating, currentIndex, slides.length]);

  const handleNext = useCallback(() => {
    if (slides.length < 2) return;
    irA((currentIndex % slides.length + 1) % slides.length, 'siguiente');
  }, [irA, currentIndex, slides.length]);

  const handlePrev = useCallback(() => {
    if (slides.length < 2) return;
    // Con dos diapositivas la otra siempre está oculta (no hay miniatura a
    // la cual encogerse): también crece encima, como al avanzar
    irA((currentIndex % slides.length - 1 + slides.length) % slides.length, slides.length === 2 ? 'siguiente' : 'anterior');
  }, [irA, currentIndex, slides.length]);

  const goToSlide = useCallback((index: number) => {
    if (slides.length < 2) return;
    // La anterior (oculta) se revela debajo de la actual, que se encoge; las
    // demás crecen desde donde están
    const posicion = posicionDe(index, currentIndex % slides.length, slides.length);
    irA(index, posicion === 0 && slides.length > 2 ? 'anterior' : 'siguiente');
  }, [irA, currentIndex, slides.length]);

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

  const rolDe = (index: number, posicion: number): Rol => {
    if (posicion === 1) return 'activo';
    // Al avanzar, la que estaba se queda completa debajo hasta que la nueva
    // la cubre. Al retroceder no: se encoge hasta la primera miniatura
    if (isAnimating && index === saliente && direccion === 'siguiente') return 'saliente';
    if (posicion >= 2 && posicion <= 4) return 'miniatura';
    return 'oculta';
  };

  const paso = config.thumbWidth + config.thumbGap;
  const COMPLETA: React.CSSProperties = {
    left: 0,
    top: 0,
    width: '100%',
    height: '100%',
    transform: 'translateY(0) scale(1)',
    borderRadius: 0,
    boxShadow: 'none',
    opacity: 1,
    visibility: 'visible',
  };
  // Miniatura k (0 = la primera). Las ocultas esperan en el lugar k = 3, a la
  // derecha de la tercera, para entrar desde ahí
  const enLugar = (k: number): React.CSSProperties => ({
    left: k === 0 ? '50%' : `calc(50% + ${paso * k}px)`,
    top: '50%',
    width: `${config.thumbWidth}px`,
    height: `${config.thumbHeight}px`,
    borderRadius: '20px',
  });

  const estiloDe = (rol: Rol, posicion: number): React.CSSProperties => {
    if (rol === 'activo') return { ...COMPLETA, zIndex: 10 };
    if (rol === 'saliente') return { ...COMPLETA, zIndex: 5 };
    if (rol === 'miniatura') {
      const k = posicion - 2;
      return {
        ...enLugar(k),
        transform: 'translateY(-50%) scale(1)',
        boxShadow: SOMBRA_MINIATURA,
        opacity: k === 2 ? 0.8 : 1,
        visibility: 'visible',
        zIndex: 20 - k,
      };
    }
    // Oculta: no se pinta. Por encima de la activa, para que una miniatura
    // que sale de la fila se vea desvanecer en lugar de esconderse de golpe
    return {
      ...enLugar(3),
      transform: 'translateY(-50%) scale(0.9)',
      boxShadow: 'none',
      opacity: 0,
      visibility: 'hidden',
      zIndex: 15,
    };
  };

  const transicionDe = (index: number, rol: Rol): string => {
    // Al retroceder, la nueva aparece completa al instante debajo de la que
    // se encoge
    if (rol === 'activo' && isAnimating && direccion === 'anterior') return 'none';
    // La que se va no se mueve; ya cubierta, se oculta (o vuelve a su lugar
    // en la fila) sin animación, porque nadie la ve
    if (rol === 'saliente' || (!isAnimating && index === saliente)) return 'none';
    return TRANSICION;
  };

  // El velo oscuro que hace legible el texto aparece suave cuando la nueva
  // ya casi cubre la pantalla, no de golpe al empezar a crecer
  const transicionVeloDe = (rol: Rol): string => {
    if (rol === 'activo' && isAnimating) return direccion === 'siguiente' ? `opacity 500ms ease ${DURACION_MS / 2}ms` : 'none';
    return 'opacity 400ms ease';
  };

  // ============================================
  // RENDER
  // ============================================
  return (
    <div
      ref={containerRef}
      className="relative w-full h-full overflow-hidden bg-pier-verde-oscuro"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      {/* Slides */}
      <ul className="relative w-full h-full m-0 p-0 list-none">
        {slides.map((item, index) => {
          const posicion = posicionDe(index, indiceActual, slides.length);
          const rol = rolDe(index, posicion);
          const isThumbnail = rol === 'miniatura';
          const conTexto = rol === 'activo' || rol === 'saliente';

          return (
            <li
              // Key por posición: dos diapositivas pueden compartir foto (o
              // no tener ninguna mientras se editan), así que el src no es único
              key={index}
              // El color de fondo tapa lo de abajo si la diapositiva no tiene foto
              className="absolute bg-cover bg-center bg-pier-verde-oscuro"
              onClick={() => isThumbnail && !isAnimating && handleNext()}
              style={{
                backgroundImage: item.src ? `url('${item.src}')` : undefined,
                transition: transicionDe(index, rol),
                ...estiloDe(rol, posicion),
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

              {/* Velo para leer el texto: solo del lado del texto y abajo, donde
                  van los controles; el resto de la foto queda clara */}
              <div
                className="absolute inset-0 z-[1] pointer-events-none"
                style={{ opacity: conTexto ? 1 : 0, transition: transicionVeloDe(rol) }}
              >
                <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/30 to-transparent" />
                <div className="absolute bottom-0 left-0 w-full h-1/3 bg-gradient-to-t from-black/50 to-transparent" />
              </div>

              {/* Contenido del slide activo (la que se va lo conserva hasta
                  quedar cubierta) */}
              {conTexto && (
                <>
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
          animation: content-show 0.7s ease-out 0.5s forwards;
          opacity: 0;
        }
      `}</style>
    </div>
  );
}