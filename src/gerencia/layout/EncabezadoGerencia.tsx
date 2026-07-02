import React from 'react';
import EncabezadoAdmin from '../../components/admin/EncabezadoAdmin';

const pageTitles: Record<string, string> = {
  '/gerencia/dashboard': 'Dashboard Gerencial',
  '/gerencia/usuarios': 'Gestión de Usuarios',
  '/gerencia/supervision': 'Supervisión de Operaciones',
  '/gerencia/reportes': 'Reportes Gerenciales',
  '/gerencia/sorteos': 'Sorteos y Rifas',
  '/gerencia/prediccion': 'Análisis y Predicción',
};

const EncabezadoGerencia: React.FC = () => (
  <EncabezadoAdmin
    pageTitles={pageTitles}
    fallbackTitle="Panel Gerencia"
    roleLabel="Gerencia"
    accent={{
      roleText: 'text-blue-600',
      hoverText: 'hover:text-blue-600',
      hoverBg: 'hover:bg-blue-50',
      headerGrad: 'bg-gradient-to-r from-blue-50 to-blue-100/50',
      avatarGrad: 'bg-gradient-to-br from-[#1a2744] to-[#33507e]',
      dot: 'bg-blue-500',
    }}
  />
);

export default EncabezadoGerencia;
