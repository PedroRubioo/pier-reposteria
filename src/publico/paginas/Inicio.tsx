import { Award, ChevronRight, Clock, Heart, Star, MapPin, Loader2 } from 'lucide-react';
import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';

import producto1 from '../assets/imgStatic/productos/producto1.jpg';
import producto2 from '../assets/imgStatic/productos/producto2.jpg';
import producto3 from '../assets/imgStatic/productos/producto3.jpg';
import producto4 from '../assets/imgStatic/productos/producto4.jpg';
import producto5 from '../assets/imgStatic/productos/producto5.jpg';
import producto6 from '../assets/imgStatic/productos/producto6.jpg';
import CarouselExpandido from '../../components/UI/CarouselExpandido';
import VideoScrollPromo from '../../components/UI/VideoScrollPromo';
import ScrollStack, { ScrollStackItem } from '../../components/UI/ScrollStack';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

// ============================================
// TIPOS
// ============================================
interface Feature {
  icon: React.ReactNode;
  title: string;
  description: string;
  gradient: string;
}

interface Testimonial {
  name: string;
  rating: number;
  comment: string;
  date: string;
  producto_id?: number;
  producto_nombre?: string;
}

interface Product {
  image: string;
  title: string;
  subtitle: string;
  description: string;
  price: string;
  bgColor: string;
  textColor: string;
  accentColor: string;
}

interface Sucursal {
  emoji: string;
  title: string;
  subtitle: string;
  address: string;
  hours: string;
  bgColor: string;
  textAccent: string;
}

interface HeroConfig {
  titulo: string;
  subtitulo: string;
}

// Slide del carrusel administrado desde Dirección → Personalización
interface SlideConfigurado {
  id: number;
  titulo: string;
  subtitulo: string;
  cta: string;
  imagen: string;
  activo: boolean;
  orden: number;
}

interface ApiResena {
  id: number;
  producto_id: number;
  rating: number;
  titulo: string | null;
  comentario: string;
  verificada: boolean;
  created_at: string;
  autor_nombre: string;
  autor_apellido: string;
  producto_nombre: string;
}

// ============================================
// COMPONENTE: FEATURE CARD
// ============================================
const FeatureCard: React.FC<{
  feature: Feature;
  index: number;
  isVisible: boolean;
}> = ({ feature, index, isVisible }) => {
  const isEven = index % 2 === 0;
  
  return (
    <article
      data-feature-index={index}
      className={`
        group relative p-6 md:p-8 bg-white/90 backdrop-blur-sm rounded-3xl
        border border-gray-100/50
        transition-all duration-500 ease-out
        hover:shadow-2xl hover:-translate-y-2 hover:border-pier-verde/20
        ${isVisible
          ? 'opacity-100 translate-x-0'
          : `opacity-0 ${isEven ? '-translate-x-12' : 'translate-x-12'}`
        }
      `}
      style={{ transitionDelay: `${index * 75}ms` }}
    >
      <div 
        className={`
          w-14 h-14 md:w-16 md:h-16 bg-gradient-to-br ${feature.gradient} 
          rounded-2xl flex items-center justify-center text-white mb-5 md:mb-6
          shadow-lg shadow-pier-verde/20
          transition-transform duration-300 ease-out group-hover:scale-110 group-hover:rotate-3
        `}
      >
        {feature.icon}
      </div>
      
      <h3 className="text-lg md:text-xl font-bold text-pier-verde-oscuro mb-2 md:mb-3 
                     group-hover:text-pier-dorado transition-colors duration-300">
        {feature.title}
      </h3>
      <p className="text-sm md:text-base text-gray-600 leading-relaxed">
        {feature.description}
      </p>
      
      <div className="absolute inset-0 rounded-3xl bg-gradient-to-br from-pier-verde/5 to-transparent 
                      opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
    </article>
  );
};

