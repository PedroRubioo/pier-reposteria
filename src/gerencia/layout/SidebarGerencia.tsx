import React from 'react';
import {
  LayoutDashboard, Users, Eye, BarChart3, TrendingUp, Shield,
  ClipboardList, ClipboardPen, Package, Megaphone, Newspaper, RotateCcw, MessageSquareWarning, Star, UsersRound
} from 'lucide-react';
import SidebarAdmin, { type AdminNavItem } from '../../components/admin/SidebarAdmin';

// La gerencia hereda los módulos operativos del empleado (el backend ya
// permite el rol gerencia en todos esos endpoints) además de sus propios
// módulos de análisis y supervisión
const navItems: AdminNavItem[] = [
  { name: 'Dashboard', path: '/gerencia/dashboard', icon: LayoutDashboard },
  { name: 'Pedidos', path: '/gerencia/pedidos', icon: ClipboardList },
  { name: 'Comandas', path: '/gerencia/comandas', icon: ClipboardPen },
  { name: 'Productos', path: '/gerencia/productos', icon: Package },
  { name: 'Promociones', path: '/gerencia/promociones', icon: Megaphone },
  { name: 'Publicaciones', path: '/gerencia/publicaciones', icon: Newspaper },
  { name: 'Reembolsos', path: '/gerencia/reembolsos', icon: RotateCcw },
  { name: 'Quejas', path: '/gerencia/quejas', icon: MessageSquareWarning },
  { name: 'Reseñas', path: '/gerencia/resenas', icon: Star },
  { name: 'Supervisión', path: '/gerencia/supervision', icon: Eye },
  { name: 'Actividad del equipo', path: '/gerencia/actividad', icon: UsersRound },
  { name: 'Usuarios', path: '/gerencia/usuarios', icon: Users },
  { name: 'Reportes', path: '/gerencia/reportes', icon: BarChart3 },
  { name: 'Predicción', path: '/gerencia/prediccion', icon: TrendingUp },
];

const SidebarGerencia: React.FC = () => (
  <SidebarAdmin
    subtitle="Panel Gerencia"
    tagline="Operación diaria de la sucursal"
    taglineIcon={Shield}
    accent={{
      gradient: 'bg-gradient-to-b from-[#1a2744] via-[#1e3050] to-[#1a2744]',
      activeBar: 'bg-blue-400',
      activeIcon: 'text-blue-400',
    }}
    items={navItems}
  />
);

export default SidebarGerencia;
