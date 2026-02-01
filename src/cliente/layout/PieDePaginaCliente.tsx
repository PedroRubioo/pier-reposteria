import React from 'react';
import { Link } from 'react-router-dom';
import { Phone, Mail, MapPin, Heart } from 'lucide-react';

const PieDePaginaCliente: React.FC = () => {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-gradient-to-br from-pier-verde-oscuro via-pier-verde to-pier-verde-oscuro text-white">
      {/* Main Footer */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* Brand */}
          <div className="lg:col-span-1">
            <Link to="/cliente/dashboard" className="flex items-center space-x-3 mb-4">
              <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center backdrop-blur-sm">
                <span className="text-white text-2xl font-bold font-heading">P</span>
              </div>
              <div>
                <h2 className="text-2xl font-heading font-bold">Pier</h2>
                <p className="text-pier-arena text-sm">Repostería Artesanal</p>
              </div>
            </Link>
            <p className="text-pier-arena/80 text-sm leading-relaxed">
              Endulzando momentos especiales con productos artesanales hechos con amor desde Huejutla de Reyes.
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="font-bold text-lg mb-4">Mi Cuenta</h3>
            <ul className="space-y-2">
              <li>
                <Link to="/cliente/dashboard" className="text-pier-arena/80 hover:text-white transition-colors">
                  Dashboard
                </Link>
              </li>
              <li>
                <Link to="/cliente/pedidos" className="text-pier-arena/80 hover:text-white transition-colors">
                  Mis Pedidos
                </Link>
              </li>
              <li>
                <Link to="/cliente/favoritos" className="text-pier-arena/80 hover:text-white transition-colors">
                  Favoritos
                </Link>
              </li>
              <li>
                <Link to="/cliente/perfil" className="text-pier-arena/80 hover:text-white transition-colors">
                  Mi Perfil
                </Link>
              </li>
            </ul>
          </div>

          {/* Explore */}
          <div>
            <h3 className="font-bold text-lg mb-4">Explorar</h3>
            <ul className="space-y-2">
              <li>
                <Link to="/productos" className="text-pier-arena/80 hover:text-white transition-colors">
                  Productos
                </Link>
              </li>
              <li>
                <Link to="/nosotros" className="text-pier-arena/80 hover:text-white transition-colors">
                  Nosotros
                </Link>
              </li>
              <li>
                <Link to="/preguntas-frecuentes" className="text-pier-arena/80 hover:text-white transition-colors">
                  Preguntas Frecuentes
                </Link>
              </li>
              <li>
                <Link to="/contacto" className="text-pier-arena/80 hover:text-white transition-colors">
                  Contacto
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="font-bold text-lg mb-4">Contacto</h3>
            <ul className="space-y-3">
              <li className="flex items-start gap-3">
                <MapPin size={18} className="text-pier-dorado flex-shrink-0 mt-0.5" />
                <span className="text-pier-arena/80 text-sm">
                  Huejutla de Reyes, Hidalgo
                </span>
              </li>
              <li className="flex items-center gap-3">
                <Phone size={18} className="text-pier-dorado flex-shrink-0" />
                <a href="tel:+527717750043" className="text-pier-arena/80 hover:text-white transition-colors text-sm">
                  771 775 0043
                </a>
              </li>
              <li className="flex items-center gap-3">
                <Mail size={18} className="text-pier-dorado flex-shrink-0" />
                <a href="mailto:pierreposteria@gmail.com" className="text-pier-arena/80 hover:text-white transition-colors text-sm">
                  pierreposteria@gmail.com
                </a>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <p className="text-pier-arena/60 text-sm text-center md:text-left">
              © {currentYear} Pier Repostería. Todos los derechos reservados.
            </p>
            <div className="flex items-center gap-1 text-pier-arena/60 text-sm">
              <span>Hecho con</span>
              <Heart size={14} className="text-red-400 fill-red-400" />
              <span>en Huejutla</span>
            </div>
            <div className="flex gap-4">
              <Link to="/legales" className="text-pier-arena/60 hover:text-white text-sm transition-colors">
                Términos y Condiciones
              </Link>
              <Link to="/legales" className="text-pier-arena/60 hover:text-white text-sm transition-colors">
                Privacidad
              </Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default PieDePaginaCliente;