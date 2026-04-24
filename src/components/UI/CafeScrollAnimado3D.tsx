// src/components/UI/CafeScrollAnimado3D.tsx
// Scroll-driven coffee story — single-file, no external CSS needed.
// GSAP + ScrollTrigger + Three.js 3D model.

import { useGLTF } from '@react-three/drei';
import { Canvas, useFrame } from '@react-three/fiber';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type FC,
  type ReactNode,
} from 'react';
import * as THREE from 'three';

gsap.registerPlugin(ScrollTrigger);

/* ============================================================
   UTILS
   ============================================================ */

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (v: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
const smoothstep = (e0: number, e1: number, x: number) => {
  const t = clamp((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};
const easeOutBack = (t: number) => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};
const easeInOutQuart = (t: number) =>
  t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2;

function mixHex(a: string, b: string, t: number) {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const ra = (pa >> 16) & 255, ga = (pa >> 8) & 255, ba = pa & 255;
  const rb = (pb >> 16) & 255, gb = (pb >> 8) & 255, bb = pb & 255;
  const r = Math.round(lerp(ra, rb, t)).toString(16).padStart(2, '0');
  const g = Math.round(lerp(ga, gb, t)).toString(16).padStart(2, '0');
  const bc = Math.round(lerp(ba, bb, t)).toString(16).padStart(2, '0');
  return '#' + r + g + bc;
}

const bgStops = ['#f2ede4', '#ebe3d4', '#f2ede4', '#e8dec9', '#ebe3d4', '#0f1a14'];

// Cache de gradientes: con throttle de 0.008 solo hay ~125 valores unicos posibles
const bgCache = new Map<number, string>();
function bgGradientAt(p: number): string {
  const key = Math.round(p * 125);
  const cached = bgCache.get(key);
  if (cached) return cached;
  const pNorm = key / 125;
  const a = bgAtNum(Math.max(0, pNorm - 0.05));
  const b = bgAtNum(pNorm);
  const c = bgAtNum(Math.min(1, pNorm + 0.05));
  const grad = `linear-gradient(180deg,${a} 0%,${b} 50%,${c} 100%)`;
  bgCache.set(key, grad);
  return grad;
}
function bgAtNum(p: number): string {
  const n = bgStops.length - 1;
  const t = p * n;
  const i = Math.min(n - 1, Math.floor(t));
  return mixHex(bgStops[i], bgStops[i + 1], t - i);
}

// Curve keyframes pre-parseados como arrays numericos (sin regex por frame)
const curveKeyframesRaw = [
  'M 0,700 Q 600,500 1200,700 T 2400,600',
  'M 0,400 Q 600,700 1200,450 T 2400,650',
  'M 0,600 Q 600,300 1200,700 T 2400,350',
  'M 0,500 Q 600,800 1200,400 T 2400,700',
  'M 0,350 Q 600,600 1200,500 T 2400,400',
  'M 0,650 Q 600,400 1200,700 T 2400,550',
];
// Parseamos una sola vez: guardamos el template con placeholders y los arrays de numeros
const curveTemplate = curveKeyframesRaw[0].replace(/-?\d+\.?\d*/g, '§');
const curveKeyframes: number[][] = curveKeyframesRaw.map(k =>
  (k.match(/-?\d+\.?\d*/g) || []).map(Number)
);

// Split el template una sola vez (no dentro del loop)
const curveTemplateParts = curveTemplate.split('§');

// Cache: ~200 buckets (1 por cada 0.5% de scroll)
const curveCache = new Map<number, string>();
function curveAt(p: number): string {
  const key = Math.round(p * 200);
  const cached = curveCache.get(key);
  if (cached) return cached;

  const pNorm = key / 200;
  const n = curveKeyframes.length - 1;
  const t = pNorm * n;
  const i = Math.min(n - 1, Math.floor(t));
  const f = easeInOutQuart(t - i);
  const a = curveKeyframes[i];
  const b = curveKeyframes[i + 1];

  let out = curveTemplateParts[0];
  for (let k = 0; k < a.length; k++) {
    const v = a[k] + (b[k] - a[k]) * f;
    out += v.toFixed(1) + curveTemplateParts[k + 1];
  }
  curveCache.set(key, out);
  return out;
}

/* class prefix */
const P = 'csa-';

/* ============================================================
   3D MODEL
   ============================================================ */

interface ModeloProps {
  rotationRef: React.MutableRefObject<{ value: number }>;
  scaleRef: React.MutableRefObject<{ value: number }>;
  opacityRef: React.MutableRefObject<{ value: number }>;
}

const ModeloCafe = ({ rotationRef, scaleRef, opacityRef }: ModeloProps) => {
  const { scene } = useGLTF('/assets/iconos/cafe hunyuan demo.glb');
  const meshRef = useRef<THREE.Group>(null);
  const clonedScene = useMemo(() => scene.clone(), [scene]);

  const materialsRef = useRef<THREE.Material[]>([]);
  const lastOpacityRef = useRef(-1);
  const lastRotRef = useRef(-999);
  const lastScaleRef = useRef(-999);

  useEffect(() => {
    const mats: THREE.Material[] = [];
    clonedScene.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        if (mesh.material) {
          const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          materials.forEach((mat) => {
            mat.transparent = true;
            mat.needsUpdate = true;
            mats.push(mat);
          });
        }
      }
    });
    materialsRef.current = mats;
  }, [clonedScene]);

  useFrame(() => {
    if (!meshRef.current) return;

    const newRot = rotationRef.current.value;
    if (Math.abs(newRot - lastRotRef.current) > 0.001) {
      lastRotRef.current = newRot;
      meshRef.current.rotation.y = newRot;
    }

    const newScale = 1.8 * Math.min(scaleRef.current.value, 1.05);
    if (Math.abs(newScale - lastScaleRef.current) > 0.001) {
      lastScaleRef.current = newScale;
      meshRef.current.scale.setScalar(newScale);
    }

    const newOpacity = opacityRef.current.value;
    if (Math.abs(newOpacity - lastOpacityRef.current) > 0.005) {
      lastOpacityRef.current = newOpacity;
      for (let i = 0; i < materialsRef.current.length; i++) {
        (materialsRef.current[i] as THREE.MeshStandardMaterial).opacity = newOpacity;
      }
    }
  });

  return <primitive ref={meshRef} object={clonedScene} position={[0, -0.3, 0]} />;
};

