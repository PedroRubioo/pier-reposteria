import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Bell, LogOut, ChevronDown, Package, CreditCard, Gift, AlertTriangle, Clock, CheckCheck
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useAuth } from '../../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

interface Notificacion {
  id: number;
  tipo: string;
  titulo: string;
  mensaje: string;
  leida: boolean;
  created_at: string;
}

export interface HeaderAccent {
  roleText: string;
  hoverText: string;
  hoverBg: string;
  headerGrad: string;
  avatarGrad: string;
  dot: string;
}

interface EncabezadoAdminProps {
  pageTitles: Record<string, string>;
  fallbackTitle: string;
  roleLabel: string;
  accent: HeaderAccent;
}

const getIcono = (tipo: string) => {
  if (tipo === 'pedido') return <Package size={16} className="text-white" />;
  if (tipo === 'pago') return <CreditCard size={16} className="text-white" />;
  if (tipo === 'promocion') return <Gift size={16} className="text-white" />;
  if (tipo === 'alerta') return <AlertTriangle size={16} className="text-white" />;
  return <Bell size={16} className="text-white" />;
};

const getColor = (tipo: string) => {
  if (tipo === 'pedido') return 'bg-blue-500';
  if (tipo === 'pago') return 'bg-green-500';
  if (tipo === 'promocion') return 'bg-pink-500';
  if (tipo === 'alerta') return 'bg-orange-500';
  return 'bg-gray-500';
};

const formatFecha = (f: string) => {
  const h = Math.floor((Date.now() - new Date(f).getTime()) / 3600000);
  if (h < 1) return 'Hace minutos';
  if (h < 24) return `Hace ${h}h`;
  return `Hace ${Math.floor(h / 24)}d`;
};

const getInitials = (n: string) => n.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);

