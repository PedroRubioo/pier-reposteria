import React from 'react';
import { Link } from 'react-router-dom';
import { Facebook, Instagram, Phone, Mail, MapPin, Clock } from 'lucide-react';

import { useBloque } from '../../sitio/ContenidoSitioProvider';
import SeccionEditable from '../../sitio/SeccionEditable';

// La descripción de la marca (pie.marca), las redes, los datos de contacto y
// los horarios salen del editor del sitio (Diseno_Editor_Sitio.md §3.2). Una
// red sin dirección no muestra su ícono.

// Cada enlace con su ruta real (las de App.tsx). Reembolsos abre su pestaña en Legales
const ENLACES_RAPIDOS: readonly { texto: string; ruta: string }[] = [
  { texto: 'Inicio', ruta: '/' },
  { texto: 'Productos', ruta: '/productos' },
  { texto: 'Nosotros', ruta: '/nosotros' },
  { texto: 'Contacto', ruta: '/contacto' },
  { texto: 'Política de Reembolsos', ruta: '/legales?tab=refunds' },
];

const formatPhone = (phone: string): string => {
  if (phone.length === 10) {
    return `${phone.slice(0, 3)} ${phone.slice(3, 6)} ${phone.slice(6)}`;
  }
  return phone;
};

const PieDePaginaPublico: React.FC = () => {
  const currentYear = new Date().getFullYear();
  const marca = useBloque('pie.marca');
  const redes = useBloque('contacto.redes_sociales');
  const telefono = useBloque('contacto.telefono');
  const email = useBloque('contacto.email');
  const direccion = useBloque('contacto.direccion');
  const horarios = useBloque('contacto.horarios');

  return (
    <footer className="bg-pier-footer text-pier-arena relative overflow-hidden" style={{ zIndex: 56 }}>
      {/* Decorative Pattern */}
      <div className="absolute inset-0 opacity-10">
        <div className="absolute top-10 left-10 w-32 h-32 bg-pier-dorado rounded-full blur-3xl" />
        <div className="absolute bottom-10 right-10 w-40 h-40 bg-pier-dorado-claro rounded-full blur-3xl" />
      </div>

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 mb-12">
          {/* Brand Section */}
          <SeccionEditable seccion="pie" className="space-y-6">
            <div className="flex items-center space-x-3">
              <div className="w-14 h-14 bg-gradient-to-br from-pier-dorado to-pier-dorado-oscuro rounded-xl flex items-center justify-center shadow-lg">
                <span className="text-white text-3xl font-bold font-heading">P</span>
              </div>
              <div>
                <h3 className="text-2xl font-heading font-bold text-white">Pier</h3>
                <p className="text-sm text-pier-arena-oscuro">Repostería Artesanal</p>
              </div>
            </div>
            <p className="text-sm leading-relaxed">
              {marca.descripcion}
            </p>
            <div className="flex space-x-4">
              {redes.facebook && (
                <a
                  href={redes.facebook}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Visitar el Facebook de Pier Repostería"
                  className="w-10 h-10 bg-pier-verde-oscuro hover:bg-pier-dorado rounded-full flex items-center justify-center transition-all duration-300 hover:scale-110"
                >
                  <Facebook size={20} />
                </a>
              )}
              {redes.instagram && (
                <a
                  href={redes.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Visitar el Instagram de Pier Repostería"
                  className="w-10 h-10 bg-pier-verde-oscuro hover:bg-pier-dorado rounded-full flex items-center justify-center transition-all duration-300 hover:scale-110"
                >
                  <Instagram size={20} />
                </a>
              )}
              <a
                href={`tel:${telefono}`}
                aria-label={`Llamar a Pier Repostería al ${telefono}`}
                className="w-10 h-10 bg-pier-verde-oscuro hover:bg-pier-dorado rounded-full flex items-center justify-center transition-all duration-300 hover:scale-110"
              >
                <Phone size={20} />
              </a>
            </div>
          </SeccionEditable>

          {/* Quick Links */}
          <div>
            <h4 className="text-pier-dorado-claro font-heading font-semibold text-xl mb-6">
              Enlaces Rápidos
            </h4>
            <ul className="space-y-3">
              {/* Rutas explícitas: armarlas con el texto llevaba a /inicio y a
                  /política-de-reembolsos, que no existen (404) */}
              {ENLACES_RAPIDOS.map(({ texto, ruta }) => (
                <li key={texto}>
                  <Link
                    to={ruta}
                    className="hover:text-pier-dorado-claro transition-colors duration-300 hover:translate-x-2 inline-block"
                  >
                    → {texto}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact Info */}
          <SeccionEditable seccion="contacto-datos">
            <h4 className="text-pier-dorado-claro font-heading font-semibold text-xl mb-6">
              Contacto
            </h4>
            <ul className="space-y-4">
              <li className="flex items-start space-x-3">
                <MapPin size={20} className="text-pier-dorado-claro flex-shrink-0 mt-1" />
                <span className="text-sm">
                  {direccion.calle}<br />
                  {direccion.ciudad}
                </span>
              </li>
              <li className="flex items-center space-x-3">
                <Phone size={20} className="text-pier-dorado-claro flex-shrink-0" />
                <a href={`tel:${telefono}`} className="hover:text-pier-dorado-claro transition-colors">
                  {formatPhone(telefono)}
                </a>
              </li>
              <li className="flex items-center space-x-3">
                <Mail size={20} className="text-pier-dorado-claro flex-shrink-0" />
                <a
                  href={`mailto:${email}`}
                  className="hover:text-pier-dorado-claro transition-colors text-sm"
                >
                  {email}
                </a>
              </li>
            </ul>
          </SeccionEditable>

          {/* Hours */}
          <SeccionEditable seccion="contacto-sucursales">
            <h4 className="text-pier-dorado-claro font-heading font-semibold text-xl mb-6">
              Horarios
            </h4>
            <div className="space-y-4">
              {horarios.map((h, index) => (
                <div key={index} className="bg-pier-verde-oscuro/50 rounded-lg p-4">
                  <div className="flex items-center space-x-2 mb-2">
                    <Clock size={18} className="text-pier-dorado-claro" />
                    <h5 className="font-semibold text-white">{h.sucursal}</h5>
                  </div>
                  <p className="text-sm">{h.horario}</p>
                </div>
              ))}
            </div>
          </SeccionEditable>
        </div>

        {/* Bottom Bar */}
        <div className="border-t border-pier-verde-claro/30 pt-8">
          <div className="flex flex-col md:flex-row justify-between items-center space-y-4 md:space-y-0">
            <p className="text-sm text-pier-arena-oscuro">
              © {currentYear} Pier Repostería. Todos los derechos reservados.
            </p>
            <div className="flex flex-wrap justify-center gap-6 text-sm">
              <Link to="/legales?tab=privacy" className="hover:text-pier-dorado-claro transition-colors">
                Política de Privacidad
              </Link>
              <Link to="/legales?tab=terms" className="hover:text-pier-dorado-claro transition-colors">
                Términos y Condiciones
              </Link>
              <Link to="/legales?tab=refunds" className="hover:text-pier-dorado-claro transition-colors">
                Política de Reembolsos
              </Link>
              <Link to="/eliminar-cuenta" className="hover:text-pier-dorado-claro transition-colors">
                Eliminar tu cuenta
              </Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default PieDePaginaPublico;
