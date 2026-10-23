import { Award, ChefHat, Clock, Heart, Sparkles, Star, Target, Users } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import { useBloque, useContenidoSitio } from '../../sitio/ContenidoSitioProvider';
import SeccionEditable from '../../sitio/SeccionEditable';
import { urlImagen } from '../../sitio/imagenesLocales';

// Textos, fotos y personas salen del editor del sitio (bloques nosotros.*,
// Diseno_Editor_Sitio.md §3.2). Sin nada publicado, cada bloque trae lo que
// la página siempre mostró; el equipo, sin personas, no se muestra.

// Ancho pedido a Cloudinary para las fotos subidas (las del sitio se usan tal cual)
const ANCHO_FOTO_MISION = 1200;
const ANCHO_FOTO_RECORRIDO = 1200;
const ANCHO_FOTO_EQUIPO = 192;

const VALUE_ICONS = [
  { icon: <Heart className="w-10 h-10" />, color: 'from-red-500 to-pink-500' },
  { icon: <Award className="w-10 h-10" />, color: 'from-pier-dorado to-pier-dorado-oscuro' },
  { icon: <Users className="w-10 h-10" />, color: 'from-pier-verde to-pier-verde-oscuro' },
  { icon: <Sparkles className="w-10 h-10" />, color: 'from-purple-500 to-indigo-500' },
];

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

