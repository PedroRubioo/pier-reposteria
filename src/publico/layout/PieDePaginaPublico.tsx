import React from 'react';
import { Link } from 'react-router-dom';
import { Facebook, Instagram, Phone, Mail, MapPin, Clock } from 'lucide-react';

const PieDePaginaPublico: React.FC = () => {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-pier-verde text-pier-arena relative overflow-hidden" style={{ zIndex: 56 }}>
      {/* Decorative Pattern */}
      <div className="absolute inset-0 opacity-10">
        <div className="absolute top-10 left-10 w-32 h-32 bg-pier-dorado rounded-full blur-3xl" />
        <div className="absolute bottom-10 right-10 w-40 h-40 bg-pier-dorado-claro rounded-full blur-3xl" />
      </div>

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 mb-12">
          {/* Brand Section */}
          <div className="space-y-6">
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
              Endulzando momentos especiales en Huejutla de Reyes desde hace más de 15 años con productos artesanales de calidad premium.
            </p>
            <div className="flex space-x-4">
              <a
                href="https://facebook.com/Pierreposteria"
                target="_blank"
                rel="noopener noreferrer"
                className="w-10 h-10 bg-pier-verde-oscuro hover:bg-pier-dorado rounded-full flex items-center justify-center transition-all duration-300 hover:scale-110"
              >
                <Facebook size={20} />
              </a>
              <a
                href="https://instagram.com/pierreposteria"
                target="_blank"
                rel="noopener noreferrer"
                className="w-10 h-10 bg-pier-verde-oscuro hover:bg-pier-dorado rounded-full flex items-center justify-center transition-all duration-300 hover:scale-110"
              >
                <Instagram size={20} />
              </a>
              <a
                href="tel:7898965413"
                className="w-10 h-10 bg-pier-verde-oscuro hover:bg-pier-dorado rounded-full flex items-center justify-center transition-all duration-300 hover:scale-110"
              >
                <Phone size={20} />
              </a>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-pier-dorado font-heading font-semibold text-xl mb-6">
              Enlaces Rápidos
            </h4>
            <ul className="space-y-3">
              {['Inicio', 'Productos', 'Nosotros', 'Contacto', 'Política de Reembolsos'].map(
                (link) => (
                  <li key={link}>
                    <Link
                      to={`/${link.toLowerCase().replace(/\s+/g, '-')}`}
                      className="hover:text-pier-dorado transition-colors duration-300 hover:translate-x-2 inline-block"
                    >
                      → {link}
                    </Link>
                  </li>
                )
              )}
            </ul>
          </div>

          {/* Contact Info */}
          <div>
            <h4 className="text-pier-dorado font-heading font-semibold text-xl mb-6">
              Contacto
            </h4>
            <ul className="space-y-4">
              <li className="flex items-start space-x-3">
                <MapPin size={20} className="text-pier-dorado flex-shrink-0 mt-1" />
                <span className="text-sm">
                  Calle Allende, Col. Tahuizan<br />
                  Huejutla de Reyes, Hidalgo
                </span>
              </li>
              <li className="flex items-center space-x-3">
                <Phone size={20} className="text-pier-dorado flex-shrink-0" />
                <a href="tel:7898965413" className="hover:text-pier-dorado transition-colors">
                  789 896 5413
                </a>
              </li>
              <li className="flex items-center space-x-3">
                <Mail size={20} className="text-pier-dorado flex-shrink-0" />
                <a
                  href="mailto:pierreposteria@gmail.com"
                  className="hover:text-pier-dorado transition-colors text-sm"
                >
                  pierreposteria@gmail.com
                </a>
              </li>
            </ul>
          </div>

          {/* Hours */}
          <div>
            <h4 className="text-pier-dorado font-heading font-semibold text-xl mb-6">
              Horarios
            </h4>
            <div className="space-y-4">
              <div className="bg-pier-verde-oscuro/50 rounded-lg p-4">
                <div className="flex items-center space-x-2 mb-2">
                  <Clock size={18} className="text-pier-dorado" />
                  <h5 className="font-semibold text-white">Sucursal Repostería</h5>
                </div>
                <p className="text-sm">Lun - Dom: 9:00 AM - 8:00 PM</p>
              </div>
              <div className="bg-pier-verde-oscuro/50 rounded-lg p-4">
                <div className="flex items-center space-x-2 mb-2">
                  <Clock size={18} className="text-pier-dorado" />
                  <h5 className="font-semibold text-white">Sucursal Cafetería</h5>
                </div>
                <p className="text-sm">Lun - Dom: 10:00 AM - 9:00 PM</p>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="border-t border-pier-verde-claro/30 pt-8">
          <div className="flex flex-col md:flex-row justify-between items-center space-y-4 md:space-y-0">
            <p className="text-sm text-pier-arena-oscuro">
              © {currentYear} Pier Repostería. Todos los derechos reservados.
            </p>
            <div className="flex flex-wrap justify-center gap-6 text-sm">
              <Link to="/legales" className="hover:text-pier-dorado transition-colors">
                Política de Privacidad
              </Link>
              <Link to="/legales" className="hover:text-pier-dorado transition-colors">
                Términos y Condiciones
              </Link>
              <Link to="/legales" className="hover:text-pier-dorado transition-colors">
                Política de Reembolsos
              </Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default PieDePaginaPublico;