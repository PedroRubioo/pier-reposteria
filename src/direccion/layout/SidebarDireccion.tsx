import React from 'react';
import {
  LayoutDashboard, Users, Settings, Plug, BarChart3,
  Database, Shield, Crown, Truck, Activity, BrainCircuit, UsersRound, LayoutTemplate, Gift,
  CalendarDays, SearchX, ClipboardPen, Newspaper
} from 'lucide-react';
import SidebarAdmin, { type AdminNavItem } from '../../components/admin/SidebarAdmin';

const navItems: AdminNavItem[] = [
  { name: 'Dashboard', path: '/direccion/dashboard', icon: LayoutDashboard },
  { name: 'Comandas', path: '/direccion/comandas', icon: ClipboardPen },
  { name: 'Actividad del Equipo', path: '/direccion/actividad', icon: UsersRound },
  { name: 'Usuarios y Roles', path: '/direccion/usuarios', icon: Users },
  { name: 'Configuración', path: '/direccion/configuracion', icon: Settings },
  { name: 'Publicaciones', path: '/direccion/publicaciones', icon: Newspaper },
  { name: 'Editor del sitio', path: '/direccion/sitio', icon: LayoutTemplate },
  { name: 'Sorteos', path: '/direccion/sorteos', icon: Gift },
  { name: 'Zonas de Envío', path: '/direccion/zonas-envio', icon: Truck },
  { name: 'Integraciones', path: '/direccion/integraciones', icon: Plug },
  { name: 'Reportes y Auditoría', path: '/direccion/reportes', icon: BarChart3 },
  { name: 'Predicción de Demanda', path: '/direccion/demanda', icon: CalendarDays },
  { name: 'Demanda no atendida', path: '/direccion/demanda-no-atendida', icon: SearchX },
  { name: 'Minería de Datos', path: '/direccion/mineria', icon: BrainCircuit },
  { name: 'Respaldos', path: '/direccion/backups', icon: Database },
  { name: 'Seguridad BD', path: '/direccion/seguridad-bd', icon: Shield },
  { name: 'Monitoreo BD', path: '/direccion/monitoreo', icon: Activity },
];

const SidebarDireccion: React.FC = () => (
  <SidebarAdmin
    subtitle="Dirección General"
    tagline="Estrategia y administración del sistema"
    taglineIcon={Crown}
    accent={{
      gradient: 'bg-gradient-to-b from-[#2d1b4e] via-[#3a2260] to-[#2d1b4e]',
      activeBar: 'bg-purple-400',
      activeIcon: 'text-purple-300',
    }}
    items={navItems}
  />
);

export default SidebarDireccion;
