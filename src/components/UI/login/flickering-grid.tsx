import { useEffect, useRef, useState } from "react";
import { cn } from "../../../lib/utils";

interface FlickeringGridProps {
  className?: string;
  squareSize?: number;
  gridGap?: number;
  flickerChance?: number;
  color?: string;
  width?: number;
  height?: number;
  maxOpacity?: number;
}

export const FlickeringGrid = ({
  className,
  squareSize = 4,
  gridGap = 6,
  flickerChance = 0.3,
  color = "rgb(0, 0, 0)",
  width,
  height,
  maxOpacity = 0.3,
}: FlickeringGridProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isInView, setIsInView] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationFrameId: number;

    const updateCanvasSize = () => {
      const rect = canvas.getBoundingClientRect();
      canvas.width = width || rect.width;
      canvas.height = height || rect.height;
    };

    updateCanvasSize();

    const cols = Math.floor(canvas.width / (squareSize + gridGap));
    const rows = Math.floor(canvas.height / (squareSize + gridGap));

    const squares = Array.from({ length: cols * rows }, () => ({
      opacity: Math.random() * maxOpacity,
    }));

    const drawSquare = (x: number, y: number, opacity: number) => {
      ctx.fillStyle = color.replace(
        /rgb\((\d+),\s*(\d+),\s*(\d+)\)/,
        `rgba($1, $2, $3, ${opacity})`
      );
      ctx.fillRect(x, y, squareSize, squareSize);
    };

    const updateSquares = () => {
      squares.forEach((square) => {
        if (Math.random() < flickerChance) {
          square.opacity = Math.random() * maxOpacity;
        }
      });
    };

    const render = () => {
      if (!isInView) return;

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      let squareIndex = 0;
      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
          const x = col * (squareSize + gridGap);
          const y = row * (squareSize + gridGap);
          drawSquare(x, y, squares[squareIndex].opacity);
          squareIndex++;
        }
      }

      updateSquares();
      animationFrameId = requestAnimationFrame(render);
    };

    // Intersection Observer para optimizar performance
    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsInView(entry.isIntersecting);
      },
      { threshold: 0 }
    );

    observer.observe(canvas);

    if (isInView) {
      render();
    }

    return () => {
      cancelAnimationFrame(animationFrameId);
      observer.disconnect();
    };
  }, [
    squareSize,
    gridGap,
    flickerChance,
    color,
    width,
    height,
    maxOpacity,
    isInView,
  ]);

  return (
    <canvas
      ref={canvasRef}
      className={cn(
        "pointer-events-none",
        className
      )}
    />
  );
};