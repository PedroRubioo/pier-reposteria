"use client";
import { motion } from "framer-motion";
import { useState, useEffect, useRef } from "react";
import { IconArrowNarrowLeft, IconArrowNarrowRight } from "@tabler/icons-react";
import { cn } from "../../lib/utils";

export interface SlideData {
  title: string;
  button: string;
  src: string;
  subtitle?: string;
}

interface SlideProps {
  slide: SlideData;
  index: number;
  current: number;
  handleSlideClick: (index: number) => void;
}

const Slide = ({ slide, index, current, handleSlideClick }: SlideProps) => {
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
  const [isHovering, setIsHovering] = useState(false);
  const slideRef = useRef<HTMLDivElement>(null);

  // Calcular posición relativa del slide
  let offset = index - current;
  // Normalizar para que esté entre -length/2 y length/2
  const slidesCount = 5; // número de slides
  if (offset > slidesCount / 2) offset -= slidesCount;
  if (offset < -slidesCount / 2) offset += slidesCount;
  
  const isCurrent = index === current;

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!slideRef.current || !isCurrent) return;

    const rect = slideRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left - rect.width / 2) / rect.width;
    const y = (e.clientY - rect.top - rect.height / 2) / rect.height;

    setMousePosition({ x, y });
  };

  const handleMouseEnter = () => {
    setIsHovering(true);
  };

  const handleMouseLeave = () => {
    setIsHovering(false);
    setMousePosition({ x: 0, y: 0 });
  };

  return (
    <motion.div
      ref={slideRef}
      className="absolute top-1/2 left-1/2 cursor-pointer"
      style={{
        width: "75%", // Aumentado ligeramente de 70% a 75%
        height: "75%", // Aumentado ligeramente de 70% a 75%
        transformStyle: "preserve-3d",
      }}
      initial={false}
      animate={{
        x: `${-50 + offset * 100}%`,
        y: "-50%",
        scale: isCurrent ? 1 : 0.95,
        opacity: isCurrent ? 1 : 0,
        zIndex: isCurrent ? 10 : 0,
      }}
      transition={{
        duration: 0.7,
        ease: [0.32, 0.72, 0, 1],
      }}
      onClick={() => handleSlideClick(index)}
      onMouseMove={handleMouseMove}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <motion.div
        className="relative w-full h-full rounded-2xl overflow-hidden shadow-2xl"
        animate={
          isCurrent && isHovering
            ? {
                rotateX: mousePosition.y * -10,
                rotateY: mousePosition.x * 10,
                scale: 1.02,
              }
            : {
                rotateX: 0,
                rotateY: 0,
                scale: 1,
              }
        }
        transition={{
          type: "spring",
          stiffness: 400,
          damping: 30,
        }}
        style={{
          transformStyle: "preserve-3d",
        }}
      >
        <motion.img
          src={slide.src}
          alt={slide.title}
          className="w-full h-full"
          style={{
            objectFit: "cover",
            objectPosition: "center center",
          }}
          animate={
            isCurrent && isHovering
              ? {
                  scale: 1.18, // 1.15 (base) × 1.03 (hover extra) = 1.18
                  x: mousePosition.x * 10,
                  y: mousePosition.y * 10,
                }
              : {
                  scale: 1.15, // ZOOM BASE - CAMBIA AQUÍ para ajustar el zoom
                  x: 0,
                  y: 0,
                }
          }
          transition={{
            type: "spring",
            stiffness: 400,
            damping: 30,
          }}
        />
        
        {/* Gradiente negro SIEMPRE visible - MÁS OSCURO */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/50 to-black/20" />
        
        {/* Contenido solo en slide activo */}
        {isCurrent && (
          <div className="absolute inset-0 flex flex-col justify-end p-10">
            <motion.h2
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="text-5xl md:text-6xl lg:text-7xl font-heading font-bold text-white mb-4"
              style={{
                transform: isHovering
                  ? `translateZ(50px)`
                  : "translateZ(0px)",
              }}
            >
              {slide.title}
            </motion.h2>
            {slide.subtitle && (
              <motion.p
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="text-xl md:text-2xl text-white/90 mb-8"
                style={{
                  transform: isHovering
                    ? `translateZ(40px)`
                    : "translateZ(0px)",
                }}
              >
                {slide.subtitle}
              </motion.p>
            )}
            <motion.button
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="bg-white/20 backdrop-blur-sm text-white px-8 py-4 rounded-full font-semibold hover:bg-white/30 transition-all w-fit text-lg"
              style={{
                transform: isHovering
                  ? `translateZ(60px)`
                  : "translateZ(0px)",
              }}
            >
              {slide.button}
            </motion.button>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
};

interface CarouselControlProps {
  type: "previous" | "next";
  title: string;
  handleClick: () => void;
}

const CarouselControl = ({ type, title, handleClick }: CarouselControlProps) => {
  return (
    <button
      onClick={handleClick}
      className={cn(
        "absolute top-1/2 -translate-y-1/2 z-20 w-12 h-12 bg-black/50 backdrop-blur-md hover:bg-black/70 rounded-full flex items-center justify-center transition-all group border border-white/20",
        type === "previous" ? "left-4" : "right-4"
      )}
      aria-label={title}
    >
      {type === "previous" ? (
        <IconArrowNarrowLeft className="h-6 w-6 text-white group-hover:-translate-x-1 transition-transform" />
      ) : (
        <IconArrowNarrowRight className="h-6 w-6 text-white group-hover:translate-x-1 transition-transform" />
      )}
    </button>
  );
};

interface CarouselProps {
  slides: SlideData[];
  autoplay?: boolean;
  autoplayInterval?: number;
}

export default function Carousel({
  slides,
  autoplay = false,
  autoplayInterval = 5000,
}: CarouselProps) {
  const [current, setCurrent] = useState(0);

  const handlePrevious = () => {
    setCurrent((prev) => (prev - 1 + slides.length) % slides.length);
  };

  const handleNext = () => {
    setCurrent((prev) => (prev + 1) % slides.length);
  };

  const handleSlideClick = (index: number) => {
    setCurrent(index);
  };

  useEffect(() => {
    if (!autoplay) return;

    const interval = setInterval(() => {
      handleNext();
    }, autoplayInterval);

    return () => clearInterval(interval);
  }, [autoplay, autoplayInterval, current]);

  return (
    <div
      className="relative w-full h-full overflow-hidden"
      style={{
        perspective: "1500px",
      }}
    >
      {slides.map((slide, index) => (
        <Slide
          key={index}
          slide={slide}
          index={index}
          current={current}
          handleSlideClick={handleSlideClick}
        />
      ))}

      <CarouselControl
        type="previous"
        title="Previous slide"
        handleClick={handlePrevious}
      />
      <CarouselControl
        type="next"
        title="Next slide"
        handleClick={handleNext}
      />

      {/* Indicadores */}
      <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex space-x-3 z-20">
        {slides.map((_, index) => (
          <button
            key={index}
            onClick={() => setCurrent(index)}
            className={cn(
              "transition-all rounded-full border",
              index === current
                ? "w-12 h-3 bg-white border-white"
                : "w-3 h-3 bg-transparent border-white/50 hover:border-white"
            )}
            aria-label={`Go to slide ${index + 1}`}
          />
        ))}
      </div>
    </div>
  );
}