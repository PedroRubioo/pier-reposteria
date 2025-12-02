"use client";
import { cn } from "../../lib/utils";
import React, { useRef, useState, useEffect } from "react";
import { motion } from "framer-motion";

export const BackgroundBeamsWithCollision = ({
  children,
  className,
}: {
  children?: React.ReactNode;
  className?: string;
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const beamParentRef = useRef<HTMLDivElement>(null);

  const beams = [
    {
      initialX: 300,
      translateX: 300,
      duration: 7,
      repeatDelay: 3,
      delay: 2,
      color: "#FFD700", // Dorado brillante
    },
    {
      initialX: 600,
      translateX: 600,
      duration: 6,
      repeatDelay: 4,
      color: "#87CEEB", // Azul cielo
    },
    {
      initialX: 900,
      translateX: 900,
      duration: 8,
      repeatDelay: 3,
      delay: 1,
      color: "#FFB6C1", // Rosa claro
    },
    {
      initialX: 1200,
      translateX: 1200,
      duration: 6,
      repeatDelay: 4,
      delay: 2,
      color: "#98FB98", // Verde claro
    },
    {
      initialX: 100,
      translateX: 100,
      duration: 7,
      repeatDelay: 2,
      delay: 1,
      color: "#DDA0DD", // Púrpura claro
    },
    {
      initialX: 1400,
      translateX: 1400,
      duration: 6,
      repeatDelay: 3,
      delay: 3,
      color: "#F0E68C", // Amarillo claro
    },
  ];

  return (
    <div
      ref={beamParentRef}
      className={cn(
        "relative flex h-full w-full items-center justify-center overflow-hidden bg-transparent pointer-events-none",
        className
      )}
    >
      {beams.map((beam, idx) => (
        <CollisionMechanism
          key={"beam-" + idx}
          beamOptions={beam}
          containerRef={containerRef as React.RefObject<HTMLDivElement>}
          parentRef={beamParentRef as React.RefObject<HTMLDivElement>}
        />
      ))}
      
      <div
        ref={containerRef}
        className="absolute bottom-0 bg-gradient-to-t from-pier-verde/20 to-transparent w-full inset-x-0 pointer-events-none h-2"
        style={{
          boxShadow:
            "0 0 24px rgba(212, 175, 55, 0.3), 0 1px 1px rgba(212, 175, 55, 0.2)",
        }}
      ></div>
    </div>
  );
};

const CollisionMechanism = React.forwardRef<
  HTMLDivElement,
  {
    beamOptions?: {
      initialX?: number;
      translateX?: number;
      initialY?: number;
      translateY?: number;
      rotate?: number;
      className?: string;
      duration?: number;
      delay?: number;
      repeatDelay?: number;
      color?: string;
    };
    containerRef: React.RefObject<HTMLDivElement>;
    parentRef: React.RefObject<HTMLDivElement>;
  }
>(({ beamOptions = {}, containerRef, parentRef }, ref) => {
  const beamRef = useRef<HTMLDivElement>(null);
  const [collision, setCollision] = useState<{
    detected: boolean;
    coordinates: { x: number; y: number } | null;
  }>({
    detected: false,
    coordinates: null,
  });
  
  const [beamKey, setBeamKey] = useState(0);
  const [cycleCollisionDetected, setCycleCollisionDetected] = useState(false);

  useEffect(() => {
    const checkCollision = () => {
      if (
        beamRef.current &&
        containerRef.current &&
        parentRef.current &&
        !cycleCollisionDetected
      ) {
        const beamRect = beamRef.current.getBoundingClientRect();
        const containerRect = containerRef.current.getBoundingClientRect();
        const parentRect = parentRef.current.getBoundingClientRect();

        if (beamRect.bottom >= containerRect.top) {
          const relativeX =
            beamRect.left - parentRect.left + beamRect.width / 2;
          const relativeY = beamRect.bottom - parentRect.top;

          setCollision({
            detected: true,
            coordinates: {
              x: relativeX,
              y: relativeY,
            },
          });
          setCycleCollisionDetected(true);
        }
      }
    };

    const animationInterval = setInterval(checkCollision, 100);

    return () => clearInterval(animationInterval);
  }, [cycleCollisionDetected, containerRef]);

  useEffect(() => {
    if (collision.detected && collision.coordinates) {
      setTimeout(() => {
        setCollision({ detected: false, coordinates: null });
        setCycleCollisionDetected(false);
        setBeamKey((prevKey) => prevKey + 1);
      }, 2000);
    }
  }, [collision]);

  const {
    initialX = 0,
    translateX = 0,
    initialY = -200,
    translateY = 1800,
    rotate = 0,
    className = "",
    duration = 2,
    delay = 0,
    repeatDelay = 0,
    color = "#FFD700", // Color por defecto dorado
  } = beamOptions;

  const uniqueId = `${initialX}-${beamKey}`;

  return (
    <>
      <motion.div
        key={beamKey}
        ref={beamRef}
        animate={{
          translateY: [initialY, translateY],
          translateX: [initialX, translateX],
          rotate: [rotate, rotate],
        }}
        transition={{
          duration: duration,
          repeat: Infinity,
          repeatType: "loop",
          ease: "linear",
          delay: delay,
          repeatDelay: repeatDelay,
        }}
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          zIndex: 50,
          pointerEvents: "none",
        }}
        className="absolute left-0 top-20 m-auto opacity-100"

      >
        <svg
          width="10"
          height="80"
          viewBox="0 0 10 80"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-2.5 h-20"
        >
          {/* Forma principal del beam - más delgado abajo */}
          <path
            d="M5 0 L4.5 40 L4 60 L3.5 70 L3 77 L2.5 79 L5 80 L7.5 79 L7 77 L6.5 70 L6 60 L5.5 40 L5 0 Z"
            fill={`url(#beam-gradient-${uniqueId})`}
            className="blur-[0.3px]"
          />
          {/* Círculo redondeado muy sutil en la punta */}
          <ellipse
            cx="5"
            cy="79.5"
            rx="2.5"
            ry="1"
            fill={`url(#beam-tip-gradient-${uniqueId})`}
            className="blur-[0.2px]"
          />
          <defs>
            <linearGradient id={`beam-gradient-${uniqueId}`} x1="5" y1="0" x2="5" y2="80">
              {/* Opacidad MUCHO MÁS ALTA - 85% base */}
              <stop offset="0%" stopColor={color} stopOpacity="0.65" />
              <stop offset="20%" stopColor={color} stopOpacity="0.80" />
              <stop offset="40%" stopColor={color} stopOpacity="0.90" />
              <stop offset="60%" stopColor={color} stopOpacity="0.95" />
              <stop offset="80%" stopColor={color} stopOpacity="1" />
              <stop offset="100%" stopColor={color} stopOpacity="1" />
            </linearGradient>
            <radialGradient id={`beam-tip-gradient-${uniqueId}`} cx="50%" cy="50%">
              {/* Punta también más visible */}
              <stop offset="0%" stopColor={color} stopOpacity="1" />
              <stop offset="100%" stopColor={color} stopOpacity="0.85" />
            </radialGradient>
          </defs>
        </svg>
      </motion.div>
      
      {collision.detected && collision.coordinates && (
        <Explosion
          key={`${beamKey}-explosion`}
          color={color}
          className=""
          style={{
            left: `${collision.coordinates.x}px`,
            top: `${collision.coordinates.y}px`,
            transform: "translate(-50%, -50%)",
          }}
        />
      )}
    </>
  );
});

