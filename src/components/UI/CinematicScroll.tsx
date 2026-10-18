import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import * as THREE from 'three';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

// Registrar plugins
if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger);
}

// ============================================
// TIPOS
// ============================================
interface Perspective {
  title: string;
  description: string;
  position: 'top' | 'center' | 'bottom';
}

interface CinematicScrollProps {
  images: string[];
  perspectives?: Perspective[];
  height?: string;
  backgroundColor?: string;
}

interface ParticleData {
  baseAngle: number;
  angleSpan: number;
  radius: number;
  baseY: number;
  speed: number;
  segments: number;
}

// ============================================
// CONFIGURACIÓN
// ============================================
const HEADER_HEIGHT = 80;

const cylinderConfig = {
  radius: 2.5,
  height: 1.2,
  radialSegments: 48, // Reducido de 64 para mejor rendimiento
  heightSegments: 1,
};

const particleConfig = {
  numParticles: 25, // Reducido de 40
  segments: 16, // Reducido de 32
  minRadius: 2.8,
  maxRadius: 4.5,
  minAngleSpan: 0.3,
  maxAngleSpan: 0.8,
};

const imageConfig = {
  width: 512, // Reducido de 600 (potencia de 2 para GPU)
  height: 342,
};

// ============================================
// UTILIDADES
// ============================================
const getPositionClasses = (position: string): string => {
  switch (position) {
    case 'top':
      return 'top-[15%] left-1/2 -translate-x-1/2';
    case 'bottom':
      return 'bottom-[15%] left-1/2 -translate-x-1/2';
    case 'center':
    default:
      return 'top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2';
  }
};