const EncabezadoAdmin: React.FC<EncabezadoAdminProps> = ({ pageTitles, fallbackTitle, roleLabel, accent }) => {
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [notificaciones, setNotificaciones] = useState<Notificacion[]>([]);
  const [noLeidas, setNoLeidas] = useState(0);
  const profileRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();

  const authHeaders = useCallback(() => ({
    'Authorization': `Bearer ${localStorage.getItem('pierreposteria_token')}`,
    'Content-Type': 'application/json',
  }), []);

  useEffect(() => {
    const cargarNotificaciones = async () => {
      try {
        const res = await fetch(`${API_URL}/api/notificaciones`, { headers: authHeaders() });
        const data = await res.json();
        if (data.success) {
          setNotificaciones(data.notificaciones.slice(0, 6));
          setNoLeidas(data.no_leidas);
        }
      } catch {
        // No bloquear la UI por error de notificaciones
      }
    };
    cargarNotificaciones();
    const intervalo = setInterval(cargarNotificaciones, 30000);
    return () => clearInterval(intervalo);
  }, [location.pathname, authHeaders]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) setIsProfileOpen(false);
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setIsNotifOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const marcarLeida = async (id: number) => {
    try {
      await fetch(`${API_URL}/api/notificaciones/${id}/leer`, { method: 'PUT', headers: authHeaders() });
      setNotificaciones(prev => prev.map(n => n.id === id ? { ...n, leida: true } : n));
      setNoLeidas(prev => Math.max(prev - 1, 0));
    } catch { /* silencio */ }
  };

  const marcarTodas = async () => {
    try {
      await fetch(`${API_URL}/api/notificaciones/leer-todas`, { method: 'PUT', headers: authHeaders() });
      setNotificaciones(prev => prev.map(n => ({ ...n, leida: true })));
      setNoLeidas(0);
    } catch { /* silencio */ }
  };

  const handleLogout = async () => { await logout(); navigate('/'); };
  const userName = user?.nombre || roleLabel;
  const pageTitle = pageTitles[location.pathname] || fallbackTitle;

  return (
    <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-6 flex-shrink-0">
      <div><h1 className="text-lg font-bold text-gray-800">{pageTitle}</h1></div>

      <div className="flex items-center gap-2">
        <div className="relative" ref={notifRef}>
          <button onClick={() => { setIsNotifOpen(!isNotifOpen); setIsProfileOpen(false); }}
            className={`relative p-2 text-gray-500 ${accent.hoverText} ${accent.hoverBg} rounded-xl transition-all`}>
            <Bell size={20} />
            {noLeidas > 0 && <span className="absolute top-1 right-1 w-4 h-4 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">{noLeidas}</span>}
          </button>
          <AnimatePresence>
          {isNotifOpen && (
            <motion.div
              initial={{ opacity: 0, y: 10, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.96 }}
              transition={{ duration: 0.18, ease: 'easeOut' }}
              style={{ transformOrigin: 'top right' }}
              className="absolute right-0 top-full mt-3 w-80 z-50">
              {/* Flecha apuntando a la campana */}
              <span className="absolute -top-1.5 right-5 w-3 h-3 bg-white rotate-45 border-l border-t border-gray-100" />
              <div className="bg-white rounded-2xl shadow-2xl border border-gray-100 overflow-hidden">
              <div className={`px-4 py-3 ${accent.headerGrad} flex items-center justify-between`}>
                <div><h3 className="font-bold text-gray-800 text-sm">Notificaciones</h3><p className="text-[11px] text-gray-500">{noLeidas > 0 ? `${noLeidas} sin leer` : 'Todas leídas'}</p></div>
                {noLeidas > 0 && (
                  <button onClick={marcarTodas} className={`text-[11px] font-medium flex items-center gap-1 ${accent.roleText}`}>
                    <CheckCheck size={12} />Marcar todas
                  </button>
                )}
              </div>
              <div className="max-h-72 overflow-y-auto">
                {notificaciones.length === 0 && (
                  <p className="px-4 py-6 text-center text-xs text-gray-400">Sin notificaciones</p>
                )}
                {notificaciones.map(n => (
                  <button key={n.id} onClick={() => { if (!n.leida) marcarLeida(n.id); setIsNotifOpen(false); }}
                    className={`w-full px-4 py-3 flex items-start gap-3 hover:bg-gray-50 transition-colors text-left border-b border-gray-50 ${!n.leida ? 'bg-gray-50/80' : ''}`}>
                    <div className={`w-8 h-8 ${getColor(n.tipo)} rounded-lg flex items-center justify-center flex-shrink-0`}>{getIcono(n.tipo)}</div>
                    <div className="flex-1 min-w-0">
                      <p className={`text-xs ${!n.leida ? 'font-semibold text-gray-800' : 'font-medium text-gray-600'}`}>{n.titulo}</p>
                      <p className="text-[11px] text-gray-500 truncate">{n.mensaje}</p>
                      <p className="text-[10px] text-gray-400 mt-0.5 flex items-center gap-1"><Clock size={10} />{formatFecha(n.created_at)}</p>
                    </div>
                    {!n.leida && <span className={`w-2 h-2 ${accent.dot} rounded-full flex-shrink-0 mt-1.5`} />}
                  </button>
                ))}
              </div>
              </div>
            </motion.div>
          )}
          </AnimatePresence>
        </div>

        <div className="w-px h-8 bg-gray-200 mx-1" />

        <div className="relative" ref={profileRef}>
          <button onClick={() => { setIsProfileOpen(!isProfileOpen); setIsNotifOpen(false); }}
            className="flex items-center gap-2 px-2 py-1.5 rounded-xl hover:bg-gray-50 transition-all">
            <div className={`w-8 h-8 ${accent.avatarGrad} rounded-lg flex items-center justify-center text-white text-xs font-bold`}>{getInitials(userName)}</div>
            <div className="hidden lg:block text-left">
              <p className="text-sm font-semibold text-gray-800 leading-tight">{userName.split(' ')[0]}</p>
              <p className={`text-[10px] font-medium ${accent.roleText}`}>{roleLabel}</p>
            </div>
            <ChevronDown size={14} className={`hidden lg:block text-gray-400 transition-transform ${isProfileOpen ? 'rotate-180' : ''}`} />
          </button>
          <AnimatePresence>
          {isProfileOpen && (
            <motion.div
              initial={{ opacity: 0, y: 10, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.96 }}
              transition={{ duration: 0.18, ease: 'easeOut' }}
              style={{ transformOrigin: 'top right' }}
              className="absolute right-0 top-full mt-3 w-56 z-50">
              {/* Flecha apuntando al avatar */}
              <span className="absolute -top-1.5 right-6 w-3 h-3 bg-white rotate-45 border-l border-t border-gray-100" />
              <div className="bg-white rounded-2xl shadow-2xl border border-gray-100 py-1 overflow-hidden">
              <div className={`px-4 py-3 ${accent.headerGrad}`}>
                <p className="font-bold text-gray-800 text-sm">{userName}</p>
                <p className="text-[11px] text-gray-500">{user?.email}</p>
              </div>
              <div className="border-t border-gray-100 py-1">
                <button onClick={handleLogout} className="flex items-center gap-3 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 transition-colors w-full"><LogOut size={16} />Cerrar Sesión</button>
              </div>
              </div>
            </motion.div>
          )}
          </AnimatePresence>
        </div>
      </div>
    </header>
  );
};

export default EncabezadoAdmin;
