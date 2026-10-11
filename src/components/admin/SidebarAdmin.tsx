import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Store, type LucideIcon } from 'lucide-react';
import Logo from '../../cliente/assets/PierLogo.webp';

export interface AdminNavItem {
  name: string;
  path: string;
  icon: LucideIcon;
  badge?: number;
}

export interface AdminAccent {
  gradient: string;
  activeBar: string;
  activeIcon: string;
}

interface SidebarAdminProps {
  subtitle: string;
  tagline: string;
  taglineIcon: LucideIcon;
  accent: AdminAccent;
  items: AdminNavItem[];
}

/**
 * Entrada que corresponde a la ruta actual: la exacta o la que es prefijo
 * por segmentos (/x/comandas/5003 marca "Comandas"). Si varias aplican,
 * gana la más larga para no resaltar dos a la vez.
 */
const rutaDeEntradaActiva = (pathname: string, items: AdminNavItem[]): string | null => {
  let activa: string | null = null;
  for (const { path } of items) {
    const coincide = pathname === path || pathname.startsWith(`${path}/`);
    if (coincide && (activa === null || path.length > activa.length)) activa = path;
  }
  return activa;
};

const SidebarAdmin: React.FC<SidebarAdminProps> = ({ subtitle, tagline, taglineIcon: TaglineIcon, accent, items }) => {
  const [collapsed, setCollapsed] = useState(false);
  const location = useLocation();

  const rutaActiva = rutaDeEntradaActiva(location.pathname, items);
  const isActive = (path: string) => path === rutaActiva;

  return (
    <aside className={`fixed top-0 left-0 h-screen ${accent.gradient} text-white z-40 transition-all duration-300 flex flex-col ${collapsed ? 'w-[72px]' : 'w-64'}`}>
      <div className="flex items-center gap-3 px-4 py-5 border-b border-white/10">
        <div className="w-10 h-10 rounded-xl overflow-hidden flex-shrink-0 ring-2 ring-pier-dorado/40">
          <img src={Logo} alt="Pier" className="w-full h-full object-cover" />
        </div>
        {!collapsed && (
          <div className="overflow-hidden">
            <h1 className="text-lg font-heading font-bold text-white leading-tight">Pier</h1>
            <p className="text-[11px] text-pier-dorado/80 font-medium">{subtitle}</p>
          </div>
        )}
      </div>

      {!collapsed && (
        <div className="mx-3 mt-4 p-2.5 bg-white/8 rounded-xl border border-white/5 flex items-center gap-2">
          <TaglineIcon size={14} className={`${accent.activeIcon} flex-shrink-0`} />
          <p className="text-[10px] text-white/60">{tagline}</p>
        </div>
      )}

      <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-1">
        {items.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.path);
          return (
            <Link key={item.path} to={item.path} title={collapsed ? item.name : undefined}
              aria-current={active ? (location.pathname === item.path ? 'page' : 'true') : undefined}
              className={`group flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 relative ${active ? 'bg-white/15 text-white shadow-lg shadow-black/10' : 'text-white/60 hover:text-white hover:bg-white/8 hover:translate-x-0.5'} active:scale-[0.98]`}>
              {active && <div className={`absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 ${accent.activeBar} rounded-r-full`} />}
              <div className={`flex-shrink-0 transition-transform duration-200 group-hover:scale-110 ${active ? accent.activeIcon : 'text-white/60 group-hover:text-white'}`}><Icon size={20} /></div>
              {!collapsed && <span className={`text-sm font-medium truncate ${active ? 'text-white' : ''}`}>{item.name}</span>}
              {item.badge !== undefined && item.badge > 0 && (
                <span className={`${collapsed ? 'absolute -top-1 -right-1' : 'ml-auto'} bg-red-500 text-white text-[10px] font-bold min-w-[18px] h-[18px] rounded-full flex items-center justify-center px-1`}>{item.badge}</span>
              )}
            </Link>
          );
        })}
      </nav>

      {!collapsed && (
        <div className="mx-3 mb-3 p-3 bg-white/8 rounded-xl border border-white/5">
          <div className="flex items-center gap-2">
            <Store size={16} className="text-pier-dorado flex-shrink-0" />
            <div className="overflow-hidden">
              <p className="text-xs font-semibold text-white truncate">Sucursal Principal</p>
              <p className="text-[10px] text-white/50">Huejutla de Reyes</p>
            </div>
          </div>
        </div>
      )}

      <button onClick={() => setCollapsed(!collapsed)} className="flex items-center justify-center py-3 border-t border-white/10 text-white/40 hover:text-white hover:bg-white/5 transition-all">
        {collapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
      </button>
    </aside>
  );
};

export default SidebarAdmin;
