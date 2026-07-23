import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

// Promo "4 rebanadas = caja de regalo" con video controlado por el scroll.
// La sección se fija en pantalla y el progreso del scroll se convierte en
// el tiempo del video (scrubbing). El archivo /videos/promo-caja.mp4 está
// codificado con TODOS los cuadros como keyframe, así el navegador puede
// saltar a cualquier instante sin decodificar de más: se siente fluido y
// consume una fracción de lo que gastaba la escena 3D anterior.
const VideoScrollPromo = () => {
  const seccionRef = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const textoInicioRef = useRef<HTMLDivElement>(null);
  const textoFinalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    const seccion = seccionRef.current;
    if (!video || !seccion) return;

    // Accesibilidad: si el usuario reduce las animaciones, el video se
    // reproduce solo en bucle sin fijar la sección
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      video.loop = true;
      video.play().catch(() => {});
      if (textoFinalRef.current) textoFinalRef.current.style.opacity = '1';
      return;
    }

    const objetivo = { t: 0 };
    let trigger: ScrollTrigger | null = null;

    const iniciar = () => {
      if (trigger) return;
      trigger = ScrollTrigger.create({
        trigger: seccion,
        start: 'top top',
        end: '+=280%',
        pin: true,
        scrub: true,
        onUpdate: (self) => {
          const duracion = video.duration;
          if (!duracion) return;
          // Suavizado: se persigue el tiempo objetivo con un tween corto
          // para que el scrub no se sienta a saltos
          gsap.to(objetivo, {
            t: self.progress * (duracion - 0.04),
            duration: 0.25,
            ease: 'power1.out',
            overwrite: true,
            onUpdate: () => { video.currentTime = objetivo.t; },
          });
          if (textoInicioRef.current) textoInicioRef.current.style.opacity = String(Math.max(0, 1 - self.progress * 3.2));
          if (textoFinalRef.current) textoFinalRef.current.style.opacity = String(Math.min(1, Math.max(0, (self.progress - 0.72) / 0.22)));
        },
      });
    };

    if (video.readyState >= 1) iniciar();
    else video.addEventListener('loadedmetadata', iniciar, { once: true });

    return () => {
      video.removeEventListener('loadedmetadata', iniciar);
      if (trigger) trigger.kill();
    };
  }, []);

  return (
    <section ref={seccionRef} className="relative h-screen overflow-hidden bg-[#f4e2c9]">
      <video
        ref={videoRef}
        src="/videos/promo-caja.mp4"
        muted
        playsInline
        preload="auto"
        className="absolute inset-0 w-full h-full object-cover"
      />

      {/* Mensaje al inicio del recorrido */}
      <div ref={textoInicioRef} className="absolute inset-x-0 top-16 md:top-24 text-center px-4 pointer-events-none">
        <p className="font-heading text-3xl md:text-5xl font-bold text-pier-verde-oscuro drop-shadow-sm">
          Llévate 4 rebanadas…
        </p>
        <p className="text-sm md:text-base text-pier-verde-oscuro/70 mt-2">Sigue bajando</p>
      </div>

      {/* Cierre de la promo */}
      <div ref={textoFinalRef} className="absolute inset-x-0 bottom-16 md:bottom-24 text-center px-4 pointer-events-none" style={{ opacity: 0 }}>
        <p className="font-heading text-3xl md:text-5xl font-bold text-pier-verde-oscuro drop-shadow-sm">
          …y la caja va de regalo
        </p>
        <Link to="/productos"
          className="pointer-events-auto inline-flex items-center gap-2 mt-4 bg-pier-verde text-white px-8 py-3 rounded-full font-bold hover:bg-pier-verde-oscuro transition-colors shadow-lg presionable">
          Ver rebanadas
        </Link>
      </div>
    </section>
  );
};

export default VideoScrollPromo;