CollisionMechanism.displayName = "CollisionMechanism";

const Explosion = ({ color = "#FFD700", ...props }: React.HTMLProps<HTMLDivElement> & { color?: string }) => {
  const spans = Array.from({ length: 20 }, (_, index) => ({
    id: index,
    initialX: 0,
    initialY: 0,
    directionX: Math.floor(Math.random() * 80 - 40),
    directionY: Math.floor(Math.random() * -50 - 10),
  }));

  return (
    <div {...props} className={cn("absolute z-50 h-2 w-2", props.className)}>
      <motion.div
        initial={{ opacity: 0, scale: 0.5 }}
        animate={{ opacity: [0, 1, 1, 0], scale: [0.5, 1.2, 1.5, 0] }}
        transition={{ 
          duration: 2,
          ease: "easeOut",
          times: [0, 0.1, 0.5, 1]
        }}
        className="absolute -inset-x-10 top-0 m-auto h-2 w-10 rounded-full blur-sm"
        style={{
          background: `linear-gradient(to right, transparent, ${color}, transparent)`
        }}
      ></motion.div>
      {spans.map((span) => (
        <motion.span
          key={span.id}
          initial={{ x: span.initialX, y: span.initialY, opacity: 1, scale: 1 }}
          animate={{
            x: span.directionX,
            y: span.directionY,
            opacity: [1, 1, 0.5, 0],
            scale: [1, 1.2, 0.8, 0],
          }}
          transition={{ 
            duration: Math.random() * 1.5 + 1,
            ease: "easeOut",
            times: [0, 0.2, 0.6, 1]
          }}
          className="absolute h-1 w-1 rounded-full"
          style={{
            background: `linear-gradient(to bottom, ${color}, ${color})`
          }}
        />
      ))}
    </div>
  );
};