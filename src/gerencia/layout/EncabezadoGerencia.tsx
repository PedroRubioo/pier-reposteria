import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Bell, Search, LogOut, ChevronDown, Package, AlertTriangle, Clock, X, Settings, Users } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

interface NotificacionGerencia { id: number; tipo: 'operacion' | 'usuario' | 'alerta' | 'sistema'; titulo: string; mensaje: string; fecha: string; leida: boolean; }

const notificacionesMock: NotificacionGerencia[] = [
  { id: 1, tipo: 'alerta', titulo: 'Queja sin responder 48h+', mensaje: 'TK-005 de Sofía Méndez lleva 5 días sin respuesta', fecha: '2026-02-28T14:00:00', leida: false },
  { id: 2, tipo: 'operacion', titulo: '3 pedidos retrasados', mensaje: 'Hay pedidos que exceden el tiempo promedio de preparación', fecha: '2026-02-28T12:00:00', leida: false },
  { id: 3, tipo: 'usuario', titulo: 'Nuevo empleado registrado', mensaje: 'Alexander Hernández fue dado de alta como empleado', fecha: '2026-02-27T10:00:00', leida: true },
  { id: 4, tipo: 'sistema', titulo: 'Reporte semanal disponible', mensaje: 'El reporte de la semana 9 ya está listo para revisar', fecha: '2026-02-26T09:00:00', leida: true },
];

const pageTitles: Record<string, string> = {
  '/gerencia/dashboard': 'Dashboard Gerencial',
  '/gerencia/usuarios': 'Gestión de Usuarios',
  '/gerencia/supervision': 'Supervisión de Operaciones',
  '/gerencia/reportes': 'Reportes Gerenciales',
  '/gerencia/contenido': 'Gestión de Contenido',
};

