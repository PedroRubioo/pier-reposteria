import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  Bell,
  Search,
  LogOut,
  User,
  ChevronDown,
  Package,
  CreditCard,
  AlertTriangle,
  Clock,
  X,
  Settings
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

// Tipos para notificaciones del empleado
interface NotificacionEmpleado {
  id: number;
  tipo: 'pedido' | 'pago' | 'reembolso' | 'sistema';
  titulo: string;
  mensaje: string;
  fecha: string;
  leida: boolean;
}

// Datos mock de notificaciones del empleado
const notificacionesMock: NotificacionEmpleado[] = [
  {
    id: 1,
    tipo: 'pedido',
    titulo: 'Nuevo pedido recibido',
    mensaje: 'Pedido #PIER-0058 - Pastel Tres Leches con Durazno (Grande)',
    fecha: '2026-02-28T14:30:00',
    leida: false
  },
  {
    id: 2,
    tipo: 'pedido',
    titulo: 'Pedido listo para recoger',
    mensaje: 'El cliente del pedido #PIER-0055 llegará a las 5:00 PM',
    fecha: '2026-02-28T12:00:00',
    leida: false
  },
  {
    id: 3,
    tipo: 'reembolso',
    titulo: 'Solicitud de reembolso',
    mensaje: 'Cliente solicita reembolso del pedido #PIER-0051 - Producto dañado',
    fecha: '2026-02-27T16:45:00',
    leida: false
  },
  {
    id: 4,
    tipo: 'pago',
    titulo: 'Pago confirmado',
    mensaje: 'Pago de $430.00 MXN confirmado para pedido #PIER-0058',
    fecha: '2026-02-28T14:32:00',
    leida: true
  },
  {
    id: 5,
    tipo: 'sistema',
    titulo: 'Inventario bajo',
    mensaje: 'El Cheesecake Oreo tiene pocas unidades disponibles',
    fecha: '2026-02-27T09:00:00',
    leida: true
  },
];

// Mapeo de rutas a títulos de página
const pageTitles: Record<string, string> = {
  '/empleado/dashboard': 'Dashboard',
  '/empleado/categorias': 'Gestión de Categorías',
  '/empleado/productos': 'Gestión de Productos',
  '/empleado/promociones': 'Promociones y Marketing',
  '/empleado/pedidos': 'Gestión de Pedidos',
  '/empleado/pagos': 'Gestión de Pagos',
  '/empleado/reembolsos': 'Gestión de Reembolsos',
  '/empleado/quejas': 'Quejas y Sugerencias',
  '/empleado/resenas': 'Gestión de Reseñas',
  '/empleado/reportes': 'Reportes Operativos',
  '/empleado/notificaciones': 'Notificaciones',
};

