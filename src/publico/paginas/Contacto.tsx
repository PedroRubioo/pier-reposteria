import { Mail, Phone, MapPin, Clock, Send, MessageCircle } from 'lucide-react';
import React, { useState, useEffect } from 'react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

interface ContactoConfig {
  telefono: string;
  email: string;
  whatsapp: string;
  direccion: {
    calle: string;
    ciudad: string;
  };
  horarios: Array<{
    sucursal: string;
    horario: string;
    descripcion?: string;
    es_tarjeta?: boolean;
    color?: string;
  }>;
  redes_sociales: {
    facebook: string;
    instagram: string;
  };
}

const DEFAULT_CONFIG: ContactoConfig = {
  telefono: '7711234567',
  email: 'contacto@pierreposteria.com',
  whatsapp: '7711234567',
  direccion: {
    calle: 'Calle Allende, Col. Tahuizán',
    ciudad: 'Huejutla de Reyes, Hidalgo'
  },
  horarios: [
    { sucursal: 'Sucursal Repostería', descripcion: 'Especializada en pasteles', horario: 'Lun - Dom: 9:00 AM - 8:00 PM', es_tarjeta: true, color: 'arena' },
    { sucursal: 'Sucursal Cafetería', descripcion: 'Café y sodas italianas', horario: 'Lun - Dom: 10:00 AM - 9:00 PM', es_tarjeta: true, color: 'verde' }
  ],
  redes_sociales: {
    facebook: '',
    instagram: ''
  }
};

function formatPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 10) {
    return `${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6)}`;
  }
  return phone;
}