useGLTF.preload('/assets/iconos/cafe hunyuan demo.glb');

const LoadingFallback = () => (
  <mesh position={[0, -0.3, 0]}>
    <cylinderGeometry args={[0.5, 0.5, 1.5, 32]} />
    <meshStandardMaterial color="#6b7c3e" transparent opacity={0.5} />
  </mesh>
);

/* ============================================================
   WORD REVEAL
   ============================================================ */

const Reveal: FC<{ children: ReactNode[] }> = ({ children }) => (
  <>
    {children.map((w, i) => (
      <span key={i} className={`${P}word`}><span>{w}</span></span>
    ))}
  </>
);

/* ============================================================
   EMBEDDED STYLES
   ============================================================ */

const CSS = `
.${P}stage{position:relative;width:100%;height:700vh;background:#f2ede4;overflow:clip}
.${P}sticky{position:sticky;top:0;width:100%;height:100vh;overflow:hidden;background:linear-gradient(180deg,#f2ede4 0%,#e8dec9 20%,#f2ede4 40%,#ebe3d4 60%,#e8dec9 80%,#0f1a14 100%);will-change:background}
.${P}inner{position:relative;height:100%;width:100%;contain:layout paint}
.${P}vignette{position:absolute;inset:0;background:radial-gradient(ellipse 80% 60% at 50% 50%,transparent 0%,transparent 40%,rgba(20,15,10,.08) 70%,rgba(20,15,10,.18) 100%);pointer-events:none;z-index:40}
.${P}grain{display:none}
.${P}curveSvg{position:absolute;inset:0;width:100%;height:100%;z-index:3;pointer-events:none}
.${P}blob{position:absolute;width:120vmin;height:120vmin;border-radius:50%;filter:blur(60px);opacity:.3;pointer-events:none;z-index:2;will-change:transform;transform:translateZ(0)}
.${P}blobA{top:-30vmin;left:-25vmin;background:radial-gradient(circle,rgba(185,141,74,.55),transparent 60%)}
.${P}blobB{bottom:-35vmin;right:-25vmin;background:radial-gradient(circle,rgba(42,58,42,.55),transparent 60%)}
.${P}cupWrap{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;z-index:20;pointer-events:none;perspective:1400px}
.${P}cupStage{width:min(80vmin,800px);height:min(80vmin,800px);position:relative;transform-style:preserve-3d;will-change:transform,opacity;overflow:visible;backface-visibility:hidden}
.${P}cupShadow{position:absolute;left:50%;bottom:-4%;width:78%;height:8%;transform:translateX(-50%);background:radial-gradient(ellipse,rgba(20,15,10,.45),transparent 70%);filter:blur(12px);z-index:0}
.${P}steam{position:absolute;left:50%;top:0;transform:translateX(-50%);width:60%;height:30%;pointer-events:none;z-index:3}
.${P}steamWisp{position:absolute;bottom:0;width:12px;height:100%;background:linear-gradient(180deg,transparent 0%,rgba(255,250,240,.6) 40%,rgba(255,250,240,.3) 80%,transparent 100%);border-radius:50%;filter:blur(6px);opacity:0;animation:csa-steamRise 3s ease-in-out infinite;animation-play-state:var(--csa-play,running)}
@keyframes csa-steamRise{0%{transform:translateY(20%) scaleX(.5) rotate(0deg);opacity:0}20%{opacity:.8}100%{transform:translateY(-120%) scaleX(2) rotate(8deg);opacity:0}}
.${P}beans{position:absolute;inset:0;z-index:15;pointer-events:none}
.${P}bean{position:absolute;width:28px;height:38px;background:radial-gradient(ellipse at 30% 30%,#7a4a24 0%,#3d2817 50%,#1a0f05 100%);border-radius:50% 50% 50% 50%/55% 55% 45% 45%;box-shadow:inset 0 -2px 4px rgba(0,0,0,.5);opacity:0}
.${P}bean::before{content:'';position:absolute;left:50%;top:10%;width:2px;height:80%;background:#1a0f05;transform:translateX(-50%);border-radius:2px}
.${P}cards{position:absolute;inset:0;z-index:25;pointer-events:none}
.${P}card{position:absolute;opacity:0;will-change:transform,opacity;backface-visibility:hidden;contain:layout paint}
.${P}card01{top:12%;right:6%;max-width:360px;text-align:right}
.${P}card01 .${P}num{font-family:'JetBrains Mono',ui-monospace,monospace;font-size:11px;letter-spacing:.18em;text-transform:uppercase;color:#8a8679;margin-bottom:14px;display:block}
.${P}card01 .${P}eyebrow{font-family:'Instrument Serif','Times New Roman',serif;font-style:italic;font-size:22px;color:#b98d4a;margin-bottom:6px}
.${P}card01 .${P}title{font-family:'Instrument Serif','Times New Roman',serif;font-size:clamp(54px,6.4vw,84px);font-weight:400;line-height:.92;letter-spacing:-.02em;color:#1a2620;margin-bottom:18px}
.${P}card01 .${P}title em{font-style:italic;color:#3d2817}
.${P}card01 .${P}desc{font-size:15px;line-height:1.55;color:#4a4538;max-width:320px;margin-left:auto}
.${P}card02{top:50%;left:5%;transform:translateY(-50%);max-width:340px}
.${P}card02 .${P}num{display:block;font-family:'JetBrains Mono',ui-monospace,monospace;font-size:11px;letter-spacing:.18em;text-transform:uppercase;color:#8a8679;margin-bottom:14px}
.${P}card02 .${P}statHuge{font-family:'Instrument Serif','Times New Roman',serif;font-size:clamp(120px,16vw,220px);font-weight:400;line-height:.82;letter-spacing:-.04em;color:#1a2620;display:flex;align-items:flex-start;gap:4px}
.${P}card02 .${P}statUnit{font-size:.28em;font-family:'DM Sans',-apple-system,BlinkMacSystemFont,sans-serif;font-weight:500;letter-spacing:.02em;color:#b98d4a;margin-top:.8em;text-transform:uppercase}
.${P}card02 .${P}label{font-family:'Instrument Serif','Times New Roman',serif;font-style:italic;font-size:34px;color:#3d2817;margin-top:8px;margin-bottom:16px}
.${P}card02 .${P}desc{font-size:15px;line-height:1.55;color:#4a4538;max-width:300px;border-top:1px solid rgba(60,40,20,.2);padding-top:16px}
.${P}card03{bottom:14%;right:7%;max-width:380px}
.${P}card03 .${P}frame{border:1px solid rgba(60,40,20,.25);padding:26px 26px 28px;background:rgba(250,246,238,.4);backdrop-filter:blur(6px);position:relative}
.${P}card03 .${P}frame::before{content:'';position:absolute;inset:-6px;border:1px solid rgba(60,40,20,.12);pointer-events:none}
.${P}card03 .${P}tag{font-family:'JetBrains Mono',ui-monospace,monospace;font-size:10px;letter-spacing:.24em;text-transform:uppercase;color:#b98d4a;margin-bottom:14px}
.${P}card03 .${P}title{font-family:'Instrument Serif','Times New Roman',serif;font-size:clamp(44px,5vw,62px);line-height:.95;color:#1a2620;margin-bottom:12px;letter-spacing:-.015em}
.${P}card03 .${P}title em{font-style:italic;color:#b98d4a}
.${P}card03 .${P}desc{font-size:14px;line-height:1.6;color:#4a4538}
.${P}card03 .${P}leaf{position:absolute;top:-24px;left:-24px;width:48px;height:48px;color:#2a3a2a}
.${P}card04{bottom:14%;left:7%;max-width:420px}
.${P}card04 .${P}kicker{font-family:'JetBrains Mono',ui-monospace,monospace;font-size:11px;letter-spacing:.22em;text-transform:uppercase;color:#8a8679;margin-bottom:12px}
.${P}card04 .${P}title{font-family:'Instrument Serif','Times New Roman',serif;font-size:clamp(56px,6.6vw,88px);line-height:.9;color:#1a2620;letter-spacing:-.02em;margin-bottom:18px}
.${P}card04 .${P}title .${P}cross{position:relative;display:inline-block}
.${P}card04 .${P}title .${P}cross::after{content:'';position:absolute;left:-4%;top:52%;width:108%;height:3px;background:#b98d4a;transform:rotate(-4deg) scaleX(0);transform-origin:left;transition:transform 800ms cubic-bezier(.7,0,.3,1) 400ms}
.${P}card04.${P}card04Visible .${P}title .${P}cross::after{transform:rotate(-4deg) scaleX(1)}
.${P}card04 .${P}sub{font-family:'Instrument Serif','Times New Roman',serif;font-style:italic;font-size:26px;color:#3d2817;margin-bottom:14px}
.${P}card04 .${P}desc{font-size:15px;line-height:1.55;color:#4a4538;max-width:360px}
.${P}card05{top:50%;left:50%;transform:translate(-50%,-50%);text-align:center;max-width:min(1100px,90vw);z-index:30}
.${P}card05 .${P}overline{font-family:'JetBrains Mono',ui-monospace,monospace;font-size:12px;letter-spacing:.32em;text-transform:uppercase;color:#d4a866;margin-bottom:28px;opacity:.85}
.${P}card05 .${P}big{font-family:'Instrument Serif','Times New Roman',serif;font-size:clamp(72px,11vw,180px);line-height:.92;font-weight:400;color:#faf6ee;letter-spacing:-.03em}
.${P}card05 .${P}big em{font-style:italic;color:#d4a866}
.${P}card05 .${P}ask{font-family:'Instrument Serif','Times New Roman',serif;font-style:italic;font-size:clamp(26px,3vw,44px);color:rgba(250,246,238,.7);margin-top:32px;letter-spacing:-.01em}
.${P}card05 .${P}rule{width:64px;height:1px;background:#b98d4a;margin:36px auto 0;transform:scaleX(0);transform-origin:center;transition:transform 800ms ease 600ms}
.${P}card05.${P}card05Visible .${P}rule{transform:scaleX(1)}
.${P}reveal .${P}word{display:inline-block;overflow:hidden;vertical-align:bottom;line-height:1}
.${P}reveal .${P}word>span{display:inline-block;transform:translateY(110%);transition:transform 900ms cubic-bezier(.2,.8,.2,1)}
.${P}reveal .${P}word+.${P}word{margin-left:.26em}
.${P}cardVisible .${P}reveal .${P}word>span{transform:translateY(0)}
.${P}cardVisible .${P}reveal .${P}word:nth-child(2)>span{transition-delay:80ms}
.${P}cardVisible .${P}reveal .${P}word:nth-child(3)>span{transition-delay:160ms}
.${P}cardVisible .${P}reveal .${P}word:nth-child(4)>span{transition-delay:240ms}
.${P}cardVisible .${P}reveal .${P}word:nth-child(5)>span{transition-delay:320ms}
.${P}fadeUp{opacity:0;transform:translateY(18px);transition:opacity 700ms ease,transform 700ms cubic-bezier(.2,.8,.2,1)}
.${P}cardVisible .${P}fadeUp{opacity:1;transform:translateY(0)}
.${P}cardVisible .${P}fadeUp.${P}d1{transition-delay:300ms}
.${P}cardVisible .${P}fadeUp.${P}d2{transition-delay:460ms}
.${P}cardVisible .${P}fadeUp.${P}d3{transition-delay:620ms}
`;

