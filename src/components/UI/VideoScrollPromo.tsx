import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';

// Promo "4 rebanadas = caja de regalo" con video controlado por el scroll.
//
// Implementado con position: sticky (no con pin de GSAP): el pin usa
// position: fixed, que se rompe dentro de contenedores con transform
// (nuestras transiciones de página) y hacía que la siguiente sección se
// encimara antes de terminar el video. El contenedor mide varios altos de
// pantalla y el video queda pegado mientras el scroll avanza su tiempo.
//
// El video (/videos/promo-caja.mp4) está codificado con TODOS los cuadros
// como keyframe, por eso el navegador puede saltar a cualquier instante
// sin trabarse. El fondo degradado copia los colores exactos del video
// (#FFDDB4 arriba → #F6CB9F abajo) para que no se note dónde termina.
const VideoScrollPromo = () => {
  const envolturaRef = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const textoInicioRef = useRef<HTMLDivElement>(null);
  const textoFinalRef = useRef<HTMLDivElement>(null);
  const [movimientoReducido, setMovimientoReducido] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    const envoltura = envolturaRef.current;
    if (!video || !envoltura) return;

    // Accesibilidad: con animaciones reducidas el video se reproduce solo
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setMovimientoReducido(true);
      video.loop = true;
      video.play().catch(() => {});
      if (textoFinalRef.current) textoFinalRef.current.style.opacity = '1';
      return;
    }

    let objetivo = 0;
    let actual = 0;
    let visible = false;
    let rafId = 0;

    const medir = () => {
      const rect = envoltura.getBoundingClientRect();
      const recorrido = rect.height - window.innerHeight;
      if (recorrido <= 0) return;
      const progreso = Math.min(1, Math.max(0, -rect.top / recorrido));
      visible = rect.top < window.innerHeight && rect.bottom > 0;
      if (video.duration) objetivo = progreso * (video.duration - 0.04);
      if (textoInicioRef.current) textoInicioRef.current.style.opacity = String(Math.max(0, 1 - progreso * 3.2));
      if (textoFinalRef.current) textoFinalRef.current.style.opacity = String(Math.min(1, Math.max(0, (progreso - 0.72) / 0.22)));
    };

    // Suavizado: el tiempo real "persigue" al objetivo para que el scrub
    // no se sienta a saltos
    const ciclo = () => {
      if (visible && video.duration) {
        actual += (objetivo - actual) * 0.18;
        if (Math.abs(actual - video.currentTime) > 0.008) video.currentTime = actual;
      }
      rafId = requestAnimationFrame(ciclo);
    };

    window.addEventListener('scroll', medir, { passive: true });
    window.addEventListener('resize', medir);
    medir();
    rafId = requestAnimationFrame(ciclo);

    return () => {
      window.removeEventListener('scroll', medir);
      window.removeEventListener('resize', medir);
      cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <section
      ref={envolturaRef}
      className={`relative ${movimientoReducido ? 'h-screen' : 'h-[380vh]'}`}
      style={{ background: 'linear-gradient(to bottom, #FFDDB4, #F6CB9F)' }}
    >
      <div className="sticky top-0 h-screen flex items-center justify-center overflow-hidden">
        <video
          ref={videoRef}
          src="/videos/promo-caja.mp4"
          muted
          playsInline
          preload="auto"
          className="w-full max-h-[85vh] object-contain"
        />

        {/* Mensaje al inicio del recorrido */}
        <div ref={textoInicioRef} className="absolute inset-x-0 top-14 md:top-20 text-center px-4 pointer-events-none">
          <p className="font-heading text-3xl md:text-5xl font-bold text-pier-verde-oscuro drop-shadow-sm">
            Llévate 4 rebanadas…
          </p>
          <p className="text-sm md:text-base text-pier-verde-oscuro/70 mt-2">Sigue bajando</p>
        </div>

        {/* Cierre de la promo */}
        <div ref={textoFinalRef} className="absolute inset-x-0 bottom-12 md:bottom-16 text-center px-4 pointer-events-none" style={{ opacity: 0 }}>
          <p className="font-heading text-3xl md:text-5xl font-bold text-pier-verde-oscuro drop-shadow-sm">
            …y la caja va de regalo
          </p>
          <Link to="/productos"
            className="pointer-events-auto inline-flex items-center gap-2 mt-4 bg-pier-verde text-white px-8 py-3 rounded-full font-bold hover:bg-pier-verde-oscuro transition-colors shadow-lg presionable">
            Ver rebanadas
          </Link>
        </div>
      </div>
    </section>
  );
};

export default VideoScrollPromo;
