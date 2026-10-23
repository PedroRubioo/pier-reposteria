import { ChevronDown, Search, ShoppingCart, CreditCard, Cake, Phone, MapPin, HelpCircle, Shield, AlertCircle, Lock, FileText, Loader2 } from 'lucide-react';
import React, { useState, useMemo, useEffect } from 'react';
import { Link } from 'react-router-dom';

import { useBloque, useContenidoSitio } from '../../sitio/ContenidoSitioProvider';
import SeccionEditable from '../../sitio/SeccionEditable';

// Las preguntas salen del editor del sitio (faq.preguntas) y el correo del
// llamado final, de los datos de contacto (contacto.email). Sin nada
// publicado, son las de siempre (Diseno_Editor_Sitio.md §3.2).

const FAQ: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Todas');
  const [visibleSections, setVisibleSections] = useState<Set<string>>(new Set());
  const { cargando } = useContenidoSitio();
  const faqs = useBloque('faq.preguntas');
  const email = useBloque('contacto.email');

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
  }, [cargando]);

  const categories = useMemo(() => {
    const uniqueCats = Array.from(new Set(faqs.map((f) => f.categoria)));
    return ['Todas', ...uniqueCats];
  }, [faqs]);

  const filteredFAQs = useMemo(() => {
    return faqs.filter(faq => {
      const matchesSearch =
        faq.pregunta.toLowerCase().includes(searchTerm.toLowerCase()) ||
        faq.respuesta.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCategory = selectedCategory === 'Todas' || faq.categoria === selectedCategory;
      return matchesSearch && matchesCategory;
    });
  }, [faqs, searchTerm, selectedCategory]);

  const toggleFAQ = (index: number) => {
    setOpenIndex(openIndex === index ? null : index);
  };

  const quickLinks = [
    { icon: <Phone />, text: 'Hacer un pedido', link: '/contacto' },
    { icon: <Cake />, text: 'Ver productos', link: '/productos' },
    { icon: <Shield />, text: 'Aviso de Privacidad', link: '/legales' },
  ];

  const categoryIcons: Record<string, React.ReactNode> = {
    'Pedidos': <ShoppingCart className="w-5 h-5" />,
    'Devoluciones': <AlertCircle className="w-5 h-5" />,
    'Seguridad': <Lock className="w-5 h-5" />,
    'Pagos': <CreditCard className="w-5 h-5" />,
    'Privacidad': <Shield className="w-5 h-5" />,
    'Legal': <FileText className="w-5 h-5" />,
    'Sucursales': <MapPin className="w-5 h-5" />,
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-pier-arena/30 to-white">
      <title>Preguntas frecuentes · Pier Repostería</title>
      {/* Hero Section */}
      <section className="relative bg-gradient-to-br from-pier-verde-oscuro via-pier-verde to-pier-verde-oscuro text-white pt-32 pb-12 overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-10 left-10 w-64 h-64 bg-white rounded-full blur-3xl"></div>
          <div className="absolute bottom-10 right-10 w-96 h-96 bg-pier-dorado rounded-full blur-3xl"></div>
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="inline-flex items-center space-x-2 bg-white/20 px-6 py-2 rounded-full mb-8 backdrop-blur-sm">
            <HelpCircle className="text-pier-arena" size={20} />
            <span className="text-pier-arena font-semibold">Centro de Ayuda</span>
          </div>

          <h1 className="text-5xl md:text-6xl font-heading font-bold mb-6">
            Preguntas Frecuentes
          </h1>
          <p className="text-xl md:text-2xl text-pier-arena max-w-3xl mx-auto">
            Resuelve tus dudas sobre nuestros servicios, seguridad y políticas de compra.
          </p>
        </div>
      </section>

      {/* Enlaces Rápidos */}
      <section className="py-12 -mt-8 relative z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div
            data-section="quick-links"
            className="grid grid-cols-1 md:grid-cols-3 gap-6"
          >
            {quickLinks.map((link, index) => (
              <Link
                key={index}
                to={link.link}
                className={`group bg-white rounded-2xl shadow-xl hover:shadow-2xl p-6 transition-all duration-700 hover:-translate-y-2 flex items-center gap-4 ${
                  visibleSections.has('quick-links')
                    ? 'opacity-100 translate-y-0'
                    : 'opacity-0 translate-y-10'
                }`}
                style={{ transitionDelay: `${index * 100}ms` }}
              >
                <div className="w-12 h-12 bg-gradient-to-br from-pier-verde to-pier-verde-oscuro rounded-xl flex items-center justify-center text-white group-hover:scale-110 transition-transform">
                  {link.icon}
                </div>
                <span className="font-semibold text-pier-verde-oscuro group-hover:text-pier-verde transition-colors">
                  {link.text}
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Búsqueda, filtros (las categorías salen de las preguntas) y lista */}
      <SeccionEditable seccion="faq-preguntas">
        <section
          data-section="search"
          className={`py-8 transition-all duration-700 ${
            visibleSections.has('search')
              ? 'opacity-100 translate-y-0'
              : 'opacity-0 translate-y-10'
          }`}
        >
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
            {/* Barra de búsqueda */}
            <div className="relative mb-6">
              <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
              <input
                type="text"
                placeholder="Buscar preguntas (ej. devoluciones, pagos...)"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-12 pr-4 py-4 border-2 border-pier-verde/30 rounded-xl focus:outline-none focus:border-pier-verde transition-all text-lg"
              />
            </div>

            {/* Filtros de categoría */}
            <div className="flex flex-wrap gap-3 justify-center">
              {categories.map(category => (
                <button
                  key={category}
                  onClick={() => setSelectedCategory(category)}
                  className={`px-6 py-2 rounded-full font-semibold transition-all flex items-center gap-2 ${
                    selectedCategory === category
                      ? 'bg-pier-verde text-white shadow-lg scale-105'
                      : 'bg-white text-gray-600 hover:bg-pier-verde/20 shadow'
                  }`}
                >
                  {category !== 'Todas' && categoryIcons[category]}
                  {category}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Lista de Preguntas */}
        <section className="py-12">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
            {cargando ? (
              <div className="flex flex-col items-center justify-center py-20">
                <Loader2 className="w-10 h-10 text-pier-verde animate-spin mb-4" />
                <p className="text-gray-500 font-medium">Cargando preguntas frecuentes...</p>
              </div>
            ) : (
              <>
                {/* Contador */}
                <div className="mb-8 text-center">
                  <p className="text-gray-600">
                    Mostrando <span className="font-bold text-pier-verde">{filteredFAQs.length}</span> pregunta{filteredFAQs.length !== 1 ? 's' : ''}
                  </p>
                </div>

                {filteredFAQs.length === 0 ? (
                  <div className="text-center py-20">
                    <div className="text-6xl mb-4">🤔</div>
                    <h3 className="text-2xl font-bold text-gray-700 mb-2">No encontramos respuestas</h3>
                    <p className="text-gray-500 mb-6">Intenta con otros términos o contáctanos directamente.</p>
                    <Link
                      to="/contacto"
                      className="inline-block bg-pier-verde text-white px-8 py-3 rounded-full font-bold hover:scale-105 transition-transform"
                    >
                      Ir a Contacto
                    </Link>
                  </div>
                ) : (
                  <div
                    data-section="faqs"
                    className="space-y-4"
                  >
                    {filteredFAQs.map((faq, index) => (
                      <div
                        key={index}
                        className={`bg-white rounded-xl shadow-lg hover:shadow-xl transition-all duration-500 overflow-hidden border border-gray-100 ${
                          visibleSections.has('faqs')
                            ? 'opacity-100 translate-y-0'
                            : 'opacity-0 translate-y-10'
                        }`}
                        style={{ transitionDelay: `${index * 50}ms` }}
                      >
                        <button
                          onClick={() => toggleFAQ(index)}
                          className="w-full px-6 py-5 flex items-center justify-between text-left hover:bg-pier-arena/10 transition-colors"
                        >
                          <div className="flex items-start gap-4 flex-1">
                            <div className="mt-1">
                              {categoryIcons[faq.categoria] && (
                                <div className="w-10 h-10 bg-gradient-to-br from-pier-verde to-pier-verde-oscuro rounded-lg flex items-center justify-center text-white shadow-md">
                                  {categoryIcons[faq.categoria]}
                                </div>
                              )}
                            </div>
                            <div className="flex-1">
                              <span className="inline-block px-3 py-1 bg-pier-verde/10 text-pier-verde text-xs font-semibold rounded-full mb-2">
                                {faq.categoria}
                              </span>
                              <h3 className="text-lg font-bold text-pier-verde-oscuro">
                                {faq.pregunta}
                              </h3>
                            </div>
                          </div>
                          <ChevronDown
                            className={`text-pier-verde transition-transform duration-300 flex-shrink-0 ml-4 ${
                              openIndex === index ? 'rotate-180' : ''
                            }`}
                            size={24}
                          />
                        </button>

                        <div
                          className={`overflow-hidden transition-all duration-300 ${
                            openIndex === index ? 'max-h-96 opacity-100' : 'max-h-0 opacity-0'
                          }`}
                        >
                          <div className="px-6 pb-6 pt-2 pl-20">
                            <p className="text-gray-700 leading-relaxed border-l-2 border-pier-dorado pl-4">
                              {faq.respuesta}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        </section>
      </SeccionEditable>

      {/* Sección de ayuda adicional */}
      <section
        data-section="help-cta"
        className={`py-16 bg-gradient-to-r from-pier-verde via-pier-verde-oscuro to-pier-verde transition-all duration-1000 ${
          visibleSections.has('help-cta')
            ? 'opacity-100 translate-y-0'
            : 'opacity-0 translate-y-10'
        }`}
      >
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl md:text-4xl font-heading font-bold text-white mb-6">
            ¿Necesitas más información?
          </h2>
          <p className="text-xl text-pier-arena mb-8">
            Consulta nuestros documentos legales detallados o contáctanos.
          </p>
          {/* El correo es el de los datos de contacto */}
          <SeccionEditable seccion="contacto-datos" className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              to="/legales"
              className="bg-white text-pier-verde px-8 py-4 rounded-full font-bold hover:scale-105 transition-transform shadow-2xl inline-block"
            >
              Ver Términos Completos
            </Link>
            <a
              href={`mailto:${email}`}
              className="border-2 border-white text-white px-8 py-4 rounded-full font-bold hover:bg-white/10 transition-all inline-block"
            >
              Email: {email}
            </a>
          </SeccionEditable>
        </div>
      </section>
    </div>
  );
};

export default FAQ;
