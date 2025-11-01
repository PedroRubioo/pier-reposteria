import { Award, ChevronLeft, ChevronRight, Clock, Heart, ShoppingCart, Star, TrendingUp } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';


import producto1 from '../assets/imgStatic/productos/producto1.jpg';
import producto2 from '../assets/imgStatic/productos/producto2.jpg';
import producto3 from '../assets/imgStatic/productos/producto3.jpg';
import producto4 from '../assets/imgStatic/productos/producto4.jpg';
import producto5 from '../assets/imgStatic/productos/producto5.jpg';
import producto6 from '../assets/imgStatic/productos/producto6.jpg';

const Inicio: React.FC = () => {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(true);
  const [visibleProducts, setVisibleProducts] = useState<Set<number>>(new Set());
  const [visibleFeatures, setVisibleFeatures] = useState<Set<number>>(new Set());
  // Removed unused state
  const [visibleCTA, setVisibleCTA] = useState(false);
  const [visibleSucursales, setVisibleSucursales] = useState<Set<number>>(new Set());
  const [testimonialsVisible, setTestimonialsVisible] = useState(false);
  const [sucursalesVisible, setSucursalesVisible] = useState(false);
  const productsRef = useRef<HTMLDivElement>(null);
  const testimonialsRef = useRef<HTMLDivElement>(null);
  const sucursalesRef = useRef<HTMLDivElement>(null);

  const slides = [
    {
      image: producto1,
      title: 'Pasteles Artesanales',
      subtitle: 'Hechos con amor y los mejores ingredientes',
    },
    {
      image: producto2,
      title: 'Rosca Cielito Lindo',
      subtitle: 'Con glorias de Linares, un sabor Ãºnico',
    },
    {
      image: producto3,
      title: 'MostachÃ³n de MaracuyÃ¡',
      subtitle: 'ExplosiÃ³n tropical en cada bocado',
    },
    {
      image: producto4,
      title: 'Postres Cuchareables',
      subtitle: 'Deliciosos y prÃ¡cticos para disfrutar',
    },
    {
      image: producto5,
      title: 'CafeterÃ­a Artesanal',
      subtitle: 'Sodas italianas y bebidas especiales',
    },
  ];

  const products = [
    {
      id: 1,
      name: 'Rosca Cielito Lindo',
      price: 250,
      image: producto2,
      badge: 'Â¡Novedad!',
      rating: 4.9,
      description: 'Rosca Ãºnica con glorias de Linares',
    },
    {
      id: 2,
      name: 'MostachÃ³n de MaracuyÃ¡',
      price: 200,
      image: producto3,
      badge: 'Favorito',
      rating: 4.8,
      description: 'Merengue artesanal con maracuyÃ¡ fresco',
    },
    {
      id: 3,
      name: 'Pastel de Chocolate',
      price: 300,
      image: producto1,
      badge: 'Bestseller',
      rating: 5.0,
      description: 'Chocolate belga y capas suaves',
    },
    {
      id: 4,
      name: 'Cuchareable Lotus',
      price: 150,
      image: producto4,
      badge: 'Popular',
      rating: 4.7,
      description: 'Cremoso postre con galleta Lotus',
    },
    {
      id: 5,
      name: 'Pastel Red Velvet',
      price: 320,
      image: producto5,
      badge: 'Especial',
      rating: 4.9,
      description: 'Terciopelo rojo con queso crema',
    },
    {
      id: 6,
      name: 'Cheesecake de Fresa',
      price: 280,
      image: producto6,
      badge: 'ClÃ¡sico',
      rating: 4.8,
      description: 'Suave cheesecake con fresas frescas',
    },
  ];

  const features = [
    {
      icon: <Award className="w-8 h-8" />,
      title: 'Calidad Premium',
      description: 'Ingredientes seleccionados de la mÃ¡s alta calidad',
      color: 'from-pier-dorado to-pier-dorado-oscuro',
    },
    {
      icon: <Clock className="w-8 h-8" />,
      title: 'Entrega RÃ¡pida',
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
      title: '15+ AÃ±os',
      description: 'Experiencia y tradiciÃ³n en cada bocado',
      color: 'from-yellow-400 to-amber-500',
    },
  ];

  const testimonials = [
    {
      name: 'MarÃ­a GonzÃ¡lez',
      rating: 5,
      comment: 'Â¡Los mejores pasteles de Huejutla! El MostachÃ³n de MaracuyÃ¡ es increÃ­ble.',
      date: 'Hace 2 dÃ­as',
    },
    {
      name: 'Carlos RamÃ­rez',
      rating: 5,
      comment: 'Excelente servicio y calidad. La Rosca Cielito Lindo superÃ³ mis expectativas.',
      date: 'Hace 1 semana',
    },
    {
      name: 'Ana MartÃ­nez',
      rating: 5,
      comment: 'PedÃ­ un pastel personalizado y quedÃ³ hermoso. Muy recomendado.',
      date: 'Hace 2 semanas',
    },
  ];

  // efecto del carrusel
  useEffect(() => {
    if (!isAutoPlaying) return;
    const interval = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slides.length);
    }, 5000);
    return () => clearInterval(interval);
  }, [isAutoPlaying, slides.length]);

  // animacion por secciones
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const index = Number(entry.target.getAttribute('data-product-index'));
            if (!isNaN(index)) {
              const delayTime = index === 0 ? 200 : index === 1 ? 150 : index === 2 ? 100 : index === 3 ? 50 : 0;
              setTimeout(() => {
                setVisibleProducts((prev) => new Set([...prev, index]));
              }, delayTime);
            }

            const featureIndex = Number(entry.target.getAttribute('data-feature-index'));
            if (!isNaN(featureIndex)) {
              setVisibleFeatures((prev) => new Set([...prev, featureIndex]));
            }

            // Detectar secciÃ³n completa de testimonios
            if (entry.target.hasAttribute('data-testimonials-section')) {
              setTestimonialsVisible(true);
            }

            // Detectar secciÃ³n completa de sucursales
            if (entry.target.hasAttribute('data-sucursales-section')) {
              setSucursalesVisible(true);
            }

            if (entry.target.hasAttribute('data-cta')) {
              setVisibleCTA(true);
            }
          } else {
            // IMPORTANTE: Resetear la animaciÃ³n cuando sale del viewport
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

            // Resetear secciÃ³n completa de testimonios
            if (entry.target.hasAttribute('data-testimonials-section')) {
              setTestimonialsVisible(false);
            }

            // Resetear secciÃ³n completa de sucursales
            if (entry.target.hasAttribute('data-sucursales-section')) {
              setSucursalesVisible(false);
            }

            if (entry.target.hasAttribute('data-cta')) {
              setVisibleCTA(false);
            }
          }
        });
      },
      { 
        threshold: 0.4,
        rootMargin: '0px'
      }
    );

    const elementsToObserve = document.querySelectorAll(
      '[data-product-index], [data-feature-index], [data-testimonials-section], [data-cta], [data-sucursales-section]'
    );
    elementsToObserve.forEach((el) => observer.observe(el));

    return () => observer.disconnect();
  }, []);

  const nextSlide = () => {
    setIsAutoPlaying(false);
    setCurrentSlide((prev) => (prev + 1) % slides.length);
  };

  const prevSlide = () => {
    setIsAutoPlaying(false);
    setCurrentSlide((prev) => (prev - 1 + slides.length) % slides.length);
  };

  return (
    <div className="min-h-screen">
      {/* Hero Carousel */}
      <section className="relative h-[600px] overflow-hidden">
        {slides.map((slide, index) => (
          <div
            key={index}
            className={`absolute inset-0 transition-all duration-700 ${
              index === currentSlide ? 'opacity-100 scale-100' : 'opacity-0 scale-110'
            }`}
          >
            <div
              className="absolute inset-0 bg-cover bg-center"
              style={{ backgroundImage: `url(${slide.image})` }}
            />
            <div className="absolute inset-0 bg-gradient-to-r from-pier-verde/60 via-pier-verde-oscuro/50 to-transparent" />
            
            <div className="relative h-full flex items-center max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="max-w-2xl">
                <h1 className="text-5xl md:text-6xl lg:text-7xl font-heading font-bold text-white mb-6 animate-fade-in-up">
                  {slide.title}
                </h1>
                <p className="text-xl md:text-2xl text-pier-arena mb-8 animate-fade-in-up animation-delay-200">
                  {slide.subtitle}
                </p>
                <div className="flex flex-col sm:flex-row gap-4 animate-fade-in-up animation-delay-400">
                  <Link to="/login" className="btn-primary group inline-flex items-center justify-center">`n                    Iniciar Sesión`n                    <ShoppingCart className="ml-2 group-hover:translate-x-1 transition-transform" size={20} />`n                  </Link>
                  <button className="bg-white/20 backdrop-blur-sm text-white px-8 py-3 rounded-full font-semibold hover:bg-white/30 transition-all">
                    Ver CatÃ¡logo
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}

        <button
          onClick={prevSlide}
          className="absolute left-4 top-1/2 -translate-y-1/2 w-12 h-12 bg-white/20 backdrop-blur-md hover:bg-white/30 rounded-full flex items-center justify-center transition-all z-10"
        >
          <ChevronLeft className="text-white" size={24} />
        </button>
        <button
          onClick={nextSlide}
          className="absolute right-4 top-1/2 -translate-y-1/2 w-12 h-12 bg-white/20 backdrop-blur-md hover:bg-white/30 rounded-full flex items-center justify-center transition-all z-10"
        >
          <ChevronRight className="text-white" size={24} />
        </button>

        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex space-x-3 z-10">
          {slides.map((_, index) => (
            <button
              key={index}
              onClick={() => {
                setCurrentSlide(index);
                setIsAutoPlaying(false);
              }}
              className={`transition-all ${
                index === currentSlide
                  ? 'w-12 h-3 bg-pier-dorado'
                  : 'w-3 h-3 bg-white/50 hover:bg-white/80'
              } rounded-full`}
            />
          ))}
        </div>
      </section>

      {/* Decorative Line */}
      <div className="h-2 bg-gradient-to-r from-pier-verde via-pier-verde-oscuro to-pier-verde"></div>

      {/* Features */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-heading font-bold text-pier-verde-oscuro mb-4">
              Â¿Por quÃ© elegirnos?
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
                  className={`group p-8 bg-pier-arena rounded-2xl hover:shadow-2xl transition-all duration-700 hover:-translate-y-2 ${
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

      {/* Products Section - Estilo Pier */}
      <section className="py-20 bg-white" ref={productsRef}>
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
              Los productos mÃ¡s vendidos y amados por nuestros clientes
            </p>
          </div>
        </div>

        {/* CategorÃ­as con imÃ¡genes grandes estilo Pier */}
        <div className="space-y-0">
          {/* CategorÃ­a 1 - Pays */}
          <div 
            data-product-index={0}
            className={`relative min-h-screen flex items-center overflow-hidden transition-all duration-1000 ${
              visibleProducts.has(0) ? 'opacity-100' : 'opacity-0'
            }`}
          >
            <div className="absolute inset-0 flex items-center justify-start">
              <img
                src={producto3}
                alt="Pays"
                className={`w-3/5 h-[80vh] object-cover transition-all duration-1000 ${
                  visibleProducts.has(0) ? 'translate-x-0' : '-translate-x-full'
                }`}
              />
            </div>
            <div 
              className={`relative z-10 ml-auto mr-16 text-right transition-all duration-1000 delay-500 ${
                visibleProducts.has(0) ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-20'
              }`}
            >
              <h3 className="text-8xl md:text-9xl font-heading font-bold mb-4" style={{ color: '#c54d62' }}>
                Pays
              </h3>
              <p className="text-3xl md:text-4xl font-heading text-gray-400">Los favoritos</p>
            </div>
          </div>

          {/* CategorÃ­a 2 - PanquÃ©s y Roscas */}
          <div 
            data-product-index={1}
            className={`relative min-h-screen flex items-center overflow-hidden transition-all duration-1000 ${
              visibleProducts.has(1) ? 'opacity-100' : 'opacity-0'
            }`}
          >
            <div className="absolute inset-0 flex items-center justify-end">
              <img
                src={producto2}
                alt="PanquÃ©s y roscas"
                className={`w-3/5 h-[80vh] object-cover transition-all duration-1000 ${
                  visibleProducts.has(1) ? 'translate-x-0' : 'translate-x-full'
                }`}
              />
            </div>
            <div 
              className={`relative z-10 ml-16 text-left transition-all duration-1000 delay-500 ${
                visibleProducts.has(1) ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-20'
              }`}
            >
              <h3 className="text-7xl md:text-8xl font-heading font-bold mb-4" style={{ color: '#c54d62' }}>
                PanquÃ©s
              </h3>
              <p className="text-4xl md:text-5xl font-heading" style={{ color: '#c54d62', fontWeight: 300 }}>
                y roscas
              </p>
            </div>
          </div>

          {/* CategorÃ­a 3 - Bocadillos y CanapÃ©s */}
          <div 
            data-product-index={2}
            className={`relative min-h-screen flex items-center overflow-hidden transition-all duration-1000 ${
              visibleProducts.has(2) ? 'opacity-100' : 'opacity-0'
            }`}
          >
            <div className="absolute inset-0 flex items-center justify-start">
              <img
                src={producto4}
                alt="Bocadillos"
                className={`w-3/5 h-[80vh] object-cover transition-all duration-1000 ${
                  visibleProducts.has(2) ? 'translate-x-0' : '-translate-x-full'
                }`}
              />
            </div>
            <div 
              className={`relative z-10 ml-auto mr-16 text-right transition-all duration-1000 delay-500 ${
                visibleProducts.has(2) ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-20'
              }`}
            >
              <h3 className="text-7xl md:text-8xl font-heading font-bold mb-4" style={{ color: '#d4a5ad' }}>
                Bocadillos
              </h3>
              <p className="text-4xl md:text-5xl font-heading" style={{ color: '#c54d62', fontWeight: 300 }}>
                y canapÃ©s
              </p>
            </div>
          </div>

          {/* CategorÃ­a 4 - Postres Cuchareables */}
          <div 
            data-product-index={3}
            className={`relative min-h-screen flex items-center overflow-hidden transition-all duration-1000 ${
              visibleProducts.has(3) ? 'opacity-100' : 'opacity-0'
            }`}
          >
            <div className="absolute inset-0 flex items-center justify-end">
              <img
                src={producto4}
                alt="Postres Cuchareables"
                className={`w-3/5 h-[80vh] object-cover transition-all duration-1000 ${
                  visibleProducts.has(3) ? 'translate-x-0' : 'translate-x-full'
                }`}
              />
            </div>
            <div 
              className={`relative z-10 ml-16 text-left transition-all duration-1000 delay-500 ${
                visibleProducts.has(3) ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-20'
              }`}
            >
              <h3 className="text-6xl md:text-7xl font-heading font-bold mb-4" style={{ color: '#c54d62' }}>
                Postres
              </h3>
              <p className="text-4xl md:text-5xl font-heading" style={{ color: '#d4a5ad', fontWeight: 300 }}>
                cuchareables
              </p>
            </div>
          </div>

          {/* CategorÃ­a 5 - CafeterÃ­a */}
          <div 
            data-product-index={4}
            className={`relative min-h-screen flex items-center overflow-hidden transition-all duration-1000 ${
              visibleProducts.has(4) ? 'opacity-100' : 'opacity-0'
            }`}
          >
            <div className="absolute inset-0 flex items-center justify-start">
              <img
                src={producto5}
                alt="CafeterÃ­a"
                className={`w-3/5 h-[80vh] object-cover transition-all duration-1000 ${
                  visibleProducts.has(4) ? 'translate-x-0' : '-translate-x-full'
                }`}
              />
            </div>
            <div 
              className={`relative z-10 ml-auto mr-16 text-right transition-all duration-1000 delay-500 ${
                visibleProducts.has(4) ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-20'
              }`}
            >
              <h3 className="text-7xl md:text-8xl font-heading font-bold mb-4" style={{ color: '#c54d62' }}>
                CafeterÃ­a
              </h3>
              <p className="text-3xl md:text-4xl font-heading text-gray-400">
                Sodas italianas
              </p>
            </div>
          </div>

          {/* CategorÃ­a 6 - Pasteles */}
          <div 
            data-product-index={5}
            className={`relative min-h-screen flex items-center overflow-hidden transition-all duration-1000 ${
              visibleProducts.has(5) ? 'opacity-100' : 'opacity-0'
            }`}
          >
            <div className="absolute inset-0 flex items-center justify-end">
              <img
                src={producto6}
                alt="Pasteles"
                className={`w-3/5 h-[80vh] object-cover transition-all duration-1000 ${
                  visibleProducts.has(5) ? 'translate-x-0' : 'translate-x-full'
                }`}
              />
            </div>
            <div 
              className={`relative z-10 ml-16 text-left transition-all duration-1000 delay-500 ${
                visibleProducts.has(5) ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-20'
              }`}
            >
              <h3 className="text-8xl md:text-9xl font-heading font-bold mb-4" style={{ color: '#c54d62' }}>
                Pasteles
              </h3>
              <p className="text-3xl md:text-4xl font-heading text-gray-400">
                Especiales
              </p>
            </div>
          </div>
        </div>

        <div className="text-center mt-20">
          <Link to="/login" className="btn-secondary group inline-flex items-center">`n            Ver Todos los Productos`n            <ChevronRight className="ml-2 group-hover:translate-x-2 transition-transform" size={20} />`n          </Link>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-20 bg-white">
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
                  className={`bg-pier-arena p-8 rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-700 hover:-translate-y-2 ${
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

      {/* CTA Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-gradient-to-b from-white to-pier-arena">
        <div className="max-w-4xl mx-auto">
          <div 
            data-cta
            className={`relative bg-gradient-to-br from-pier-verde via-pier-verde-oscuro to-pier-verde rounded-3xl p-12 md:p-16 text-center overflow-hidden transition-all duration-700 ${
              visibleCTA
                ? 'opacity-100 scale-100'
                : 'opacity-0 scale-90'
            }`}
          >
            <div className="absolute top-0 left-0 w-40 h-40 bg-pier-dorado/20 rounded-full blur-3xl" />
            <div className="absolute bottom-0 right-0 w-60 h-60 bg-pier-dorado-claro/20 rounded-full blur-3xl" />
            
            <div className="relative z-10">
              <h2 className="text-4xl md:text-5xl font-heading font-bold text-white mb-6">
                Â¿Listo para tu prÃ³xima celebraciÃ³n?
              </h2>
              <p className="text-xl text-pier-arena mb-8 max-w-2xl mx-auto">
                Haz tu pedido online y recÃ³gelo en sucursal. Calidad garantizada en cada bocado.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Link to="/registro" className="bg-white text-pier-verde px-8 py-4 rounded-full font-bold hover:scale-105 transition-transform shadow-2xl inline-block">`n                  Hacer un Pedido Ahora`n                </Link>
                <button className="border-2 border-white text-white px-8 py-4 rounded-full font-bold hover:bg-white/10 transition-all">
                  Ver CatÃ¡logo Completo
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Sucursales Quick Info */}
      <section className="py-12 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-2 gap-8" data-sucursales-section ref={sucursalesRef}>
            {[
              {
                emoji: 'ðŸ°',
                title: 'Sucursal ReposterÃ­a',
                subtitle: 'Especializada en pasteles',
                address: 'Calle Allende, Col. Tahuizan, Huejutla de Reyes',
                hours: 'Lun - Dom: 9:00 AM - 8:00 PM',
                gradient: 'from-pier-verde to-pier-verde-oscuro',
              },
              {
                emoji: 'â˜•',
                title: 'Sucursal CafeterÃ­a',
                subtitle: 'CafÃ© y sodas italianas',
                address: 'Huejutla de Reyes, Hidalgo',
                hours: 'Lun - Dom: 10:00 AM - 9:00 PM',
                gradient: 'from-pier-dorado to-pier-dorado-oscuro',
              },
            ].map((sucursal, index) => {
              const isEven = index % 2 === 0;
              
              return (
                <div
                  key={index}
                  className={`bg-gradient-to-br ${sucursal.gradient} text-white p-8 rounded-2xl shadow-xl hover:shadow-2xl transition-all duration-700 hover:scale-105 ${
                    sucursalesVisible
                      ? 'opacity-100 translate-x-0 scale-100'
                      : `opacity-0 ${isEven ? '-translate-x-32' : 'translate-x-32'} scale-90`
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
  );
};

export default Inicio;
