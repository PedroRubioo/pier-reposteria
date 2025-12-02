import { Award, ChevronRight, Clock, Heart, Star, TrendingUp } from 'lucide-react';
import React, { useEffect, useRef, useState, useCallback, useMemo, memo, lazy, Suspense } from 'react';
import { Link } from 'react-router-dom';
import { LazyMotion, domAnimation, m } from 'framer-motion';
import { gsap } from 'gsap';

import producto1 from '../assets/imgStatic/productos/producto1.jpg';
import producto2 from '../assets/imgStatic/productos/producto2.jpg';
import producto3 from '../assets/imgStatic/productos/producto3.jpg';
import producto4 from '../assets/imgStatic/productos/producto4.jpg';
import producto5 from '../assets/imgStatic/productos/producto5.jpg';
import producto6 from '../assets/imgStatic/productos/producto6.jpg';
import FloatingLines from '../../components/UI/FloatingLines';
import { CafeScrollAnimado3D } from '../../components/UI/CafeScrollAnimado3D';

// ✅ OPTIMIZACIÓN: Lazy loading solo para el carousel
const Carousel = lazy(() => import('../../components/UI/carousel'));

// ✅ Fallback ligero para Suspense (sin texto)
const CarouselSkeleton = () => (
  <div className="w-full h-full bg-gradient-to-br from-pier-verde/20 to-pier-dorado/20 animate-pulse rounded-xl" />
);

// ✅ OPTIMIZACIÓN: Componente Feature memoizado CON ANIMACIONES
const FeatureCard = memo(({ feature, index, isVisible }: any) => {
  const isEven = index % 2 === 0;
  
  return (
    <div
      data-feature-index={index}
      className={`group p-8 bg-white/90 rounded-2xl hover:shadow-2xl transition-all duration-700 hover:-translate-y-2 ${
        isVisible
          ? 'opacity-100 translate-x-0'
          : `opacity-0 ${isEven ? '-translate-x-20' : 'translate-x-20'}`
      }`}
    >
      <div className={`w-16 h-16 bg-gradient-to-br ${feature.color} rounded-xl flex items-center justify-center text-white mb-6 group-hover:scale-110 transition-transform`}>
        {feature.icon}
      </div>
      <h3 className="text-xl font-bold text-pier-verde-oscuro mb-3 group-hover:text-pier-dorado transition-colors">
        {feature.title}
      </h3>
      <p className="text-gray-600 leading-relaxed">{feature.description}</p>
    </div>
  );
});
FeatureCard.displayName = 'FeatureCard';

// ✅ OPTIMIZACIÓN: ProductSection CON ANIMACIONES
const ProductSection = memo(({ product, index, isVisible }: any) => {
  const isLeft = index % 2 === 0;
  
  return (
    <div 
      data-product-index={index}
      className={`relative h-[85vh] flex items-center overflow-hidden transition-all duration-1000 ${
        isVisible ? 'opacity-100' : 'opacity-0'
      }`}
      style={{ willChange: isVisible ? 'opacity, transform' : 'auto' }}
    >
      <div 
        className={`absolute inset-0 flex items-center ${isLeft ? 'justify-start pl-12' : 'justify-end pr-12'} transition-all duration-1000 ${
          isVisible ? 'translate-x-0' : isLeft ? '-translate-x-full' : 'translate-x-full'
        }`}
        style={{ willChange: isVisible ? 'transform' : 'auto' }}
      >
        <div className="relative p-2.5 bg-gradient-to-br from-pier-dorado via-pier-dorado-oscuro to-pier-dorado rounded-2xl shadow-xl hover:shadow-pier-dorado/50 transition-all duration-500 hover:scale-[1.02]">
          <img
            src={product.image}
            alt={product.title}
            loading="lazy"
            decoding="async"
            className="w-[45vw] h-[60vh] object-cover rounded-xl"
          />
        </div>
      </div>
      <div 
        className={`relative z-10 ${isLeft ? 'ml-auto mr-16 text-right' : 'ml-16 text-left'} transition-all duration-1000 delay-300 ${
          isVisible ? 'opacity-100 translate-x-0' : isLeft ? 'opacity-0 translate-x-20' : 'opacity-0 -translate-x-20'
        }`}
        style={{ willChange: isVisible ? 'opacity, transform' : 'auto' }}
      >
        <h3 className={`font-heading font-bold mb-4 ${product.titleSize}`} style={{ color: product.color }}>
          {product.title}
        </h3>
        <p className={`font-heading ${product.subtitleSize}`} style={{ color: product.subtitleColor, fontWeight: 300 }}>
          {product.subtitle}
        </p>
      </div>
    </div>
  );
});
ProductSection.displayName = 'ProductSection';

