// src/components/compartido/CafeScrollAnimado3D.tsx
// Optimizado: sin traverse por frame, sin filter:blur, luces reducidas, DPR limitado

import { useGLTF } from '@react-three/drei';
import { Canvas, useFrame } from '@react-three/fiber';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';

gsap.registerPlugin(ScrollTrigger);

interface ModeloProps {
  rotationRef: React.MutableRefObject<{ value: number }>;
  scaleRef: React.MutableRefObject<{ value: number }>;
  opacityRef: React.MutableRefObject<{ value: number }>;
}

const ModeloCafe = ({ rotationRef, scaleRef, opacityRef }: ModeloProps) => {
  const { scene } = useGLTF('/assets/iconos/cafe hunyuan demo.glb');
  const meshRef = useRef<THREE.Group>(null);

  const clonedScene = useMemo(() => {
    const clone = scene.clone(true);
    clone.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        if (mesh.material) {
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          mesh.material = mats.map((mat) => {
            const cloned = mat.clone();
            if ((cloned as THREE.MeshStandardMaterial).map) {
              (cloned as THREE.MeshStandardMaterial).map = (mat as THREE.MeshStandardMaterial).map;
            }
            cloned.transparent = true;
            return cloned;
          });
          if (!Array.isArray(mesh.material) && Array.isArray(mesh.material)) {
            mesh.material = (mesh.material as THREE.Material[])[0];
          }
        }
      }
    });
    return clone;
  }, [scene]);

  // ✅ Cachear materiales UNA VEZ — elimina traverse() en cada frame
  const materialsRef = useRef<THREE.Material[]>([]);
  const lastOpacityRef = useRef(-1);

  useEffect(() => {
    const mats: THREE.Material[] = [];
    clonedScene.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        if (mesh.material) {
          const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          materials.forEach((mat) => {
            mats.push(mat);
          });
        }
      }
    });
    materialsRef.current = mats;
  }, [clonedScene]);

  useFrame(() => {
    if (!meshRef.current) return;

    meshRef.current.rotation.y = rotationRef.current.value;

    const TAMAÑO_BASE = 1.5;
    meshRef.current.scale.setScalar(TAMAÑO_BASE * scaleRef.current.value);

    // ✅ Solo actualizar opacidad si cambió (evita writes innecesarios al GPU)
    const newOpacity = opacityRef.current.value;
    if (Math.abs(newOpacity - lastOpacityRef.current) > 0.005) {
      lastOpacityRef.current = newOpacity;
      for (let i = 0; i < materialsRef.current.length; i++) {
        (materialsRef.current[i] as THREE.MeshStandardMaterial).opacity = newOpacity;
      }
    }

    // Wiggle sutil
    if (newOpacity > 0.5) {
      meshRef.current.position.y = -0.8 + Math.sin(Date.now() * 0.001) * 0.02;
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
  const [isVisible, setIsVisible] = useState(false);

  const rotationRef = useRef({ value: 0 });
  const scaleRef = useRef({ value: 0 });
  const opacityRef = useRef({ value: 0 });

  // ✅ Pausar canvas cuando no está en el viewport
  useEffect(() => {
    if (!containerRef.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => setIsVisible(entry.isIntersecting),
      { rootMargin: '200px 0px' }
    );
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!containerRef.current || !stickyRef.current || !canvasContainerRef.current) return;

    const ctx = gsap.context(() => {

      // Todo dentro de UN SOLO timeline para evitar conflictos
      const mainTimeline = gsap.timeline({
        scrollTrigger: {
          trigger: containerRef.current,
          start: 'top top',
          end: 'bottom bottom',
          scrub: true,
          pin: stickyRef.current,
          anticipatePin: 1,
          invalidateOnRefresh: true,
        },
      });

      // Fase 1 (0% - 8%): Modelo aparece via refs (el contenedor siempre está centrado)
      mainTimeline.fromTo(opacityRef.current,
        { value: 0 },
        { value: 1, ease: 'power2.out', duration: 0.08 },
        0
      );
      mainTimeline.fromTo(scaleRef.current,
        { value: 0 },
        { value: 1, ease: 'back.out(1.7)', duration: 0.08 },
        0
      );

      // Fase 2 (8% - 92%): Rotación completa + zoom progresivo
      mainTimeline.to(rotationRef.current, {
        value: Math.PI * 4,
        ease: 'none',
        duration: 0.84,
      }, 0.08);

      mainTimeline.to(scaleRef.current, {
        value: 1.3,
        ease: 'power1.inOut',
        duration: 0.84,
      }, 0.08);

      // Fase 3 (92% - 100%): Fade out — modelo desaparece antes de que el pin se libere
      mainTimeline.to(opacityRef.current, {
        value: 0,
        ease: 'power2.in',
        duration: 0.08,
      }, 0.92);

      // ✅ Cards — sin variables no utilizadas (fadeInEnd, fadeOutStart eliminadas)
      infoCards.forEach((card, index) => {
        const cardElement = document.querySelector(`[data-card-id="${card.id}"]`);
        if (!cardElement) return;

        const totalCards = infoCards.length;

        let startPercent: number;
        let stayDuration: number;

        if (index === totalCards - 1) {
          startPercent = 75;
          stayDuration = 25;
        } else {
          const availableSpace = 75;
          const cardSpace = availableSpace / totalCards;
          startPercent = index * cardSpace;
          stayDuration = cardSpace;
        }

        const endPercent = startPercent + stayDuration;

        const timeline = gsap.timeline({
          scrollTrigger: {
            trigger: containerRef.current,
            start: `${startPercent}% top`,
            end: `${endPercent}% top`,
            scrub: true,
          },
        });

        // Asegurar que las cards empiecen ocultas
        gsap.set(cardElement, { opacity: 0, y: 150, scale: 0.9 });

        timeline.fromTo(cardElement,
          { opacity: 0, y: 150, scale: 0.9 },
          { opacity: 1, y: 0, scale: 1, ease: 'power2.out', duration: 0.15, immediateRender: false }
        );

        timeline.to(cardElement, {
          opacity: 1, y: 0, scale: 1, ease: 'none', duration: 0.7,
        });

        timeline.to(cardElement, {
          opacity: 0, y: -150, scale: 0.9, ease: 'power2.in', duration: 0.15,
        });
      });

      // Curva decorativa
      gsap.timeline({
        scrollTrigger: {
          trigger: containerRef.current,
          start: 'top top',
          end: 'bottom bottom',
          scrub: true,
        },
      })
        .to('[data-curve-path]', {
          attr: { d: 'M 0,400 Q 300,100 600,400 T 1200,350 T 1800,500' },
          ease: 'sine.inOut',
        })
        .to('[data-curve-path]', {
          attr: { d: 'M 0,200 Q 400,600 800,200 T 1400,650 T 2000,300' },
          ease: 'sine.inOut',
        })
        .to('[data-curve-path]', {
          attr: { d: 'M 0,600 Q 500,150 1000,600 T 1600,200 T 2200,650' },
          ease: 'sine.inOut',
        })
        .to('[data-curve-path]', {
          attr: { d: 'M 0,350 Q 600,700 1200,300 T 1900,600 T 2400,250' },
          ease: 'sine.inOut',
        });

    }, containerRef);

    // ✅ Solo revertir contexto propio — NO ScrollTrigger.getAll().kill()
    return () => ctx.revert();
  }, []);

  return (
    <div
      ref={containerRef}
      className="relative w-full"
      style={{
        height: '500vh',
        background: 'linear-gradient(to bottom, #e8ebe4, #f5f1ed, #e8ebe4)',
        overflow: 'clip',
      }}
    >
      <div ref={stickyRef} className="h-screen w-full" style={{ clipPath: 'inset(0)', overflow: 'clip' }}>
        <div className="relative h-full w-full flex items-center justify-center">

          {/* Canvas 3D */}
          <div
            ref={canvasContainerRef}
            className="absolute inset-0 flex items-center justify-center z-10 pointer-events-none"
          >
            <div className="w-full h-full max-w-[900px] max-h-[900px]">
              <Canvas
                camera={{ position: [0, 0.2, 6], fov: 50 }}
                dpr={[1, 1.5]}
                gl={{
                  alpha: true,
                  antialias: true,
                  premultipliedAlpha: false,
                  powerPreference: 'high-performance',
                }}
                style={{ background: 'transparent' }}
                onCreated={({ gl }) => gl.setClearColor(0x000000, 0)}
                frameloop={isVisible ? 'always' : 'never'}
              >
                {/* ✅ 4 luces en vez de 7 */}
                <ambientLight intensity={2} />
                <directionalLight position={[10, 10, 5]} intensity={2.5} />
                <directionalLight position={[-8, 8, -5]} intensity={1.8} />
                <directionalLight position={[0, -5, 5]} intensity={0.8} />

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

          {/* Cards flotantes */}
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

          {/* Curva decorativa */}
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