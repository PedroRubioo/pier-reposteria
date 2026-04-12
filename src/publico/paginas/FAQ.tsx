import { ChevronDown, Search, ShoppingCart, CreditCard, Cake, Phone, MapPin, HelpCircle, Shield, AlertCircle, Lock, FileText, Loader2 } from 'lucide-react';
import React, { useState, useMemo, useEffect } from 'react';
import { Link } from 'react-router-dom';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

interface FAQItem {
  question: string;
  answer: string;
  category: string;
}

interface FAQAPIItem {
  categoria: string;
  pregunta: string;
  respuesta: string;
}

interface FAQAPIResponse {
  success: boolean;
  config: {
    preguntas: FAQAPIItem[];
  };
}

const DEFAULT_FAQS: FAQItem[] = [
  { question: '¿Ofrecen servicio de entrega a domicilio?', answer: 'Actualmente, Pastelería Pier NO ofrece servicio de envíos o entregas a domicilio. Todos los pedidos realizados a través de la web o app deben recogerse directamente en la sucursal seleccionada en Huejutla de Reyes.', category: 'Pedidos' },
  { question: '¿Puedo cancelar mi pedido después de pagarlo?', answer: 'Puedes solicitar la cancelación de un pedido únicamente ANTES de que el producto comience a ser elaborado. Si el proceso de producción ya inició, no será posible cancelar. Tampoco generamos cargos si la cancelación es por falta de insumos de nuestra parte.', category: 'Pedidos' },
  { question: '¿Con cuánto tiempo de anticipación debo pedir?', answer: 'Para garantizar la disponibilidad y frescura, recomendamos realizar tus pedidos con anticipación. Recuerda que nuestros productos son artesanales y elaborados el mismo día para asegurar su calidad.', category: 'Pedidos' },
  { question: '¿Cuál es su política de devoluciones?', answer: 'Las devoluciones aplican únicamente el mismo día de la compra. Es requisito indispensable presentar al menos la mitad (50%) del producto en buenas condiciones para validar la incidencia.', category: 'Devoluciones' },
  { question: '¿Cuánto tardan en realizar un reembolso?', answer: 'Si tu devolución es aprobada, el reembolso se gestionará en un máximo de 3 horas hábiles posteriores a la validación de la compra. El costo es absorbido por nosotros si se cumplen las condiciones.', category: 'Devoluciones' },
  { question: '¿Qué cubren sus garantías?', answer: 'Garantizamos la frescura y calidad el día de la compra. Sin embargo, la garantía NO cubre daños ocasionados por mal manejo, almacenamiento inadecuado (falta de refrigeración) o transporte realizado por el cliente.', category: 'Devoluciones' },
  { question: '¿Es seguro ingresar mis datos en su sitio?', answer: 'Sí. Implementamos medidas de seguridad como cifrado de datos en tránsito (TLS/SSL) y servidores seguros para proteger tu información. Cumplimos con los estándares de seguridad para prevenir accesos no autorizados.', category: 'Seguridad' },
  { question: '¿Guardan los datos de mi tarjeta de crédito?', answer: 'No. Pastelería Pier NO recopila ni almacena datos financieros sensibles como números de tarjeta, CVV o cuentas bancarias. Todas las transacciones se procesan a través de plataformas de pago externas y seguras.', category: 'Seguridad' },
  { question: '¿Qué métodos de pago aceptan?', answer: 'Aceptamos pagos en efectivo directamente en sucursal y pagos electrónicos mediante tarjeta de crédito o débito (principalmente Santander) a través de nuestra plataforma.', category: 'Pagos' },
  { question: '¿Qué hacen con mis datos personales?', answer: 'Tus datos (nombre, teléfono, correo) se usan principalmente para gestionar tus pedidos y comunicarnos contigo. Solo enviamos publicidad si nos das tu consentimiento expreso. Cumplimos estrictamente con la LFPDPPP.', category: 'Privacidad' },
  { question: '¿Cómo puedo ejercer mis derechos ARCO?', answer: 'Puedes Acceder, Rectificar, Cancelar u Oponerse al tratamiento de tus datos enviando una solicitud a pierreposteria@gmail.com o llamando al 789 896 5413. Responderemos en un plazo máximo de 20 días hábiles.', category: 'Privacidad' },
  { question: '¿Por cuánto tiempo guardan mi información?', answer: 'Conservamos tus datos personales por un periodo máximo de 5 años a partir de tu última interacción con nosotros, salvo que la ley disponga lo contrario.', category: 'Privacidad' },
  { question: '¿Dónde puedo presentar una queja legal?', answer: 'Si consideras que tus derechos como consumidor han sido vulnerados, puedes acudir a la PROFECO. Para temas de datos personales, la autoridad competente es el INAI. Nos regimos por las leyes de Huejutla de Reyes, Hidalgo.', category: 'Legal' },
  { question: '¿Dónde están ubicados?', answer: 'Nuestra matriz se encuentra en Calle Allende, Colonia Tahuizán, Huejutla de Reyes, Hidalgo, C.P. 43000. Contamos con atención para recolección de pedidos en nuestros horarios habituales.', category: 'Sucursales' },
];