const EncabezadoGerencia: React.FC = () => {
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [notificaciones, setNotificaciones] = useState(notificacionesMock);
  const [busqueda, setBusqueda] = useState('');
  const profileRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) setIsProfileOpen(false);
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setIsNotifOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleLogout = async () => { await logout(); navigate('/'); };
  const noLeidas = notificaciones.filter(n => !n.leida).length;
  const userName = user?.nombre || 'Gerente';
  const pageTitle = pageTitles[location.pathname] || 'Panel Gerencia';

  const getInitials = (n: string) => n.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
  const formatFecha = (f: string) => {
    const diff = Date.now() - new Date(f).getTime();
    const h = Math.floor(diff / 3600000);
    if (h < 1) return 'Hace unos minutos';
    if (h < 24) return `Hace ${h}h`;
    return `Hace ${Math.floor(h / 24)}d`;
  };

  const getIcono = (t: string) => {
    if (t === 'operacion') return <Package size={16} className="text-white" />;
    if (t === 'usuario') return <Users size={16} className="text-white" />;
    if (t === 'alerta') return <AlertTriangle size={16} className="text-white" />;
    return <Bell size={16} className="text-white" />;
  };
  const getColor = (t: string) => t === 'operacion' ? 'bg-blue-500' : t === 'usuario' ? 'bg-green-500' : t === 'alerta' ? 'bg-red-500' : 'bg-gray-500';

  return (
    <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-6 flex-shrink-0">
      <div>
        <h1 className="text-lg font-bold text-gray-800">{pageTitle}</h1>
      </div>

      <div className="hidden md:flex items-center flex-1 max-w-md mx-8">
        <div className="relative w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
          <input type="text" placeholder="Buscar empleados, operaciones, reportes..." value={busqueda} onChange={(e) => setBusqueda(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:bg-white transition-all" />
          {busqueda && <button onClick={() => setBusqueda('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"><X size={14} /></button>}
        </div>
      </div>

      <div className="flex items-center gap-2">
        <div className="relative" ref={notifRef}>
          <button onClick={() => { setIsNotifOpen(!isNotifOpen); setIsProfileOpen(false); }}
            className="relative p-2 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-all">
            <Bell size={20} />
            {noLeidas > 0 && <span className="absolute top-1 right-1 w-4 h-4 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">{noLeidas}</span>}
          </button>

          {isNotifOpen && (
            <div className="absolute right-0 top-full mt-2 w-80 bg-white rounded-2xl shadow-2xl border border-gray-100 z-50 overflow-hidden">
              <div className="px-4 py-3 bg-gradient-to-r from-blue-50 to-blue-100/50 flex items-center justify-between">
                <div><h3 className="font-bold text-gray-800 text-sm">Notificaciones</h3><p className="text-[11px] text-gray-500">{noLeidas > 0 ? `${noLeidas} sin leer` : 'Todas leídas'}</p></div>
                {noLeidas > 0 && <button onClick={() => setNotificaciones(p => p.map(n => ({ ...n, leida: true })))} className="text-[11px] text-blue-600 font-medium">Marcar todas</button>}
              </div>
              <div className="max-h-72 overflow-y-auto">
                {notificaciones.map(n => (
                  <button key={n.id} onClick={() => { setNotificaciones(p => p.map(x => x.id === n.id ? { ...x, leida: true } : x)); setIsNotifOpen(false); }}
                    className={`w-full px-4 py-3 flex items-start gap-3 hover:bg-gray-50 transition-colors text-left border-b border-gray-50 ${!n.leida ? 'bg-blue-50/50' : ''}`}>
                    <div className={`w-8 h-8 ${getColor(n.tipo)} rounded-lg flex items-center justify-center flex-shrink-0`}>{getIcono(n.tipo)}</div>
                    <div className="flex-1 min-w-0">
                      <p className={`text-xs ${!n.leida ? 'font-semibold text-gray-800' : 'font-medium text-gray-600'}`}>{n.titulo}</p>
                      <p className="text-[11px] text-gray-500 truncate">{n.mensaje}</p>
                      <p className="text-[10px] text-gray-400 mt-0.5 flex items-center gap-1"><Clock size={10} />{formatFecha(n.fecha)}</p>
                    </div>
                    {!n.leida && <span className="w-2 h-2 bg-blue-500 rounded-full flex-shrink-0 mt-1.5" />}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="w-px h-8 bg-gray-200 mx-1" />

        <div className="relative" ref={profileRef}>
          <button onClick={() => { setIsProfileOpen(!isProfileOpen); setIsNotifOpen(false); }}
            className="flex items-center gap-2 px-2 py-1.5 rounded-xl hover:bg-gray-50 transition-all">
            <div className="w-8 h-8 bg-gradient-to-br from-[#1a2744] to-[#2a4060] rounded-lg flex items-center justify-center text-white text-xs font-bold">{getInitials(userName)}</div>
            <div className="hidden lg:block text-left">
              <p className="text-sm font-semibold text-gray-800 leading-tight">{userName.split(' ')[0]}</p>
              <p className="text-[10px] text-blue-600 font-medium">Gerencia</p>
            </div>
            <ChevronDown size={14} className={`hidden lg:block text-gray-400 transition-transform ${isProfileOpen ? 'rotate-180' : ''}`} />
          </button>

          {isProfileOpen && (
            <div className="absolute right-0 top-full mt-2 w-56 bg-white rounded-2xl shadow-2xl border border-gray-100 py-1 z-50 overflow-hidden">
              <div className="px-4 py-3 bg-gradient-to-r from-blue-50 to-blue-100/50">
                <p className="font-bold text-gray-800 text-sm">{userName}</p>
                <p className="text-[11px] text-gray-500">{user?.email || 'gerencia@pier.com'}</p>
              </div>
              <div className="py-1">
                <button onClick={() => { setIsProfileOpen(false); navigate('/gerencia/dashboard'); }}
                  className="flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-600 transition-colors w-full"><Settings size={16} />Configuración</button>
              </div>
              <div className="border-t border-gray-100 py-1">
                <button onClick={handleLogout} className="flex items-center gap-3 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 transition-colors w-full"><LogOut size={16} />Cerrar Sesión</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default EncabezadoGerencia;