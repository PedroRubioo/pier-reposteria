import React, { useMemo } from 'react';
import { MapPin, Clock } from 'lucide-react';
import { Link } from 'react-router-dom';
import CinematicScroll from '../../components/UI/CinematicScroll';
import { useBloque, useContenidoSitio } from '../../sitio/ContenidoSitioProvider';
import SeccionEditable from '../../sitio/SeccionEditable';
import { POSICIONES_PERSPECTIVAS } from '../../sitio/bloques/conocenos';
import { urlImagen } from '../../sitio/imagenesLocales';

// La espiral 3D, sus frases y la tarjeta de visita salen del editor del sitio
// (bloques conocenos.*, Diseno_Editor_Sitio.md §3.2). Sin fotos publicadas,
// la espiral usa las fotos reales del sitio.

/** La espiral admite hasta 24 fotos (lista 0–24 del catálogo) */
const MAX_FOTOS_ESPIRAL = 24;
/** Cada foto ocupa 512 px de ancho en la textura de la espiral: no se pide más a Cloudinary */
const ANCHO_FOTO_ESPIRAL = 512;
const ANCHO_FONDO_VISITA = 1920;

const Conocenos: React.FC = () => {
  const { cargando } = useContenidoSitio();
  const galeria = useBloque('conocenos.galeria');
  const frases = useBloque('conocenos.perspectivas');
  const visita = useBloque('conocenos.visita');

  // useBloque devuelve el mismo objeto mientras el bloque no cambie: la
  // escena 3D solo se rehace cuando cambian las fotos
  const fotos = useMemo(
    () =>
      galeria
        .slice(0, MAX_FOTOS_ESPIRAL)
        .map((foto) => ({ url: urlImagen(foto.imagen, ANCHO_FOTO_ESPIRAL), alt: foto.alt }))
        .filter((foto) => foto.url !== ''),
    [galeria],
  );
  const imagenes = useMemo(() => fotos.map((foto) => foto.url), [fotos]);
  const perspectivas = useMemo(
    () =>
      frases.map((frase, i) => ({
        title: frase.titulo,
        description: frase.descripcion,
        position: POSICIONES_PERSPECTIVAS[i % POSICIONES_PERSPECTIVAS.length],
      })),
    [frases],
  );
  const descripciones = fotos.filter((foto) => foto.alt);
  const fondo = urlImagen(visita.fondo, ANCHO_FONDO_VISITA);

  // React 19 lleva el <title> al <head> mientras la página está montada
  const titulo = <title>Conócenos · Pier Repostería</title>;

  // La espiral precarga sus fotos al montar: se espera lo publicado
  if (cargando) return <div className="min-h-screen bg-[#1a1410]">{titulo}</div>;

  return (
    <div className="bg-[#1a1410]">
      {titulo}
      {/* Experiencia cinematográfica con las fotos reales del local (sin fotos no hay espiral) */}
      <SeccionEditable seccion="conocenos-recorrido" className="relative">
        {imagenes.length > 0 && (
          <CinematicScroll
            images={imagenes}
            perspectives={perspectivas}
            height="500vh"
            backgroundColor="#1a1410"
          />
        )}
        {/* La espiral es WebGL: los lectores de pantalla leen aquí qué muestra cada foto */}
        {descripciones.length > 0 && (
          <ul className="sr-only" aria-label="Fotos del recorrido">
            {descripciones.map((foto, index) => (
              <li key={index}>{foto.alt}</li>
            ))}
          </ul>
        )}
      </SeccionEditable>

      {/* Visita nuestro local: fondo con foto del local oscurecida */}
      <SeccionEditable seccion="conocenos-visita">
        <section className="relative py-20 px-4 overflow-hidden" style={{ zIndex: 56 }}>
          {fondo ? (
            <>
              <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url(${JSON.stringify(fondo)})` }} />
              <div className="absolute inset-0 bg-black/70" />
            </>
          ) : (
            <div className="absolute inset-0 bg-gradient-to-b from-pier-verde-oscuro via-[#3a4423] to-pier-verde-oscuro" />
          )}
          <div className="max-w-4xl mx-auto relative z-10">
            <div className="text-center mb-12 anim-aparicion">
              <h2 className="text-3xl md:text-4xl font-heading font-bold text-white mb-4">
                {visita.titulo}
              </h2>
              <p className="text-pier-arena/70 max-w-2xl mx-auto">
                {visita.subtitulo}
              </p>
            </div>

            {/* Info de sucursal */}
            <div className="max-w-lg mx-auto">
              <div className="bg-white/10 backdrop-blur-sm rounded-2xl border border-pier-dorado/20 p-6 hover:bg-white/15 transition-colors">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 bg-pier-dorado/20 rounded-xl flex items-center justify-center">
                    <MapPin className="text-pier-dorado" size={24} />
                  </div>
                  <div>
                    <h3 className="font-medium text-white">{visita.nombre}</h3>
                    <p className="text-sm text-pier-arena/60">{visita.ciudad}</p>
                  </div>
                </div>
                <p className="text-pier-arena/70 text-sm mb-4">
                  {visita.descripcion}
                </p>
                <div className="flex items-center gap-2 text-sm text-pier-arena/50">
                  <Clock size={16} />
                  <span>{visita.horario}</span>
                </div>
              </div>
            </div>

            {/* CTA */}
            <div className="text-center mt-12">
              <Link
                to="/contacto"
                className="inline-flex items-center gap-2 bg-pier-dorado text-white px-8 py-3 rounded-full font-bold hover:bg-pier-dorado-oscuro transition-colors shadow-lg presionable"
              >
                Contáctanos
              </Link>
            </div>
          </div>
        </section>
      </SeccionEditable>
    </div>
  );
};

export default Conocenos;