// ============================================
// COMPONENTE PRINCIPAL
// ============================================
const CinematicScroll: React.FC<CinematicScrollProps> = ({
  images,
  perspectives = [
    { title: 'Immersive experiences', description: 'Where creativity comes to life', position: 'top' },
    { title: 'Infinite Perspective', description: 'Explore new dimensions', position: 'center' },
    { title: 'Inside the Universe', description: 'Immerse yourself in the extraordinary', position: 'center' },
    { title: 'Visual Journey', description: 'A new way to see the world', position: 'center' },
    { title: 'Cinematic Scroll', description: 'Experience the magic of motion', position: 'bottom' },
  ],
  height = '500vh',
  backgroundColor = '#000000',
}) => {
  const bgColorHex = parseInt(backgroundColor.replace('#', ''), 16);
  // Las fotos se comparan por contenido: un arreglo nuevo con las mismas fotos
  // no rehace la escena. Los textos de las frases los pinta React; la escena
  // solo depende de cuántas son (editarlos en la vista previa no la rehace).
  const claveFotos = images.join('\n');
  const fotos = useMemo(() => (claveFotos ? claveFotos.split('\n') : []), [claveFotos]);
  const cantidadTextos = perspectives.length;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const textRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadProgress, setLoadProgress] = useState(0);
  
  // Refs para evitar re-renders
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cylinderRef = useRef<THREE.Mesh | null>(null);
  const particlesRef = useRef<{ mesh: THREE.Line; userData: ParticleData }[]>([]);
  const animationIdRef = useRef<number>(0);
  const lastRotationRef = useRef(0);
  const momentumRef = useRef(0);
  const cameraAnimRef = useRef({ x: 0, y: 0, z: 8 });

  // Memoizar handleResize
  const handleResize = useCallback(() => {
    const renderer = rendererRef.current;
    const camera = cameraRef.current;
    if (!renderer || !camera) return;
    
    const width = window.innerWidth;
    const height = window.innerHeight - HEADER_HEIGHT;
    
    renderer.setSize(width, height);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }, []);

  useEffect(() => {
    if (!canvasRef.current || !containerRef.current || fotos.length === 0) return;

    let isActive = true;
    let quitarResize: (() => void) | undefined;

    // Cargar imágenes con optimización
    const loadImages = (): Promise<HTMLImageElement[]> => {
      return Promise.all(
        fotos.map((src, index) => {
          return new Promise<HTMLImageElement>((resolve) => {
            const img = new Image();
            img.crossOrigin = 'anonymous';
            img.decoding = 'async'; // Decodificación asíncrona

            img.onload = () => {
              if (isActive) setLoadProgress(((index + 1) / fotos.length) * 100);
              resolve(img);
            };
            
            img.onerror = () => {
              // Placeholder optimizado
              const canvas = document.createElement('canvas');
              canvas.width = imageConfig.width;
              canvas.height = imageConfig.height;
              const ctx = canvas.getContext('2d')!;
              
              const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
              gradient.addColorStop(0, '#1a1a2e');
              gradient.addColorStop(0.5, '#16213e');
              gradient.addColorStop(1, '#0f3460');
              ctx.fillStyle = gradient;
              ctx.fillRect(0, 0, canvas.width, canvas.height);
              
              ctx.fillStyle = 'rgba(255,255,255,0.2)';
              ctx.font = 'bold 24px Arial';
              ctx.textAlign = 'center';
              ctx.fillText(`Image ${index + 1}`, canvas.width / 2, canvas.height / 2);
              
              const placeholderImg = new Image();
              placeholderImg.src = canvas.toDataURL('image/jpeg', 0.8);
              placeholderImg.onload = () => {
                if (isActive) setLoadProgress(((index + 1) / fotos.length) * 100);
                resolve(placeholderImg);
              };
            };
            
            img.src = src;
          });
        })
      );
    };

    // Crear atlas optimizado
    const createImageAtlas = (loadedImages: HTMLImageElement[]): HTMLCanvasElement => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d', { alpha: false })!; // Sin alpha para mejor rendimiento
      
      canvas.width = imageConfig.width * loadedImages.length;
      canvas.height = imageConfig.height;

      // Desactivar suavizado para mejor rendimiento
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'medium';

      loadedImages.forEach((img, i) => {
        const imgRatio = img.width / img.height;
        const targetRatio = imageConfig.width / imageConfig.height;
        
        let sx = 0, sy = 0, sw = img.width, sh = img.height;
        
        if (imgRatio > targetRatio) {
          sw = img.height * targetRatio;
          sx = (img.width - sw) / 2;
        } else {
          sh = img.width / targetRatio;
          sy = (img.height - sh) / 2;
        }

        ctx.drawImage(
          img,
          sx, sy, sw, sh,
          i * imageConfig.width, 0, imageConfig.width, imageConfig.height
        );
      });

      return canvas;
    };

    // Crear partículas optimizadas
    const createParticles = (scene: THREE.Scene): { mesh: THREE.Line; userData: ParticleData }[] => {
      const particlesArray: { mesh: THREE.Line; userData: ParticleData }[] = [];
      
      // Material compartido para todas las partículas (clonar solo opacity)
      const baseMaterial = new THREE.LineBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0,
      });

      for (let i = 0; i < particleConfig.numParticles; i++) {
        const radius = particleConfig.minRadius + Math.random() * (particleConfig.maxRadius - particleConfig.minRadius);
        const baseY = (Math.random() - 0.5) * cylinderConfig.height * 2;
        const baseAngle = Math.random() * Math.PI * 2;
        const angleSpan = particleConfig.minAngleSpan + Math.random() * (particleConfig.maxAngleSpan - particleConfig.minAngleSpan);
        const speed = 0.5 + Math.random() * 1.5;

        // Usar Float32Array directamente para mejor rendimiento
        const positions = new Float32Array((particleConfig.segments + 1) * 3);
        
        for (let j = 0; j <= particleConfig.segments; j++) {
          const t = j / particleConfig.segments;
          const angle = baseAngle + angleSpan * t;
          positions[j * 3] = Math.cos(angle) * radius;
          positions[j * 3 + 1] = baseY;
          positions[j * 3 + 2] = Math.sin(angle) * radius;
        }

        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        
        const material = baseMaterial.clone();
        const mesh = new THREE.Line(geometry, material);
        mesh.frustumCulled = false; // Evitar cálculos de culling
        
        const userData: ParticleData = { radius, baseY, baseAngle, angleSpan, speed, segments: particleConfig.segments };
        
        scene.add(mesh);
        particlesArray.push({ mesh, userData });
      }

      return particlesArray;
    };

    // Inicializar escena
    const initScene = async () => {
      const loadedImages = await loadImages();
      if (!isActive) return;
      
      const width = window.innerWidth;
      const height = window.innerHeight - HEADER_HEIGHT;
      
      // Renderer optimizado
      const renderer = new THREE.WebGLRenderer({
        canvas: canvasRef.current!,
        alpha: false,
        antialias: false,
        powerPreference: 'high-performance',
        stencil: false,
        depth: true,
      });

      renderer.setSize(width, height);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
      renderer.setClearColor(bgColorHex, 1);
      renderer.sortObjects = false; // Desactivar ordenamiento
      rendererRef.current = renderer;

      // Cámara
      const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
      camera.position.set(0, 0, 8);
      cameraRef.current = camera;

      // Escena
      const scene = new THREE.Scene();
      sceneRef.current = scene;

      // Geometría del cilindro
      const geometry = new THREE.CylinderGeometry(
        cylinderConfig.radius,
        cylinderConfig.radius,
        cylinderConfig.height,
        cylinderConfig.radialSegments,
        cylinderConfig.heightSegments,
        true
      );

      // Textura optimizada
      const atlasCanvas = createImageAtlas(loadedImages);
      const texture = new THREE.CanvasTexture(atlasCanvas);
      texture.wrapS = THREE.ClampToEdgeWrapping;
      texture.wrapT = THREE.ClampToEdgeWrapping;
      texture.minFilter = THREE.LinearFilter;
      texture.magFilter = THREE.LinearFilter;
      texture.generateMipmaps = false; // Desactivar mipmaps
      texture.needsUpdate = true;

      // Material simplificado pero visualmente igual
      const material = new THREE.ShaderMaterial({
        uniforms: {
          tMap: { value: texture },
          uDarkness: { value: 0.3 },
        },
        vertexShader: `
          varying vec2 vUv;
          varying float vFacing;
          
          void main() {
            vUv = uv;
            vec3 worldNormal = normalize(mat3(modelMatrix) * normal);
            vFacing = abs(dot(worldNormal, vec3(0.0, 0.0, 1.0)));
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform sampler2D tMap;
          uniform float uDarkness;

          varying vec2 vUv;
          varying float vFacing;

          void main() {
            vec4 texColor = texture2D(tMap, vUv);
            float darkness = mix(uDarkness, 1.0, vFacing);
            gl_FragColor = vec4(texColor.rgb * darkness, 1.0);
          }
        `,
        side: THREE.DoubleSide,
      });

      // Mesh del cilindro
      const cylinder = new THREE.Mesh(geometry, material);
      cylinder.rotation.y = 0.5;
      cylinder.frustumCulled = false;
      scene.add(cylinder);
      cylinderRef.current = cylinder;

      // Partículas
      particlesRef.current = createParticles(scene);

      // Configurar GSAP
      setupScrollAnimations();

      // Iniciar render loop
      animate();

      // Resize listener con throttle
      let resizeTimeout: number;
      const throttledResize = () => {
        clearTimeout(resizeTimeout);
        resizeTimeout = window.setTimeout(handleResize, 100);
      };
      window.addEventListener('resize', throttledResize, { passive: true });

      // Cleanup específico para resize (lo llama la limpieza del efecto)
      quitarResize = () => {
        window.removeEventListener('resize', throttledResize);
        clearTimeout(resizeTimeout);
      };

      if (isActive) setIsLoading(false);
    };

    // Animaciones GSAP optimizadas
    const setupScrollAnimations = () => {
      const cameraAnim = cameraAnimRef.current;
      const cylinder = cylinderRef.current;
      
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: containerRef.current,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 1,
        },
      });

      // Movimientos de cámara
      tl.to(cameraAnim, { x: 0, y: 0, z: 8, duration: 1, ease: 'power2.inOut' })
        .to(cameraAnim, { x: 0, y: 5, z: 5, duration: 1, ease: 'power2.out' })
        .to(cameraAnim, { x: 1.5, y: 2, z: 2, duration: 2, ease: 'power1.inOut' })
        .to(cameraAnim, { x: 0.5, y: 0, z: 0.8, duration: 3.5, ease: 'power1.inOut' })
        .to(cameraAnim, { x: -6, y: -1, z: 8, duration: 1, ease: 'power2.inOut' });

      // Rotación del cilindro
      if (cylinder) {
        tl.to(cylinder.rotation, {
          y: 0.5 + 28.27,
          duration: 8.5,
          ease: 'none',
        }, 0);
      }

      // Animaciones de texto
      for (let index = 0; index < cantidadTextos; index += 1) {
        const textEl = textRefs.current[index];
        if (!textEl) continue;

        const sectionDuration = 100 / cantidadTextos;
        const start = index * sectionDuration;
        const end = (index + 1) * sectionDuration;

        gsap.timeline({
          scrollTrigger: {
            trigger: containerRef.current,
            start: `${start}% top`,
            end: `${end}% top`,
            scrub: 0.8,
          },
        })
          .fromTo(textEl, { opacity: 0 }, { opacity: 1, duration: 0.2, ease: 'power2.out' })
          .to(textEl, { opacity: 1, duration: 0.6, ease: 'none' })
          .to(textEl, { opacity: 0, duration: 0.2, ease: 'power2.in' });
      }
    };

    // Loop de animación optimizado
    const animate = () => {
      if (!isActive) return;
      
      animationIdRef.current = requestAnimationFrame(animate);

      const renderer = rendererRef.current;
      const camera = cameraRef.current;
      const scene = sceneRef.current;
      const cylinder = cylinderRef.current;
      const cameraAnim = cameraAnimRef.current;
      
      if (!renderer || !camera || !scene || !cylinder) return;

      // Actualizar cámara
      camera.position.set(cameraAnim.x, cameraAnim.y, cameraAnim.z);
      camera.lookAt(0, 0, 0);

      // Calcular velocidad
      const currentRotation = cylinder.rotation.y;
      const velocity = currentRotation - lastRotationRef.current;
      lastRotationRef.current = currentRotation;

      // Solo actualizar partículas si hay movimiento significativo
      const isRotating = Math.abs(velocity) > 0.00005;
      
      if (isRotating || momentumRef.current > 0.001) {
        const speed = Math.abs(velocity) * 100;
        momentumRef.current = momentumRef.current * 0.92 + velocity * 0.15;

        // Actualizar partículas
        const particles = particlesRef.current;
        for (let i = 0; i < particles.length; i++) {
          const { mesh, userData } = particles[i];
          const material = mesh.material as THREE.LineBasicMaterial;
          
          const targetOpacity = isRotating ? Math.min(speed * 3, 0.95) : 0;
          material.opacity += (targetOpacity - material.opacity) * 0.15;

          if (isRotating) {
            userData.baseAngle += velocity * userData.speed * 1.5;

            const positions = mesh.geometry.attributes.position.array as Float32Array;
            const segments = userData.segments;
            const radius = userData.radius;
            const baseY = userData.baseY;
            const baseAngle = userData.baseAngle;
            const angleSpan = userData.angleSpan;
            
            for (let j = 0; j <= segments; j++) {
              const angle = baseAngle + (angleSpan * j) / segments;
              const idx = j * 3;
              positions[idx] = Math.cos(angle) * radius;
              positions[idx + 1] = baseY;
              positions[idx + 2] = Math.sin(angle) * radius;
            }
            mesh.geometry.attributes.position.needsUpdate = true;
          }
        }
      }

      renderer.render(scene, camera);
    };

    // Iniciar
    initScene();

    // Cleanup
    return () => {
      isActive = false;
      quitarResize?.();

      if (animationIdRef.current) {
        cancelAnimationFrame(animationIdRef.current);
      }
      
      ScrollTrigger.getAll().forEach((trigger) => trigger.kill());
      
      // Limpiar recursos de Three.js
      const renderer = rendererRef.current;
      if (renderer) {
        renderer.dispose();
        renderer.forceContextLoss();
      }
      
      const scene = sceneRef.current;
      if (scene) {
        scene.traverse((object) => {
          if (object instanceof THREE.Mesh) {
            object.geometry.dispose();
            if (object.material instanceof THREE.Material) {
              object.material.dispose();
            }
          }
        });
      }
    };
  }, [fotos, cantidadTextos, handleResize, bgColorHex]);

  return (
    <>
      {/* Loader */}
      {isLoading && (
        <div className="fixed inset-0 z-50 flex items-center justify-center" style={{ backgroundColor }}>
          <div className="flex flex-col items-center gap-4">
            <div className="w-48 h-0.5 bg-white/10 rounded-full overflow-hidden">
              <div
                className="h-full bg-white rounded-full transition-all duration-300"
                style={{ width: `${loadProgress}%` }}
              />
            </div>
            <span className="text-white/40 text-sm">{Math.round(loadProgress)}%</span>
          </div>
        </div>
      )}

      {/* Canvas WebGL: uno nuevo por escena. Al rehacerla (p. ej. cambian las
          fotos en la vista previa del editor) la limpieza deja sin contexto
          WebGL al canvas anterior y no se puede volver a usar */}
      <div className="fixed top-20 left-0 right-0 bottom-0 z-0">
        <canvas key={`${bgColorHex}|${cantidadTextos}|${claveFotos}`} ref={canvasRef} className="w-full h-full block" />
      </div>

      {/* Overlay de texto */}
      <div className="fixed top-20 left-0 right-0 bottom-0 pointer-events-none z-10 text-white">
        {perspectives.map((perspective, index) => (
          <div
            key={index}
            ref={(el) => { textRefs.current[index] = el; }}
            className={`absolute text-center opacity-0 w-full px-4 md:w-auto ${getPositionClasses(perspective.position)}`}
            style={{ willChange: 'opacity' }}
          >
            <h2 className="text-3xl md:text-5xl lg:text-7xl font-light leading-tight">
              {perspective.title}
            </h2>
            <p className="text-sm md:text-xl lg:text-2xl font-light opacity-50 mt-2">
              {perspective.description}
            </p>
          </div>
        ))}
      </div>

      {/* Indicador de scroll */}
      <div className="fixed bottom-8 right-8 z-10 pointer-events-none">
        <div className="flex flex-col items-center gap-2 animate-bounce">
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1"
            className="text-white/60"
          >
            <path d="M12 5v14M19 12l-7 7-7-7" />
          </svg>
          <span className="text-sm text-white/40">Scroll</span>
        </div>
      </div>

      {/* Contenedor de scroll */}
      <div className="pt-20">
        <div ref={containerRef} style={{ height }} className="relative z-20" />
      </div>
    </>
  );
};

export default CinematicScroll;