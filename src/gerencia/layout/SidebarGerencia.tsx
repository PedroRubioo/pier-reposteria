import React from 'react';
import {
  LayoutDashboard, Users, Eye, BarChart3, Gift, TrendingUp, Shield
} from 'lucide-react';
import SidebarAdmin, { type AdminNavItem } from '../../components/admin/SidebarAdmin';

const navItems: AdminNavItem[] = [
  { name: 'Dashboard', path: '/gerencia/dashboard', icon: LayoutDashboard },
  { name: 'Usuarios', path: '/gerencia/usuarios', icon: Users },
  { name: 'Supervisión', path: '/gerencia/supervision', icon: Eye },
  { name: 'Reportes', path: '/gerencia/reportes', icon: BarChart3 },
  { name: 'Sorteos', path: '/gerencia/sorteos', icon: Gift },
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
