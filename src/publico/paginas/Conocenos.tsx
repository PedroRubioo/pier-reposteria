import React, { useState, useEffect } from 'react';
import { MapPin, Clock } from 'lucide-react';
import { Link } from 'react-router-dom';
import CinematicScroll from '../../components/UI/CinematicScroll';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

// Respaldo visual mientras dirección no haya subido fotos del local
const imagenesRespaldo = [
  'https://picsum.photos/seed/bakery1/800/600',
  'https://picsum.photos/seed/bakery2/800/600',
  'https://picsum.photos/seed/bakery3/800/600',
  'https://picsum.photos/seed/bakery4/800/600',
  'https://picsum.photos/seed/bakery5/800/600',
  'https://picsum.photos/seed/bakery6/800/600',
  'https://picsum.photos/seed/bakery7/800/600',
  'https://picsum.photos/seed/bakery8/800/600',
];

const perspectivas = [
  { title: 'Bienvenido a Pier', description: 'Donde la dulzura cobra vida', position: 'top' as const },
  { title: 'Nuestro Espacio', description: 'Diseñado para crear momentos especiales', position: 'center' as const },
  { title: 'Tradición Artesanal', description: 'En cada creación que preparamos', position: 'center' as const },
  { title: 'Momentos Dulces', description: 'Que perduran en el corazón', position: 'center' as const },
  { title: 'Te Esperamos', description: 'Ven a conocer nuestra repostería', position: 'bottom' as const },
];

const Conocenos: React.FC = () => {
  // La galería y el fondo los administra Dirección General (Galería del Local)
  const [imagenes, setImagenes] = useState<string[]>(imagenesRespaldo);
  const [fondo, setFondo] = useState<string | null>(null);
  const [listo, setListo] = useState(false);

  useEffect(() => {
    fetch(`${API_URL}/api/configuracion/nosotros`)
      .then(r => r.json())
      .then(data => {
        if (data.success && data.config) {
          try {
            const cruda = data.config.galeria_local;
            const galeria = typeof cruda === 'string' ? JSON.parse(cruda) : cruda;
            if (Array.isArray(galeria) && galeria.length > 0) {
              const urls = galeria
                .map((x: { url?: string } | string) => (typeof x === 'string' ? x : x.url))
                .filter((u): u is string => typeof u === 'string' && u.startsWith('http'));
              if (urls.length > 0) setImagenes(urls);
            }
          } catch { /* se queda el respaldo */ }
          const f = data.config.fondo_conocenos;
          if (typeof f === 'string' && f.startsWith('http')) setFondo(f);
        }
      })
      .catch(() => {})
      .finally(() => setListo(true));
  }, []);

  // El carrusel precarga sus imágenes al montar: se espera la configuración
  if (!listo) return <div className="min-h-screen bg-[#1a1410]" />;

  return (
    <div className="bg-[#1a1410]">
      {/* Experiencia cinematográfica con las fotos reales del local */}
      <div className="relative">
        <CinematicScroll
          images={imagenes}
          perspectives={perspectivas}
          height="500vh"
          backgroundColor="#1a1410"
        />
      </div>

      {/* Visita nuestro local: fondo con foto del local oscurecida */}
      <section className="relative py-20 px-4 overflow-hidden" style={{ zIndex: 56 }}>
        {fondo ? (
          <>
            <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url(${fondo})` }} />
            <div className="absolute inset-0 bg-black/70" />
          </>
        ) : (
          <div className="absolute inset-0 bg-gradient-to-b from-pier-verde-oscuro via-[#3a4423] to-pier-verde-oscuro" />
        )}
        <div className="max-w-4xl mx-auto relative z-10">
          <div className="text-center mb-12 anim-aparicion">
            <h2 className="text-3xl md:text-4xl font-heading font-bold text-white mb-4">
              Visita Nuestro Local
            </h2>
            <p className="text-pier-arena/70 max-w-2xl mx-auto">
              Un espacio pensado para ofrecerte la mejor experiencia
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
                  <h3 className="font-medium text-white">Pier Repostería</h3>
                  <p className="text-sm text-pier-arena/60">Huejutla de Reyes, Hidalgo</p>
                </div>
              </div>
              <p className="text-pier-arena/70 text-sm mb-4">
                Nuestra repostería artesanal, especializada en pasteles personalizados y creaciones dulces para tus momentos especiales.
              </p>
              <div className="flex items-center gap-2 text-sm text-pier-arena/50">
                <Clock size={16} />
                <span>Todos los días: 8:00 AM - 9:00 PM</span>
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
    </div>
  );
};

export default Conocenos;
