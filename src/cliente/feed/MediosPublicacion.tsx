import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, ImageOff } from 'lucide-react';
import { PRESIONABLE } from '../movimiento/clases';
import type { MedioPublicacion } from './tipos';
import { srcDe, srcsetDe } from './imagenes';
import { useMovimientoReducido } from './useMovimientoReducido';

// Fotos y videos de una publicación. Una sola foto va a todo el ancho de la
// tarjeta; varias van en un carrusel que se desliza con el dedo, con
// flechas, puntos y contador. Los videos se reproducen solos y en silencio
// solo mientras se ven al menos al 60 %, y nunca con movimiento reducido.

/** Ancho con que se ve la tarjeta: el navegador elige la foto justa del srcset */
const TAMANOS = '(min-width: 704px) 640px, calc(100vw - 32px)';
/** Parte visible del video para que arranque solo */
const VISIBLE_PARA_REPRODUCIR = 0.6;

/** Proporción ancho/alto acotada entre 4:5 vertical y 1.91:1 horizontal, como las redes */
const proporcionDe = (medio: MedioPublicacion): number | null =>
  medio.ancho && medio.alto ? Math.min(1.91, Math.max(0.8, medio.ancho / medio.alto)) : null;

function ImagenFeed({ medio, alt, contener = false }: { medio: MedioPublicacion; alt: string; contener?: boolean }) {
  const [fallo, setFallo] = useState(false);

  if (fallo) {
    return (
      <div className="flex h-full min-h-48 w-full items-center justify-center text-gray-400">
        <ImageOff size={28} aria-hidden="true" />
        <span className="sr-only">{alt}: no se pudo cargar</span>
      </div>
    );
  }

  const srcSet = srcsetDe(medio.url);
  return (
    <img
      src={srcDe(medio.url)}
      srcSet={srcSet}
      sizes={srcSet ? TAMANOS : undefined}
      alt={alt}
      width={medio.ancho ?? undefined}
      height={medio.alto ?? undefined}
      loading="lazy"
      decoding="async"
      draggable={false}
      onError={() => setFallo(true)}
      className={`block h-full w-full ${contener ? 'object-contain' : 'object-cover'}`}
    />
  );
}

function VideoFeed({ medio, etiqueta }: { medio: MedioPublicacion; etiqueta: string }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const reducido = useMovimientoReducido();
  // Si la persona lo pausó (o ya terminó), no vuelve a arrancar solo
  const pausadoPorPersona = useRef(false);
  const pausaPropia = useRef(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || reducido || typeof IntersectionObserver === 'undefined') return;
    // La reproducción automática solo se permite en silencio
    video.muted = true;
    const observador = new IntersectionObserver(
      ([entrada]) => {
        if (entrada.intersectionRatio >= VISIBLE_PARA_REPRODUCIR) {
          if (video.paused && !pausadoPorPersona.current) {
            video.play().catch(() => {
              // el navegador no lo permitió: queda el póster con sus controles
            });
          }
        } else if (!video.paused) {
          pausaPropia.current = true;
          video.pause();
        }
      },
      { threshold: [0, VISIBLE_PARA_REPRODUCIR] },
    );
    observador.observe(video);
    return () => observador.disconnect();
  }, [reducido]);

  return (
    <video
      ref={videoRef}
      src={medio.url}
      poster={medio.poster_url ?? undefined}
      preload="metadata"
      playsInline
      muted
      controls
      aria-label={etiqueta}
      onPlay={() => {
        pausadoPorPersona.current = false;
      }}
      onPause={() => {
        if (pausaPropia.current) pausaPropia.current = false;
        else pausadoPorPersona.current = true;
      }}
      className="block h-full w-full bg-black object-contain"
    />
  );
}

function MedioUnico({ medio }: { medio: MedioPublicacion }) {
  const proporcion = proporcionDe(medio);
  const esVideo = medio.tipo === 'video';
  // Sin medidas, la foto toma su alto natural en vez de recortarse
  return (
    <div
      className={esVideo ? 'bg-black' : 'bg-pier-arena'}
      style={proporcion ? { aspectRatio: proporcion } : esVideo ? { aspectRatio: 16 / 9 } : undefined}
    >
      {esVideo ? (
        <VideoFeed medio={medio} etiqueta="Video de la publicación" />
      ) : (
        <ImagenFeed medio={medio} alt="Foto de la publicación" />
      )}
    </div>
  );
}