// ============================================
// COMPONENTE: TESTIMONIAL CARD
// ============================================
const TestimonialCard: React.FC<{
  testimonial: Testimonial;
  index: number;
  isVisible: boolean;
}> = ({ testimonial, index, isVisible }) => {
  const content = (
    <article
      className={`
        relative p-6 md:p-8 bg-white rounded-3xl
        border border-gray-100 shadow-lg shadow-gray-200/50
        transition-all duration-500 ease-out
        hover:shadow-2xl hover:-translate-y-2 hover:border-pier-dorado/30
        ${testimonial.producto_id ? 'cursor-pointer' : ''}
        ${isVisible
          ? 'opacity-100 translate-y-0 scale-100'
          : 'opacity-0 translate-y-16 scale-95'
        }
      `}
      style={{ transitionDelay: `${index * 100}ms` }}
    >
      <div className="flex items-center gap-1 mb-4 md:mb-5">
        {[...Array(testimonial.rating)].map((_, i) => (
          <Star key={i} className="w-4 h-4 md:w-5 md:h-5 text-yellow-400 fill-yellow-400" />
        ))}
      </div>

      <blockquote className="text-gray-700 mb-5 md:mb-6 leading-relaxed text-sm md:text-base">
        &ldquo;{testimonial.comment}&rdquo;
      </blockquote>

      {testimonial.producto_nombre && (
        <p className="text-xs text-pier-verde font-medium mb-3">Producto: {testimonial.producto_nombre}</p>
      )}

      <footer className="flex items-center justify-between">
        <div>
          <p className="font-bold text-pier-verde-oscuro text-sm md:text-base">{testimonial.name}</p>
          <p className="text-xs md:text-sm text-gray-500">{testimonial.date}</p>
        </div>
        <div className="w-10 h-10 md:w-12 md:h-12 bg-gradient-to-br from-pier-dorado to-pier-dorado-oscuro
                        rounded-full flex items-center justify-center text-white font-bold text-base md:text-lg
                        shadow-lg shadow-pier-dorado/30">
          {testimonial.name.charAt(0)}
        </div>
      </footer>

      <div className="absolute top-4 right-4 text-6xl md:text-7xl text-pier-dorado/10 font-serif leading-none">
        &ldquo;
      </div>
    </article>
  );

  if (testimonial.producto_id) {
    return <Link to={`/producto/${testimonial.producto_id}#resenas-producto`}>{content}</Link>;
  }
  return content;
};

// ============================================
// COMPONENTE: SUCURSAL CARD
// ============================================
const SucursalCard: React.FC<{
  sucursal: Sucursal;
  index: number;
  isVisible: boolean;
}> = ({ sucursal, index, isVisible }) => {
  const isEven = index % 2 === 0;
  
  return (
    <article
      className={`
        ${sucursal.bgColor} text-white p-6 md:p-8 rounded-3xl
        shadow-xl shadow-pier-verde/20
        transition-all duration-500 ease-out
        hover:shadow-2xl hover:scale-[1.02]
        ${isVisible
          ? 'opacity-100 translate-x-0'
          : `opacity-0 ${isEven ? '-translate-x-16' : 'translate-x-16'}`
        }
      `}
      style={{ transitionDelay: `${index * 150}ms` }}
    >
      <div className="flex items-center gap-4 mb-5 md:mb-6">
        <div className="w-14 h-14 md:w-16 md:h-16 bg-white/20 backdrop-blur-sm rounded-2xl 
                        flex items-center justify-center text-2xl md:text-3xl
                        border border-white/30">
          {sucursal.emoji}
        </div>
        <div>
          <h3 className="text-xl md:text-2xl font-bold font-heading">{sucursal.title}</h3>
          <p className={`text-sm ${sucursal.textAccent}`}>{sucursal.subtitle}</p>
        </div>
      </div>
      
      <div className="space-y-3">
        <div className="flex items-start gap-3">
          <MapPin className="w-5 h-5 mt-0.5 flex-shrink-0 opacity-80" />
          <p className={`text-sm md:text-base ${sucursal.textAccent}`}>{sucursal.address}</p>
        </div>
        <div className="flex items-center gap-3">
          <Clock className="w-5 h-5 flex-shrink-0 opacity-80" />
          <p className="text-sm md:text-base font-semibold">{sucursal.hours}</p>
        </div>
      </div>
      
      <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/2" />
    </article>
  );
};

