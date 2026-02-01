import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X, LogIn, HelpCircle } from 'lucide-react';
import { BordeGradienteHover } from '../../components/UI/borde-gradiente-hover';
import Logo from '../assets/imgStatic/logos/PierLogo.jpg';

const EncabezadoPublico: React.FC = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navLinks = [
    { name: 'Inicio', path: '/' },
    { name: 'Productos', path: '/productos' },
    { name: 'Nosotros', path: '/nosotros' },
    { name: 'Contacto', path: '/contacto' },
    { name: 'FAQ', path: '/preguntas-frecuentes', icon: HelpCircle },
  ];

  const handleLoginClick = () => {
    navigate('/login');
  };

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        isScrolled
          ? 'bg-white/95 backdrop-blur-md shadow-lg'
          : 'bg-white/90 backdrop-blur-sm'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-20">
          {/* Logo */}
          <Link to="/" className="flex items-center space-x-3 group">
            <img 
               src={Logo} 
                alt="Pier Repostería" 
                className="w-12 h-12 rounded-xl shadow-lg object-cover group-hover:scale-110 transition-transform duration-300"
              />
            <div className="hidden sm:block">
              <h1 className="text-2xl font-heading font-bold text-gray-800 group-hover:text-pier-dorado transition-colors">
                Pier
              </h1>
              <p className="text-xs text-gray-500 font-light">
                Repostería Artesanal
              </p>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center space-x-8">
            {navLinks.map((link) => (
              <Link
                key={link.path}
                to={link.path}
                className={`relative font-medium transition-colors duration-300 flex items-center gap-1.5 ${
                  location.pathname === link.path
                    ? 'text-pier-verde'
                    : 'text-gray-700 hover:text-pier-dorado'
                }`}
              >
                {link.icon && <link.icon size={16} />}
                {link.name}
                {location.pathname === link.path && (
                  <span className="absolute -bottom-1 left-0 right-0 h-0.5 bg-pier-verde animate-pulse" />
                )}
              </Link>
            ))}
          </nav>

          {/* Action Buttons */}
          <div className="hidden md:flex items-center space-x-4">
            <BordeGradienteHover
              containerClassName="rounded-full"
              className="bg-gradient-to-r from-pier-verde to-pier-verde-oscuro text-white flex items-center space-x-2 px-6 py-2 font-medium"
              as="button"
              onClick={handleLoginClick}
              duration={1}
              clockwise={true}
            >
              <LogIn className="h-4 w-4" />
              <span>Iniciar Sesión</span>
            </BordeGradienteHover>
          </div>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            className="md:hidden p-2 text-gray-700 hover:text-pier-verde transition-colors"
          >
            {isMenuOpen ? <X size={28} /> : <Menu size={28} />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      <div
        className={`md:hidden overflow-hidden transition-all duration-300 ${
          isMenuOpen ? 'max-h-[500px]' : 'max-h-0'
        }`}
      >
        <div className="px-4 pt-2 pb-6 space-y-2 bg-white/95 backdrop-blur-md border-t border-gray-200">
          {navLinks.map((link) => (
            <Link
              key={link.path}
              to={link.path}
              onClick={() => setIsMenuOpen(false)}
              className={`flex items-center gap-2 py-3 px-4 rounded-lg transition-colors ${
                location.pathname === link.path
                  ? 'bg-pier-verde text-white'
                  : 'text-gray-700 hover:bg-pier-arena'
              }`}
            >
              {link.icon && <link.icon size={18} />}
              {link.name}
            </Link>
          ))}
          <div className="flex flex-col space-y-3 pt-4 border-t border-gray-200">
            <Link
              to="/login"
              onClick={() => setIsMenuOpen(false)}
              className="bg-gradient-to-r from-pier-verde to-pier-verde-oscuro text-white py-3 px-4 rounded-lg font-medium hover:from-pier-verde-oscuro hover:to-pier-verde focus:outline-none focus:ring-2 focus:ring-pier-verde focus:ring-offset-2 transition active:scale-95 active:translate-y-0.5 text-center flex items-center justify-center space-x-2"
            >
              <LogIn className="h-4 w-4" />
              <span>Iniciar Sesión</span>
            </Link>
          </div>
        </div>
      </div>
    </header>
  );
};

export default EncabezadoPublico;