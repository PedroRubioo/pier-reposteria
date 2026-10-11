import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { LogOut, ChevronDown } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useAuth } from '../../context/AuthContext';
import CampanaNotificaciones from './CampanaNotificaciones';
import type { AcentoCampana } from './CampanaNotificaciones';

export interface HeaderAccent extends AcentoCampana {
  avatarGrad: string;
}

interface EncabezadoAdminProps {
  pageTitles: Record<string, string>;
  fallbackTitle: string;
  roleLabel: string;
  accent: HeaderAccent;
}

/**
 * Título de la ruta: el exacto o, si no lo hay, el de la clave más larga
 * que sea prefijo por segmentos (/x/comandas/5003 toma el de /x/comandas).
 */
const tituloDeRuta = (titulos: Record<string, string>, ruta: string): string | undefined => {
  if (Object.prototype.hasOwnProperty.call(titulos, ruta)) return titulos[ruta];
  let mejor: string | null = null;
  for (const clave of Object.keys(titulos)) {
    if (ruta.startsWith(`${clave}/`) && (mejor === null || clave.length > mejor.length)) mejor = clave;
  }
  return mejor === null ? undefined : titulos[mejor];
};

const getInitials = (n: string) => n.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);

const EncabezadoAdmin: React.FC<EncabezadoAdminProps> = ({ pageTitles, fallbackTitle, roleLabel, accent }) => {
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) setIsProfileOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleLogout = async () => { await logout(); navigate('/'); };
  const userName = user?.nombre || roleLabel;
  const pageTitle = tituloDeRuta(pageTitles, location.pathname) ?? fallbackTitle;

  return (
    <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-6 flex-shrink-0">
      <div><h1 className="text-lg font-bold text-gray-800">{pageTitle}</h1></div>

      <div className="flex items-center gap-2">
        {/* La campana se cierra sola al tocar fuera (p. ej. el avatar) */}
        <CampanaNotificaciones acento={accent} />

        <div className="w-px h-8 bg-gray-200 mx-1" />

        <div className="relative" ref={profileRef}>
          <button onClick={() => setIsProfileOpen(!isProfileOpen)}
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