const Inicio: React.FC = () => {
  const [visibleProducts, setVisibleProducts] = useState<Set<number>>(new Set());
  const [visibleFeatures, setVisibleFeatures] = useState<Set<number>>(new Set());
  const [visibleCTA, setVisibleCTA] = useState(false);
  const [visibleSucursales, setVisibleSucursales] = useState<Set<number>>(new Set());
  const [testimonialsVisible, setTestimonialsVisible] = useState(false);
  const [sucursalesVisible, setSucursalesVisible] = useState(false);
  const [carouselVisible, setCarouselVisible] = useState(true);
  const productsRef = useRef<HTMLDivElement>(null);
  const testimonialsRef = useRef<HTMLDivElement>(null);
  const sucursalesRef = useRef<HTMLDivElement>(null);
  const carouselRef = useRef<HTMLElement>(null);

  // ✅ OPTIMIZACIÓN: Memoizar datos estáticos
  const slides = useMemo(() => [
    {
      image: producto1,
      title: 'Pasteles Artesanales',
      subtitle: 'Hechos con amor y los mejores ingredientes',
    },
    {
      image: producto2,
      title: 'Rosca Cielito Lindo',
      subtitle: 'Con glorias de Linares, un sabor único',
    },
    {
      image: producto3,
      title: 'Mostachón de maracuyá',
      subtitle: 'Explosión tropical en cada bocado',
    },
    {
      image: producto4,
      title: 'Postres Cuchareables',
      subtitle: 'Deliciosos y prácticos para disfrutar',
    },
    {
      image: producto5,
      title: 'Cafetería Artesanal',
      subtitle: 'Sodas italianas y bebidas especiales',
    },
  ], []);

  const slideData = useMemo(() => slides.map(slide => ({
    title: slide.title,
    button: "Ver Productos",
    src: slide.image,
    subtitle: slide.subtitle
  })), [slides]);

  const features = useMemo(() => [
    {
      icon: <Award className="w-8 h-8" />,
      title: 'Calidad Premium',
      description: 'Ingredientes seleccionados de la más alta calidad',
      color: 'from-pier-dorado to-pier-dorado-oscuro',
    },
    {
      icon: <Clock className="w-8 h-8" />,
      title: 'Entrega Rápida',
      description: 'Recoge tu pedido en 24-48 horas',
      color: 'from-pier-verde to-pier-verde-oscuro',
    },
    {
      icon: <Heart className="w-8 h-8" />,
      title: 'Hecho con Amor',
      description: 'Cada producto es elaborado artesanalmente',
      color: 'from-pink-500 to-red-500',
    },
    {
      icon: <Star className="w-8 h-8" />,
      title: '15+ Años',
      description: 'Experiencia y tradición en cada bocado',
      color: 'from-yellow-400 to-amber-500',
    },
  ], []);

  const testimonials = useMemo(() => [
    {
      name: 'María González',
      rating: 5,
      comment: 'Los mejores pasteles de Huejutla! El Mostachón de Maracuyá es increíble.',
      date: 'Hace 2 días',
    },
    {
      name: 'Carlos Ramírez',
      rating: 5,
      comment: 'Excelente servicio y calidad. La Rosca Cielito Lindo superó mis expectativas.',
      date: 'Hace 1 semana',
    },
    {
      name: 'Ana Martínez',
      rating: 5,
      comment: 'Pedí un pastel personalizado y quedó hermoso. Muy recomendado.',
      date: 'Hace 2 semanas',
    },
  ], []);

  const productsShowcase = useMemo(() => [
    { image: producto3, title: 'Pays', subtitle: 'Los favoritos', titleSize: 'text-8xl md:text-9xl', subtitleSize: 'text-3xl md:text-4xl', color: '#c54d62', subtitleColor: '#9ca3af' },
    { image: producto2, title: 'Panques', subtitle: 'y roscas', titleSize: 'text-7xl md:text-8xl', subtitleSize: 'text-4xl md:text-5xl', color: '#c54d62', subtitleColor: '#c54d62' },
    { image: producto4, title: 'Bocadillos', subtitle: 'y canapés', titleSize: 'text-7xl md:text-8xl', subtitleSize: 'text-4xl md:text-5xl', color: '#d4a5ad', subtitleColor: '#c54d62' },
    { image: producto4, title: 'Postres', subtitle: 'cuchareables', titleSize: 'text-6xl md:text-7xl', subtitleSize: 'text-4xl md:text-5xl', color: '#c54d62', subtitleColor: '#d4a5ad' },
    { image: producto5, title: 'Cafetería', subtitle: 'Sodas italianas', titleSize: 'text-7xl md:text-8xl', subtitleSize: 'text-3xl md:text-4xl', color: '#c54d62', subtitleColor: '#9ca3af' },
    { image: producto6, title: 'Pasteles', subtitle: 'Especiales', titleSize: 'text-8xl md:text-9xl', subtitleSize: 'text-3xl md:text-4xl', color: '#c54d62', subtitleColor: '#9ca3af' },
  ], []);

  const observerConfig = useMemo(() => ({ 
    threshold: 0,
    rootMargin: '0px 0px 0px 0px'
  }), []);

  useEffect(() => {
    console.log('📊 ESTADO ACTUAL:', {
      carouselVisible,
      testimonialsVisible
    });
  }, [carouselVisible, testimonialsVisible]);

  const handleIntersection = useCallback((entries: IntersectionObserverEntry[]) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        const index = Number(entry.target.getAttribute('data-product-index'));
        if (!isNaN(index)) {
          setVisibleProducts((prev) => new Set([...prev, index]));
        }

        const featureIndex = Number(entry.target.getAttribute('data-feature-index'));
        if (!isNaN(featureIndex)) {
          setVisibleFeatures((prev) => new Set([...prev, featureIndex]));
        }

        if (entry.target.hasAttribute('data-testimonials-section')) {
          setTestimonialsVisible(true);
        }

        if (entry.target.hasAttribute('data-sucursales-section')) {
          setSucursalesVisible(true);
        }

        if (entry.target.hasAttribute('data-cta')) {
          setVisibleCTA(true);
        }

        if (entry.target.hasAttribute('data-carousel-section')) {
          console.log('🟢 CAROUSEL VISIBLE - Montando FloatingLines (Carousel siempre en DOM)');
          setCarouselVisible(true);
        }
      } else {
        const index = Number(entry.target.getAttribute('data-product-index'));
        if (!isNaN(index)) {
          setVisibleProducts((prev) => {
            const newSet = new Set(prev);
            newSet.delete(index);
            return newSet;
          });
        }

        const featureIndex = Number(entry.target.getAttribute('data-feature-index'));
        if (!isNaN(featureIndex)) {
          setVisibleFeatures((prev) => {
            const newSet = new Set(prev);
            newSet.delete(featureIndex);
            return newSet;
          });
        }

        if (entry.target.hasAttribute('data-testimonials-section')) {
          setTestimonialsVisible(false);
        }

        if (entry.target.hasAttribute('data-sucursales-section')) {
          setSucursalesVisible(false);
        }

        if (entry.target.hasAttribute('data-cta')) {
          setVisibleCTA(false);
        }

        if (entry.target.hasAttribute('data-carousel-section')) {
          console.log('🔴 CAROUSEL NO VISIBLE - Desmontando FloatingLines (Carousel permanece en DOM)');
          setCarouselVisible(false);
        }
      }
    });
  }, []);

  useEffect(() => {
    const observer = new IntersectionObserver(handleIntersection, observerConfig);

    const elementsToObserve = document.querySelectorAll(
      '[data-product-index], [data-feature-index], [data-testimonials-section], [data-cta], [data-sucursales-section], [data-carousel-section]'
    );
    elementsToObserve.forEach((el) => observer.observe(el));

    return () => {
      observer.disconnect();
    };
  }, [handleIntersection, observerConfig]);

  return (
    <div className="relative min-h-screen bg-white overflow-hidden">
      {/* ✨ FONDO ARENA - Blurred Gradient */}
      <div className="fixed top-0 left-0 z-0 h-full w-full bg-white pointer-events-none">
        <div 
          className="absolute bottom-auto left-auto right-0 top-0 h-[800px] w-[800px] -translate-x-[50%] translate-y-[20%] rounded-full opacity-50 blur-[80px]"
          style={{ backgroundColor: 'rgb(245, 222, 179)' }}
        />
      </div>

      {/* Contenedor de todo el contenido */}
      <div className="relative z-20">
        {/* ✅ CAROUSEL SIEMPRE VISIBLE - SOLO FL SE DESMONTA */}
        <section 
          ref={carouselRef}
          data-carousel-section
          className="relative h-[750px] overflow-hidden bg-black"
        >
          {/* FloatingLines solo si el carousel está visible en viewport */}
          {carouselVisible && (
            <div className="absolute inset-0 z-0">
              <FloatingLines 
                linesGradient={['#8ba84e', '#6b7c3e', '#d4a574', '#e0bb8f', '#f5deb3', '#d4a574']}
                enabledWaves={['top', 'middle', 'bottom']}
                lineCount={[5, 5, 5]}
                lineDistance={[8, 6, 4]}
                topWavePosition={{ x: 10.0, y: 0.5, rotate: -0.4 }}
                middleWavePosition={{ x: 5.0, y: 0.0, rotate: 0.2 }}
                bottomWavePosition={{ x: 2.0, y: -0.7, rotate: -1 }}
                bendRadius={5.0}
                bendStrength={-0.5}
                interactive={true}
                parallax={true}
                parallaxStrength={0.2}
                animationSpeed={1}
                mouseDamping={0.05}
                mixBlendMode="screen"
              />
            </div>
          )}

          {/* Carousel SIEMPRE renderizado - NO se desmonta nunca */}
          <div className="absolute inset-0 z-10 flex items-end justify-center pb-4">
            <div className="w-[95%] h-[90%]">
              <Suspense fallback={<CarouselSkeleton />}>
                <Carousel slides={slideData} />
              </Suspense>
            </div>
          </div>
        </section>

        <div className="h-2 bg-gradient-to-r from-pier-verde via-pier-verde-oscuro to-pier-verde"></div>

        {/* 🆕 NUEVA SECCIÓN: Café 3D Scroll */}
        <CafeScrollAnimado3D />

        <div className="h-2 bg-gradient-to-r from-pier-verde via-pier-verde-oscuro to-pier-verde"></div>

        {/* ✨ SECCIÓN FEATURES */}
        <section className="py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-16">
              <h2 className="text-4xl md:text-5xl font-heading font-bold text-pier-verde-oscuro mb-4">
                ¿Por qué elegirnos?
              </h2>
              <p className="text-lg text-gray-600 max-w-2xl mx-auto">
                Nos dedicamos a crear experiencias memorables con cada producto
              </p>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
              {features.map((feature, index) => {
                const isEven = index % 2 === 0;
                const isVisible = visibleFeatures.has(index);
                
                return (
                  <div
                    key={index}
                    data-feature-index={index}
                    className={`group p-8 bg-white/90 rounded-2xl hover:shadow-2xl transition-all duration-700 hover:-translate-y-2 ${
                      isVisible
                        ? 'opacity-100 translate-x-0'
                        : `opacity-0 ${isEven ? '-translate-x-20' : 'translate-x-20'}`
                    }`}
                  >
                    <div className={`w-16 h-16 bg-gradient-to-br ${feature.color} rounded-xl flex items-center justify-center text-white mb-6 group-hover:scale-110 transition-transform`}>
                      {feature.icon}
                    </div>
                    <h3 className="text-xl font-bold text-pier-verde-oscuro mb-3 group-hover:text-pier-dorado transition-colors">
                      {feature.title}
                    </h3>
                    <p className="text-gray-600 leading-relaxed">{feature.description}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* PRODUCTOS SHOWCASE */}
        <section className="py-20" ref={productsRef}>
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-16">
            <div className="text-center">
              <div className="inline-flex items-center space-x-2 bg-pier-verde/10 px-6 py-2 rounded-full mb-6">
                <TrendingUp className="text-pier-verde" size={20} />
                <span className="text-pier-verde font-semibold">Productos Estrella</span>
              </div>
              <h2 className="text-4xl md:text-5xl font-heading font-bold text-pier-verde-oscuro mb-4">
                Nuestros Favoritos
              </h2>
              <p className="text-lg text-gray-600 max-w-2xl mx-auto">
                Los productos más vendidos y amados por nuestros clientes
              </p>
            </div>
          </div>

          <LazyMotion features={domAnimation} strict>
            <div className="space-y-0">
              {productsShowcase.map((product, index) => (
                <ProductSection
                  key={index}
                  product={product}
                  index={index}
                  isVisible={visibleProducts.has(index)}
                />
              ))}
            </div>
          </LazyMotion>

          <div className="text-center mt-20">
            <Link to="/login" className="btn-secondary group inline-flex items-center">
              Ver Todos los Productos
              <ChevronRight className="ml-2 group-hover:translate-x-2 transition-transform" size={20} />
            </Link>
          </div>
        </section>

        {/* TESTIMONIOS */}
        <section className="py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-16">
              <h2 className="text-4xl md:text-5xl font-heading font-bold text-pier-verde-oscuro mb-4">
                Lo que dicen nuestros clientes
              </h2>
              <p className="text-lg text-gray-600">
                Testimonios reales de personas que aman nuestros productos
              </p>
            </div>

            <div className="grid md:grid-cols-3 gap-8" data-testimonials-section ref={testimonialsRef}>
              {testimonials.map((testimonial, index) => {
                return (
                  <div
                    key={index}
                    className={`bg-white/90 p-8 rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-700 hover:-translate-y-2 ${
                      testimonialsVisible
                        ? 'opacity-100 translate-y-0 scale-100'
                        : 'opacity-0 translate-y-32 scale-95'
                    }`}
                  >
                    <div className="flex items-center mb-4">
                      {[...Array(testimonial.rating)].map((_, i) => (
                        <Star key={i} className="text-yellow-400 fill-yellow-400" size={20} />
                      ))}
                    </div>
                    <p className="text-gray-700 mb-6 italic leading-relaxed">
                      "{testimonial.comment}"
                    </p>
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-bold text-pier-verde-oscuro">{testimonial.name}</p>
                        <p className="text-sm text-gray-500">{testimonial.date}</p>
                      </div>
                      <div className="w-12 h-12 bg-gradient-to-br from-pier-dorado to-pier-dorado-oscuro rounded-full flex items-center justify-center text-white font-bold text-xl">
                        {testimonial.name.charAt(0)}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="py-20 px-4 sm:px-6 lg:px-8">
          <div className="max-w-4xl mx-auto">
            <div 
              data-cta
              className={`relative bg-gradient-to-br from-pier-verde via-pier-verde-oscuro to-pier-verde rounded-3xl p-12 md:p-16 text-center overflow-hidden transition-all duration-700 ${
                visibleCTA
                  ? 'opacity-100 scale-100'
                  : 'opacity-0 scale-90'
              }`}
            >
              <div className="relative z-10">
                <h2 className="text-4xl md:text-5xl font-heading font-bold text-white mb-6">
                  ¿Listo para tu próxima celebración?
                </h2>
                <p className="text-xl text-pier-arena mb-8 max-w-2xl mx-auto">
                  Haz tu pedido online y recógelo en sucursal. Calidad garantizada en cada bocado.
                </p>
                <div className="flex flex-col sm:flex-row gap-4 justify-center">
                  <Link to="/registro" className="bg-white text-pier-verde px-8 py-4 rounded-full font-bold hover:scale-105 transition-transform shadow-2xl inline-block">
                    Hacer un Pedido Ahora
                  </Link>
                  <button className="border-2 border-white text-white px-8 py-4 rounded-full font-bold hover:bg-white/10 transition-all">
                    Ver Catálogo Completo
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SUCURSALES */}
        <section className="py-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid md:grid-cols-2 gap-8" data-sucursales-section ref={sucursalesRef}>
              {[
                {
                  emoji: '🍰',
                  title: 'Sucursal Repostería',
                  subtitle: 'Especializada en pasteles',
                  address: 'Calle Allende, Col. Tahuizán, Huejutla de Reyes',
                  hours: 'Lun - Dom: 9:00 AM - 8:00 PM',
                  bgColor: 'bg-pier-verde',
                },
                {
                  emoji: '☕',
                  title: 'Sucursal Cafetería',
                  subtitle: 'Café y sodas italianas',
                  address: 'Huejutla de Reyes, Hidalgo',
                  hours: 'Lun - Dom: 10:00 AM - 9:00 PM',
                  bgColor: 'bg-pier-dorado',
                },
              ].map((sucursal, index) => {
                const isEven = index % 2 === 0;
                
                return (
                  <div
                    key={index}
                    className={`${sucursal.bgColor} text-white p-8 rounded-2xl shadow-xl transition-all duration-700 ${
                      sucursalesVisible
                        ? 'opacity-100 translate-x-0'
                        : `opacity-0 ${isEven ? '-translate-x-32' : 'translate-x-32'}`
                    }`}
                  >
                    <div className="flex items-center space-x-4 mb-4">
                      <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center text-3xl">
                        {sucursal.emoji}
                      </div>
                      <div>
                        <h3 className="text-2xl font-bold font-heading">{sucursal.title}</h3>
                        <p className={index === 0 ? 'text-pier-arena-oscuro' : 'text-white/80'}>{sucursal.subtitle}</p>
                      </div>
                    </div>
                    <p className={index === 0 ? 'text-pier-arena mb-4' : 'text-white/90 mb-4'}>
                      {sucursal.address}
                    </p>
                    <p className="text-white font-semibold">{sucursal.hours}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};

export default Inicio;