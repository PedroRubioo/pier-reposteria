import React from 'react';
import { Bike, User } from 'lucide-react';
import SidebarAdmin, { type AdminNavItem } from '../../components/admin/SidebarAdmin';

const navItems: AdminNavItem[] = [
  { name: 'Mis Entregas', path: '/repartidor/entregas', icon: Bike },
  { name: 'Perfil', path: '/repartidor/perfil', icon: User },
];

const SidebarRepartidor: React.FC = () => (
  <SidebarAdmin
    subtitle="Panel Repartidor"
    tagline="Entregas a domicilio"
    taglineIcon={Bike}
    accent={{
      gradient: 'bg-gradient-to-b from-[#1a2744] via-[#1e3050] to-[#1a2744]',
      activeBar: 'bg-amber-400',
      activeIcon: 'text-amber-400',
    }}
    items={navItems}
  />
);

export default SidebarRepartidor;