const Nosotros: React.FC = () => {
  const [visibleSections, setVisibleSections] = useState<Set<string>>(new Set());
  const { cargando } = useContenidoSitio();
  const historia = useBloque('nosotros.historia');
  const estadisticas = useBloque('nosotros.estadisticas');
  const mision = useBloque('nosotros.mision');
  const misionDetalle = useBloque('nosotros.mision_detalle');
  const valores = useBloque('nosotros.valores');
  const recorrido = useBloque('nosotros.timeline');
  const equipo = useBloque('nosotros.equipo');
  const llamado = useBloque('nosotros.cta');

  // Se vuelve a observar cuando aparecen elementos animados: al llegar lo
  // publicado (p. ej. el equipo, que sin datos no existe) o al editar en la
  // vista previa una lista que crece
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
  }, [cargando, estadisticas.length, recorrido.length, equipo.length]);

  const stats = estadisticas.map((s, i) => ({
    icon: STAT_ICONS[i % STAT_ICONS.length],
    number: s.numero,
    label: s.label,
    color: STAT_COLORS[i % STAT_COLORS.length],
  }));

  const fotoMision = urlImagen(misionDetalle.imagen, ANCHO_FOTO_MISION);

  // overflow-x-clip: los hitos que entran desde la derecha (translate-x-20)
  // no deben ensanchar la página en el teléfono mientras esperan su turno
  return (
    <div className="min-h-screen overflow-x-clip bg-white">
      <title>Nosotros · Pier Repostería</title>
      {/* Hero Section */}
      <SeccionEditable seccion="nosotros-historia">
        <section className="relative bg-gradient-to-br from-pier-verde-oscuro via-pier-verde to-pier-verde-oscuro text-white pt-32 pb-16 overflow-hidden">
          <div className="absolute inset-0 opacity-10">
            <div className="absolute top-0 left-1/4 w-96 h-96 bg-white rounded-full blur-3xl"></div>
            <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-pier-dorado rounded-full blur-3xl"></div>
          </div>

          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <div className="inline-flex items-center space-x-2 bg-white/20 px-6 py-2 rounded-full mb-8 backdrop-blur-sm">
              <Heart className="text-pier-arena" size={20} />
              <span className="text-pier-arena font-semibold">Desde {historia.fundacion}</span>
            </div>

            {cargando ? (
              <>
                <div className="h-16 bg-white/20 rounded-lg w-96 mx-auto mb-6 animate-pulse"></div>
                <div className="h-8 bg-white/10 rounded-lg w-[600px] max-w-full mx-auto animate-pulse"></div>
              </>
            ) : (
              <>
                <h1 className="text-5xl md:text-7xl font-heading font-bold mb-6">
                  {historia.titulo}
                </h1>
                <p className="text-xl md:text-2xl text-pier-arena max-w-3xl mx-auto leading-relaxed">
                  {historia.contenido}
                </p>
              </>
            )}
          </div>
        </section>
      </SeccionEditable>

      {/* Estadísticas */}
      <SeccionEditable seccion="nosotros-estadisticas">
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
      </SeccionEditable>

      {/* Nuestra Misión */}
      <SeccionEditable seccion="nosotros-mision">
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
                  {misionDetalle.titulo}
                </h2>

                {cargando ? (
                  <div className="space-y-3 animate-pulse">
                    <div className="h-4 bg-gray-200 rounded w-full"></div>
                    <div className="h-4 bg-gray-200 rounded w-full"></div>
                    <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                  </div>
                ) : (
                  <p className="text-lg text-gray-700 mb-6 leading-relaxed">
                    {mision}
                  </p>
                )}
              </div>

              <div className="relative">
                <div className="relative rounded-2xl overflow-hidden shadow-2xl">
                  <img
                    src={fotoMision || undefined}
                    alt="Nuestros productos"
                    className="w-full h-[500px] object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent"></div>
                  <div className="absolute bottom-8 left-8 text-white">
                    <p className="text-2xl font-bold">{misionDetalle.leyenda_titulo}</p>
                    <p className="text-pier-arena">{misionDetalle.leyenda_texto}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </SeccionEditable>

      {/* Nuestros Valores */}
      <SeccionEditable seccion="nosotros-valores">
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
              className={`grid md:grid-cols-2 lg:grid-cols-${Math.min(valores.length, 4)} gap-8`}
            >
              {cargando ? (
                Array.from({ length: 4 }).map((_, index) => (
                  <div key={index} className="bg-white p-8 rounded-2xl shadow-lg animate-pulse">
                    <div className="w-16 h-16 bg-gray-200 rounded-xl mb-6"></div>
                    <div className="h-6 bg-gray-200 rounded w-24 mb-3"></div>
                    <div className="h-4 bg-gray-200 rounded w-full"></div>
                  </div>
                ))
              ) : (
                valores.map((valor, index) => {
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
      </SeccionEditable>

      {/* Línea de Tiempo */}
      <SeccionEditable seccion="nosotros-recorrido">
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
                {recorrido.map((item, index) => {
                  const isEven = index % 2 === 0;
                  // Sin foto propia, useBloque ya puso la de su posición
                  const foto = urlImagen(item.image, ANCHO_FOTO_RECORRIDO) || undefined;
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
                              src={foto}
                              alt={item.title}
                              className="rounded-2xl shadow-xl w-full h-64 object-cover"
                            />
                          </div>
                        </>
                      ) : (
                        <>
                          <div className="relative lg:order-2">
                            <img
                              src={foto}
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
      </SeccionEditable>

      {/* Nuestro Equipo: sin personas no se muestra */}
      {equipo.length > 0 && (
        <SeccionEditable seccion="nosotros-equipo">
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
                {equipo.map((member, index) => {
                  const foto = urlImagen(member.photo, ANCHO_FOTO_EQUIPO);
                  return (
                    <div
                      key={index}
                      className={`bg-gradient-to-br from-pier-verde/10 to-pier-dorado/10 p-8 rounded-2xl text-center transition-all duration-700 hover:-translate-y-2 hover:shadow-xl ${
                        visibleSections.has('team')
                          ? 'opacity-100 scale-100'
                          : 'opacity-0 scale-90'
                      }`}
                      style={{ transitionDelay: `${index * 100}ms` }}
                    >
                      {/* Con foto, la foto redonda; sin ella, el emoji */}
                      <div className="w-24 h-24 mx-auto mb-6 bg-white rounded-full flex items-center justify-center text-5xl shadow-lg">
                        {foto ? (
                          <img
                            src={foto}
                            alt={`Foto de ${member.name}`}
                            loading="lazy"
                            className="w-full h-full rounded-full object-cover"
                          />
                        ) : (
                          member.emoji
                        )}
                      </div>
                      <h3 className="text-xl font-bold text-pier-verde-oscuro mb-2">{member.name}</h3>
                      <p className="text-pier-verde font-semibold mb-4">{member.role}</p>
                      <p className="text-gray-600 leading-relaxed">{member.description}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        </SeccionEditable>
      )}

      {/* CTA Final */}
      <SeccionEditable seccion="nosotros-llamado">
        <section className="py-20 bg-gradient-to-r from-pier-verde via-pier-verde-oscuro to-pier-verde">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <h2 className="text-3xl md:text-4xl font-heading font-bold text-white mb-6">
              {llamado.titulo}
            </h2>
            <p className="text-xl text-pier-arena mb-8">
              {llamado.texto}
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link
                to={llamado.boton_1.enlace}
                className="bg-white text-pier-verde px-8 py-4 rounded-full font-bold hover:scale-105 transition-transform shadow-2xl inline-block"
              >
                {llamado.boton_1.texto}
              </Link>
              <Link
                to={llamado.boton_2.enlace}
                className="border-2 border-white text-white px-8 py-4 rounded-full font-bold hover:bg-white/10 transition-all inline-block"
              >
                {llamado.boton_2.texto}
              </Link>
            </div>
          </div>
        </section>
      </SeccionEditable>
    </div>
  );
};

export default Nosotros;
