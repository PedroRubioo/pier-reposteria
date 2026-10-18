import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Gift } from 'lucide-react';
import type { InicioPromo } from '../../sitio/bloques/inicio';

// Promo "4 rebanadas = caja de regalo": el video avanza con el scroll.
//
// La sección usa position: sticky (el pin con position: fixed se rompe
// dentro de las transiciones de página, que aplican transform). El video
// está codificado con todos los cuadros como keyframe para que el scrub
// sea instantáneo, y se presenta como una escena enmarcada sobre el tema
// del sitio, con la narrativa de la promo y una barra de progreso.
//
// Los textos y el botón salen del bloque inicio.promo (editor del sitio);
// el video no se edita. Con visible = false, Inicio no monta la sección.

interface PropsVideoScrollPromo {
  promo: InicioPromo;
}

const VideoScrollPromo = ({ promo }: PropsVideoScrollPromo) => {
  const envolturaRef = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const etapa1Ref = useRef<HTMLDivElement>(null);
  const etapa2Ref = useRef<HTMLDivElement>(null);
  const ctaRef = useRef<HTMLDivElement>(null);
  const barraRef = useRef<HTMLDivElement>(null);
  const [movimientoReducido, setMovimientoReducido] = useState(false);
  // El video pesa MB y vive muy por debajo del pliegue: no se descarga en el
  // arranque. Solo se le asigna src cuando la sección se acerca a la pantalla,
  // así la portada no paga ese peso en la primera carga.
  const [cargarVideo, setCargarVideo] = useState(false);

  useEffect(() => {
    const envoltura = envolturaRef.current;
    if (!envoltura || cargarVideo) return;

    // Sin IntersectionObserver (navegador viejo): se carga de una vez
    if (typeof IntersectionObserver === 'undefined') {
      setCargarVideo(true);
      return;
    }

    const observador = new IntersectionObserver(
      (entradas) => {
        if (entradas.some((e) => e.isIntersecting)) {
          setCargarVideo(true);
          observador.disconnect();
        }
      },
      // Dos pantallas de anticipación: llega cargado antes de verse
      { rootMargin: '200% 0px' }
    );
    observador.observe(envoltura);
    return () => observador.disconnect();
  }, [cargarVideo]);

  useEffect(() => {
    const video = videoRef.current;
    const envoltura = envolturaRef.current;
    if (!video || !envoltura || !cargarVideo) return;

    // Accesibilidad: con animaciones reducidas el video se reproduce solo
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setMovimientoReducido(true);
      video.loop = true;
      video.play().catch(() => {});
      if (etapa2Ref.current) etapa2Ref.current.style.opacity = '1';
      if (ctaRef.current) { ctaRef.current.style.opacity = '1'; ctaRef.current.style.pointerEvents = 'auto'; }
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
      const p = Math.min(1, Math.max(0, -rect.top / recorrido));
      visible = rect.top < window.innerHeight && rect.bottom > 0;
      if (video.duration) objetivo = p * (video.duration - 0.04);

      if (etapa1Ref.current) etapa1Ref.current.style.opacity = String(Math.max(0, 1 - p * 3.3));
      if (etapa2Ref.current) etapa2Ref.current.style.opacity = String(Math.min(1, Math.max(0, (p - 0.42) / 0.2)));
      if (ctaRef.current) {
        const oc = Math.min(1, Math.max(0, (p - 0.8) / 0.15));
        ctaRef.current.style.opacity = String(oc);
        ctaRef.current.style.pointerEvents = oc > 0.5 ? 'auto' : 'none';
      }
      if (barraRef.current) barraRef.current.style.width = `${p * 100}%`;
    };

    // Suavizado: el tiempo real "persigue" al objetivo para un scrub fluido
    const ciclo = () => {
      if (visible && video.duration) {
        actual += (objetivo - actual) * 0.18;
        if (Math.abs(actual - video.currentTime) > 0.008) video.currentTime = actual;
      }
      rafId = requestAnimationFrame(ciclo);
    };

    // Con preload="none" el navegador nunca pedía el video: sin duración no
    // hay a dónde mover el scrub y se quedaba en el poster. Al acercarse la
    // sección se descarga completo, y al conocer la duración se recalcula
    // la posición sin esperar al siguiente scroll.
    video.addEventListener('loadedmetadata', medir);
    if (video.readyState < HTMLMediaElement.HAVE_METADATA) video.load();

    window.addEventListener('scroll', medir, { passive: true });
    window.addEventListener('resize', medir);
    medir();
    rafId = requestAnimationFrame(ciclo);

    return () => {
      video.removeEventListener('loadedmetadata', medir);
      window.removeEventListener('scroll', medir);
      window.removeEventListener('resize', medir);
      cancelAnimationFrame(rafId);
    };
  }, [cargarVideo]);

  return (
    <section
      ref={envolturaRef}
      className={`relative bg-gradient-to-b from-pier-dorado-claro/50 via-pier-dorado-claro/80 to-pier-dorado-claro/50 ${movimientoReducido ? '' : 'h-[350vh]'}`}
    >
      <div className={`${movimientoReducido ? '' : 'sticky top-0 h-screen'} flex flex-col items-center justify-center gap-5 px-4 py-10 overflow-hidden`}>
        {/* Fondo Pier: puntitos artesanales, manchas difuminadas del tema y
            resplandor dorado detrás de la escena */}
        <div className="absolute inset-0 pointer-events-none"
          style={{ backgroundImage: 'radial-gradient(rgb(var(--pier-verde) / 0.20) 1.5px, transparent 1.5px)', backgroundSize: '26px 26px' }} />
        <div className="absolute -left-40 top-[12%] w-[30rem] h-[30rem] rounded-full bg-pier-verde/30 blur-3xl pointer-events-none" />
        <div className="absolute -right-40 bottom-[10%] w-[34rem] h-[34rem] rounded-full bg-pier-dorado/50 blur-3xl pointer-events-none" />
        <div className="absolute right-[15%] top-[6%] w-56 h-56 rounded-full bg-pier-verde-claro/40 blur-2xl pointer-events-none" />
        <div className="absolute inset-0 pointer-events-none" style={{ background: 'radial-gradient(ellipse 70% 55% at 50% 45%, rgb(var(--pier-dorado) / 0.35), transparent 70%)' }} />

        {/* Encabezado de la promo */}
        <div className="relative text-center">
          <span className="inline-flex items-center gap-1.5 bg-pier-dorado/15 text-pier-dorado-oscuro text-[11px] md:text-xs font-bold tracking-widest uppercase px-4 py-1.5 rounded-full">
            <Gift size={13} /> {promo.etiqueta}
          </span>
          <h2 className="font-heading text-3xl md:text-5xl font-bold text-pier-verde-oscuro mt-3">
            {promo.titulo}
          </h2>
        </div>

        {/* Escena enmarcada: el video avanza con tu scroll */}
        <div className="relative w-full max-w-5xl xl:max-w-6xl rounded-[2rem] overflow-hidden shadow-2xl ring-1 ring-pier-dorado/25 bg-[#FBD5AC]">
          {/* width/height reales del archivo: reservan la proporción y evitan
              que la caja salte al llegar el video (CLS). El poster se ve
              mientras tanto, y src solo aparece cuando la sección se acerca. */}
          <video
            ref={videoRef}
            {...(cargarVideo ? { src: '/videos/promo-caja.mp4' } : {})}
            poster="/videos/promo-caja-poster.webp"
            width={1280}
            height={592}
            muted
            playsInline
            preload={cargarVideo ? 'auto' : 'none'}
            aria-label="Animación de la promoción: arma tu caja Pier con 4 rebanadas"
            className="w-full h-auto block"
          />

          {/* Narrativa por etapas (el espacio libre del video es su lienzo) */}
          <div ref={etapa1Ref} className="absolute top-[8%] right-[5%] max-w-[46%] text-right pointer-events-none">
            <p className="font-heading text-xl sm:text-3xl md:text-4xl font-bold text-pier-verde-oscuro drop-shadow-sm leading-tight">
              {promo.texto_1}
            </p>
          </div>
          <div ref={etapa2Ref} className="absolute top-[8%] right-[5%] max-w-[46%] text-right pointer-events-none" style={{ opacity: 0 }}>
            <p className="font-heading text-xl sm:text-3xl md:text-4xl font-bold text-pier-verde-oscuro drop-shadow-sm leading-tight">
              {promo.texto_2}
            </p>
          </div>
          <div ref={ctaRef} className="absolute bottom-[7%] right-[5%]" style={{ opacity: 0, pointerEvents: 'none' }}>
            <Link to={promo.boton_enlace}
              className="inline-flex items-center gap-2 bg-pier-verde text-white px-7 py-3 rounded-full font-bold hover:bg-pier-verde-oscuro transition-colors shadow-lg presionable">
              {promo.boton_texto}
            </Link>
          </div>
        </div>

        {/* Progreso del recorrido */}
        {!movimientoReducido && (
          <div className="relative w-56 h-1.5 bg-pier-verde/10 rounded-full overflow-hidden">
            <div ref={barraRef} className="h-full rounded-full bg-gradient-to-r from-pier-dorado to-pier-verde" style={{ width: '0%' }} />
          </div>
        )}
      </div>
    </section>
  );
};

export default VideoScrollPromo;
