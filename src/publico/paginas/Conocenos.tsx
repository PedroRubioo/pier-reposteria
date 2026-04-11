import React from 'react';
import { MapPin, Clock, Camera } from 'lucide-react';
import { Link } from 'react-router-dom';
import CinematicScroll from '../../components/UI/CinematicScroll';

// Imágenes placeholder - reemplazar con fotos reales del local
const imagenesLocal = [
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
  return (
    <div className="bg-gradient-to-b from-[#2D1B4E] to-pier-verde-oscuro">
      {/* Parte 1: Cinematic Scroll Experience */}
      <CinematicScroll
        images={imagenesLocal}
        perspectives={perspectivas}
        height="500vh"
      />

      {/* Parte 2: Tour del Local (placeholder) */}
      <section className="relative z-30 bg-gradient-to-b from-black via-gray-900 to-black py-20 px-4">
        <div className="max-w-4xl mx-auto">
          
          {/* Header de sección */}
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-light text-white mb-4">
              Visita Nuestro Local
            </h2>
            <p className="text-white/50 max-w-2xl mx-auto">
              Un espacio pensado para ofrecerte la mejor experiencia
            </p>
          </div>

          {/* Placeholder para Tour 360° */}
          <div className="bg-white/5 backdrop-blur-sm rounded-2xl border border-white/10 p-12 text-center mb-12">
            <div className="w-20 h-20 bg-white/10 rounded-full flex items-center justify-center mx-auto mb-6">
              <Camera className="text-white/60" size={40} />
            </div>
            <h3 className="text-2xl font-light text-white mb-3">
              Tour Virtual 360°
            </h3>
            <p className="text-white/40 mb-6 max-w-md mx-auto">
              Componente pendiente.
            </p>
            <span className="inline-block px-4 py-2 bg-white/10 text-white/60 rounded-full text-sm">
              En desarrollo
            </span>
          </div>

          {/* Info de sucursal */}
          <div className="max-w-lg mx-auto">
            <div className="bg-white/5 backdrop-blur-sm rounded-2xl border border-white/10 p-6 hover:bg-white/10 transition-colors">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 bg-pier-dorado/20 rounded-xl flex items-center justify-center">
                  <MapPin className="text-pier-dorado" size={24} />
                </div>
                <div>
                  <h3 className="font-medium text-white">Pier Repostería</h3>
                  <p className="text-sm text-white/50">Huejutla de Reyes, Hidalgo</p>
                </div>
              </div>
              <p className="text-white/60 text-sm mb-4">
                Nuestra repostería artesanal, especializada en pasteles personalizados y creaciones dulces para tus momentos especiales.
              </p>
              <div className="flex items-center gap-2 text-sm text-white/40">
                <Clock size={16} />
                <span>Lun - Sáb: 9:00 AM - 8:00 PM</span>
              </div>
            </div>
          </div>

          {/* CTA */}
          <div className="text-center mt-12">
            <Link
              to="/contacto"
              className="inline-flex items-center gap-2 bg-white text-black px-8 py-3 rounded-full font-medium hover:bg-white/90 transition-colors"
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