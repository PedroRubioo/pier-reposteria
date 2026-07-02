import React from 'react';
import EncabezadoAdmin from '../../components/admin/EncabezadoAdmin';

const pageTitles: Record<string, string> = {
  '/repartidor/entregas': 'Mis Entregas',
  '/repartidor/perfil': 'Mi Perfil',
};

const EncabezadoRepartidor: React.FC = () => (
  <EncabezadoAdmin
    pageTitles={pageTitles}
    fallbackTitle="Panel Repartidor"
    roleLabel="Repartidor"
    accent={{
      roleText: 'text-amber-600',
      hoverText: 'hover:text-amber-600',
      hoverBg: 'hover:bg-amber-50',
      headerGrad: 'bg-gradient-to-r from-amber-50 to-amber-100/50',
      avatarGrad: 'bg-gradient-to-br from-[#1a2744] to-[#33507e]',
      dot: 'bg-amber-500',
    }}
  />
);

export default EncabezadoRepartidor;