// ============================================
// COMPONENTE: SECTION HEADER
// ============================================
const SectionHeader: React.FC<{
  badge?: { icon: React.ReactNode; text: string };
  title: string;
  subtitle: string;
  centered?: boolean;
}> = ({ badge, title, subtitle, centered = true }) => (
  <header className={`mb-10 md:mb-16 ${centered ? 'text-center' : ''}`}>
    {badge && (
      <div className="inline-flex items-center gap-2 bg-pier-verde/10 px-4 py-2 rounded-full mb-4 md:mb-6 border border-pier-verde/20">
        <span className="text-pier-verde">{badge.icon}</span>
        <span className="text-pier-verde font-semibold text-sm">{badge.text}</span>
      </div>
    )}
    <h2 className="text-3xl sm:text-4xl md:text-5xl font-heading font-bold text-pier-verde-oscuro mb-3 md:mb-4">
      {title}
    </h2>
    <p className="text-base md:text-lg text-gray-600 max-w-2xl mx-auto leading-relaxed">
      {subtitle}
    </p>
  </header>
);

// ============================================
// COMPONENTE: PRODUCT CARD (contenido dentro de ScrollStackItem)
// ============================================
const ProductCardContent: React.FC<{ product: Product }> = ({ product }) => (
  <div className="flex flex-col md:flex-row gap-6 h-full">
    {/* Imagen */}
    <div className="relative w-full md:w-2/5 h-48 md:h-full flex-shrink-0 rounded-2xl overflow-hidden">
      <img
        src={product.image}
        alt={product.title}
        className="w-full h-full object-cover"
        loading="lazy"
      />
      {product.price && (
        <div className="absolute top-3 right-3 bg-white/95 backdrop-blur-sm px-4 py-2 rounded-full shadow-lg">
          <span className="font-bold text-sm" style={{ color: product.textColor }}>{product.price}</span>
        </div>
      )}
    </div>

    {/* Contenido */}
    <div className="flex flex-col justify-center flex-1 py-2">
      <span
        className="text-xs font-bold uppercase tracking-wider mb-2"
        style={{ color: product.accentColor }}
      >
        {product.subtitle}
      </span>
      <h3 className="text-2xl md:text-3xl font-bold mb-3" style={{ color: product.textColor }}>
        {product.title}
      </h3>
      <p className="text-gray-600 text-sm md:text-base leading-relaxed mb-6">
        {product.description}
      </p>
      <Link
        to="/productos"
        className="inline-flex items-center gap-2 text-sm font-bold px-5 py-2.5 rounded-full 
                   transition-all duration-300 hover:scale-105 hover:shadow-lg w-fit"
        style={{
          backgroundColor: product.textColor,
          color: 'white',
        }}
      >
        Ver más <ChevronRight className="w-4 h-4" />
      </Link>
    </div>
  </div>
);

