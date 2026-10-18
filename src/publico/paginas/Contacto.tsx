import { Mail, Phone, MapPin, Clock, Send, MessageCircle } from 'lucide-react';
import React, { useState, useEffect } from 'react';

import { useBloque, useContenidoSitio } from '../../sitio/ContenidoSitioProvider';
import SeccionEditable from '../../sitio/SeccionEditable';
import { MAPAS_ACTUALES } from '../../sitio/bloques/contacto';

// Teléfono, correo, WhatsApp, dirección, sucursales y mapas salen del editor
// del sitio (bloques contacto.*, Diseno_Editor_Sitio.md §3.2). Cada sucursal
// usa su dirección y su mapa; sin ellos, la dirección general y los mapas de
// siempre (useBloque los pone en las dos primeras mientras ninguna tenga uno
// propio).
//
// El formulario manda el mensaje a POST /api/contacto: se guarda y le llega
// al negocio por correo y como aviso en la campana del personal.

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

function formatPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 10) {
    return `${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6)}`;
  }
  return phone;
}

const Contacto: React.FC = () => {
  const [visibleSections, setVisibleSections] = useState<Set<string>>(new Set());
  const { cargando } = useContenidoSitio();
  const telefono = useBloque('contacto.telefono');
  const email = useBloque('contacto.email');
  const whatsapp = useBloque('contacto.whatsapp');
  const direccion = useBloque('contacto.direccion');
  const sucursales = useBloque('contacto.horarios');
  const [formData, setFormData] = useState({
    nombre: '',
    email: '',
    telefono: '',
    tipoProducto: '',
    mensaje: ''
  });

  const [formStatus, setFormStatus] = useState<'idle' | 'sending' | 'success' | 'error'>('idle');
  const [errorEnvio, setErrorEnvio] = useState('');
  // Trampa para bots: campo invisible que una persona nunca llena
  const [sitioWeb, setSitioWeb] = useState('');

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
    if (formStatus === 'sending') return;
    setFormStatus('sending');
    setErrorEnvio('');

    try {
      const res = await fetch(`${API_URL}/api/contacto`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nombre: formData.nombre,
          email: formData.email,
          telefono: formData.telefono,
          tipo_producto: formData.tipoProducto,
          mensaje: formData.mensaje,
          sitio_web: sitioWeb,
        }),
      });
      const data: { success?: boolean; message?: string } = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        setErrorEnvio(data.message || 'No pudimos enviar tu mensaje. Inténtalo de nuevo.');
        setFormStatus('error');
        return;
      }

      setFormStatus('success');
      setFormData({
        nombre: '',
        email: '',
        telefono: '',
        tipoProducto: '',
        mensaje: ''
      });
      window.setTimeout(() => {
        setFormStatus((estado) => (estado === 'success' ? 'idle' : estado));
      }, 6000);
    } catch {
      setErrorEnvio('No hay conexión con el servidor. Revisa tu internet e inténtalo de nuevo.');
      setFormStatus('error');
    }
  };

  const contactInfo = [
    {
      icon: <Phone className="w-6 h-6" />,
      title: 'Teléfono',
      info: `+52 ${formatPhone(telefono)}`,
      link: `tel:+52${telefono.replace(/\D/g, '')}`,
      color: 'from-pier-verde to-pier-verde-oscuro'
    },
    {
      icon: <Mail className="w-6 h-6" />,
      title: 'Email',
      info: email,
      link: `mailto:${email}`,
      color: 'from-pier-dorado to-pier-dorado-oscuro'
    },
    {
      icon: <MessageCircle className="w-6 h-6" />,
      title: 'WhatsApp',
      info: `+52 ${formatPhone(whatsapp)}`,
      link: `https://wa.me/52${whatsapp.replace(/\D/g, '')}`,
      color: 'from-green-500 to-green-600'
    }
  ];

  const tarjetas = sucursales.slice(0, 2);
  const TARJETA_ESTILOS = ['bg-pier-arena text-gray-800', 'bg-pier-verde text-white'];
  const getEmojiSucursal = (nombre: string) => nombre.toLowerCase().includes('café') || nombre.toLowerCase().includes('cafetería') ? '☕' : '🍰';

  // Un mapa por sucursal que lo tenga; el de siempre conserva su título
  const mapas = sucursales.flatMap((sucursal, i) => {
    if (!sucursal.mapa) return [];
    const actual = i < MAPAS_ACTUALES.length ? MAPAS_ACTUALES[i] : null;
    const titulo = actual && actual.url === sucursal.mapa ? actual.titulo : `Pier Repostería — ${sucursal.sucursal}`;
    return [{ url: sucursal.mapa, titulo }];
  });

  // overflow-x-clip: los bloques que entran desde la derecha (translate-x-20)
  // no deben ensanchar la página en el teléfono mientras esperan su turno
  return (
    <div className="min-h-screen overflow-x-clip bg-gradient-to-b from-pier-arena/30 to-white">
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
          <SeccionEditable seccion="contacto-datos">
            <div
              data-section="contact-info"
              className="grid grid-cols-1 md:grid-cols-3 gap-6"
            >
              {cargando ? (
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
          </SeccionEditable>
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
                    minLength={2}
                    maxLength={80}
                    autoComplete="name"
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
                      maxLength={120}
                      autoComplete="email"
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
                      maxLength={20}
                      autoComplete="tel"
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
                    minLength={10}
                    maxLength={2000}
                    rows={5}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-pier-verde transition-all resize-none"
                    placeholder="Cuéntanos qué necesitas..."
                  />
                </div>

                {/* Trampa para bots: fuera de la vista y del teclado */}
                <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
                  <label>
                    No llenes este campo
                    <input
                      type="text"
                      name="sitio_web"
                      tabIndex={-1}
                      autoComplete="off"
                      value={sitioWeb}
                      onChange={(e) => setSitioWeb(e.target.value)}
                    />
                  </label>
                </div>

                <div aria-live="polite">
                  {formStatus === 'success' && (
                    <div role="status" className="bg-green-50 border-2 border-green-500 rounded-lg p-4 flex items-center gap-3 animate-fadeIn">
                      <div className="w-6 h-6 bg-green-500 rounded-full flex items-center justify-center text-white" aria-hidden="true">
                        ✓
                      </div>
                      <p className="text-green-700 font-semibold">
                        ¡Mensaje enviado correctamente! Nos pondremos en contacto pronto.
                      </p>
                    </div>
                  )}
                  {formStatus === 'error' && (
                    <div role="alert" className="bg-red-50 border-2 border-red-400 rounded-lg p-4 animate-fadeIn">
                      <p className="text-red-700 font-semibold">{errorEnvio}</p>
                      <a
                        href={`https://wa.me/52${whatsapp.replace(/\D/g, '')}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1 inline-block text-sm font-semibold text-red-700 underline"
                      >
                        También puedes escribirnos por WhatsApp
                      </a>
                    </div>
                  )}
                </div>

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
            <SeccionEditable seccion="contacto-sucursales">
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
                    {cargando ? (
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
                                  {/* Su dirección o, sin ella, la general */}
                                  {item.direccion ? (
                                    <span>{item.direccion}</span>
                                  ) : (
                                    <span>{direccion.calle}<br />{direccion.ciudad}</span>
                                  )}
                                </p>
                                <p className="flex items-center gap-2">
                                  <Clock size={16} />
                                  {item.horario}
                                </p>
                                <p className="flex items-center gap-2">
                                  <Phone size={16} />
                                  +52 {formatPhone(telefono)}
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
                  {mapas.map((mapa, index) => (
                    <div key={index} className="bg-white rounded-2xl shadow-xl overflow-hidden">
                      <div className={`px-4 py-3 ${index % 2 === 0 ? 'bg-pier-verde' : 'bg-pier-dorado'} text-white flex items-center gap-2`}>
                        <MapPin size={16} />
                        <span className="text-sm font-semibold">{mapa.titulo}</span>
                      </div>
                      <div className="h-[300px]">
                        <iframe
                          src={mapa.url}
                          width="100%"
                          height="100%"
                          style={{ border: 0 }}
                          allowFullScreen
                          loading="lazy"
                          referrerPolicy="no-referrer-when-downgrade"
                          title={mapa.titulo.replace(' — ', ' ')}
                        ></iframe>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </SeccionEditable>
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