function Carrusel({ medios }: { medios: MedioPublicacion[] }) {
  const pistaRef = useRef<HTMLDivElement>(null);
  const [actual, setActual] = useState(0);
  const reducido = useMovimientoReducido();
  const total = medios.length;
  // Todas las diapositivas comparten la proporción de la primera
  const proporcion = proporcionDe(medios[0]) ?? 1;

  const nombre = (medio: MedioPublicacion, i: number) => `${medio.tipo === 'video' ? 'Video' : 'Foto'} ${i + 1} de ${total}`;

  const irA = (indice: number) => {
    const pista = pistaRef.current;
    if (!pista || indice < 0 || indice >= total) return;
    pista.scrollTo({ left: indice * pista.clientWidth, behavior: reducido ? 'instant' : 'smooth' });
  };

  const alDesplazar = () => {
    const pista = pistaRef.current;
    if (!pista || pista.clientWidth === 0) return;
    const indice = Math.round(pista.scrollLeft / pista.clientWidth);
    setActual(Math.min(total - 1, Math.max(0, indice)));
  };

  // PRESIONABLE compone su escala con el -translate-y-1/2 (un solo transform):
  // la flecha ya no brinca al presionarla
  const claseFlecha = `absolute top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-gray-800 shadow-md hover:bg-white aria-disabled:cursor-default aria-disabled:opacity-40 ${PRESIONABLE}`;

  return (
    <div role="region" aria-roledescription="carrusel" aria-label={`${total} fotos y videos de la publicación`}>
      <div className="relative">
        <div
          ref={pistaRef}
          onScroll={alDesplazar}
          className="flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          style={{ aspectRatio: proporcion }}
        >
          {medios.map((medio, i) => {
            const propia = proporcionDe(medio);
            // Si su forma es muy distinta a la del carrusel, se muestra completa en vez de recortarla
            const contener = propia !== null && Math.abs(propia - proporcion) / proporcion > 0.12;
            return (
              <div
                key={medio.id}
                role="group"
                aria-roledescription="diapositiva"
                aria-label={nombre(medio, i)}
                className={`h-full w-full shrink-0 snap-center snap-always ${medio.tipo === 'video' ? 'bg-black' : 'bg-pier-arena'}`}
              >
                {medio.tipo === 'video' ? (
                  <VideoFeed medio={medio} etiqueta={nombre(medio, i)} />
                ) : (
                  <ImagenFeed medio={medio} alt={nombre(medio, i)} contener={contener} />
                )}
              </div>
            );
          })}
        </div>

        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-3 top-3 rounded-full bg-black/60 px-2.5 py-1 text-xs font-semibold text-white"
        >
          {actual + 1}/{total}
        </span>
        {/* En los extremos la flecha se atenúa sin desaparecer: el foco del teclado no se pierde */}
        <button
          type="button"
          aria-label="Anterior"
          aria-disabled={actual === 0}
          onClick={() => irA(actual - 1)}
          className={`${claseFlecha} left-2`}
        >
          <ChevronLeft size={20} aria-hidden="true" />
        </button>
        <button
          type="button"
          aria-label="Siguiente"
          aria-disabled={actual === total - 1}
          onClick={() => irA(actual + 1)}
          className={`${claseFlecha} right-2`}
        >
          <ChevronRight size={20} aria-hidden="true" />
        </button>
      </div>

      <div className="flex flex-wrap justify-center pt-1.5">
        {medios.map((medio, i) => (
          <button
            key={medio.id}
            type="button"
            aria-label={`Ver ${nombre(medio, i).toLowerCase()}`}
            aria-current={i === actual ? 'true' : undefined}
            onClick={() => irA(i)}
            className="flex h-6 w-6 items-center justify-center rounded-full"
          >
            {/* El activo cambia de color y crece con scale (sin animar el ancho) */}
            <span
              aria-hidden="true"
              className={`block h-2 w-2 rounded-full transition-colors duration-300 motion-safe:transition-[background-color,transform] ${
                i === actual ? 'scale-125 bg-pier-verde' : 'bg-gray-300'
              }`}
            />
          </button>
        ))}
      </div>
    </div>
  );
}

export default function MediosPublicacion({ medios }: { medios: MedioPublicacion[] }) {
  if (medios.length === 0) return null;
  return medios.length === 1 ? <MedioUnico medio={medios[0]} /> : <Carrusel medios={medios} />;
}
