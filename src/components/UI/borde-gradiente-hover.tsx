"use client";
import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { cn } from "../../lib/utils";

type Direccion = "TOP" | "LEFT" | "BOTTOM" | "RIGHT";

export function BordeGradienteHover({
  children,
  containerClassName,
  className,
  as: Tag = "button",
  duration = 1,
  clockwise = true,
  ...props
}: React.PropsWithChildren<
  {
    as?: React.ElementType;
    containerClassName?: string;
    className?: string;
    duration?: number;
    clockwise?: boolean;
  } & React.HTMLAttributes<HTMLElement>
>) {
  const [hovered, setHovered] = useState<boolean>(false);
  const [direction, setDirection] = useState<Direccion>("TOP");
  // React.ElementType no permite inferir props concretas en JSX (colapsan a never);
  // se fija el contrato real que este componente usa: atributos HTML + children
  const Componente = Tag as React.FC<React.HTMLAttributes<HTMLElement> & { children?: React.ReactNode }>;

  const rotateDirection = (currentDirection: Direccion): Direccion => {
    const directions: Direccion[] = ["TOP", "LEFT", "BOTTOM", "RIGHT"];
    const currentIndex = directions.indexOf(currentDirection);
    const nextIndex = clockwise
      ? (currentIndex - 1 + directions.length) % directions.length
      : (currentIndex + 1) % directions.length;
    return directions[nextIndex];
  };

  const movingMap: Record<Direccion, string> = {
    TOP: "radial-gradient(20.7% 50% at 50% 0%, #ff6b35 0%, rgba(255, 107, 53, 0) 100%)",
    LEFT: "radial-gradient(16.6% 43.1% at 0% 50%, #ff6b35 0%, rgba(255, 107, 53, 0) 100%)",
    BOTTOM:
      "radial-gradient(20.7% 50% at 50% 100%, #ff6b35 0%, rgba(255, 107, 53, 0) 100%)",
    RIGHT:
      "radial-gradient(16.2% 41.199999999999996% at 100% 50%, #ff6b35 0%, rgba(255, 107, 53, 0) 100%)",
  };

  // Hover con rojo neón
  const highlight =
    "radial-gradient(75% 181.15942028985506% at 50% 50%, #ff0844 0%, rgba(255, 8, 68, 0) 100%)";

  useEffect(() => {
    if (!hovered) {
      const interval = setInterval(() => {
        setDirection((prevState) => rotateDirection(prevState));
      }, duration * 1000);
      return () => clearInterval(interval);
    }
  }, [hovered, duration, clockwise]);

  return (
    <Componente
      onMouseEnter={() => {
        setHovered(true);
      }}
      onMouseLeave={() => setHovered(false)}
      className={cn(
        "relative flex rounded-full content-center bg-black/20 hover:bg-black/10 transition duration-500 dark:bg-white/20 items-center flex-col flex-nowrap gap-10 h-min justify-center overflow-visible p-px decoration-clone w-fit",
        containerClassName
      )}
      {...props}
    >
      <div
        className={cn(
          "w-auto text-white z-10 bg-black px-4 py-2 rounded-[inherit]",
          className
        )}
      >
        {children}
      </div>
      <motion.div
        className={cn(
          "flex-none inset-0 overflow-hidden absolute z-0 rounded-[inherit]"
        )}
        style={{
          filter: "blur(2px)",
          position: "absolute",
          width: "100%",
          height: "100%",
        }}
        initial={{ background: movingMap[direction] }}
        animate={{
          background: hovered
            ? [movingMap[direction], highlight]
            : movingMap[direction],
        }}
        transition={{ ease: "linear", duration: duration ?? 1 }}
      />
      <div className="bg-black absolute z-1 flex-none inset-[2px] rounded-[100px]" />
    </Componente>
  );
}