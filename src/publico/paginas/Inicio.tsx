import { Clock, Star, MapPin, Loader2 } from 'lucide-react';
import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';

import CarouselExpandido from '../../components/UI/CarouselExpandido';
import type { SlideData } from '../../components/UI/CarouselExpandido';
import VideoScrollPromo from '../../components/UI/VideoScrollPromo';
import SeccionProductosStack from './SeccionProductosStack';
import type { ProductoDestacado } from './SeccionProductosStack';
import SeccionEditable from '../../sitio/SeccionEditable';
import { useBloque, useContenidoSitio } from '../../sitio/ContenidoSitioProvider';
import { DEGRADADOS_POR_QUE, estiloFavorito, iconoPorQue } from '../../sitio/bloques/inicio';
import { urlImagen } from '../../sitio/imagenesLocales';

// Cada sección de la portada lee su bloque del editor del sitio (useBloque)
// y va envuelta en SeccionEditable. Sin datos guardados, cada bloque trae lo
// que la portada siempre mostró. Las tarjetas de sucursales salen de los
// bloques de contacto.

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

// Columnas de "¿Por qué elegirnos?" según cuántas tarjetas hay (1–6): con las
// 4 de siempre, las clases de antes; con otra cantidad, sin huecos raros
const COLUMNAS_POR_QUE: Record<number, string> = {
  1: 'max-w-md mx-auto',
  2: 'sm:grid-cols-2 max-w-4xl mx-auto',
  3: 'sm:grid-cols-2 lg:grid-cols-3',
  4: 'sm:grid-cols-2 lg:grid-cols-4',
  5: 'sm:grid-cols-2 lg:grid-cols-3',
  6: 'sm:grid-cols-2 lg:grid-cols-3',
};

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

