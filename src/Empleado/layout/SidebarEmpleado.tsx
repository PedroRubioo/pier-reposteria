import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  Tags,
  Megaphone,
  ClipboardList,
  CreditCard,
  RotateCcw,
  MessageSquareWarning,
  StarHalf,
  BarChart3,
  Bell,
  ChevronLeft,
  ChevronRight,
  Store
} from 'lucide-react';
import Logo from '../../cliente/assets/PierLogo.jpg';

interface NavItem {
  name: string;
  path: string;
  icon: React.ElementType;
  badge?: number;
}

const SidebarEmpleado: React.FC = () => {
  const [collapsed, setCollapsed] = useState(false);
  const location = useLocation();

  const navItems: NavItem[] = [
    { name: 'Dashboard', path: '/empleado/dashboard', icon: LayoutDashboard },
    { name: 'Categorías', path: '/empleado/categorias', icon: Tags },
    { name: 'Productos', path: '/empleado/productos', icon: Package },
    { name: 'Promociones', path: '/empleado/promociones', icon: Megaphone },
    { name: 'Pedidos', path: '/empleado/pedidos', icon: ClipboardList, badge: 5 },
    { name: 'Pagos', path: '/empleado/pagos', icon: CreditCard },
    { name: 'Reembolsos', path: '/empleado/reembolsos', icon: RotateCcw, badge: 2 },
    { name: 'Quejas', path: '/empleado/quejas', icon: MessageSquareWarning },
    { name: 'Reseñas', path: '/empleado/resenas', icon: StarHalf },
    { name: 'Reportes', path: '/empleado/reportes', icon: BarChart3 },
    { name: 'Notificaciones', path: '/empleado/notificaciones', icon: Bell, badge: 3 },
  ];

  const isActive = (path: string) => location.pathname === path;

  return (
    <aside
      className={`fixed top-0 left-0 h-screen bg-gradient-to-b from-pier-verde-oscuro via-[#4a5a2a] to-pier-verde-oscuro text-white z-40 transition-all duration-300 flex flex-col ${
        collapsed ? 'w-[72px]' : 'w-64'
      }`}
    >
      {/* Logo y marca */}
      <div className="flex items-center gap-3 px-4 py-5 border-b border-white/10">
        <div className="w-10 h-10 rounded-xl overflow-hidden flex-shrink-0 ring-2 ring-pier-dorado/40">
          <img src={Logo} alt="Pier" className="w-full h-full object-cover" />
        </div>
        {!collapsed && (
          <div className="overflow-hidden">
            <h1 className="text-lg font-heading font-bold text-white leading-tight">Pier</h1>
            <p className="text-[11px] text-pier-dorado/80 font-medium">Panel Empleado</p>
          </div>
        )}
      </div>

      {/* Navegación */}
      <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-1 scrollbar-thin scrollbar-thumb-white/10">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.path);

          return (
            <Link
              key={item.path}
              to={item.path}
              title={collapsed ? item.name : undefined}
              className={`group flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 relative ${
                active
                  ? 'bg-white/15 text-white shadow-lg shadow-black/10'
                  : 'text-white/60 hover:text-white hover:bg-white/8'
              }`}
            >
              {/* Indicador activo */}
              {active && (
                <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-pier-dorado rounded-r-full" />
              )}

              <div className={`flex-shrink-0 ${active ? 'text-pier-dorado' : 'text-white/60 group-hover:text-white'}`}>
                <Icon size={20} />
              </div>

              {!collapsed && (
                <span className={`text-sm font-medium truncate ${active ? 'text-white' : ''}`}>
                  {item.name}
                </span>
              )}

              {/* Badge */}
              {item.badge && item.badge > 0 && (
                <span className={`${
                  collapsed ? 'absolute -top-1 -right-1' : 'ml-auto'
                } bg-red-500 text-white text-[10px] font-bold min-w-[18px] h-[18px] rounded-full flex items-center justify-center px-1`}>
                  {item.badge}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Sucursal info */}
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

      {/* Botón colapsar */}
      <button
        onClick={() => setCollapsed(!collapsed)}
        className="flex items-center justify-center py-3 border-t border-white/10 text-white/40 hover:text-white hover:bg-white/5 transition-all"
      >
        {collapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
      </button>
    </aside>
  );
};

export default SidebarEmpleado;