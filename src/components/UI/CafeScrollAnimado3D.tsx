// src/components/compartido/CafeScrollAnimado3D.tsx

import { useRef, useEffect, Suspense, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

interface ModeloProps {
  rotationRef: React.MutableRefObject<{ value: number }>;
  scaleRef: React.MutableRefObject<{ value: number }>;
  opacityRef: React.MutableRefObject<{ value: number }>;
}

const ModeloCafe = ({ rotationRef, scaleRef, opacityRef }: ModeloProps) => {
  const { scene } = useGLTF('/assets/iconos/cafe hunyuan demo.glb');
  const meshRef = useRef<THREE.Group>(null);
  
  // ✅ Clonamos la escena solo una vez
  const clonedScene = useMemo(() => scene.clone(), [scene]);

  useFrame(() => {
    if (meshRef.current) {
      // ✅ Rotación controlada por GSAP
      meshRef.current.rotation.y = rotationRef.current.value;
      
      // 🎯 TAMAÑO INICIAL DEL MODELO - Ajusta este número (1.5 = mediano, 1.0 = pequeño, 2.0 = grande)
      const TAMAÑO_BASE = 1.5;
      const animatedScale = TAMAÑO_BASE * scaleRef.current.value;
      meshRef.current.scale.setScalar(animatedScale);
      
      // ✅ Opacidad animada (optimizada con traverse una sola vez al inicio)
      meshRef.current.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          const mesh = child as THREE.Mesh;
          if (mesh.material) {
            if (Array.isArray(mesh.material)) {
              mesh.material.forEach((mat) => {
                mat.transparent = true;
                mat.opacity = opacityRef.current.value;
              });
            } else {
              mesh.material.transparent = true;
              mesh.material.opacity = opacityRef.current.value;
            }
          }
        }
      });
      
      // ✅ Wiggle sutil (solo cuando está visible)
      if (opacityRef.current.value > 0.5) {
        meshRef.current.position.y = -0.8 + Math.sin(Date.now() * 0.001) * 0.02;
      }
    }
  });

  return <primitive ref={meshRef} object={clonedScene} position={[0, -0.8, 0]} />;
};

useGLTF.preload('/assets/iconos/cafe hunyuan demo.glb');

const LoadingFallback = () => (
  <mesh position={[0, -0.8, 0]}>
    <cylinderGeometry args={[0.5, 0.5, 1.5, 32]} />
    <meshStandardMaterial color="#6b7c3e" transparent opacity={0.5} />
  </mesh>
);

interface InfoCard {
  id: number;
  emoji: string | null;
  title: string;
  subtitle: string | null;
  desc: string | null;
}

const infoCards: InfoCard[] = [
  {
    id: 1,
    emoji: '☕',
    title: 'MÁS SABOR',
    subtitle: 'Artesanal',
    desc: 'Granos 100% arábica. Tostado perfecto. Crema batida con toque de canela especial.',
  },
  {
    id: 2,
    emoji: '⚡',
    title: 'MÁS ENERGÍA',
    subtitle: null,
    desc: '85mg de cafeína por porción. Equivalente a un espresso. Tu impulso diario de energía.',
  },
  {
    id: 3,
    emoji: '🌱',
    title: 'MÁS NATURAL',
    subtitle: null,
    desc: 'Sin conservadores ni aditivos. Solo ingredientes naturales y frescos.',
  },
  {
    id: 4,
    emoji: '✨',
    title: 'SIN AZÚCAR AÑADIDA',
    subtitle: null,
    desc: 'Sin azúcar añadida - solo dulzura natural. 95% menos azúcar que cafés tradicionales.',
  },
  {
    id: 5,
    emoji: null,
    title: 'Café, justo como te gusta.',
    subtitle: '¿Cuál es tu favorito?',
    desc: null,
  },
];

