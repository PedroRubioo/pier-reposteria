import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { 
  Menu, 
  X, 
  LogOut, 
  Home, 
  ShoppingBag, 
  ShoppingCart, 
  Package, 
  Heart, 
  Bell, 
  User,
  ChevronDown
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

// Logo desde la carpeta public (no necesita import)
const Logo = '/assets/imgStatic/logos/PierLogo.jpg';

const EncabezadoCliente: React.FC = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const handleClickOutside = () => setIsProfileOpen(false);
    if (isProfileOpen) {
      document.addEventListener('click', handleClickOutside);
      return () => document.removeEventListener('click', handleClickOutside);
    }
  }, [isProfileOpen]);

  const navLinks = [
    { name: 'Inicio', path: '/cliente/dashboard', icon: Home },
    { name: 'Productos', path: '/cliente/productos', icon: ShoppingBag },
    { name: 'Mis Pedidos', path: '/cliente/pedidos', icon: Package },
    { name: 'Favoritos', path: '/cliente/favoritos', icon: Heart },
  ];

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const notificacionesNoLeidas = 2;
  const itemsCarrito = 3;

  const getInitials = (nombre: string) => {
    return nombre
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const userName = user?.nombre || 'Usuario';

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
          <Link to="/cliente/dashboard" className="flex items-center space-x-3 group">
            <img 
              src={Logo} 
              alt="Pier Repostería" 
              className="w-12 h-12 rounded-xl shadow-lg object-cover group-hover:scale-110 transition-transform duration-300"
            />
            <div className="hidden sm:block">
              <h1 className="text-2xl font-heading font-bold text-gray-800 group-hover:text-pier-verde transition-colors">
                Pier Repostería
              </h1>
              <p className="text-xs text-pier-dorado font-semibold">
                Mi Cuenta
              </p>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center space-x-1">
            {navLinks.map((link) => {
              const Icon = link.icon;
              const isActive = location.pathname === link.path;
              return (
                <Link
                  key={link.path}
                  to={link.path}
                  className={`relative flex items-center gap-2 font-medium transition-all duration-300 px-4 py-2 rounded-xl ${
                    isActive
                      ? 'text-pier-verde bg-pier-verde/10'
                      : 'text-gray-600 hover:text-pier-verde hover:bg-pier-verde/5'
                  }`}
                >
                  <Icon size={18} />
                  {link.name}
                  {isActive && (
                    <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-1 h-1 bg-pier-verde rounded-full"></span>
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Right Side */}
          <div className="hidden md:flex items-center space-x-2">
            {/* Notificaciones */}
            <Link
              to="/cliente/notificaciones"
              className="relative p-3 text-gray-500 hover:text-pier-verde hover:bg-pier-verde/10 rounded-xl transition-all"
            >
              <Bell size={22} />
              {notificacionesNoLeidas > 0 && (
                <span className="absolute top-1 right-1 w-5 h-5 bg-red-500 text-white text-xs font-bold rounded-full flex items-center justify-center">
                  {notificacionesNoLeidas}
                </span>
              )}
            </Link>

            {/* Carrito */}
            <Link
              to="/cliente/carrito"
              className="relative p-3 text-gray-500 hover:text-pier-verde hover:bg-pier-verde/10 rounded-xl transition-all"
            >
              <ShoppingCart size={22} />
              {itemsCarrito > 0 && (
                <span className="absolute top-1 right-1 w-5 h-5 bg-pier-dorado text-white text-xs font-bold rounded-full flex items-center justify-center">
                  {itemsCarrito}
                </span>
              )}
            </Link>

            {/* Separador */}
            <div className="w-px h-8 bg-gray-200 mx-2"></div>

            {/* Perfil Dropdown */}
            <div className="relative">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setIsProfileOpen(!isProfileOpen);
                }}
                className="flex items-center gap-3 p-2 pr-4 rounded-xl hover:bg-gray-50 transition-colors"
              >
                <div className="w-10 h-10 bg-gradient-to-br from-pier-verde to-pier-verde-oscuro rounded-xl flex items-center justify-center text-white font-bold text-sm shadow-md">
                  {getInitials(userName)}
                </div>
                <div className="hidden lg:block text-left">
                  <p className="font-semibold text-gray-800 text-sm">
                    {userName.split(' ')[0]}
                  </p>
                  <p className="text-xs text-gray-400">Cliente</p>
                </div>
                <ChevronDown 
                  size={16} 
                  className={`text-gray-400 transition-transform ${isProfileOpen ? 'rotate-180' : ''}`}
                />
              </button>

              {/* Dropdown Menu */}
              {isProfileOpen && (
                <div className="absolute right-0 top-full mt-2 w-64 bg-white rounded-2xl shadow-2xl border border-gray-100 py-2 z-50 overflow-hidden">
                  <div className="px-4 py-3 bg-gradient-to-r from-pier-verde/10 to-pier-dorado/10">
                    <p className="font-bold text-gray-800">{userName}</p>
                    <p className="text-sm text-gray-500">{user?.email || 'email@ejemplo.com'}</p>
                  </div>
                  
                  <div className="py-2">
                    <Link
                      to="/cliente/perfil"
                      className="flex items-center gap-3 px-4 py-3 text-gray-700 hover:bg-pier-verde/10 hover:text-pier-verde transition-colors"
                    >
                      <User size={18} />
                      Mi Perfil
                    </Link>
                    
                    <Link
                      to="/cliente/pedidos"
                      className="flex items-center gap-3 px-4 py-3 text-gray-700 hover:bg-pier-verde/10 hover:text-pier-verde transition-colors"
                    >
                      <Package size={18} />
                      Mis Pedidos
                    </Link>
                    
                    <Link
                      to="/cliente/favoritos"
                      className="flex items-center gap-3 px-4 py-3 text-gray-700 hover:bg-pier-verde/10 hover:text-pier-verde transition-colors"
                    >
                      <Heart size={18} />
                      Favoritos
                    </Link>
                  </div>
                  
                  <div className="border-t border-gray-100 pt-2">
                    <button
                      onClick={handleLogout}
                      className="flex items-center gap-3 px-4 py-3 text-red-600 hover:bg-red-50 transition-colors w-full"
                    >
                      <LogOut size={18} />
                      Cerrar Sesión
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Mobile: Carrito + Menu */}
          <div className="flex items-center gap-2 md:hidden">
            <Link
              to="/cliente/carrito"
              className="relative p-2 text-gray-600"
            >
              <ShoppingCart size={24} />
              {itemsCarrito > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 bg-pier-dorado text-white text-xs font-bold rounded-full flex items-center justify-center">
                  {itemsCarrito}
                </span>
              )}
            </Link>
            
            <button
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="p-2 text-gray-700 hover:text-pier-verde transition-colors"
            >
              {isMenuOpen ? <X size={28} /> : <Menu size={28} />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      <div
        className={`md:hidden overflow-hidden transition-all duration-300 ${
          isMenuOpen ? 'max-h-[600px]' : 'max-h-0'
        }`}
      >
        <div className="px-4 pt-2 pb-6 space-y-2 bg-white border-t border-gray-100">
          {/* User Info Mobile */}
          <div className="flex items-center gap-3 p-4 bg-gradient-to-r from-pier-verde/10 to-pier-dorado/10 rounded-xl mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-pier-verde to-pier-verde-oscuro rounded-xl flex items-center justify-center text-white font-bold shadow-md">
              {getInitials(userName)}
            </div>
            <div>
              <p className="font-bold text-gray-800">{userName}</p>
              <p className="text-sm text-gray-500">Cliente</p>
            </div>
          </div>

          {navLinks.map((link) => {
            const Icon = link.icon;
            const isActive = location.pathname === link.path;
            return (
              <Link
                key={link.path}
                to={link.path}
                onClick={() => setIsMenuOpen(false)}
                className={`flex items-center gap-3 py-3 px-4 rounded-xl transition-colors ${
                  isActive
                    ? 'bg-pier-verde text-white'
                    : 'text-gray-700 hover:bg-pier-arena'
                }`}
              >
                <Icon size={20} />
                {link.name}
              </Link>
            );
          })}

          {/* Notificaciones Mobile */}
          <Link
            to="/cliente/notificaciones"
            onClick={() => setIsMenuOpen(false)}
            className="flex items-center justify-between py-3 px-4 rounded-xl text-gray-700 hover:bg-pier-arena transition-colors"
          >
            <div className="flex items-center gap-3">
              <Bell size={20} />
              Notificaciones
            </div>
            {notificacionesNoLeidas > 0 && (
              <span className="bg-red-500 text-white text-xs font-bold px-2 py-1 rounded-full">
                {notificacionesNoLeidas}
              </span>
            )}
          </Link>

          {/* Perfil Mobile */}
          <Link
            to="/cliente/perfil"
            onClick={() => setIsMenuOpen(false)}
            className="flex items-center gap-3 py-3 px-4 rounded-xl text-gray-700 hover:bg-pier-arena transition-colors"
          >
            <User size={20} />
            Mi Perfil
          </Link>

          {/* Logout Mobile */}
          <div className="pt-4 border-t border-gray-200">
            <button
              onClick={handleLogout}
              className="flex items-center gap-3 py-3 px-4 rounded-xl text-red-600 hover:bg-red-50 transition-colors w-full"
            >
              <LogOut size={20} />
              Cerrar Sesión
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};

export default EncabezadoCliente;