import React from 'react';
import { MapPin, Clock, Camera } from 'lucide-react';
import { Link } from 'react-router-dom';
import CinematicScroll from '../../components/UI/CinematicScroll';
import FloatingLines from '../../components/UI/FloatingLines';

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
    <div className="bg-pier-verde-oscuro">
      {/* Parte 1: Cinematic Scroll Experience */}
      <div className="relative">
        <CinematicScroll
          images={imagenesLocal}
          perspectives={perspectivas}
          height="500vh"
        />
        {/* FloatingLines overlay */}
        <div className="fixed inset-0 z-40 pointer-events-none opacity-20">
          <FloatingLines
            linesGradient={['#6b7c3e', '#8a9b5e', '#d4a574', '#556332']}
            enabledWaves={['top', 'bottom']}
            lineCount={[3, 3]}
            animationSpeed={0.2}
            interactive={false}
          />
        </div>
      </div>

      {/* Parte 2: Tour del Local (placeholder) */}
      <section className="relative z-30 py-20 px-4 overflow-hidden" style={{ background: 'linear-gradient(to bottom, #3a4423, #556332, #3a4423)' }}>
        {/* FloatingLines como fondo */}
        <div className="absolute inset-0 z-0 opacity-30">
          <FloatingLines
            linesGradient={['#6b7c3e', '#8a9b5e', '#556332', '#d4a574']}
            enabledWaves={['top', 'middle', 'bottom']}
            lineCount={[4, 3, 4]}
            animationSpeed={0.3}
            interactive={false}
          />
        </div>
        <div className="max-w-4xl mx-auto relative z-10">

          {/* Header de sección */}
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-heading font-bold text-white mb-4">
              Visita Nuestro Local
            </h2>
            <p className="text-pier-arena/70 max-w-2xl mx-auto">
              Un espacio pensado para ofrecerte la mejor experiencia
            </p>
          </div>

          {/* Placeholder para Tour 360° */}
          <div className="bg-white/10 backdrop-blur-sm rounded-2xl border border-pier-dorado/20 p-12 text-center mb-12">
            <div className="w-20 h-20 bg-pier-dorado/20 rounded-full flex items-center justify-center mx-auto mb-6">
              <Camera className="text-pier-dorado" size={40} />
            </div>
            <h3 className="text-2xl font-heading font-bold text-white mb-3">
              Tour Virtual 360°
            </h3>
            <p className="text-pier-arena/50 mb-6 max-w-md mx-auto">
              Componente pendiente.
            </p>
            <span className="inline-block px-4 py-2 bg-pier-dorado/20 text-pier-dorado rounded-full text-sm font-medium">
              En desarrollo
            </span>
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
                <span>Lun - Sáb: 9:00 AM - 8:00 PM</span>
              </div>
            </div>
          </div>

          {/* CTA */}
          <div className="text-center mt-12">
            <Link
              to="/contacto"
              className="inline-flex items-center gap-2 bg-pier-dorado text-white px-8 py-3 rounded-full font-bold hover:bg-pier-dorado-oscuro transition-colors shadow-lg"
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