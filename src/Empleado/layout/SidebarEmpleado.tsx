import React from 'react';
import {
  LayoutDashboard, Package, Tags, Megaphone, Newspaper, ClipboardList, ClipboardPen, CreditCard,
  RotateCcw, MessageSquareWarning, StarHalf, BarChart3, Bell, BadgeCheck
} from 'lucide-react';
import SidebarAdmin, { type AdminNavItem } from '../../components/admin/SidebarAdmin';

const navItems: AdminNavItem[] = [
  { name: 'Dashboard', path: '/empleado/dashboard', icon: LayoutDashboard },
  { name: 'Categorías', path: '/empleado/categorias', icon: Tags },
  { name: 'Productos', path: '/empleado/productos', icon: Package },
  { name: 'Promociones', path: '/empleado/promociones', icon: Megaphone },
  { name: 'Publicaciones', path: '/empleado/publicaciones', icon: Newspaper },
  { name: 'Pedidos', path: '/empleado/pedidos', icon: ClipboardList },
  { name: 'Comandas', path: '/empleado/comandas', icon: ClipboardPen },
  { name: 'Pagos', path: '/empleado/pagos', icon: CreditCard },
  { name: 'Reembolsos', path: '/empleado/reembolsos', icon: RotateCcw },
  { name: 'Quejas', path: '/empleado/quejas', icon: MessageSquareWarning },
  { name: 'Reseñas', path: '/empleado/resenas', icon: StarHalf },
  { name: 'Reportes', path: '/empleado/reportes', icon: BarChart3 },
  { name: 'Notificaciones', path: '/empleado/notificaciones', icon: Bell },
];

const SidebarEmpleado: React.FC = () => (
  <SidebarAdmin
    subtitle="Panel Empleado"
    tagline="Operación de mostrador y pedidos"
    taglineIcon={BadgeCheck}
    accent={{
      gradient: 'bg-gradient-to-b from-pier-verde-oscuro via-[#4a5a2a] to-pier-verde-oscuro',
      activeBar: 'bg-pier-dorado',
      activeIcon: 'text-pier-dorado',
    }}
    items={navItems}
  />
);

export default SidebarEmpleado;