const FAQ: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Todas');
  const [visibleSections, setVisibleSections] = useState<Set<string>>(new Set());
  const [faqs, setFaqs] = useState<FAQItem[]>(DEFAULT_FAQS);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchFAQs = async () => {
      try {
        const res = await fetch(`${API_URL}/api/configuracion/faq`);
        if (!res.ok) throw new Error('Error al obtener FAQ');
        const data: FAQAPIResponse = await res.json();
        if (data.success && data.config.preguntas.length > 0) {
          setFaqs(
            data.config.preguntas.map((item) => ({
              category: item.categoria,
              question: item.pregunta,
              answer: item.respuesta,
            }))
          );
        }
      } catch {
        // Fallback: keep DEFAULT_FAQS
      } finally {
        setLoading(false);
      }
    };
    fetchFAQs();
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
  }, [loading]);

  const categories = useMemo(() => {
    const uniqueCats = Array.from(new Set(faqs.map((f) => f.category)));
    return ['Todas', ...uniqueCats];
  }, [faqs]);

  const filteredFAQs = useMemo(() => {
    return faqs.filter(faq => {
      const matchesSearch =
        faq.question.toLowerCase().includes(searchTerm.toLowerCase()) ||
        faq.answer.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCategory = selectedCategory === 'Todas' || faq.category === selectedCategory;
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

      {/* Búsqueda y Filtros */}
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
          {loading ? (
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
                            {categoryIcons[faq.category] && (
                              <div className="w-10 h-10 bg-gradient-to-br from-pier-verde to-pier-verde-oscuro rounded-lg flex items-center justify-center text-white shadow-md">
                                {categoryIcons[faq.category]}
                              </div>
                            )}
                          </div>
                          <div className="flex-1">
                            <span className="inline-block px-3 py-1 bg-pier-verde/10 text-pier-verde text-xs font-semibold rounded-full mb-2">
                              {faq.category}
                            </span>
                            <h3 className="text-lg font-bold text-pier-verde-oscuro">
                              {faq.question}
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
                            {faq.answer}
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
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              to="/legales"
              className="bg-white text-pier-verde px-8 py-4 rounded-full font-bold hover:scale-105 transition-transform shadow-2xl inline-block"
            >
              Ver Términos Completos
            </Link>
            <a
              href="mailto:pierreposteria@gmail.com"
              className="border-2 border-white text-white px-8 py-4 rounded-full font-bold hover:bg-white/10 transition-all inline-block"
            >
              Email: pierreposteria@gmail.com
            </a>
          </div>
        </div>
      </section>
    </div>
  );
};

export default FAQ;