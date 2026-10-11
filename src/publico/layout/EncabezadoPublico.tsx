import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X, LogIn, HelpCircle, ChevronDown, Download, Share } from 'lucide-react';
import { BordeGradienteHover } from '../../components/UI/borde-gradiente-hover';
import Logo from '../assets/imgStatic/logos/PierLogo.webp';
import { instalarApp, useInstalacionPWA } from '../../pwa/instalacion';

interface NavLink {
  name: string;
  path: string;
  icon?: React.ComponentType<{ size?: number }>;
  submenu?: { name: string; path: string }[];
}

const EncabezadoPublico: React.FC = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [submenuOpen, setSubmenuOpen] = useState<string | null>(null);
  const submenuRef = useRef<HTMLDivElement>(null);
  // El botón solo aparece cuando el navegador ofrece instalar la PWA
  const { puedeInstalar, mostrarAyudaIOS } = useInstalacionPWA();
  const [ayudaIOSAbierta, setAyudaIOSAbierta] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Cerrar submenu al hacer clic fuera
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (submenuRef.current && !submenuRef.current.contains(e.target as Node)) {
        setSubmenuOpen(null);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const navLinks: NavLink[] = [
    { name: 'Inicio', path: '/' },
    { name: 'Productos', path: '/productos' },
    { 
      name: 'Nosotros', 
      path: '/nosotros',
      submenu: [
        { name: 'Acerca de', path: '/nosotros' },
        { name: 'Nuestro Local', path: '/conocenos' },
      ]
    },
    { name: 'Contacto', path: '/contacto' },
    { name: 'FAQ', path: '/preguntas-frecuentes', icon: HelpCircle },
  ];

  const handleLoginClick = () => {
    navigate('/login');
  };

  const isLinkActive = (link: NavLink) => {
    if (link.submenu) {
      return link.submenu.some(sub => location.pathname === sub.path);
    }
    return location.pathname === link.path;
  };

  return (
    <header
      style={{ zIndex: 60 }}
      className={`fixed top-0 left-0 right-0 transition-all duration-300 ${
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
                Pier Reposteria
              </h1>
              <p className="text-xs text-gray-500 font-light">
                Repostería Artesanal
              </p>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center space-x-8">
            {navLinks.map((link) => (
              <div key={link.path} className="relative" ref={link.submenu ? submenuRef : undefined}>
                {link.submenu ? (
                  <>
                    <button
                      onClick={() => setSubmenuOpen(submenuOpen === link.name ? null : link.name)}
                      className={`relative font-medium transition-colors duration-300 flex items-center gap-1.5 ${
                        isLinkActive(link)
                          ? 'text-pier-verde'
                          : 'text-gray-700 hover:text-pier-dorado'
                      }`}
                    >
                      {link.name}
                      <ChevronDown 
                        size={16} 
                        className={`transition-transform duration-200 ${
                          submenuOpen === link.name ? 'rotate-180' : ''
                        }`}
                      />
                      {isLinkActive(link) && (
                        <span className="absolute -bottom-1 left-0 right-0 h-0.5 bg-pier-verde animate-pulse" />
                      )}
                    </button>

                    {/* Dropdown */}
                    <div
                      className={`absolute top-full left-1/2 -translate-x-1/2 mt-2 w-48 bg-white rounded-xl shadow-xl border border-gray-100 overflow-hidden transition-all duration-200 ${
                        submenuOpen === link.name
                          ? 'opacity-100 visible translate-y-0'
                          : 'opacity-0 invisible -translate-y-2'
                      }`}
                    >
                      {link.submenu.map((sub) => (
                        <Link
                          key={sub.path}
                          to={sub.path}
                          onClick={() => setSubmenuOpen(null)}
                          className={`block px-4 py-3 text-sm font-medium transition-colors ${
                            location.pathname === sub.path
                              ? 'bg-pier-verde/10 text-pier-verde'
                              : 'text-gray-700 hover:bg-pier-arena hover:text-pier-dorado'
                          }`}
                        >
                          {sub.name}
                        </Link>
                      ))}
                    </div>
                  </>
                ) : (
                  <Link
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
                )}
              </div>
            ))}
          </nav>

          {/* Action Buttons */}
          <div className="hidden lg:flex items-center space-x-4">
            {puedeInstalar && (
              <button
                type="button"
                onClick={() => void instalarApp()}
                className="flex items-center gap-2 px-4 py-2 rounded-full border border-pier-verde text-pier-verde-oscuro font-medium hover:bg-pier-verde-oscuro hover:text-white transition-colors"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>Instalar app</span>
              </button>
            )}
            {/* iPad con pantalla ancha: ve este encabezado y no el menú
                móvil, así que la ayuda de Safari se ofrece aquí */}
            {mostrarAyudaIOS && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setAyudaIOSAbierta(!ayudaIOSAbierta)}
                  aria-expanded={ayudaIOSAbierta}
                  aria-controls="ayuda-ios-escritorio"
                  className="flex items-center gap-2 px-4 py-2 rounded-full border border-pier-verde text-pier-verde-oscuro font-medium hover:bg-pier-verde-oscuro hover:text-white transition-colors"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  <span>Instalar app</span>
                </button>
                {ayudaIOSAbierta && (
                  <p
                    id="ayuda-ios-escritorio"
                    className="absolute right-0 top-full mt-2 w-72 text-sm text-gray-700 bg-white border border-gray-200 rounded-xl shadow-xl px-4 py-3 leading-snug"
                  >
                    Toca el botón Compartir{' '}
                    <Share className="inline h-4 w-4 align-text-bottom" aria-hidden="true" />{' '}
                    de Safari y elige «Agregar a pantalla de inicio».
                  </p>
                )}
              </div>
            )}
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
          {/* Solo contiene un icono: sin aria-label un lector de pantalla lo
              anuncia como "botón" sin más. aria-expanded/-controls le dicen
              además si el menú está abierto y qué region controla. */}
          <button
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            aria-label={isMenuOpen ? 'Cerrar menú de navegación' : 'Abrir menú de navegación'}
            aria-expanded={isMenuOpen}
            aria-controls="menu-movil"
            className="lg:hidden p-2 text-gray-700 hover:text-pier-verde transition-colors"
          >
            {isMenuOpen ? <X size={28} /> : <Menu size={28} />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      <div
        id="menu-movil"
        className={`lg:hidden overflow-hidden transition-all duration-300 ${
          isMenuOpen ? 'max-h-[600px]' : 'max-h-0'
        }`}
      >
        <div className="px-4 pt-2 pb-6 space-y-2 bg-white/95 backdrop-blur-md border-t border-gray-200">
          {navLinks.map((link) => (
            <div key={link.path}>
              {link.submenu ? (
                <>
                  <button
                    onClick={() => setSubmenuOpen(submenuOpen === link.name ? null : link.name)}
                    className={`w-full flex items-center justify-between py-3 px-4 rounded-lg transition-colors ${
                      isLinkActive(link)
                        ? 'bg-pier-verde/10 text-pier-verde'
                        : 'text-gray-700 hover:bg-pier-arena'
                    }`}
                  >
                    {link.name}
                    <ChevronDown 
                      size={18} 
                      className={`transition-transform duration-200 ${
                        submenuOpen === link.name ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  
                  {/* Mobile Submenu */}
                  <div
                    className={`overflow-hidden transition-all duration-200 ${
                      submenuOpen === link.name ? 'max-h-40' : 'max-h-0'
                    }`}
                  >
                    {link.submenu.map((sub) => (
                      <Link
                        key={sub.path}
                        to={sub.path}
                        onClick={() => {
                          setSubmenuOpen(null);
                          setIsMenuOpen(false);
                        }}
                        className={`block py-2.5 pl-8 pr-4 text-sm transition-colors ${
                          location.pathname === sub.path
                            ? 'text-pier-verde font-medium'
                            : 'text-gray-600 hover:text-pier-dorado'
                        }`}
                      >
                        {sub.name}
                      </Link>
                    ))}
                  </div>
                </>
              ) : (
                <Link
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
              )}
            </div>
          ))}
          
          <div className="flex flex-col space-y-3 pt-4 border-t border-gray-200">
            {puedeInstalar && (
              <button
                type="button"
                onClick={() => {
                  setIsMenuOpen(false);
                  void instalarApp();
                }}
                className="border border-pier-verde text-pier-verde-oscuro py-3 px-4 rounded-lg font-medium hover:bg-pier-arena transition-colors flex items-center justify-center gap-2"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>Instalar app</span>
              </button>
            )}
            {/* Safari no permite instalar desde un botón: se explica cómo */}
            {mostrarAyudaIOS && (
              <p className="text-sm text-gray-700 bg-pier-arena rounded-lg px-4 py-3 leading-snug">
                <span className="font-semibold">Instala Pier en tu iPhone o iPad:</span> toca Compartir{' '}
                <Share className="inline h-4 w-4 align-text-bottom" aria-hidden="true" />{' '}
                y elige «Agregar a pantalla de inicio».
              </p>
            )}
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