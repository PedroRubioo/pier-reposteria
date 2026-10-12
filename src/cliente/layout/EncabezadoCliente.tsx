import { useState, useEffect, useRef, useCallback } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { 
  Menu, X, LogOut, Home, ShoppingBag, ShoppingCart, Package, Heart, Bell, User,
  ChevronDown, CheckCheck, Clock, CreditCard, Star, MessageSquare
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useAuth } from '../../context/AuthContext';
import Logo from '../assets/PierLogo.webp';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

type TipoNotificacion = 'pedido' | 'pago' | 'promocion' | 'sistema' | 'aviso' | 'recordatorio' | 'personalizada';

interface Notificacion {
  id: number;
  tipo: TipoNotificacion;
  titulo: string;
  mensaje: string;
  leida: boolean;
  created_at: string;
}

const EncabezadoCliente = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isNotificacionesOpen, setIsNotificacionesOpen] = useState(false);
  
  // Datos reales desde la API
  const [notificaciones, setNotificaciones] = useState<Notificacion[]>([]);
  const [notificacionesNoLeidas, setNotificacionesNoLeidas] = useState(0);
  const [itemsCarrito, setItemsCarrito] = useState(0);
  
  const notificacionesRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);
  
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const getToken = () => localStorage.getItem('pierreposteria_token');
  const authHeaders = useCallback(() => ({ 'Authorization': `Bearer ${getToken()}`, 'Content-Type': 'application/json' }), []);

  // Cargar contadores reales
  useEffect(() => {
    const cargarContadores = async () => {
      const token = getToken();
      if (!token) return;

      try {
        const [notifRes, carritoRes] = await Promise.all([
          fetch(`${API_URL}/api/notificaciones`, { headers: authHeaders() }),
          fetch(`${API_URL}/api/carrito/count`, { headers: authHeaders() })
        ]);

        const notifData = await notifRes.json();
        const carritoData = await carritoRes.json();

        if (notifData.success) {
          setNotificaciones(notifData.notificaciones.slice(0, 5)); // Solo las últimas 5 para el dropdown
          setNotificacionesNoLeidas(notifData.no_leidas);
        }

        if (carritoData.success) {
          setItemsCarrito(carritoData.count);
        }
      } catch {
        // Silencio - no bloquear la UI por error de contadores
      }
    };

    cargarContadores();

    // Refrescar contadores cada 30 segundos
    const intervalo = setInterval(cargarContadores, 30000);
    return () => clearInterval(intervalo);
  }, [location.pathname, authHeaders]);

  // Al agregar algo al carrito desde la página (p. ej. el feed del inicio),
  // el contador cambia al instante sin esperar el refresco de 30 s
  useEffect(() => {
    const actualizarCarrito = async () => {
      if (!getToken()) return;
      try {
        const res = await fetch(`${API_URL}/api/carrito/count`, { headers: authHeaders() });
        const data = await res.json();
        if (data.success) setItemsCarrito(data.count);
      } catch {
        // Silencio - el refresco periódico lo corrige
      }
    };
    window.addEventListener('pier:carrito-actualizado', actualizarCarrito);
    return () => window.removeEventListener('pier:carrito-actualizado', actualizarCarrito);
  }, [authHeaders]);

  // Scroll listener
  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (notificacionesRef.current && !notificacionesRef.current.contains(e.target as Node)) setIsNotificacionesOpen(false);
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) setIsProfileOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Navegación al estilo del encabezado público: pocos enlaces arriba y
  // el resto de la cuenta vive en el menú del avatar
  const enlacesPrincipales = [
    { name: 'Inicio', path: '/cliente/dashboard', icon: Home },
    { name: 'Productos', path: '/cliente/productos', icon: ShoppingBag },
    { name: 'Mis Pedidos', path: '/cliente/pedidos', icon: Package },
  ];
  const enlacesCuenta = [
    { name: 'Favoritos', path: '/cliente/favoritos', icon: Heart },
    { name: 'Mis Reseñas', path: '/cliente/resenas', icon: Star },
    { name: 'Quejas', path: '/cliente/quejas', icon: MessageSquare },
  ];

  const handleLogout = () => { logout(); navigate('/'); };

  // Marcar notificación como leída vía API
  const marcarComoLeida = async (id: number) => {
    try {
      await fetch(`${API_URL}/api/notificaciones/${id}/leer`, { method: 'PUT', headers: authHeaders() });
      setNotificaciones(prev => prev.map(n => n.id === id ? { ...n, leida: true } : n));
      setNotificacionesNoLeidas(prev => Math.max(prev - 1, 0));
    } catch { /* silencio */ }
  };

  const marcarTodasComoLeidas = async () => {
    try {
      await fetch(`${API_URL}/api/notificaciones/leer-todas`, { method: 'PUT', headers: authHeaders() });
      setNotificaciones(prev => prev.map(n => ({ ...n, leida: true })));
      setNotificacionesNoLeidas(0);
    } catch { /* silencio */ }
  };

  const handleNotificacionClick = (notificacion: Notificacion) => {
    if (!notificacion.leida) marcarComoLeida(notificacion.id);
    setIsNotificacionesOpen(false);
    if (notificacion.tipo === 'pedido' || notificacion.tipo === 'pago') navigate('/cliente/pedidos');
  };

  const getInitials = (nombre: string) => nombre.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);

  const formatearFecha = (fechaStr: string): string => {
    const fecha = new Date(fechaStr);
    const ahora = new Date();
    const diff = ahora.getTime() - fecha.getTime();
    const horas = Math.floor(diff / (1000 * 60 * 60));
    const dias = Math.floor(horas / 24);
    if (horas < 1) return 'Hace unos minutos';
    if (horas < 24) return `Hace ${horas} hora${horas > 1 ? 's' : ''}`;
    if (dias < 7) return `Hace ${dias} día${dias > 1 ? 's' : ''}`;
    return fecha.toLocaleDateString('es-MX', { day: 'numeric', month: 'short' });
  };

  const getIconoNotificacion = (tipo: TipoNotificacion) => {
    switch (tipo) {
      case 'pedido': return <Package size={18} className="text-white" />;
      case 'pago': return <CreditCard size={18} className="text-white" />;
      case 'promocion': return <Star size={18} className="text-white" />;
      case 'aviso': case 'recordatorio': return <Clock size={18} className="text-white" />;
      case 'personalizada': return <MessageSquare size={18} className="text-white" />;
      default: return <Bell size={18} className="text-white" />;
    }
  };

  const getColorTipo = (tipo: TipoNotificacion) => {
    switch (tipo) {
      case 'pedido': return 'bg-blue-500';
      case 'pago': return 'bg-green-500';
      case 'promocion': return 'bg-pier-dorado';
      case 'aviso': case 'recordatorio': return 'bg-orange-500';
      case 'personalizada': return 'bg-purple-500';
      default: return 'bg-gray-500';
    }
  };

  const userName = user?.nombre || 'Usuario';

  return (
    <header className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${isScrolled ? 'bg-white/95 backdrop-blur-md shadow-lg' : 'bg-white/90 backdrop-blur-sm'}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-20">
          {/* Logo */}
          <Link to="/cliente/dashboard" className="flex items-center space-x-3 group">
            <img src={Logo} alt="Pier Repostería" className="w-12 h-12 rounded-xl shadow-lg object-cover group-hover:scale-110 transition-transform duration-300" />
            <div className="hidden sm:block">
              <h1 className="text-2xl font-heading font-bold text-gray-800 group-hover:text-pier-verde transition-colors">Pier Repostería</h1>
              <p className="text-xs text-gray-500 font-light">Repostería Artesanal</p>
            </div>
          </Link>

          {/* Desktop Nav: todos los enlaces, texto limpio como el público */}
          <nav className="hidden md:flex items-center space-x-1">
            {[...enlacesPrincipales, ...enlacesCuenta].map((link) => {
              const isActive = location.pathname === link.path;
              return (
                <Link key={link.path} to={link.path}
                  className={`relative font-medium whitespace-nowrap transition-all duration-300 px-3 py-2 text-[15px] ${isActive ? 'text-pier-verde' : 'text-gray-600 hover:text-pier-verde'}`}>
                  {link.name}
                  <span className={`absolute bottom-0 left-3 right-3 h-0.5 rounded-full bg-pier-verde transition-all duration-300 ${isActive ? 'opacity-100 scale-x-100' : 'opacity-0 scale-x-50'}`}></span>
                </Link>
              );
            })}
          </nav>

          {/* Right Side */}
          <div className="hidden md:flex items-center space-x-2">
            {/* Notificaciones */}
            <div className="relative" ref={notificacionesRef}>
              <button onClick={() => { setIsNotificacionesOpen(!isNotificacionesOpen); setIsProfileOpen(false); }}
                className={`relative p-3 rounded-xl transition-all ${isNotificacionesOpen ? 'text-pier-verde bg-pier-verde/10' : 'text-gray-500 hover:text-pier-verde hover:bg-pier-verde/10'}`}>
                <Bell size={22} />
                {notificacionesNoLeidas > 0 && (
                  <span className="absolute top-1 right-1 w-5 h-5 bg-red-500 text-white text-xs font-bold rounded-full flex items-center justify-center animate-pulse">{notificacionesNoLeidas}</span>
                )}
              </button>

              <AnimatePresence>
              {isNotificacionesOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 10, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8, scale: 0.96 }}
                  transition={{ duration: 0.18, ease: 'easeOut' }}
                  style={{ transformOrigin: 'top right' }}
                  className="absolute right-0 top-full mt-3 w-96 z-50">
                  {/* Flecha apuntando a la campana */}
                  <span className="absolute -top-1.5 right-6 w-3 h-3 bg-white rotate-45 border-l border-t border-gray-100" />
                  <div className="bg-white rounded-2xl shadow-2xl border border-gray-100 overflow-hidden">
                  <div className="px-4 py-3 bg-gradient-to-r from-pier-verde/10 to-pier-dorado/10 flex items-center justify-between">
                    <div><h3 className="font-bold text-gray-800">Notificaciones</h3><p className="text-xs text-gray-500">{notificacionesNoLeidas > 0 ? `${notificacionesNoLeidas} sin leer` : 'Todas leídas'}</p></div>
                    {notificacionesNoLeidas > 0 && (
                      <button onClick={marcarTodasComoLeidas} className="text-xs text-pier-verde hover:text-pier-verde-oscuro font-medium flex items-center gap-1"><CheckCheck size={14} /> Marcar todas</button>
                    )}
                  </div>
                  <div className="max-h-[400px] overflow-y-auto">
                    {notificaciones.length === 0 ? (
                      <div className="py-12 text-center"><Bell size={40} className="mx-auto text-gray-300 mb-3" /><p className="text-gray-500">No tienes notificaciones</p></div>
                    ) : (
                      notificaciones.map((notificacion) => (
                        <div key={notificacion.id} className={`relative group ${!notificacion.leida ? 'bg-pier-verde/5' : ''}`}>
                          <button onClick={() => handleNotificacionClick(notificacion)}
                            className="w-full px-4 py-3 flex items-start gap-3 hover:bg-gray-50 transition-colors text-left">
                            {!notificacion.leida && <span className="absolute left-1 top-1/2 -translate-y-1/2 w-2 h-2 bg-pier-verde rounded-full" />}
                            <div className={`w-10 h-10 ${getColorTipo(notificacion.tipo)} rounded-xl flex items-center justify-center flex-shrink-0`}>{getIconoNotificacion(notificacion.tipo)}</div>
                            <div className="flex-1 min-w-0">
                              <p className={`text-sm ${!notificacion.leida ? 'font-semibold text-gray-800' : 'font-medium text-gray-700'}`}>{notificacion.titulo}</p>
                              <p className="text-xs text-gray-500 truncate">{notificacion.mensaje}</p>
                              <p className="text-xs text-gray-400 mt-1 flex items-center gap-1"><Clock size={12} />{formatearFecha(notificacion.created_at)}</p>
                            </div>
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                  {notificaciones.length > 0 && (
                    <div className="px-4 py-3 border-t border-gray-100">
                      <Link to="/cliente/notificaciones" onClick={() => setIsNotificacionesOpen(false)} className="text-sm text-pier-verde hover:text-pier-verde-oscuro font-medium flex items-center justify-center gap-1">Ver todas las notificaciones</Link>
                    </div>
                  )}
                  </div>
                </motion.div>
              )}
              </AnimatePresence>
            </div>

            {/* Carrito */}
            <Link to="/cliente/carrito" className="relative p-3 text-gray-500 hover:text-pier-verde hover:bg-pier-verde/10 rounded-xl transition-all">
              <ShoppingCart size={22} />
              {itemsCarrito > 0 && (
                <span className="absolute top-1 right-1 w-5 h-5 bg-pier-dorado text-white text-xs font-bold rounded-full flex items-center justify-center">{itemsCarrito}</span>
              )}
            </Link>

            <div className="w-px h-8 bg-gray-200 mx-2"></div>

            {/* Perfil */}
            <div className="relative" ref={profileRef}>
              <button onClick={() => { setIsProfileOpen(!isProfileOpen); setIsNotificacionesOpen(false); }}
                className="flex items-center gap-3 p-2 pr-4 rounded-xl hover:bg-gray-50 transition-colors">
                <div className="w-10 h-10 bg-gradient-to-br from-pier-verde to-pier-verde-oscuro rounded-xl flex items-center justify-center text-white font-bold text-sm shadow-md">{getInitials(userName)}</div>
                <div className="hidden lg:block text-left">
                  <p className="font-semibold text-gray-800 text-sm">{userName.split(' ')[0]}</p>
                  <p className="text-xs text-gray-400">Cliente</p>
                </div>
                <ChevronDown size={16} className={`text-gray-400 transition-transform ${isProfileOpen ? 'rotate-180' : ''}`} />
              </button>

              <AnimatePresence>
              {isProfileOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 10, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8, scale: 0.96 }}
                  transition={{ duration: 0.18, ease: 'easeOut' }}
                  style={{ transformOrigin: 'top right' }}
                  className="absolute right-0 top-full mt-3 w-64 z-50">
                  {/* Flecha apuntando al avatar */}
                  <span className="absolute -top-1.5 right-7 w-3 h-3 bg-white rotate-45 border-l border-t border-gray-100" />
                  <div className="bg-white rounded-2xl shadow-2xl border border-gray-100 py-2 overflow-hidden">
                  <div className="px-4 py-3 bg-gradient-to-r from-pier-verde/10 to-pier-dorado/10">
                    <p className="font-bold text-gray-800">{userName}</p>
                    <p className="text-sm text-gray-500">{user?.email || ''}</p>
                  </div>
                  <div className="py-2">
                    <Link to="/cliente/perfil" onClick={() => setIsProfileOpen(false)} className="flex items-center gap-3 px-4 py-2.5 text-gray-700 hover:bg-pier-verde/10 hover:text-pier-verde transition-colors"><User size={18} /> Mi Perfil</Link>
                    {enlacesCuenta.map((link) => {
                      const Icon = link.icon;
                      return (
                        <Link key={link.path} to={link.path} onClick={() => setIsProfileOpen(false)} className="flex items-center gap-3 px-4 py-2.5 text-gray-700 hover:bg-pier-verde/10 hover:text-pier-verde transition-colors"><Icon size={18} /> {link.name}</Link>
                      );
                    })}
                  </div>
                  <div className="border-t border-gray-100 pt-2">
                    <button onClick={handleLogout} className="flex items-center gap-3 px-4 py-3 text-red-600 hover:bg-red-50 transition-colors w-full"><LogOut size={18} /> Cerrar Sesión</button>
                  </div>
                  </div>
                </motion.div>
              )}
              </AnimatePresence>
            </div>
          </div>

          {/* Mobile */}
          <div className="flex items-center gap-1 md:hidden">
            <button onClick={() => setIsNotificacionesOpen(!isNotificacionesOpen)} className="relative p-2 text-gray-600">
              <Bell size={22} />
              {notificacionesNoLeidas > 0 && <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">{notificacionesNoLeidas}</span>}
            </button>
            <Link to="/cliente/carrito" className="relative p-2 text-gray-600">
              <ShoppingCart size={22} />
              {itemsCarrito > 0 && <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-pier-dorado text-white text-[10px] font-bold rounded-full flex items-center justify-center">{itemsCarrito}</span>}
            </Link>
            <button onClick={() => setIsMenuOpen(!isMenuOpen)} className="p-2 text-gray-700 hover:text-pier-verde transition-colors">{isMenuOpen ? <X size={26} /> : <Menu size={26} />}</button>
          </div>
        </div>
      </div>

      {/* Mobile Notificaciones */}
      {isNotificacionesOpen && (
        <div className="md:hidden absolute top-20 left-0 right-0 bg-white border-t border-gray-100 shadow-lg max-h-[70vh] overflow-y-auto z-50">
          <div className="px-4 py-3 bg-gradient-to-r from-pier-verde/10 to-pier-dorado/10 flex items-center justify-between sticky top-0">
            <div><h3 className="font-bold text-gray-800">Notificaciones</h3><p className="text-xs text-gray-500">{notificacionesNoLeidas > 0 ? `${notificacionesNoLeidas} sin leer` : 'Todas leídas'}</p></div>
            <button onClick={() => setIsNotificacionesOpen(false)} className="p-2 text-gray-500 hover:text-gray-700"><X size={20} /></button>
          </div>
          {notificaciones.length === 0 ? (
            <div className="py-12 text-center"><Bell size={40} className="mx-auto text-gray-300 mb-3" /><p className="text-gray-500">No tienes notificaciones</p></div>
          ) : (
            notificaciones.map((notificacion) => (
              <button key={notificacion.id} onClick={() => handleNotificacionClick(notificacion)}
                className={`w-full px-4 py-3 flex items-start gap-3 hover:bg-gray-50 transition-colors text-left border-b border-gray-50 ${!notificacion.leida ? 'bg-pier-verde/5' : ''}`}>
                <div className={`w-10 h-10 ${getColorTipo(notificacion.tipo)} rounded-xl flex items-center justify-center flex-shrink-0`}>{getIconoNotificacion(notificacion.tipo)}</div>
                <div className="flex-1 min-w-0">
                  <p className={`text-sm ${!notificacion.leida ? 'font-semibold text-gray-800' : 'font-medium text-gray-700'}`}>{notificacion.titulo}</p>
                  <p className="text-xs text-gray-500 truncate">{notificacion.mensaje}</p>
                  <p className="text-xs text-gray-400 mt-1 flex items-center gap-1"><Clock size={12} />{formatearFecha(notificacion.created_at)}</p>
                </div>
                {!notificacion.leida && <span className="w-2 h-2 bg-pier-verde rounded-full flex-shrink-0 mt-2" />}
              </button>
            ))
          )}
        </div>
      )}

      {/* Mobile Menu */}
      <div className={`md:hidden overflow-hidden transition-all duration-300 ${isMenuOpen ? 'max-h-[600px]' : 'max-h-0'}`}>
        <div className="px-4 pt-2 pb-6 space-y-2 bg-white border-t border-gray-100">
          <div className="flex items-center gap-3 p-4 bg-gradient-to-r from-pier-verde/10 to-pier-dorado/10 rounded-xl mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-pier-verde to-pier-verde-oscuro rounded-xl flex items-center justify-center text-white font-bold shadow-md">{getInitials(userName)}</div>
            <div><p className="font-bold text-gray-800">{userName}</p><p className="text-sm text-gray-500">Cliente</p></div>
          </div>
          {[...enlacesPrincipales, ...enlacesCuenta].map((link) => {
            const Icon = link.icon;
            const isActive = location.pathname === link.path;
            return (
              <Link key={link.path} to={link.path} onClick={() => setIsMenuOpen(false)}
                className={`flex items-center gap-3 py-3 px-4 rounded-xl transition-colors ${isActive ? 'bg-pier-verde text-white' : 'text-gray-700 hover:bg-pier-arena'}`}>
                <Icon size={20} />{link.name}
              </Link>
            );
          })}
          <Link to="/cliente/perfil" onClick={() => setIsMenuOpen(false)} className="flex items-center gap-3 py-3 px-4 rounded-xl text-gray-700 hover:bg-pier-arena transition-colors"><User size={20} /> Mi Perfil</Link>
          <div className="pt-4 border-t border-gray-200">
            <button onClick={handleLogout} className="flex items-center gap-3 py-3 px-4 rounded-xl text-red-600 hover:bg-red-50 transition-colors w-full"><LogOut size={20} /> Cerrar Sesión</button>
          </div>
        </div>
      </div>
    </header>
  );
};

export default EncabezadoCliente;