const EncabezadoEmpleado: React.FC = () => {
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isNotificacionesOpen, setIsNotificacionesOpen] = useState(false);
  const [notificaciones, setNotificaciones] = useState<NotificacionEmpleado[]>(notificacionesMock);
  const [busquedaGlobal, setBusquedaGlobal] = useState('');

  const profileRef = useRef<HTMLDivElement>(null);
  const notificacionesRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();

  // Click outside para cerrar dropdowns
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setIsProfileOpen(false);
      }
      if (notificacionesRef.current && !notificacionesRef.current.contains(e.target as Node)) {
        setIsNotificacionesOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const notificacionesNoLeidas = notificaciones.filter(n => !n.leida).length;

  const marcarComoLeida = (id: number) => {
    setNotificaciones(prev =>
      prev.map(n => n.id === id ? { ...n, leida: true } : n)
    );
  };

  const marcarTodasComoLeidas = () => {
    setNotificaciones(prev => prev.map(n => ({ ...n, leida: true })));
  };

  const formatearFecha = (fechaStr: string): string => {
    const fecha = new Date(fechaStr);
    const ahora = new Date();
    const diff = ahora.getTime() - fecha.getTime();
    const horas = Math.floor(diff / (1000 * 60 * 60));
    const dias = Math.floor(horas / 24);

    if (horas < 1) return 'Hace unos minutos';
    if (horas < 24) return `Hace ${horas}h`;
    if (dias < 7) return `Hace ${dias}d`;
    return fecha.toLocaleDateString('es-MX', { day: 'numeric', month: 'short' });
  };

  const getIconoNotificacion = (tipo: NotificacionEmpleado['tipo']) => {
    switch (tipo) {
      case 'pedido': return <Package size={16} className="text-white" />;
      case 'pago': return <CreditCard size={16} className="text-white" />;
      case 'reembolso': return <AlertTriangle size={16} className="text-white" />;
      case 'sistema': return <Bell size={16} className="text-white" />;
    }
  };

  const getColorTipo = (tipo: NotificacionEmpleado['tipo']) => {
    switch (tipo) {
      case 'pedido': return 'bg-blue-500';
      case 'pago': return 'bg-green-500';
      case 'reembolso': return 'bg-amber-500';
      case 'sistema': return 'bg-gray-500';
    }
  };

  const getInitials = (nombre: string) => {
    return nombre.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };

  const userName = user?.nombre || 'Empleado';
  const pageTitle = pageTitles[location.pathname] || 'Panel Empleado';

  return (
    <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-6 flex-shrink-0">
      {/* Título de página */}
      <div>
        <h1 className="text-lg font-bold text-gray-800">{pageTitle}</h1>
      </div>

      {/* Barra de búsqueda global */}
      <div className="hidden md:flex items-center flex-1 max-w-md mx-8">
        <div className="relative w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
          <input
            type="text"
            placeholder="Buscar pedidos, productos, clientes..."
            value={busquedaGlobal}
            onChange={(e) => setBusquedaGlobal(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-pier-verde focus:ring-1 focus:ring-pier-verde focus:bg-white transition-all"
          />
          {busquedaGlobal && (
            <button
              onClick={() => setBusquedaGlobal('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
            >
              <X size={14} />
            </button>
          )}
        </div>
      </div>

      {/* Acciones */}
      <div className="flex items-center gap-2">
        {/* Notificaciones */}
        <div className="relative" ref={notificacionesRef}>
          <button
            onClick={() => {
              setIsNotificacionesOpen(!isNotificacionesOpen);
              setIsProfileOpen(false);
            }}
            className="relative p-2 text-gray-500 hover:text-pier-verde hover:bg-pier-verde/5 rounded-xl transition-all"
          >
            <Bell size={20} />
            {notificacionesNoLeidas > 0 && (
              <span className="absolute top-1 right-1 w-4 h-4 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                {notificacionesNoLeidas}
              </span>
            )}
          </button>

          {/* Dropdown Notificaciones */}
          {isNotificacionesOpen && (
            <div className="absolute right-0 top-full mt-2 w-80 bg-white rounded-2xl shadow-2xl border border-gray-100 z-50 overflow-hidden">
              <div className="px-4 py-3 bg-gradient-to-r from-pier-verde/10 to-pier-dorado/10 flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-gray-800 text-sm">Notificaciones</h3>
                  <p className="text-[11px] text-gray-500">
                    {notificacionesNoLeidas > 0 ? `${notificacionesNoLeidas} sin leer` : 'Todas leídas'}
                  </p>
                </div>
                {notificacionesNoLeidas > 0 && (
                  <button
                    onClick={marcarTodasComoLeidas}
                    className="text-[11px] text-pier-verde hover:text-pier-verde-oscuro font-medium"
                  >
                    Marcar todas
                  </button>
                )}
              </div>

              <div className="max-h-72 overflow-y-auto">
                {notificaciones.length === 0 ? (
                  <div className="py-8 text-center">
                    <Bell size={32} className="mx-auto text-gray-300 mb-2" />
                    <p className="text-sm text-gray-500">Sin notificaciones</p>
                  </div>
                ) : (
                  notificaciones.map((notif) => (
                    <button
                      key={notif.id}
                      onClick={() => {
                        marcarComoLeida(notif.id);
                        setIsNotificacionesOpen(false);
                        if (notif.tipo === 'pedido') navigate('/empleado/pedidos');
                        if (notif.tipo === 'reembolso') navigate('/empleado/reembolsos');
                        if (notif.tipo === 'pago') navigate('/empleado/pagos');
                      }}
                      className={`w-full px-4 py-3 flex items-start gap-3 hover:bg-gray-50 transition-colors text-left border-b border-gray-50 last:border-0 ${
                        !notif.leida ? 'bg-pier-verde/5' : ''
                      }`}
                    >
                      <div className={`w-8 h-8 ${getColorTipo(notif.tipo)} rounded-lg flex items-center justify-center flex-shrink-0`}>
                        {getIconoNotificacion(notif.tipo)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className={`text-xs ${!notif.leida ? 'font-semibold text-gray-800' : 'font-medium text-gray-600'}`}>
                          {notif.titulo}
                        </p>
                        <p className="text-[11px] text-gray-500 truncate">{notif.mensaje}</p>
                        <p className="text-[10px] text-gray-400 mt-0.5 flex items-center gap-1">
                          <Clock size={10} />
                          {formatearFecha(notif.fecha)}
                        </p>
                      </div>
                      {!notif.leida && (
                        <span className="w-2 h-2 bg-pier-verde rounded-full flex-shrink-0 mt-1.5" />
                      )}
                    </button>
                  ))
                )}
              </div>

              <Link
                to="/empleado/notificaciones"
                onClick={() => setIsNotificacionesOpen(false)}
                className="block px-4 py-2.5 text-center text-xs font-medium text-pier-verde hover:bg-pier-verde/5 border-t border-gray-100 transition-colors"
              >
                Ver todas las notificaciones
              </Link>
            </div>
          )}
        </div>

        {/* Separador */}
        <div className="w-px h-8 bg-gray-200 mx-1" />

        {/* Perfil */}
        <div className="relative" ref={profileRef}>
          <button
            onClick={() => {
              setIsProfileOpen(!isProfileOpen);
              setIsNotificacionesOpen(false);
            }}
            className="flex items-center gap-2 px-2 py-1.5 rounded-xl hover:bg-gray-50 transition-all"
          >
            <div className="w-8 h-8 bg-gradient-to-br from-pier-verde to-pier-verde-oscuro rounded-lg flex items-center justify-center text-white text-xs font-bold">
              {getInitials(userName)}
            </div>
            {/* Nombre solo en desktop */}
            <div className="hidden lg:block text-left">
              <p className="text-sm font-semibold text-gray-800 leading-tight">
                {userName.split(' ')[0]}
              </p>
              <p className="text-[10px] text-gray-400">Empleado</p>
            </div>
            <ChevronDown
              size={14}
              className={`hidden lg:block text-gray-400 transition-transform ${isProfileOpen ? 'rotate-180' : ''}`}
            />
          </button>

          {/* Dropdown Perfil */}
          {isProfileOpen && (
            <div className="absolute right-0 top-full mt-2 w-56 bg-white rounded-2xl shadow-2xl border border-gray-100 py-1 z-50 overflow-hidden">
              <div className="px-4 py-3 bg-gradient-to-r from-pier-verde/10 to-pier-dorado/10">
                <p className="font-bold text-gray-800 text-sm">{userName}</p>
                <p className="text-[11px] text-gray-500">{user?.email || 'email@pier.com'}</p>
              </div>

              <div className="py-1">
                <button
                  onClick={() => {
                    setIsProfileOpen(false);
                    navigate('/empleado/dashboard');
                  }}
                  className="flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-pier-verde/10 hover:text-pier-verde transition-colors w-full"
                >
                  <Settings size={16} />
                  Configuración
                </button>
              </div>

              <div className="border-t border-gray-100 py-1">
                <button
                  onClick={handleLogout}
                  className="flex items-center gap-3 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 transition-colors w-full"
                >
                  <LogOut size={16} />
                  Cerrar Sesión
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default EncabezadoEmpleado;