interface Sucursal {
  emoji: string;
  title: string;
  subtitle: string;
  address: string;
  hours: string;
  bgColor: string;
  textAccent: string;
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
// COMPONENTE PRINCIPAL
// ============================================
const Inicio: React.FC = () => {
  const [visibleFeatures, setVisibleFeatures] = useState<Set<number>>(new Set());
  const [visibleCTA, setVisibleCTA] = useState(false);
  const [testimonialsVisible, setTestimonialsVisible] = useState(false);
  const [sucursalesVisible, setSucursalesVisible] = useState(false);

  // Reseñas reales de los testimonios; null mientras llegan
  const [apiTestimonials, setApiTestimonials] = useState<Testimonial[] | null>(null);

  // Bloques del editor del sitio
  const carrusel = useBloque('inicio.carrusel');
  const promo = useBloque('inicio.promo');
  const porQue = useBloque('inicio.por_que');
  const favoritos = useBloque('inicio.favoritos');
  const testimonios = useBloque('inicio.testimonios');
  const llamado = useBloque('inicio.llamado');
  const horarios = useBloque('contacto.horarios');
  const direccion = useBloque('contacto.direccion');
  const { cargando: cargandoContenido } = useContenidoSitio();
  const { cantidad, min_estrellas: minEstrellas } = testimonios;

  // Reseñas destacadas: solo reales, tantas y con tantas estrellas como diga
  // el bloque. Se piden ya con lo publicado a la mano (una sola petición) y
  // otra vez si el editor cambia esos números en la vista previa.
  useEffect(() => {
    if (cargandoContenido) return;
    const control = new AbortController();
    fetch(`${API_URL}/api/resenas/destacadas?limite=${cantidad}&min_rating=${minEstrellas}`, { signal: control.signal })
      .then(res => res.json())
      .then((data: { success: boolean; resenas?: ApiResena[] }) => {
        if (control.signal.aborted) return;
        if (!data.success || !Array.isArray(data.resenas)) {
          setApiTestimonials([]);
          return;
        }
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
      })
      .catch(() => {
        // Sin conexión no se inventan testimonios: la sección no se muestra
        if (!control.signal.aborted) setApiTestimonials([]);
      });
    return () => control.abort();
  }, [cargandoContenido, cantidad, minEstrellas]);

  // ============================================
  // DATOS (de los bloques)
  // ============================================
  // La foto del carrusel ocupa toda la pantalla: una subida se pide a 1920 px
  const slideData: SlideData[] = useMemo(() => carrusel.map((slide) => ({
    title: slide.titulo,
    subtitle: slide.subtitulo,
    button: slide.boton_texto,
    enlace: slide.boton_enlace,
    src: urlImagen(slide.imagen, 1920),
  })), [carrusel]);

  // El degradado del ícono va por posición: con las 4 tarjetas de siempre, el de antes
  const features: Feature[] = useMemo(() => porQue.tarjetas.map((tarjeta, index) => {
    const Icono = iconoPorQue(tarjeta.icono);
    return {
      icon: <Icono className="w-6 h-6 md:w-8 md:h-8" />,
      title: tarjeta.titulo,
      description: tarjeta.descripcion,
      gradient: DEGRADADOS_POR_QUE[index % DEGRADADOS_POR_QUE.length],
    };
  }), [porQue]);

  // Las tarjetas se ven a ~350 px: una foto subida se pide a 600 px (las
  // locales de siempre ya son sus versiones -tarjeta de 600 px)
  const productsShowcase: ProductoDestacado[] = useMemo(() => favoritos.tarjetas.map((tarjeta) => {
    const estilo = estiloFavorito(tarjeta.estilo);
    return {
      image: urlImagen(tarjeta.imagen, 600),
      title: tarjeta.titulo,
      subtitle: tarjeta.eslogan,
      description: tarjeta.descripcion,
      price: tarjeta.precio_texto ?? '',
      bgColor: estilo.fondo,
      textColor: estilo.texto,
      accentColor: estilo.acento,
    };
  }), [favoritos]);

  // Las dos primeras sucursales de Contacto; sin dirección propia, la general
  const sucursales: Sucursal[] = useMemo(() => {
    const direccionGeneral = [direccion.calle, direccion.ciudad].filter(Boolean).join(', ');
    return horarios.slice(0, 2).map((s, i) => {
      const nombre = s.sucursal.toLowerCase();
      return {
        emoji: nombre.includes('café') || nombre.includes('cafetería') ? '☕' : '🍰',
        title: s.sucursal,
        subtitle: s.descripcion ?? '',
        address: s.direccion ?? direccionGeneral,
        hours: s.horario,
        bgColor: i === 0 ? 'bg-pier-dorado-claro' : 'bg-pier-verde',
        textAccent: i === 0 ? 'text-gray-800' : 'text-pier-arena-oscuro',
      };
    });
  }, [horarios, direccion]);

  // Sin reseñas que cumplan (o sin conexión) la sección no se muestra;
  // mientras llegan, el spinner de siempre
  const mostrarTestimonios = apiTestimonials === null || apiTestimonials.length > 0;

  // ============================================
  // INTERSECTION OBSERVER
  // ============================================
  const observerConfig = useMemo(() => ({ threshold: 0.15, rootMargin: '-50px 0px' }), []);

  const handleIntersection = useCallback((entries: IntersectionObserverEntry[]) => {
    entries.forEach((entry) => {
      const target = entry.target;
      // Solo las tarjetas de "¿Por qué elegirnos?" llevan índice. Sin este
      // filtro, Number(null) = 0 y al salir de pantalla los testimonios, el
      // llamado o las sucursales ocultaban la primera tarjeta.
      const indiceAtributo = target.getAttribute('data-feature-index');
      const featureIndex = indiceAtributo === null ? null : Number(indiceAtributo);

      if (entry.isIntersecting) {
        if (featureIndex !== null) setVisibleFeatures((prev) => new Set([...prev, featureIndex]));
        if (target.hasAttribute('data-testimonials-section')) setTestimonialsVisible(true);
        if (target.hasAttribute('data-sucursales-section')) setSucursalesVisible(true);
        if (target.hasAttribute('data-cta')) setVisibleCTA(true);
      } else {
        if (featureIndex !== null) {
          setVisibleFeatures((prev) => { const s = new Set(prev); s.delete(featureIndex); return s; });
        }
        if (target.hasAttribute('data-testimonials-section')) setTestimonialsVisible(false);
        if (target.hasAttribute('data-sucursales-section')) setSucursalesVisible(false);
        if (target.hasAttribute('data-cta')) setVisibleCTA(false);
      }
    });
  }, []);

  // Se vuelve a observar cuando cambian los elementos: tarjetas que agrega o
  // quita el editor, o los testimonios que aparecen o se ocultan
  useEffect(() => {
    const observer = new IntersectionObserver(handleIntersection, observerConfig);
    const elements = document.querySelectorAll(
      '[data-feature-index], [data-testimonials-section], [data-cta], [data-sucursales-section]'
    );
    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [handleIntersection, observerConfig, features.length, mostrarTestimonios]);

  // ============================================
  // RENDER
  // ============================================
  return (
    <div className="relative min-h-screen bg-white overflow-x-clip">
      {/* El de index.html: al volver de otra página pública se repone (React 19 lo lleva al <head>) */}
      <title>Pier Repostería | Pasteles y postres artesanales en Huejutla de Reyes</title>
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
        <SeccionEditable seccion="inicio-carrusel">
          <section className="relative h-screen overflow-hidden">
            <CarouselExpandido slides={slideData} autoplay={true} autoplayInterval={6000} />
          </section>
        </SeccionEditable>

        <div className="h-1.5 bg-gradient-to-r from-pier-verde via-pier-verde-oscuro to-pier-verde" />

        {/* Promo: 4 rebanadas = caja de regalo (video avanza con el scroll).
            Si el editor la oculta, se va junto con su separador */}
        {promo.visible && (
          <>
            <SeccionEditable seccion="inicio-promo">
              <VideoScrollPromo promo={promo} />
            </SeccionEditable>

            <div className="h-1.5 bg-gradient-to-r from-pier-verde via-pier-verde-oscuro to-pier-verde" />
          </>
        )}

        {/* FEATURES */}
        <SeccionEditable seccion="inicio-por-que">
          <section className="py-16 md:py-24 lg:py-32">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 xl:px-12">
              <SectionHeader title={porQue.titulo} subtitle={porQue.subtitulo} />
              <div className={`grid grid-cols-1 ${COLUMNAS_POR_QUE[features.length] ?? COLUMNAS_POR_QUE[4]} gap-4 md:gap-6 lg:gap-8`}>
                {features.map((feature, index) => (
                  <FeatureCard key={index} feature={feature} index={index} isVisible={visibleFeatures.has(index)} />
                ))}
              </div>
            </div>
          </section>
        </SeccionEditable>

        {/* ============================================ */}
        {/* PRODUCTOS - SCROLL STACK                     */}
        {/* ============================================ */}
        <SeccionEditable seccion="inicio-favoritos">
          <section className="py-12 md:py-16">
            <div className="text-center mb-8 px-4">
              <h2 className="text-3xl sm:text-4xl md:text-5xl font-heading font-bold text-pier-verde-oscuro mb-3">
                {favoritos.titulo}
              </h2>
              <p className="text-base md:text-lg text-gray-600 max-w-2xl mx-auto">
                {favoritos.subtitulo}
              </p>
            </div>
          </section>

          <SeccionProductosStack productos={productsShowcase} />
        </SeccionEditable>

        {/* TESTIMONIOS: solo reseñas reales */}
        {mostrarTestimonios && (
          <SeccionEditable seccion="inicio-testimonios">
            <section className="py-16 md:py-24 lg:py-32">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 xl:px-12">
                <SectionHeader title={testimonios.titulo} subtitle={testimonios.subtitulo} />
                {/* Con 4 reseñas, 2 × 2 en vez de 3 + 1 */}
                <div
                  className={`grid grid-cols-1 ${apiTestimonials?.length === 4 ? 'md:grid-cols-2' : 'md:grid-cols-3'} gap-4 md:gap-6 lg:gap-8`}
                  data-testimonials-section
                >
                  {apiTestimonials === null ? (
                    <div className="col-span-full flex justify-center py-12">
                      <Loader2 className="w-8 h-8 text-pier-verde animate-spin" />
                    </div>
                  ) : (
                    apiTestimonials.map((testimonial, index) => (
                      <TestimonialCard key={index} testimonial={testimonial} index={index} isVisible={testimonialsVisible} />
                    ))
                  )}
                </div>
              </div>
            </section>
          </SeccionEditable>
        )}

        {/* CTA */}
        <SeccionEditable seccion="inicio-llamado">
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
                    {llamado.titulo}
                  </h2>
                  <p className="text-base md:text-lg lg:text-xl text-pier-arena mb-6 md:mb-8 max-w-2xl mx-auto leading-relaxed">
                    {llamado.texto}
                  </p>
                  <div className="flex flex-col sm:flex-row gap-3 md:gap-4 justify-center">
                    <Link
                      to={llamado.boton_1.enlace}
                      className="bg-white text-pier-verde px-6 py-3 md:px-8 md:py-4 rounded-full font-bold text-sm md:text-base
                                 hover:scale-105 hover:shadow-xl transition-all duration-300 shadow-lg"
                    >
                      {llamado.boton_1.texto}
                    </Link>
                    <Link
                      to={llamado.boton_2.enlace}
                      className="border-2 border-white text-white px-6 py-3 md:px-8 md:py-4 rounded-full font-bold text-sm md:text-base
                                 hover:bg-white/10 hover:scale-105 transition-all duration-300"
                    >
                      {llamado.boton_2.texto}
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </SeccionEditable>

        {/* SUCURSALES: salen de Contacto; su "Editar" abre Sucursales y horarios */}
        <SeccionEditable seccion="contacto-sucursales">
          <section className="py-12 md:py-16 lg:py-20">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 xl:px-12">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6 lg:gap-8" data-sucursales-section>
                {sucursales.map((sucursal, index) => (
                  <SucursalCard key={index} sucursal={sucursal} index={index} isVisible={sucursalesVisible} />
                ))}
              </div>
            </div>
          </section>
        </SeccionEditable>
      </main>
    </div>
  );
};

export default Inicio;