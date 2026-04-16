import { Award, ChefHat, Clock, Heart, Sparkles, Star, Target, Users } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import producto1 from '../assets/imgStatic/productos/producto1.jpg';
import producto2 from '../assets/imgStatic/productos/producto2.jpg';
import producto3 from '../assets/imgStatic/productos/producto3.jpg';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

interface EstadisticaConfig {
  numero: string;
  label: string;
}

interface TimelineConfig {
  year: string;
  title: string;
  description: string;
}

interface MiembroEquipoConfig {
  name: string;
  role: string;
  description: string;
  emoji: string;
}

interface NosotrosConfig {
  historia: {
    titulo: string;
    contenido: string;
    fundacion: string;
  };
  mision: string;
  valores: string[];
  estadisticas: EstadisticaConfig[];
  timeline: TimelineConfig[];
  equipo: MiembroEquipoConfig[];
}

const DEFAULT_CONFIG: NosotrosConfig = {
  historia: {
    titulo: 'Nuestra Historia',
    contenido: 'Más de 15 años endulzando momentos especiales y creando recuerdos inolvidables en cada bocado',
    fundacion: '2009'
  },
  mision: 'En Pier Repostería, nuestra misión es crear experiencias memorables a través de productos artesanales de la más alta calidad. Cada pastel, cada postre y cada bebida son elaborados con dedicación y amor, utilizando los mejores ingredientes.',
  valores: ['Pasión', 'Calidad', 'Comunidad', 'Innovación'],
  estadisticas: [],
  timeline: [],
  equipo: [],
};

const VALUE_ICONS = [
  { icon: <Heart className="w-10 h-10" />, color: 'from-red-500 to-pink-500' },
  { icon: <Award className="w-10 h-10" />, color: 'from-pier-dorado to-pier-dorado-oscuro' },
  { icon: <Users className="w-10 h-10" />, color: 'from-pier-verde to-pier-verde-oscuro' },
  { icon: <Sparkles className="w-10 h-10" />, color: 'from-purple-500 to-indigo-500' },
];

