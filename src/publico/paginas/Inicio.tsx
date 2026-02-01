import { Award, ChevronRight, Clock, Heart, Star, TrendingUp } from 'lucide-react';
import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';

import producto1 from '../assets/imgStatic/productos/producto1.jpg';
import producto2 from '../assets/imgStatic/productos/producto2.jpg';
import producto3 from '../assets/imgStatic/productos/producto3.jpg';
import producto4 from '../assets/imgStatic/productos/producto4.jpg';
import producto5 from '../assets/imgStatic/productos/producto5.jpg';
import producto6 from '../assets/imgStatic/productos/producto6.jpg';
import CarouselExpandido from '../../components/UI/CarouselExpandido';
import { CafeScrollAnimado3D } from '../../components/UI/CafeScrollAnimado3D';
import ScrollStackSection, { ScrollStackItem } from '../../components/UI/ScrollStack';

const Inicio: React.FC = () => {
  const [visibleFeatures, setVisibleFeatures] = useState<Set<number>>(new Set());
  const [visibleCTA, setVisibleCTA] = useState(false);
  const [testimonialsVisible, setTestimonialsVisible] = useState(false);
  const [sucursalesVisible, setSucursalesVisible] = useState(false);
  const testimonialsRef = useRef<HTMLDivElement>(null);
  const sucursalesRef = useRef<HTMLDivElement>(null);

  // Datos del carousel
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

  // Features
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

  // Testimonios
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

  // Productos para ScrollStack
  const productsShowcase = useMemo(() => [
    { 
      image: producto3, 
      title: 'Pays', 
      subtitle: 'Los favoritos de la casa',
      description: 'Deliciosos pays de queso con diferentes toppings: piña, plátano, manzana y más.',
      price: 'Desde $400',
      bgGradient: 'from-amber-50 to-orange-100'
    },
    { 
      image: producto2, 
      title: 'Panques y Roscas', 
      subtitle: 'Tradición en cada bocado',
      description: 'Nuestra famosa Rosca Cielito Lindo con glorias de Linares, única en la región.',
      price: 'Desde $280',
      bgGradient: 'from-pink-50 to-rose-100'
    },
    { 
      image: producto4, 
      title: 'Postres Cuchareables', 
      subtitle: 'Prácticos y deliciosos',
      description: 'Perfectos para cualquier ocasión: tiramisú, tres leches en vaso, y más.',
      price: 'Desde $65',
      bgGradient: 'from-purple-50 to-indigo-100'
    },
    { 
      image: producto5, 
      title: 'Cafetería', 
      subtitle: 'Sodas italianas y más',
      description: 'Disfruta de nuestras bebidas artesanales: café de especialidad, frappes y sodas.',
      price: 'Desde $30',
      bgGradient: 'from-teal-50 to-cyan-100'
    },
    { 
      image: producto6, 
      title: 'Pasteles Especiales', 
      subtitle: 'Para momentos únicos',
      description: 'Tres leches, chocolate, zanahoria y más. Personalizados para tu celebración.',
      price: 'Desde $225',
      bgGradient: 'from-pier-arena to-amber-50'
    },
    { 
      image: producto1, 
      title: 'Cheesecakes', 
      subtitle: 'Cremosidad perfecta',
      description: 'Oreo, Ferrero, Snickers, Zarzamora y más sabores irresistibles.',
      price: 'Desde $430',
      bgGradient: 'from-yellow-50 to-amber-100'
    },
  ], []);

  const observerConfig = useMemo(() => ({ 
    threshold: 0.1,
    rootMargin: '0px'
  }), []);

  const handleIntersection = useCallback((entries: IntersectionObserverEntry[]) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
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
      } else {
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
      }
    });
  }, []);

  useEffect(() => {
    const observer = new IntersectionObserver(handleIntersection, observerConfig);

    const elementsToObserve = document.querySelectorAll(
      '[data-feature-index], [data-testimonials-section], [data-cta], [data-sucursales-section]'
    );
    elementsToObserve.forEach((el) => observer.observe(el));

    return () => {
      observer.disconnect();
    };
  }, [handleIntersection, observerConfig]);

  return (
    <div className="relative min-h-screen bg-white overflow-x-hidden">
      {/* ✨ FONDO ARENA - Blurred Gradient */}
      <div className="fixed top-0 left-0 z-0 h-full w-full bg-white pointer-events-none">
        <div 
          className="absolute bottom-auto left-auto right-0 top-0 h-[800px] w-[800px] -translate-x-[50%] translate-y-[20%] rounded-full opacity-50 blur-[80px]"
          style={{ backgroundColor: 'rgb(245, 222, 179)' }}
        />
      </div>

      {/* Contenedor de todo el contenido */}
      <div className="relative z-20">
        {/* ✅ CAROUSEL EXPANDIDO */}
        <section className="relative h-[100vh] overflow-hidden">
          <CarouselExpandido 
            slides={slideData} 
            autoplay={true}
            autoplayInterval={6000}
          />
        </section>

        <div className="h-2 bg-gradient-to-r from-pier-verde via-pier-verde-oscuro to-pier-verde"></div>

        {/* 🆕 SECCIÓN: Café 3D Scroll */}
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

        {/* 🆕 PRODUCTOS SHOWCASE CON SCROLL STACK */}
        <section className="py-20 bg-gradient-to-b from-white via-pier-arena/10 to-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-12">
            <div className="text-center">
              <div className="inline-flex items-center space-x-2 bg-pier-verde/10 px-6 py-2 rounded-full mb-6">
                <TrendingUp className="text-pier-verde" size={20} />
                <span className="text-pier-verde font-semibold">Productos Estrella</span>
              </div>
              <h2 className="text-4xl md:text-5xl font-heading font-bold text-pier-verde-oscuro mb-4">
                Nuestros Favoritos
              </h2>
              <p className="text-lg text-gray-600 max-w-2xl mx-auto">
                Descubre los productos más vendidos y amados por nuestros clientes
              </p>
            </div>
          </div>

          <ScrollStackSection
            cardHeight="380px"
            cardSpacing={40}
            scaleReduction={0.02}
            topOffset="12vh"
          >
            {productsShowcase.map((product, index) => (
              <ScrollStackItem 
                key={index} 
                className={`bg-gradient-to-br ${product.bgGradient} overflow-hidden`}
              >
                <div className="flex flex-col md:flex-row items-center gap-6 h-full p-6">
                  {/* Imagen del producto */}
                  <div className="relative w-full md:w-2/5 h-48 md:h-full flex-shrink-0">
                    <img 
                      src={product.image} 
                      alt={product.title}
                      className="w-full h-full object-cover rounded-2xl shadow-xl"
                    />
                    <div className="absolute top-3 right-3 bg-white/95 backdrop-blur-sm px-4 py-2 rounded-full shadow-lg">
                      <span className="text-pier-verde-oscuro font-bold text-sm">{product.price}</span>
                    </div>
                  </div>
                  
                  {/* Contenido */}
                  <div className="w-full md:w-3/5 flex flex-col justify-center">
                    <span className="text-pier-dorado-oscuro font-semibold text-sm uppercase tracking-wider mb-1">
                      {product.subtitle}
                    </span>
                    <h3 className="text-3xl md:text-4xl font-heading font-bold text-pier-verde-oscuro mb-3">
                      {product.title}
                    </h3>
                    <p className="text-gray-600 text-base md:text-lg mb-5 leading-relaxed">
                      {product.description}
                    </p>
                    <Link 
                      to="/productos" 
                      className="inline-flex items-center gap-2 bg-pier-verde text-white px-6 py-3 rounded-full font-semibold hover:bg-pier-verde-oscuro transition-colors w-fit group shadow-lg hover:shadow-xl"
                    >
                      Ver más
                      <ChevronRight className="group-hover:translate-x-1 transition-transform" size={20} />
                    </Link>
                  </div>
                </div>
              </ScrollStackItem>
            ))}
          </ScrollStackSection>

          <div className="text-center mt-16">
            <Link to="/productos" className="btn-secondary group inline-flex items-center">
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
              {testimonials.map((testimonial, index) => (
                <div
                  key={index}
                  className={`bg-white/90 p-8 rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-700 hover:-translate-y-2 ${
                    testimonialsVisible
                      ? 'opacity-100 translate-y-0 scale-100'
                      : 'opacity-0 translate-y-32 scale-95'
                  }`}
                  style={{ transitionDelay: `${index * 100}ms` }}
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
              ))}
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
                  <Link to="/productos" className="border-2 border-white text-white px-8 py-4 rounded-full font-bold hover:bg-white/10 transition-all inline-block">
                    Ver Catálogo Completo
                  </Link>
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