/* ============================================================
   MAIN COMPONENT
   ============================================================ */

export const CafeScrollAnimado3D: FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const stickyRef = useRef<HTMLDivElement>(null);
  const cupStageRef = useRef<HTMLDivElement>(null);
  const cupShadowRef = useRef<HTMLDivElement>(null);
  const steamRef = useRef<HTMLDivElement>(null);
  const blobARef = useRef<HTMLDivElement>(null);
  const blobBRef = useRef<HTMLDivElement>(null);
  const curvePathRef = useRef<SVGPathElement>(null);
  const curvePathThickRef = useRef<SVGPathElement>(null);
  const vignetteRef = useRef<HTMLDivElement>(null);
  const cardsRef = useRef<(HTMLElement | null)[]>([]);
  const beansRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef({ value: 0 });

  // 3D model refs
  const rotationRef = useRef({ value: 0 });
  const scaleRef = useRef({ value: 0 });
  const opacityRef = useRef({ value: 0 });
  const [isVisible, setIsVisible] = useState(false);
  const isVisibleRef = useRef(false); // para leer dentro del rAF sin re-armar

  // Pause canvas y rAF cuando la seccion esta fuera del viewport
  useEffect(() => {
    if (!containerRef.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsVisible(entry.isIntersecting);
        isVisibleRef.current = entry.isIntersecting;
        // Pausa la animacion CSS del vapor cuando esta fuera del viewport
        if (stickyRef.current) {
          stickyRef.current.style.setProperty('--csa-play', entry.isIntersecting ? 'running' : 'paused');
        }
      },
      { rootMargin: '200px 0px' }
    );
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  const cardRanges = useMemo<[number, number, number, number][]>(() => [
    [0.05, 0.12, 0.24, 0.3],
    [0.26, 0.33, 0.44, 0.5],
    [0.46, 0.53, 0.62, 0.68],
    [0.64, 0.71, 0.8, 0.86],
    [0.82, 0.88, 0.99, 1.01],
  ], []);


  const beans = useMemo(() =>
    Array.from({ length: 8 }).map((_, i) => ({
      id: i,
      x: Math.random() * 100, y: Math.random() * 100,
      rot: Math.random() * 360, scale: 0.5 + Math.random() * 0.9,
      spin: (Math.random() - 0.5) * 720, drift: (Math.random() - 0.5) * 40,
      depth: 0.3 + Math.random() * 1.2,
      appearAt: Math.random() * 0.4, disappearAt: 0.7 + Math.random() * 0.25,
    })), []);

  useEffect(() => {
    if (!containerRef.current || !stickyRef.current) return;

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: containerRef.current!,
        start: 'top top',
        end: 'bottom bottom',
        pin: stickyRef.current!,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        scrub: 0.4,
        onUpdate: (self) => { progressRef.current.value = self.progress; },
      });
    }, containerRef);

    let lastP = -2;
    let lastBgP = -2;    // throttle del gradiente (repintado caro)
    let lastCurveP = -2; // throttle del SVG path

    const draw = () => {
      // Si la seccion esta fuera del viewport, saltamos todo el trabajo
      if (!isVisibleRef.current) return;

      const p = progressRef.current.value;

      // Frame skip: si p no cambia, no hacemos trabajo (ahorra ~60fps cuando el usuario esta quieto)
      if (Math.abs(p - lastP) < 0.0003) return;
      lastP = p;

      const entry = smoothstep(0, 0.08, p);
      const act = clamp((p - 0.08) / (0.82 - 0.08));
      const exit = smoothstep(0.82, 0.98, p);
      const rotY = act * Math.PI * 3.5;
      const scale = (0.8 + easeInOutQuart(act) * 0.45) * (1 - exit * 0.25) * easeOutBack(entry);
      const yOff = Math.sin(act * Math.PI * 1.5) * 10 + exit * -80;
      const opacity = entry * (1 - exit * 0.85);

      // Drive 3D model via refs (rotation/scale/opacity handled by Three.js useFrame)
      rotationRef.current.value = rotY;
      scaleRef.current.value = scale;
      opacityRef.current.value = opacity;

      if (cupStageRef.current) {
        cupStageRef.current.style.opacity = opacity.toFixed(3);
        cupStageRef.current.style.transform = `translate3d(0,${yOff.toFixed(1)}px,0)`;
      }
      if (cupShadowRef.current) {
        cupShadowRef.current.style.opacity = (opacity * (0.6 + (1 - Math.abs(Math.sin(rotY))) * 0.3)).toFixed(3);
        cupShadowRef.current.style.transform = `translate3d(-50%,0,0) scaleX(${(1 - Math.abs(Math.sin(rotY * 0.5)) * 0.15).toFixed(3)})`;
      }
      if (steamRef.current) steamRef.current.style.opacity = clamp(opacity * 1.2).toFixed(3);

      if (blobARef.current) blobARef.current.style.transform = `translate3d(${(-40 + p * 80).toFixed(1)}px,${(p * -120).toFixed(1)}px,0) scale(${(1 + p * 0.3).toFixed(3)})`;
      if (blobBRef.current) blobBRef.current.style.transform = `translate3d(${(40 - p * 100).toFixed(1)}px,${(p * 140 - 60).toFixed(1)}px,0) scale(${(1 + p * 0.4).toFixed(3)})`;

      // Throttle gradiente: solo actualiza cada ~1.2% de scroll (no perceptible, ahorra mucho CPU)
      // Usa cache pre-computado en bgGradientAt
      if (Math.abs(p - lastBgP) > 0.012 && stickyRef.current) {
        stickyRef.current.style.background = bgGradientAt(p);
        lastBgP = p;
      }

      if (vignetteRef.current) vignetteRef.current.style.opacity = clamp(0.2 + p * 0.8).toFixed(3);

      // Throttle SVG path: update cada ~0.8% de scroll
      if (Math.abs(p - lastCurveP) > 0.008) {
        const d = curveAt(p);
        if (curvePathRef.current) {
          curvePathRef.current.setAttribute('d', d);
          curvePathRef.current.setAttribute('stroke-width', (2 + Math.sin(p * Math.PI * 2) * 1.5).toFixed(1));
        }
        if (curvePathThickRef.current) curvePathThickRef.current.setAttribute('d', d);
        lastCurveP = p;
      }

      // Cards — for loop mas rapido que forEach
      const cards = cardsRef.current;
      for (let i = 0; i < cards.length; i++) {
        const card = cards[i];
        if (!card) continue;
        const [s, pin, pout, e] = cardRanges[i];
        let vis = 0;
        if (p < s || p > e) vis = 0;
        else if (p < pin) vis = smoothstep(s, pin, p);
        else if (p < pout) vis = 1;
        else vis = 1 - smoothstep(pout, e, p);

        // Si invisible, ocultar completamente para que el navegador salte paint/layout
        if (vis < 0.001) {
          if (card.style.visibility !== 'hidden') {
            card.style.visibility = 'hidden';
            card.style.opacity = '0';
          }
          continue;
        }
        if (card.style.visibility === 'hidden') card.style.visibility = 'visible';

        const enterY = (1 - smoothstep(s, pin, p)) * 60;
        const exitY = smoothstep(pout, e, p) * -60;
        const scaleC = 0.94 + vis * 0.06;
        const baseT = i === 1 ? 'translateY(-50%) ' : i === 4 ? 'translate(-50%,-50%) ' : '';
        card.style.opacity = vis.toFixed(3);
        card.style.transform = `${baseT}translate3d(0,${(enterY + exitY).toFixed(1)}px,0) scale(${scaleC.toFixed(3)})`;

        const wasVis = card.classList.contains(`${P}cardVisible`);
        const shouldVis = vis > 0.2;
        if (shouldVis !== wasVis) {
          card.classList.toggle(`${P}cardVisible`, shouldVis);
          if (i === 3) card.classList.toggle(`${P}card04Visible`, shouldVis);
          if (i === 4) card.classList.toggle(`${P}card05Visible`, shouldVis);
        }
      }

      if (beansRef.current) {
        const children = beansRef.current.children;
        for (let i = 0; i < beans.length; i++) {
          const b = beans[i];
          const el = children[i] as HTMLElement | undefined;
          if (!el) continue;
          // Early-out si el bean esta fuera de su rango de visibilidad
          if (p < b.appearAt || p > b.disappearAt + 0.1) {
            if (el.style.visibility !== 'hidden') {
              el.style.visibility = 'hidden';
              el.style.opacity = '0';
            }
            continue;
          }
          if (el.style.visibility === 'hidden') el.style.visibility = 'visible';
          const appearT = smoothstep(b.appearAt, b.appearAt + 0.08, p);
          const disappearT = smoothstep(b.disappearAt, b.disappearAt + 0.08, p);
          const vis = appearT * (1 - disappearT);
          const float = Math.sin((p * 10 + i) * 0.8) * 10;
          const scrollOffset = (p - 0.5) * 200 * b.depth;
          const rot = b.rot + p * b.spin;
          const x = b.x + b.drift * p * 0.3;
          const y = b.y + scrollOffset * 0.1 + float * 0.5;
          el.style.left = `${x}%`;
          el.style.top = `${y}%`;
          el.style.opacity = (vis * 0.85).toFixed(3);
          el.style.transform = `translate3d(-50%,-50%,0) rotate(${rot.toFixed(1)}deg) scale(${b.scale.toFixed(2)})`;
        }
      }

    };

    // Sincronizar con el ticker interno de GSAP: ambos loops se fusionan en uno
    gsap.ticker.add(draw);

    return () => {
      gsap.ticker.remove(draw);
      ctx.revert();
    };
  }, [cardRanges, beans]);

  const wisp = (delay: number, left: string): CSSProperties => ({ left, animationDelay: `${delay}s` });

  return (
    <>
      <style>{CSS}</style>
      <div ref={containerRef} className={`${P}stage`}>
        <div ref={stickyRef} className={`${P}sticky`}>
          <div className={`${P}inner`}>
            <div ref={blobARef} className={`${P}blob ${P}blobA`} />
            <div ref={blobBRef} className={`${P}blob ${P}blobB`} />
            <div className={`${P}grain`} />

            <svg className={`${P}curveSvg`} viewBox="0 0 2400 1200" preserveAspectRatio="none" aria-hidden="true">
              <defs>
                <linearGradient id="csa-curveGrad" x1="0" x2="1" y1="0" y2="0">
                  <stop offset="0%" stopColor="#b98d4a" stopOpacity={0} />
                  <stop offset="50%" stopColor="#b98d4a" stopOpacity={0.35} />
                  <stop offset="100%" stopColor="#2a3a2a" stopOpacity={0.15} />
                </linearGradient>
              </defs>
              <path ref={curvePathRef} d="M 0,600 Q 600,400 1200,600 T 2400,500" stroke="url(#csa-curveGrad)" strokeWidth={2} fill="none" />
              <path ref={curvePathThickRef} d="M -100,800 Q 600,900 1200,700 T 2500,850" stroke="#2a3a2a" strokeWidth={1} fill="none" opacity={0.2} />
            </svg>

            <div ref={beansRef} className={`${P}beans`}>
              {beans.map((b) => <div key={b.id} className={`${P}bean`} />)}
            </div>

            <div className={`${P}cupWrap`}>
              <div ref={cupStageRef} className={`${P}cupStage`}>
                <div ref={cupShadowRef} className={`${P}cupShadow`} />
                <div ref={steamRef} className={`${P}steam`}>
                  <div className={`${P}steamWisp`} style={wisp(0, '20%')} />
                  <div className={`${P}steamWisp`} style={wisp(0.6, '40%')} />
                  <div className={`${P}steamWisp`} style={wisp(1.2, '55%')} />
                  <div className={`${P}steamWisp`} style={wisp(1.8, '70%')} />
                  <div className={`${P}steamWisp`} style={wisp(2.4, '30%')} />
                </div>
                <Canvas
                  camera={{ position: [0, 0.3, 6], fov: 45 }}
                  dpr={[1, 1]}
                  gl={{ alpha: true, antialias: true, premultipliedAlpha: false, powerPreference: 'high-performance' }}
                  style={{ position: 'absolute', inset: 0, background: 'transparent' }}
                  onCreated={({ gl }) => gl.setClearColor(0x000000, 0)}
                  frameloop={isVisible ? 'always' : 'never'}
                >
                  <ambientLight intensity={6} />
                  <directionalLight position={[10, 10, 5]} intensity={4} />
                  <directionalLight position={[-5, 5, -5]} intensity={3} />
                  <Suspense fallback={<LoadingFallback />}>
                    <ModeloCafe rotationRef={rotationRef} scaleRef={scaleRef} opacityRef={opacityRef} />
                  </Suspense>
                </Canvas>
              </div>
            </div>

            <div className={`${P}cards`}>
              <article ref={(el) => { cardsRef.current[0] = el; }} className={`${P}card ${P}card01`}>
                <span className={`${P}num ${P}fadeUp`}>— 01 / Sabor</span>
                <div className={`${P}eyebrow ${P}fadeUp ${P}d1`}>Artesanal, como debe ser</div>
                <h2 className={`${P}title ${P}reveal`}>
                  <Reveal>{['Mas', <em key="e">sabor</em>, 'menos', 'atajos.']}</Reveal>
                </h2>
                <p className={`${P}desc ${P}fadeUp ${P}d2`}>
                  Granos 100% arabica de origen unico. Tostado lento en pequenos lotes y crema batida a mano con un toque de canela recien molida.
                </p>
              </article>

              <article ref={(el) => { cardsRef.current[1] = el; }} className={`${P}card ${P}card02`}>
                <span className={`${P}num ${P}fadeUp`}>— 02 / Energia</span>
                <div className={`${P}statHuge ${P}fadeUp ${P}d1`}>85<span className={`${P}statUnit`}>mg</span></div>
                <div className={`${P}label ${P}fadeUp ${P}d2`}>de cafeina por taza</div>
                <p className={`${P}desc ${P}fadeUp ${P}d3`}>
                  Equivalente a un espresso doble en un formato que puedes llevar contigo. Tu impulso, sin la ansiedad de lo industrial.
                </p>
              </article>

              <article ref={(el) => { cardsRef.current[2] = el; }} className={`${P}card ${P}card03`}>
                <svg className={`${P}leaf`} viewBox="0 0 48 48" fill="none" aria-hidden="true">
                  <path d="M8 40 C 8 22, 22 8, 40 8 C 40 26, 26 40, 8 40 Z M 8 40 L 24 24" stroke="currentColor" strokeWidth={1.5} fill="none" strokeLinecap="round" />
                </svg>
                <div className={`${P}frame`}>
                  <div className={`${P}tag ${P}fadeUp`}>— 03 / Natural</div>
                  <h3 className={`${P}title ${P}reveal`}>
                    <Reveal>{['Cero', <em key="e">atajos</em>, 'quimicos.']}</Reveal>
                  </h3>
                  <p className={`${P}desc ${P}fadeUp ${P}d2`}>
                    Sin conservadores. Sin saborizantes artificiales. Sin el "no se que" que no puedes pronunciar. Solo cafe, leche y lo que la tierra da.
                  </p>
                </div>
              </article>

              <article ref={(el) => { cardsRef.current[3] = el; }} className={`${P}card ${P}card04`}>
                <div className={`${P}kicker ${P}fadeUp`}>— 04 / Balance</div>
                <h2 className={`${P}title ${P}reveal`}>
                  <Reveal>{['Dulce,', <span key="c" className={`${P}cross`}>sin</span>, <em key="t">trampas</em>]}</Reveal>
                </h2>
                <div className={`${P}sub ${P}fadeUp ${P}d1`}>95% menos azucar</div>
                <p className={`${P}desc ${P}fadeUp ${P}d2`}>
                  La dulzura viene de la leche y la crema, no de la bolsa. Asi lo tomaban nuestras abuelas, asi sigue siendo.
                </p>
              </article>

              <article ref={(el) => { cardsRef.current[4] = el; }} className={`${P}card ${P}card05`}>
                <div className={`${P}overline ${P}fadeUp`}>— Pier Reposteria · Est. 1987</div>
                <h1 className={`${P}big ${P}reveal`}>
                  <Reveal>{['Cafe,', 'justo', 'como', <em key="e">te gusta</em>]}</Reveal>
                </h1>
                <p className={`${P}ask ${P}fadeUp ${P}d2`}>¿Cual es tu favorito?</p>
                <div className={`${P}rule`} />
              </article>
            </div>

            <div ref={vignetteRef} className={`${P}vignette`} />

          </div>
        </div>
      </div>
    </>
  );
};