export const CafeScrollAnimado3D = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const stickyRef = useRef<HTMLDivElement>(null);
  const canvasContainerRef = useRef<HTMLDivElement>(null);
  
  const rotationRef = useRef({ value: 0 });
  const scaleRef = useRef({ value: 0 });
  const opacityRef = useRef({ value: 0 });

  useEffect(() => {
    if (!containerRef.current || !stickyRef.current || !canvasContainerRef.current) return;

    const ctx = gsap.context(() => {
      
      // ✅ ANIMACIÓN DE ENTRADA DEL MODELO (Fade in inicial)
      const entryTimeline = gsap.timeline({
        scrollTrigger: {
          trigger: containerRef.current,
          start: 'top 80%',
          end: 'top 20%',
          scrub: 1,
        },
      });

      entryTimeline
        .to(opacityRef.current, {
          value: 1,
          ease: 'power2.out',
        }, 0)
        .to(scaleRef.current, {
          value: 1,
          ease: 'back.out(1.7)',
        }, 0)
        .fromTo(canvasContainerRef.current, {
          filter: 'blur(20px)',
          y: 100,
        }, {
          filter: 'blur(0px)',
          y: 0,
          ease: 'power2.out',
        }, 0);

      // ✅ TIMELINE PRINCIPAL - Rotación + Zoom progresivo del modelo
      const mainTimeline = gsap.timeline({
        scrollTrigger: {
          trigger: containerRef.current,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 1,
          pin: stickyRef.current,
          anticipatePin: 1,
          invalidateOnRefresh: true,
        },
      });

      // Rotación completa durante todo el scroll
      mainTimeline.to(rotationRef.current, {
        value: Math.PI * 4,
        ease: 'none',
      }, 0);

      // 🎯 ZOOM FINAL DEL MODELO - Ajusta este número (1.3 = +30%, 1.5 = +50%, 1.2 = +20%)
      mainTimeline.to(scaleRef.current, {
        value: 1.3, // Crece hasta este valor multiplicado por TAMAÑO_BASE
        ease: 'power1.inOut',
      }, 0);

      // ✅ ANIMACIONES DE CARDS - UN CARD A LA VEZ, SIN SOLAPAMIENTO
      infoCards.forEach((card, index) => {
        const cardElement = document.querySelector(`[data-card-id="${card.id}"]`);
        if (!cardElement) return;

        const totalCards = infoCards.length;
        
        // Timing específico para cada card sin solapamiento
        let startPercent: number;
        let stayDuration: number;
        
        if (index === totalCards - 1) {
          // Último card: más tiempo visible
          startPercent = 75;
          stayDuration = 25;
        } else {
          // Cards 1-4: distribuidos equitativamente
          const availableSpace = 75; // 75% del scroll para 4 cards
          const cardSpace = availableSpace / totalCards;
          startPercent = index * cardSpace;
          stayDuration = cardSpace;
        }
        
        const fadeInEnd = startPercent + (stayDuration * 0.15);  // 15% para fade in
        const fadeOutStart = startPercent + (stayDuration * 0.85); // 85% empieza fade out
        const endPercent = startPercent + stayDuration;

        // Timeline optimizado con 3 fases claras
        const timeline = gsap.timeline({
          scrollTrigger: {
            trigger: containerRef.current,
            start: `${startPercent}% top`,
            end: `${endPercent}% top`,
            scrub: 1.5,
          },
        });

        // Fase 1: Fade in desde abajo (rápido)
        timeline.fromTo(cardElement,
          {
            opacity: 0,
            y: 150,
            scale: 0.9,
          },
          {
            opacity: 1,
            y: 0,
            scale: 1,
            ease: 'power2.out',
            duration: 0.15,
          }
        );

        // Fase 2: Permanece visible (la mayor parte del tiempo)
        timeline.to(cardElement, {
          opacity: 1,
          y: 0,
          scale: 1,
          ease: 'none',
          duration: 0.7,
        });

        // Fase 3: Fade out hacia arriba (rápido)
        timeline.to(cardElement, {
          opacity: 0,
          y: -150,
          scale: 0.9,
          ease: 'power2.in',
          duration: 0.15,
        });
      });

      // ✅ ANIMACIÓN DE CURVA DECORATIVA - Movimiento de serpiente exagerado
      gsap.timeline({
        scrollTrigger: {
          trigger: containerRef.current,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 1,
        },
      })
      .to('[data-curve-path]', {
        attr: {
          d: 'M 0,400 Q 300,100 600,400 T 1200,350 T 1800,500',
        },
        ease: 'sine.inOut',
      })
      .to('[data-curve-path]', {
        attr: {
          d: 'M 0,200 Q 400,600 800,200 T 1400,650 T 2000,300',
        },
        ease: 'sine.inOut',
      })
      .to('[data-curve-path]', {
        attr: {
          d: 'M 0,600 Q 500,150 1000,600 T 1600,200 T 2200,650',
        },
        ease: 'sine.inOut',
      })
      .to('[data-curve-path]', {
        attr: {
          d: 'M 0,350 Q 600,700 1200,300 T 1900,600 T 2400,250',
        },
        ease: 'sine.inOut',
      });

    }, containerRef);

    return () => {
      ctx.revert();
      ScrollTrigger.getAll().forEach((trigger) => trigger.kill());
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="relative w-full"
      style={{
        height: '500vh',
        background: 'linear-gradient(to bottom, #e8ebe4, #f5f1ed, #e8ebe4)',
      }}
    >
      {/* ✅ STICKY CONTAINER */}
      <div ref={stickyRef} className="h-screen w-full overflow-hidden">
        <div className="relative h-full w-full flex items-center justify-center">
          
          {/* ✅ PRODUCTO 3D CON ANIMACIÓN DE ENTRADA */}
          <div 
            ref={canvasContainerRef}
            className="absolute inset-0 flex items-center justify-center z-10 pointer-events-none"
          >
            <div className="w-full h-full max-w-[900px] max-h-[900px]">
              <Canvas
                camera={{ position: [0, 0.2, 6], fov: 50 }}
                dpr={[1, 2]}
                gl={{ alpha: true, antialias: true, premultipliedAlpha: false }}
                style={{ background: 'transparent' }}
                onCreated={({ gl }) => gl.setClearColor(0x000000, 0)}
              >
                <ambientLight intensity={1.8} />
                <directionalLight position={[10, 10, 5]} intensity={2} castShadow />
                <directionalLight position={[-10, 10, -5]} intensity={1.5} />
                <directionalLight position={[0, -10, 5]} intensity={1} />
                <pointLight position={[5, 5, 5]} intensity={1.2} color="#ffffff" />
                <pointLight position={[-5, 5, 5]} intensity={1.2} color="#ffffff" />
                <spotLight position={[0, 15, 0]} intensity={1} angle={0.5} penumbra={0.5} />

                <Suspense fallback={<LoadingFallback />}>
                  <ModeloCafe 
                    rotationRef={rotationRef} 
                    scaleRef={scaleRef}
                    opacityRef={opacityRef}
                  />
                </Suspense>
              </Canvas>
            </div>
          </div>

          {/* ✅ CARDS FLOTANTES */}
          <div className="absolute inset-0 pointer-events-none">
            {infoCards.map((card, index) => {
              const positions = [
                'top-[15%] right-[8%] max-w-md',
                'top-1/2 -translate-y-1/2 left-[5%] max-w-sm',
                'bottom-[20%] left-[8%] max-w-sm',
                'bottom-[15%] right-[10%] max-w-sm',
                'top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 max-w-4xl text-center',
              ];

              if (card.id === 5) {
                return (
                  <div
                    key={card.id}
                    data-card-id={card.id}
                    className={`absolute ${positions[index]} opacity-0`}
                    style={{ transform: 'translateY(100px) scale(0.8)' }}
                  >
                    <h2 className="text-6xl md:text-7xl font-heading font-bold text-pier-verde-oscuro mb-4">
                      {card.title}
                    </h2>
                    <p className="text-3xl md:text-4xl font-heading text-pier-verde">
                      {card.subtitle}
                    </p>

                    <p
                      className="mt-8 text-xl italic text-gray-600"
                      style={{ fontFamily: 'cursive' }}
                    >
                      Para los amantes del café ♥
                    </p>
                  </div>
                );
              }

              return (
                <div
                  key={card.id}
                  data-card-id={card.id}
                  className={`absolute ${positions[index]} opacity-0`}
                  style={{ transform: 'translateY(100px) scale(0.8)' }}
                >
                  <div className="bg-pier-verde text-white p-8 rounded-3xl shadow-2xl backdrop-blur-sm relative overflow-hidden">
                    {card.emoji && (
                      <div className="absolute -top-6 -left-6 w-16 h-16 bg-white rounded-full flex items-center justify-center text-3xl shadow-lg border-4 border-white animate-bounce">
                        {card.emoji}
                      </div>
                    )}

                    <div className="relative z-10">
                      <h3 className="text-4xl md:text-5xl font-heading font-bold mb-2 leading-tight">
                        {card.title}
                      </h3>
                      {card.subtitle && (
                        <p className="text-xl font-semibold mb-4 opacity-90">{card.subtitle}</p>
                      )}
                      <p className="text-lg leading-relaxed opacity-95">{card.desc}</p>
                    </div>

                    <svg
                      className="absolute -bottom-10 -right-10 w-32 h-32 opacity-20"
                      viewBox="0 0 100 100"
                    >
                      <path
                        d="M 0,50 Q 25,25 50,50 T 100,50"
                        stroke="white"
                        strokeWidth="3"
                        fill="none"
                      />
                    </svg>
                  </div>
                </div>
              );
            })}
          </div>

          {/* ✅ CURVA DECORATIVA - EFECTO SERPIENTE */}
          <svg
            className="absolute inset-0 w-full h-full pointer-events-none opacity-40"
            style={{ zIndex: 1 }}
            viewBox="0 0 2400 1080"
            preserveAspectRatio="none"
          >
            <path
              data-curve-path
              d="M 0,300 Q 500,200 1000,400 T 1800,350"
              stroke="white"
              strokeWidth="120"
              fill="none"
              strokeLinecap="round"
            />
          </svg>
        </div>
      </div>
    </div>
  );
};