const Contacto: React.FC = () => {
  const [visibleSections, setVisibleSections] = useState<Set<string>>(new Set());
  const [config, setConfig] = useState<ContactoConfig>(DEFAULT_CONFIG);
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState({
    nombre: '',
    email: '',
    telefono: '',
    tipoProducto: '',
    mensaje: ''
  });

  const [formStatus, setFormStatus] = useState<'idle' | 'sending' | 'success' | 'error'>('idle');

  useEffect(() => {
    const fetchConfig = async () => {
      try {
        const res = await fetch(`${API_URL}/api/configuracion/contacto`);
        const data = await res.json() as { success: boolean; config: ContactoConfig };
        if (data.success && data.config) {
          setConfig(data.config);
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

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormStatus('sending');

    // Simulación de envío
    setTimeout(() => {
      setFormStatus('success');
      setFormData({
        nombre: '',
        email: '',
        telefono: '',
        tipoProducto: '',
        mensaje: ''
      });

      setTimeout(() => {
        setFormStatus('idle');
      }, 5000);
    }, 2000);
  };

  const contactInfo = [
    {
      icon: <Phone className="w-6 h-6" />,
      title: 'Teléfono',
      info: `+52 ${formatPhone(config.telefono)}`,
      link: `tel:+52${config.telefono.replace(/\D/g, '')}`,
      color: 'from-pier-verde to-pier-verde-oscuro'
    },
    {
      icon: <Mail className="w-6 h-6" />,
      title: 'Email',
      info: config.email,
      link: `mailto:${config.email}`,
      color: 'from-pier-dorado to-pier-dorado-oscuro'
    },
    {
      icon: <MessageCircle className="w-6 h-6" />,
      title: 'WhatsApp',
      info: `+52 ${formatPhone(config.whatsapp)}`,
      link: `https://wa.me/52${config.whatsapp.replace(/\D/g, '')}`,
      color: 'from-green-500 to-green-600'
    }
  ];

  const tarjetas = config.horarios.slice(0, 2);
  const TARJETA_ESTILOS = ['bg-pier-arena text-gray-800', 'bg-pier-verde text-white'];
  const getEmojiSucursal = (nombre: string) => nombre.toLowerCase().includes('café') || nombre.toLowerCase().includes('cafetería') ? '☕' : '🍰';

  return (
    <div className="min-h-screen bg-gradient-to-b from-pier-arena/30 to-white">
      {/* Hero Section */}
      <section className="relative bg-gradient-to-br from-pier-verde-oscuro via-pier-verde to-pier-verde-oscuro text-white pt-32 pb-12 overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-10 right-10 w-64 h-64 bg-white rounded-full blur-3xl"></div>
          <div className="absolute bottom-10 left-10 w-96 h-96 bg-pier-dorado rounded-full blur-3xl"></div>
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-5xl md:text-6xl font-heading font-bold mb-6">
            Contáctanos
          </h1>
          <p className="text-xl md:text-2xl text-pier-arena max-w-3xl mx-auto">
            Estamos aquí para hacer realidad tus momentos dulces. ¡Escríbenos!
          </p>
        </div>
      </section>

      {/* Información de Contacto Rápida */}
      <section className="py-12 -mt-8 relative z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div
            data-section="contact-info"
            className="grid grid-cols-1 md:grid-cols-3 gap-6"
          >
            {loading ? (
              Array.from({ length: 3 }).map((_, index) => (
                <div key={index} className="bg-white rounded-2xl shadow-xl p-8 animate-pulse">
                  <div className="w-16 h-16 bg-gray-200 rounded-xl mb-4"></div>
                  <div className="h-5 bg-gray-200 rounded w-24 mb-2"></div>
                  <div className="h-4 bg-gray-200 rounded w-40"></div>
                </div>
              ))
            ) : (
              contactInfo.map((item, index) => (
                <a
                  key={index}
                  href={item.link}
                  target={item.link.startsWith('http') ? '_blank' : undefined}
                  rel={item.link.startsWith('http') ? 'noopener noreferrer' : undefined}
                  className={`group bg-white rounded-2xl shadow-xl hover:shadow-2xl p-8 transition-all duration-700 hover:-translate-y-2 ${
                    visibleSections.has('contact-info')
                      ? 'opacity-100 translate-y-0'
                      : 'opacity-0 translate-y-10'
                  }`}
                  style={{ transitionDelay: `${index * 100}ms` }}
                >
                  <div className={`w-16 h-16 bg-gradient-to-br ${item.color} rounded-xl flex items-center justify-center text-white mb-4 group-hover:scale-110 transition-transform`}>
                    {item.icon}
                  </div>
                  <h3 className="text-lg font-bold text-pier-verde-oscuro mb-2">{item.title}</h3>
                  <p className="text-gray-600 group-hover:text-pier-verde transition-colors">{item.info}</p>
                </a>
              ))
            )}
          </div>
        </div>
      </section>

      {/* Formulario y Mapa */}
      <section className="py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-12">
            {/* Formulario */}
            <div
              data-section="form"
              className={`bg-white rounded-2xl shadow-xl p-8 md:p-12 transition-all duration-1000 ${
                visibleSections.has('form')
                  ? 'opacity-100 translate-x-0'
                  : 'opacity-0 -translate-x-20'
              }`}
            >
              <div className="mb-8">
                <h2 className="text-3xl font-heading font-bold text-pier-verde-oscuro mb-3">
                  Envíanos un mensaje
                </h2>
                <p className="text-gray-600">
                  Completa el formulario y nos pondremos en contacto contigo lo antes posible
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-6">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Nombre completo *
                  </label>
                  <input
                    type="text"
                    name="nombre"
                    value={formData.nombre}
                    onChange={handleChange}
                    required
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-pier-verde transition-all"
                    placeholder="Juan Pérez"
                  />
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Email *
                    </label>
                    <input
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                      required
                      className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-pier-verde transition-all"
                      placeholder="correo@ejemplo.com"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Teléfono
                    </label>
                    <input
                      type="tel"
                      name="telefono"
                      value={formData.telefono}
                      onChange={handleChange}
                      className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-pier-verde transition-all"
                      placeholder="771 123 4567"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Tipo de producto de interés
                  </label>
                  <select
                    name="tipoProducto"
                    value={formData.tipoProducto}
                    onChange={handleChange}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-pier-verde transition-all"
                  >
                    <option value="">Selecciona una opción</option>
                    <option value="pasteles">Pasteles</option>
                    <option value="roscas">Roscas</option>
                    <option value="pays">Pays</option>
                    <option value="postres">Postres</option>
                    <option value="cafeteria">Cafetería</option>
                    <option value="otro">Otro</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Mensaje *
                  </label>
                  <textarea
                    name="mensaje"
                    value={formData.mensaje}
                    onChange={handleChange}
                    required
                    rows={5}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-pier-verde transition-all resize-none"
                    placeholder="Cuéntanos qué necesitas..."
                  />
                </div>

                {formStatus === 'success' && (
                  <div className="bg-green-50 border-2 border-green-500 rounded-lg p-4 flex items-center gap-3 animate-fadeIn">
                    <div className="w-6 h-6 bg-green-500 rounded-full flex items-center justify-center text-white">
                      ✓
                    </div>
                    <p className="text-green-700 font-semibold">
                      ¡Mensaje enviado correctamente! Nos pondremos en contacto pronto.
                    </p>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={formStatus === 'sending'}
                  className="w-full bg-gradient-to-r from-pier-verde to-pier-verde-oscuro text-white py-4 rounded-lg font-bold text-lg hover:shadow-xl hover:scale-[1.02] transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {formStatus === 'sending' ? (
                    <>
                      <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      Enviando...
                    </>
                  ) : (
                    <>
                      <Send size={20} />
                      Enviar Mensaje
                    </>
                  )}
                </button>
              </form>
            </div>

            {/* Mapa y ubicación */}
            <div
              data-section="location"
              className={`space-y-6 transition-all duration-1000 ${
                visibleSections.has('location')
                  ? 'opacity-100 translate-x-0'
                  : 'opacity-0 translate-x-20'
              }`}
            >
              <div className="bg-white rounded-2xl shadow-xl p-8">
                <h3 className="text-2xl font-heading font-bold text-pier-verde-oscuro mb-6 flex items-center gap-2">
                  <MapPin className="text-pier-verde" />
                  Nuestras Ubicaciones
                </h3>

                <div className="space-y-4">
                  {loading ? (
                    Array.from({ length: 2 }).map((_, index) => (
                      <div key={index} className="bg-gray-100 p-6 rounded-xl animate-pulse">
                        <div className="h-6 bg-gray-200 rounded w-48 mb-3"></div>
                        <div className="h-4 bg-gray-200 rounded w-64 mb-2"></div>
                        <div className="h-4 bg-gray-200 rounded w-40"></div>
                      </div>
                    ))
                  ) : (
                    tarjetas.map((item, index) => (
                      <div
                        key={index}
                        className={`${TARJETA_ESTILOS[index % 2]} p-6 rounded-xl transition-all duration-500 hover:-translate-y-1 hover:shadow-lg`}
                        style={{ transitionDelay: `${index * 150}ms` }}
                      >
                        <div className="flex items-start gap-4">
                          <div className="text-4xl">{getEmojiSucursal(item.sucursal)}</div>
                          <div className="flex-1">
                            <h4 className="font-bold text-xl mb-1">{item.sucursal}</h4>
                            {item.descripcion && <p className="text-sm opacity-80 mb-2">{item.descripcion}</p>}
                            <div className="space-y-2 text-sm">
                              <p className="flex items-start gap-2">
                                <MapPin size={16} className="mt-1 flex-shrink-0" />
                                <span>{config.direccion.calle}<br />{config.direccion.ciudad}</span>
                              </p>
                              <p className="flex items-center gap-2">
                                <Clock size={16} />
                                {item.horario}
                              </p>
                              <p className="flex items-center gap-2">
                                <Phone size={16} />
                                +52 {formatPhone(config.telefono)}
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Mapas de Google Maps */}
              <div className="space-y-4">
                <div className="bg-white rounded-2xl shadow-xl overflow-hidden">
                  <div className="px-4 py-3 bg-pier-verde text-white flex items-center gap-2">
                    <MapPin size={16} />
                    <span className="text-sm font-semibold">Pier Repostería — Aviación Civil</span>
                  </div>
                  <div className="h-[300px]">
                    <iframe
                      src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3697.2!2d-98.4024122!3d21.1508682!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x85d7270022171915%3A0x4ad6703d01740688!2sPier%20Reposter%C3%ADa%20Aviaci%C3%B3n%20Civil!5e0!3m2!1ses!2smx!4v1713200000000!5m2!1ses!2smx"
                      width="100%"
                      height="100%"
                      style={{ border: 0 }}
                      allowFullScreen
                      loading="lazy"
                      referrerPolicy="no-referrer-when-downgrade"
                      title="Pier Repostería Aviación Civil"
                    ></iframe>
                  </div>
                </div>
                <div className="bg-white rounded-2xl shadow-xl overflow-hidden">
                  <div className="px-4 py-3 bg-pier-dorado text-white flex items-center gap-2">
                    <MapPin size={16} />
                    <span className="text-sm font-semibold">Pier Repostería — Sucursal Principal</span>
                  </div>
                  <div className="h-[300px]">
                    <iframe
                      src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3697.4!2d-98.4255347!3d21.1439676!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x85d72745d0a78adb%3A0x24f30133cf513179!2sPier%20Reposter%C3%ADa!5e0!3m2!1ses!2smx!4v1713200000001!5m2!1ses!2smx"
                      width="100%"
                      height="100%"
                      style={{ border: 0 }}
                      allowFullScreen
                      loading="lazy"
                      referrerPolicy="no-referrer-when-downgrade"
                      title="Pier Repostería Sucursal Principal"
                    ></iframe>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fadeIn {
          animation: fadeIn 0.5s ease-out forwards;
        }
      `}</style>
    </div>
  );
};

export default Contacto;