const Nosotros: React.FC = () => {
  const [visibleSections, setVisibleSections] = useState<Set<string>>(new Set());
  const [config, setConfig] = useState<NosotrosConfig>(DEFAULT_CONFIG);
  const [loading, setLoading] = useState(true);

  const [currentYear] = useState(new Date().getFullYear());
  const fundacionYear = parseInt(config.historia.fundacion) || 2009;
  const yearsInBusiness = currentYear - fundacionYear;

  useEffect(() => {
    const fetchConfig = async () => {
      try {
        const res = await fetch(`${API_URL}/api/configuracion/nosotros`);
        const data = await res.json() as { success: boolean; config: Partial<NosotrosConfig> };
        if (data.success && data.config) {
          setConfig(prev => ({
            ...prev,
            ...data.config,
            historia: data.config.historia
              ? { ...prev.historia, ...data.config.historia }
              : prev.historia,
            estadisticas: Array.isArray(data.config.estadisticas) ? data.config.estadisticas : prev.estadisticas,
            timeline: Array.isArray(data.config.timeline) ? data.config.timeline : prev.timeline,
            equipo: Array.isArray(data.config.equipo) ? data.config.equipo : prev.equipo,
          }));
        }
      } catch {
        // Fallback to defaults
      } finally {
        setLoading(false);
      }
    };
    fetchConfig();
  }, []);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const sectionId = entry.target.getAttribute('data-section');
            if (sectionId) {
              setVisibleSections((prev) => new Set([...prev, sectionId]));
            }
          }
        });
      },
      { threshold: 0.1 }
    );

    const sections = document.querySelectorAll('[data-section]');
    sections.forEach((section) => observer.observe(section));

    return () => observer.disconnect();
  }, []);

  const STAT_COLORS = [
    'from-pier-verde to-pier-verde-oscuro',
    'from-pier-dorado to-pier-dorado-oscuro',
    'from-pink-500 to-red-500',
    'from-yellow-400 to-amber-500',
  ];

  const STAT_ICONS = [
    <Clock className="w-8 h-8" />,
    <Users className="w-8 h-8" />,
    <ChefHat className="w-8 h-8" />,
    <Star className="w-8 h-8" />,
  ];

  const defaultStats: EstadisticaConfig[] = [
    { numero: `${yearsInBusiness}+`, label: 'Años de Experiencia' },
    { numero: '10,000+', label: 'Clientes Satisfechos' },
    { numero: '100+', label: 'Recetas Artesanales' },
    { numero: '2', label: 'Sucursales' },
  ];

  const statsSource = config.estadisticas.length > 0 ? config.estadisticas : defaultStats;

  const stats = statsSource.map((s, i) => ({
    icon: STAT_ICONS[i % STAT_ICONS.length],
    number: s.numero,
    label: s.label,
    color: STAT_COLORS[i % STAT_COLORS.length],
  }));

  const TIMELINE_IMAGES = [producto1, producto2, producto3];

  const defaultTimeline: TimelineConfig[] = [
    {
      year: config.historia.fundacion || '2009',
      title: 'Nuestros Inicios',
      description: 'Comenzamos como un pequeño taller familiar en Huejutla, con el sueño de llevar alegría a través de nuestros postres.',
    },
    {
      year: '2015',
      title: 'Primera Sucursal',
      description: 'Abrimos nuestra primera sucursal especializada en repostería, consolidando nuestra presencia en la región.',
    },
    {
      year: '2020',
      title: 'Expansión Cafetería',
      description: 'Inauguramos nuestra sucursal de cafetería, ofreciendo bebidas artesanales y sodas italianas.',
    },
    {
      year: currentYear.toString(),
      title: 'Presente',
      description: 'Hoy servimos a miles de familias, manteniendo nuestra esencia artesanal y compromiso con la calidad.',
    },
  ];

  const timelineSource = config.timeline.length > 0 ? config.timeline : defaultTimeline;

  const timeline = timelineSource.map((item, i) => ({
    ...item,
    image: TIMELINE_IMAGES[i % TIMELINE_IMAGES.length],
  }));

  const defaultTeam: MiembroEquipoConfig[] = [
    {
      name: 'Maria Gonzalez(Ejemplo)',
      role: 'Fundadora & Repostera Principal',
      description: 'Con mas de 15 anos de experiencia, Maria es el corazon de Pier Reposteria.',
      emoji: '👩‍🍳'
    },
    {
      name: 'Carlos Ramirez(Ejemplo)',
      role: 'Maestro Pastelero',
      description: 'Especialista en pasteles personalizados y decoracion artistica.',
      emoji: '🧑‍🍳'
    },
    {
      name: 'Ana Martinez(Ejemplo)',
      role: 'Chef de Cafeteria',
      description: 'Experta en bebidas artesanales y sodas italianas premium.',
      emoji: '☕'
    },
  ];

  const team = config.equipo.length > 0 ? config.equipo : defaultTeam;

  return (
    <div className="min-h-screen bg-white">
      {/* Hero Section */}
      <section className="relative bg-gradient-to-br from-pier-verde-oscuro via-pier-verde to-pier-verde-oscuro text-white pt-32 pb-16 overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-0 left-1/4 w-96 h-96 bg-white rounded-full blur-3xl"></div>
          <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-pier-dorado rounded-full blur-3xl"></div>
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="inline-flex items-center space-x-2 bg-white/20 px-6 py-2 rounded-full mb-8 backdrop-blur-sm">
            <Heart className="text-pier-arena" size={20} />
            <span className="text-pier-arena font-semibold">Desde {config.historia.fundacion || '2009'}</span>
          </div>

          {loading ? (
            <>
              <div className="h-16 bg-white/20 rounded-lg w-96 mx-auto mb-6 animate-pulse"></div>
              <div className="h-8 bg-white/10 rounded-lg w-[600px] max-w-full mx-auto animate-pulse"></div>
            </>
          ) : (
            <>
              <h1 className="text-5xl md:text-7xl font-heading font-bold mb-6">
                {config.historia.titulo}
              </h1>
              <p className="text-xl md:text-2xl text-pier-arena max-w-3xl mx-auto leading-relaxed">
                {config.historia.contenido}
              </p>
            </>
          )}
        </div>
      </section>

      {/* Estadísticas */}
      <section className="py-16 -mt-16 relative z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {stats.map((stat, index) => (
              <div
                key={index}
                data-section={`stat-${index}`}
                className={`bg-white rounded-2xl shadow-xl p-8 text-center transition-all duration-700 hover:-translate-y-2 ${
                  visibleSections.has(`stat-${index}`)
                    ? 'opacity-100 translate-y-0'
                    : 'opacity-0 translate-y-10'
                }`}
              >
                <div className={`w-16 h-16 bg-gradient-to-br ${stat.color} rounded-xl flex items-center justify-center text-white mx-auto mb-4`}>
                  {stat.icon}
                </div>
                <div className="text-4xl font-bold text-pier-verde-oscuro mb-2">{stat.number}</div>
                <div className="text-gray-600 font-semibold">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Nuestra Misión */}
      <section className="py-20 bg-gradient-to-b from-white to-pier-arena/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div
            data-section="mission"
            className={`grid lg:grid-cols-2 gap-12 items-center transition-all duration-1000 ${
              visibleSections.has('mission')
                ? 'opacity-100 translate-x-0'
                : 'opacity-0 -translate-x-20'
            }`}
          >
            <div>
              <div className="inline-flex items-center space-x-2 bg-pier-verde/10 px-6 py-2 rounded-full mb-6">
                <Target className="text-pier-verde" size={20} />
                <span className="text-pier-verde font-semibold">Nuestra Misión</span>
              </div>

              <h2 className="text-4xl md:text-5xl font-heading font-bold text-pier-verde-oscuro mb-6">
                Endulzar tu vida, un momento a la vez
              </h2>

              {loading ? (
                <div className="space-y-3 animate-pulse">
                  <div className="h-4 bg-gray-200 rounded w-full"></div>
                  <div className="h-4 bg-gray-200 rounded w-full"></div>
                  <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                </div>
              ) : (
                <p className="text-lg text-gray-700 mb-6 leading-relaxed">
                  {config.mision}
                </p>
              )}
            </div>

            <div className="relative">
              <div className="relative rounded-2xl overflow-hidden shadow-2xl">
                <img
                  src={producto1}
                  alt="Nuestros productos"
                  className="w-full h-[500px] object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent"></div>
                <div className="absolute bottom-8 left-8 text-white">
                  <p className="text-2xl font-bold">Hecho con amor</p>
                  <p className="text-pier-arena">Desde Huejutla para ti</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Nuestros Valores */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-heading font-bold text-pier-verde-oscuro mb-4">
              Nuestros Valores
            </h2>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              Los principios que guían cada decisión y cada producto que creamos
            </p>
          </div>

          <div
            data-section="values"
            className={`grid md:grid-cols-2 lg:grid-cols-${Math.min(config.valores.length, 4)} gap-8`}
          >
            {loading ? (
              Array.from({ length: 4 }).map((_, index) => (
                <div key={index} className="bg-white p-8 rounded-2xl shadow-lg animate-pulse">
                  <div className="w-16 h-16 bg-gray-200 rounded-xl mb-6"></div>
                  <div className="h-6 bg-gray-200 rounded w-24 mb-3"></div>
                  <div className="h-4 bg-gray-200 rounded w-full"></div>
                </div>
              ))
            ) : (
              config.valores.map((valor, index) => {
                const visual = VALUE_ICONS[index % VALUE_ICONS.length];
                return (
                  <div
                    key={index}
                    className={`group bg-white p-8 rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-700 ${
                      visibleSections.has('values')
                        ? 'opacity-100 translate-y-0'
                        : 'opacity-0 translate-y-10'
                    }`}
                    style={{ transitionDelay: `${index * 100}ms` }}
                  >
                    <div className={`w-16 h-16 bg-gradient-to-br ${visual.color} rounded-xl flex items-center justify-center text-white mb-6 group-hover:scale-110 transition-transform`}>
                      {visual.icon}
                    </div>
                    <h3 className="text-xl font-bold text-pier-verde-oscuro mb-3">{valor}</h3>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </section>

      {/* Línea de Tiempo */}
      <section className="py-20 bg-gradient-to-b from-pier-arena/20 to-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-heading font-bold text-pier-verde-oscuro mb-4">
              Nuestro Recorrido
            </h2>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              Un viaje de pasión, dedicación y crecimiento continuo
            </p>
          </div>

          <div className="relative">
            {/* Línea vertical */}
            <div className="absolute left-1/2 transform -translate-x-1/2 w-1 h-full bg-gradient-to-b from-pier-verde via-pier-dorado to-pier-verde hidden lg:block"></div>

            <div className="space-y-16">
              {timeline.map((item, index) => {
                const isEven = index % 2 === 0;
                return (
                  <div
                    key={index}
                    data-section={`timeline-${index}`}
                    className={`relative grid lg:grid-cols-2 gap-8 items-center transition-all duration-1000 ${
                      visibleSections.has(`timeline-${index}`)
                        ? 'opacity-100 translate-x-0'
                        : `opacity-0 ${isEven ? '-translate-x-20' : 'translate-x-20'}`
                    }`}
                  >
                    {isEven ? (
                      <>
                        <div className="text-right lg:pr-12">
                          <div className="inline-block bg-pier-verde text-white px-6 py-2 rounded-full font-bold text-lg mb-4">
                            {item.year}
                          </div>
                          <h3 className="text-2xl font-bold text-pier-verde-oscuro mb-3">{item.title}</h3>
                          <p className="text-gray-600 leading-relaxed">{item.description}</p>
                        </div>
                        <div className="relative">
                          <img
                            src={item.image}
                            alt={item.title}
                            className="rounded-2xl shadow-xl w-full h-64 object-cover"
                          />
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="relative lg:order-2">
                          <img
                            src={item.image}
                            alt={item.title}
                            className="rounded-2xl shadow-xl w-full h-64 object-cover"
                          />
                        </div>
                        <div className="lg:pl-12 lg:order-1">
                          <div className="inline-block bg-pier-dorado text-white px-6 py-2 rounded-full font-bold text-lg mb-4">
                            {item.year}
                          </div>
                          <h3 className="text-2xl font-bold text-pier-verde-oscuro mb-3">{item.title}</h3>
                          <p className="text-gray-600 leading-relaxed">{item.description}</p>
                        </div>
                      </>
                    )}

                    {/* Punto en la línea */}
                    <div className="absolute left-1/2 top-1/2 transform -translate-x-1/2 -translate-y-1/2 w-6 h-6 bg-white border-4 border-pier-verde rounded-full hidden lg:block"></div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Nuestro Equipo */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-heading font-bold text-pier-verde-oscuro mb-4">
              Conoce al Equipo
            </h2>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              Las manos expertas detrás de cada creación
            </p>
          </div>

          <div
            data-section="team"
            className="grid md:grid-cols-3 gap-8"
          >
            {team.map((member, index) => (
              <div
                key={index}
                className={`bg-gradient-to-br from-pier-verde/10 to-pier-dorado/10 p-8 rounded-2xl text-center transition-all duration-700 hover:-translate-y-2 hover:shadow-xl ${
                  visibleSections.has('team')
                    ? 'opacity-100 scale-100'
                    : 'opacity-0 scale-90'
                }`}
                style={{ transitionDelay: `${index * 100}ms` }}
              >
                <div className="w-24 h-24 mx-auto mb-6 bg-white rounded-full flex items-center justify-center text-5xl shadow-lg">
                  {member.emoji}
                </div>
                <h3 className="text-xl font-bold text-pier-verde-oscuro mb-2">{member.name}</h3>
                <p className="text-pier-verde font-semibold mb-4">{member.role}</p>
                <p className="text-gray-600 leading-relaxed">{member.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Final */}
      <section className="py-20 bg-gradient-to-r from-pier-verde via-pier-verde-oscuro to-pier-verde">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl md:text-4xl font-heading font-bold text-white mb-6">
            ¿Listo para ser parte de nuestra historia?
          </h2>
          <p className="text-xl text-pier-arena mb-8">
            Visítanos y descubre por qué somos la repostería favorita de Huejutla
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              to="/productos"
              className="bg-white text-pier-verde px-8 py-4 rounded-full font-bold hover:scale-105 transition-transform shadow-2xl inline-block"
            >
              Ver Nuestros Productos
            </Link>
            <Link
              to="/contacto"
              className="border-2 border-white text-white px-8 py-4 rounded-full font-bold hover:bg-white/10 transition-all inline-block"
            >
              Contáctanos
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Nosotros;