// ============================================
// COMPONENTE PRINCIPAL
// ============================================
const Inicio: React.FC = () => {
  const [visibleFeatures, setVisibleFeatures] = useState<Set<number>>(new Set());
  const [visibleCTA, setVisibleCTA] = useState(false);
  const [testimonialsVisible, setTestimonialsVisible] = useState(false);
  const [sucursalesVisible, setSucursalesVisible] = useState(false);

  const [heroConfig, setHeroConfig] = useState<HeroConfig | null>(null);
  const [slidesConfig, setSlidesConfig] = useState<SlideConfigurado[] | null>(null);
  const [apiTestimonials, setApiTestimonials] = useState<Testimonial[] | null>(null);
  const [testimonialsLoading, setTestimonialsLoading] = useState(true);
  const [apiSucursales, setApiSucursales] = useState<Sucursal[] | null>(null);

  const testimonialsRef = useRef<HTMLDivElement>(null);
  const sucursalesRef = useRef<HTMLDivElement>(null);

  // Fetch hero config from API
  useEffect(() => {
    fetch(`${API_URL}/api/configuracion/inicio`)
      .then(res => res.json())
      .then((data: { success: boolean; config: Record<string, string> }) => {
        if (data.success && data.config) {
          const heroRaw = data.config.hero;
          if (heroRaw) {
            try {
              const parsed = typeof heroRaw === 'string' ? JSON.parse(heroRaw) as HeroConfig : heroRaw as unknown as HeroConfig;
              setHeroConfig(parsed);
            } catch {
              // keep defaults
            }
          }
        }
      })
      .catch(() => { /* keep defaults */ });

    // Slides del carrusel administrados desde Dirección → Personalización
    fetch(`${API_URL}/api/configuracion/personalizacion`)
      .then(res => res.json())
      .then((data: { success: boolean; config: { slides?: string } }) => {
        if (data.success && data.config?.slides) {
          try {
            const parsed: SlideConfigurado[] = typeof data.config.slides === 'string'
              ? JSON.parse(data.config.slides)
              : data.config.slides;
            if (Array.isArray(parsed)) {
              const activos = parsed.filter(s => s.activo).sort((a, b) => a.orden - b.orden);
              if (activos.length > 0) setSlidesConfig(activos);
            }
          } catch { /* keep defaults */ }
        }
      })
      .catch(() => { /* keep defaults */ });

    // Fetch sucursales from contacto config
    fetch(`${API_URL}/api/configuracion/contacto`)
      .then(res => res.json())
      .then((data: { success: boolean; config: { horarios?: Array<{ sucursal: string; horario: string; descripcion?: string }>, direccion?: { calle: string; ciudad: string } } }) => {
        if (data.success && data.config?.horarios && data.config.horarios.length >= 2) {
          const h = data.config.horarios;
          const dir = data.config.direccion;
          const mapped: Sucursal[] = h.slice(0, 2).map((s, i) => ({
            emoji: s.sucursal.toLowerCase().includes('café') || s.sucursal.toLowerCase().includes('cafetería') ? '☕' : '🍰',
            title: s.sucursal,
            subtitle: s.descripcion || '',
            address: dir ? `${dir.calle}, ${dir.ciudad}` : 'Huejutla de Reyes, Hidalgo',
            hours: s.horario,
            bgColor: i === 0 ? 'bg-pier-dorado-claro' : 'bg-pier-verde',
            textAccent: i === 0 ? 'text-gray-800' : 'text-pier-arena-oscuro',
          }));
          setApiSucursales(mapped);
        }
      })
      .catch(() => { /* keep defaults */ });
  }, []);

  // Fetch featured reviews from API
  useEffect(() => {
    setTestimonialsLoading(true);
    fetch(`${API_URL}/api/resenas/destacadas?limite=3&min_rating=5`)
      .then(res => res.json())
      .then((data: { success: boolean; resenas: ApiResena[] }) => {
        if (data.success && data.resenas.length > 0) {
          const mapped: Testimonial[] = data.resenas.map(r => {
            const fecha = new Date(r.created_at);
            const ahora = new Date();
            const diffMs = ahora.getTime() - fecha.getTime();
            const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
            let dateLabel: string;
            if (diffDays === 0) dateLabel = 'Hoy';
            else if (diffDays === 1) dateLabel = 'Ayer';
            else if (diffDays < 7) dateLabel = `Hace ${diffDays} días`;
            else if (diffDays < 30) dateLabel = `Hace ${Math.floor(diffDays / 7)} semana${Math.floor(diffDays / 7) > 1 ? 's' : ''}`;
            else dateLabel = `Hace ${Math.floor(diffDays / 30)} mes${Math.floor(diffDays / 30) > 1 ? 'es' : ''}`;

            return {
              name: `${r.autor_nombre} ${r.autor_apellido}`.trim(),
              rating: r.rating,
              comment: r.comentario,
              date: dateLabel,
              producto_id: r.producto_id,
              producto_nombre: r.producto_nombre,
            };
          });
          setApiTestimonials(mapped);
        }
      })
      .catch(() => { /* keep hardcoded fallback */ })
      .finally(() => setTestimonialsLoading(false));
  }, []);

  // ============================================
  // DATOS
  // ============================================
  const slides = useMemo(() => [
    { image: producto1, title: 'Pasteles Artesanales', subtitle: 'Hechos con amor y los mejores ingredientes' },
    { image: producto2, title: 'Rosca Cielito Lindo', subtitle: 'Con glorias de Linares, un sabor único' },
    { image: producto3, title: 'Mostachón de maracuyá', subtitle: 'Explosión tropical en cada bocado' },
    { image: producto4, title: 'Postres Cuchareables', subtitle: 'Deliciosos y prácticos para disfrutar' },
    { image: producto5, title: 'Cafetería Artesanal', subtitle: 'Sodas italianas y bebidas especiales' },
  ], []);

  const slideData = useMemo(() => {
    // Con slides configurados desde Dirección: sus textos mandan; la imagen
    // solo se sustituye si es una URL real (ej. Cloudinary), si no se
    // conservan las fotos locales de alta calidad
    if (slidesConfig && slidesConfig.length > 0) {
      return slidesConfig.map((s, i) => ({
        title: s.titulo,
        button: s.cta || 'Ver Productos',
        src: s.imagen.startsWith('http') ? s.imagen : slides[i % slides.length].image,
        subtitle: s.subtitulo,
      }));
    }
    return slides.map((slide, i) => ({
      title: i === 0 && heroConfig?.titulo ? heroConfig.titulo : slide.title,
      button: "Ver Productos",
      src: slide.image,
      subtitle: i === 0 && heroConfig?.subtitulo ? heroConfig.subtitulo : slide.subtitle
    }));
  }, [slides, heroConfig, slidesConfig]);

  const features: Feature[] = useMemo(() => [
    {
      icon: <Award className="w-6 h-6 md:w-8 md:h-8" />,
      title: 'Calidad Premium',
      description: 'Ingredientes seleccionados de la más alta calidad para un sabor inigualable.',
      gradient: 'from-pier-dorado to-pier-dorado-oscuro',
    },
    {
      icon: <Clock className="w-6 h-6 md:w-8 md:h-8" />,
      title: 'Entrega Rápida',
      description: 'Recoge tu pedido en 24-48 horas. Frescura garantizada en cada entrega.',
      gradient: 'from-pier-verde to-pier-verde-oscuro',
    },
    {
      icon: <Heart className="w-6 h-6 md:w-8 md:h-8" />,
      title: 'Hecho con Amor',
      description: 'Cada producto es elaborado artesanalmente con dedicación y pasión.',
      gradient: 'from-pink-500 to-rose-500',
    },
    {
      icon: <Star className="w-6 h-6 md:w-8 md:h-8" />,
      title: '15+ Años',
      description: 'Experiencia y tradición en cada bocado. Confianza de generaciones.',
      gradient: 'from-amber-400 to-orange-500',
    },
  ], []);

  const testimonials: Testimonial[] = useMemo(() => [
    {
      name: 'María González',
      rating: 5,
      comment: 'Los mejores pasteles de Huejutla! El Mostachón de Maracuyá es increíble. Siempre vuelvo por más.',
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
      comment: 'Pedí un pastel personalizado y quedó hermoso. Muy recomendado para cualquier ocasión.',
      date: 'Hace 2 semanas',
    },
  ], []);

  const productsShowcase: Product[] = useMemo(() => [
    { 
      image: producto3, title: 'Pays', subtitle: 'Los favoritos de la casa',
      description: 'Deliciosos pays de queso con diferentes toppings: piña, plátano, manzana y más.',
      price: 'Desde $400', bgColor: '#fffbeb', textColor: '#92400e', accentColor: '#d97706',
    },
    { 
      image: producto2, title: 'Panques y Roscas', subtitle: 'Tradición en cada bocado',
      description: 'Nuestra famosa Rosca Cielito Lindo con glorias de Linares, única en la región.',
      price: 'Desde $280', bgColor: '#fff1f2', textColor: '#9f1239', accentColor: '#e11d48',
    },
    { 
      image: producto4, title: 'Postres Cuchareables', subtitle: 'Prácticos y deliciosos',
      description: 'Perfectos para cualquier ocasión: tiramisú, tres leches en vaso, y más.',
      price: 'Desde $65', bgColor: '#f5f3ff', textColor: '#5b21b6', accentColor: '#7c3aed',
    },
    { 
      image: producto5, title: 'Cafetería', subtitle: 'Sodas italianas y más',
      description: 'Disfruta de nuestras bebidas artesanales: café de especialidad, frappes y sodas.',
      price: 'Desde $30', bgColor: '#f0fdfa', textColor: '#115e59', accentColor: '#0d9488',
    },
    { 
      image: producto6, title: 'Pasteles Especiales', subtitle: 'Para momentos únicos',
      description: 'Tres leches, chocolate, zanahoria y más. Personalizados para tu celebración.',
      price: 'Desde $225', bgColor: '#fef3c7', textColor: '#78350f', accentColor: '#b45309',
    },
    { 
      image: producto1, title: 'Cheesecakes', subtitle: 'Cremosidad perfecta',
      description: 'Oreo, Ferrero, Snickers, Zarzamora y más sabores irresistibles.',
      price: 'Desde $430', bgColor: '#fefce8', textColor: '#713f12', accentColor: '#ca8a04',
    },
  ], []);

  const sucursales: Sucursal[] = useMemo(() => [
    {
      emoji: '🍰', title: 'Sucursal Repostería', subtitle: 'Especializada en pasteles',
      address: 'Calle Allende, Col. Tahuizán, Huejutla de Reyes',
      hours: 'Lun - Dom: 9:00 AM - 8:00 PM',
      bgColor: 'bg-pier-dorado-claro', textAccent: 'text-gray-800',
    },
    {
      emoji: '☕', title: 'Sucursal Cafetería', subtitle: 'Café y sodas italianas',
      address: 'Huejutla de Reyes, Hidalgo',
      hours: 'Lun - Dom: 10:00 AM - 9:00 PM',
      bgColor: 'bg-pier-verde', textAccent: 'text-pier-arena-oscuro',
    },
  ], []);

  // ============================================
  // INTERSECTION OBSERVER
  // ============================================
  const observerConfig = useMemo(() => ({ threshold: 0.15, rootMargin: '-50px 0px' }), []);

  const handleIntersection = useCallback((entries: IntersectionObserverEntry[]) => {
    entries.forEach((entry) => {
      const target = entry.target;
      
      if (entry.isIntersecting) {
        const featureIndex = Number(target.getAttribute('data-feature-index'));
        if (!isNaN(featureIndex)) setVisibleFeatures((prev) => new Set([...prev, featureIndex]));
        if (target.hasAttribute('data-testimonials-section')) setTestimonialsVisible(true);
        if (target.hasAttribute('data-sucursales-section')) setSucursalesVisible(true);
        if (target.hasAttribute('data-cta')) setVisibleCTA(true);
      } else {
        const featureIndex = Number(target.getAttribute('data-feature-index'));
        if (!isNaN(featureIndex)) {
          setVisibleFeatures((prev) => { const s = new Set(prev); s.delete(featureIndex); return s; });
        }
        if (target.hasAttribute('data-testimonials-section')) setTestimonialsVisible(false);
        if (target.hasAttribute('data-sucursales-section')) setSucursalesVisible(false);
        if (target.hasAttribute('data-cta')) setVisibleCTA(false);
      }
    });
  }, []);

  useEffect(() => {
    const observer = new IntersectionObserver(handleIntersection, observerConfig);
    const elements = document.querySelectorAll(
      '[data-feature-index], [data-testimonials-section], [data-cta], [data-sucursales-section]'
    );
    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [handleIntersection, observerConfig]);

  // ============================================
  // RENDER
  // ============================================
  return (
    <div className="relative min-h-screen bg-white overflow-x-hidden">
      {/* Fondo decorativo */}
      <div className="fixed inset-0 z-0 pointer-events-none">
        <div 
          className="absolute -top-[20%] -right-[20%] w-[60vw] h-[60vw] rounded-full opacity-30 blur-[120px]"
          style={{ backgroundColor: 'rgb(245, 222, 179)' }}
        />
        <div 
          className="absolute top-[40%] -left-[10%] w-[40vw] h-[40vw] rounded-full opacity-20 blur-[100px]"
          style={{ backgroundColor: 'rgb(107, 124, 62)' }}
        />
      </div>

      {/* Contenido principal */}
      <main className="relative z-10">
        {/* HERO */}
        <section className="relative h-screen overflow-hidden">
          <CarouselExpandido slides={slideData} autoplay={true} autoplayInterval={6000} />
        </section>

        <div className="h-1.5 bg-gradient-to-r from-pier-verde via-pier-verde-oscuro to-pier-verde" />

        {/* Promo: 4 rebanadas = caja de regalo (video avanza con el scroll) */}
        <VideoScrollPromo />

        <div className="h-1.5 bg-gradient-to-r from-pier-verde via-pier-verde-oscuro to-pier-verde" />

        {/* FEATURES */}
        <section className="py-16 md:py-24 lg:py-32">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 xl:px-12">
            <SectionHeader
              title="¿Por qué elegirnos?"
              subtitle="Nos dedicamos a crear experiencias memorables con cada producto que elaboramos."
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6 lg:gap-8">
              {features.map((feature, index) => (
                <FeatureCard key={index} feature={feature} index={index} isVisible={visibleFeatures.has(index)} />
              ))}
            </div>
          </div>
        </section>

        {/* ============================================ */}
        {/* PRODUCTOS - SCROLL STACK                     */}
        {/* ============================================ */}
        <section className="py-12 md:py-16">
          <div className="text-center mb-8 px-4">
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-heading font-bold text-pier-verde-oscuro mb-3">
              Nuestros Productos
            </h2>
            <p className="text-base md:text-lg text-gray-600 max-w-2xl mx-auto">
              Descubre nuestra selección de productos artesanales, elaborados con los mejores ingredientes.
            </p>
          </div>
        </section>

        <ScrollStack
          baseScale={0.85}
          itemScale={0.03}
          stackGap={28}
          stackPosition="18%"
          dimAmount={0.55}
          cardHeight="22rem"
          scrollLength="500vh"
        >
          {productsShowcase.map((product, index) => (
            <ScrollStackItem
              key={index}
              style={{ backgroundColor: product.bgColor }}
            >
              <ProductCardContent product={product} />
            </ScrollStackItem>
          ))}
        </ScrollStack>

        {/* TESTIMONIOS */}
        <section className="py-16 md:py-24 lg:py-32">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 xl:px-12">
            <SectionHeader
              title="Lo que dicen nuestros clientes"
              subtitle="Testimonios reales de personas que aman nuestros productos."
            />
            <div
              className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6 lg:gap-8"
              data-testimonials-section
              ref={testimonialsRef}
            >
              {testimonialsLoading ? (
                <div className="col-span-full flex justify-center py-12">
                  <Loader2 className="w-8 h-8 text-pier-verde animate-spin" />
                </div>
              ) : (
                (apiTestimonials ?? testimonials).map((testimonial, index) => (
                  <TestimonialCard key={index} testimonial={testimonial} index={index} isVisible={testimonialsVisible} />
                ))
              )}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="py-16 md:py-24 px-4 sm:px-6 lg:px-8">
          <div className="max-w-4xl mx-auto">
            <div 
              data-cta
              className={`
                relative bg-gradient-to-br from-pier-verde via-pier-verde-oscuro to-pier-verde 
                rounded-3xl md:rounded-[2.5rem] p-8 md:p-12 lg:p-16 text-center overflow-hidden
                shadow-2xl shadow-pier-verde/30
                transition-all duration-700 ease-out
                ${visibleCTA ? 'opacity-100 scale-100' : 'opacity-0 scale-95'}
              `}
            >
              <div className="absolute inset-0 overflow-hidden">
                <div className="absolute -top-1/2 -right-1/4 w-[60%] h-[100%] bg-white/5 rounded-full blur-3xl" />
                <div className="absolute -bottom-1/2 -left-1/4 w-[60%] h-[100%] bg-white/5 rounded-full blur-3xl" />
              </div>
              
              <div className="relative z-10">
                <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-heading font-bold text-white mb-4 md:mb-6">
                  ¿Listo para tu próxima celebración?
                </h2>
                <p className="text-base md:text-lg lg:text-xl text-pier-arena mb-6 md:mb-8 max-w-2xl mx-auto leading-relaxed">
                  Haz tu pedido online y recógelo en sucursal. Calidad garantizada en cada bocado.
                </p>
                <div className="flex flex-col sm:flex-row gap-3 md:gap-4 justify-center">
                  <Link 
                    to="/registro" 
                    className="bg-white text-pier-verde px-6 py-3 md:px-8 md:py-4 rounded-full font-bold text-sm md:text-base
                               hover:scale-105 hover:shadow-xl transition-all duration-300 shadow-lg"
                  >
                    Hacer un Pedido Ahora
                  </Link>
                  <Link 
                    to="/productos" 
                    className="border-2 border-white text-white px-6 py-3 md:px-8 md:py-4 rounded-full font-bold text-sm md:text-base
                               hover:bg-white/10 hover:scale-105 transition-all duration-300"
                  >
                    Ver Catálogo Completo
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SUCURSALES */}
        <section className="py-12 md:py-16 lg:py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 xl:px-12">
            <div 
              className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6 lg:gap-8" 
              data-sucursales-section 
              ref={sucursalesRef}
            >
              {(apiSucursales ?? sucursales).map((sucursal, index) => (
                <SucursalCard key={index} sucursal={sucursal} index={index} isVisible={sucursalesVisible} />
              ))}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};

export default Inicio;