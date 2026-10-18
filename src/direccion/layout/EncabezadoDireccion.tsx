import React from 'react';
import EncabezadoAdmin from '../../components/admin/EncabezadoAdmin';

const pageTitles: Record<string, string> = {
  '/direccion/dashboard': 'Dashboard Ejecutivo',
  '/direccion/usuarios': 'Usuarios y Roles',
  '/direccion/configuracion': 'Configuración',
  '/direccion/zonas-envio': 'Zonas y Tarifas de Envío',
  '/direccion/integraciones': 'Integraciones y APIs',
  '/direccion/reportes': 'Reportes y Auditoría',
  '/direccion/backups': 'Respaldos',
  '/direccion/seguridad-bd': 'Seguridad de Base de Datos',
  '/direccion/monitoreo': 'Monitoreo de Base de Datos',
  '/direccion/publicaciones': 'Publicaciones del inicio',
  '/direccion/sitio': 'Editor del sitio',
  // El detalle y la edición (/direccion/comandas/:id…) toman el de la agenda
  '/direccion/comandas': 'Comandas',
  '/direccion/comandas/nueva': 'Nueva comanda',
  '/direccion/comandas/opciones': 'Opciones de comandas',
};

const EncabezadoDireccion: React.FC = () => (
  <EncabezadoAdmin
    pageTitles={pageTitles}
    fallbackTitle="Dirección General"
    roleLabel="Dirección General"
    accent={{
      roleText: 'text-purple-600',
      hoverText: 'hover:text-purple-600',
      hoverBg: 'hover:bg-purple-50',
      headerGrad: 'bg-gradient-to-r from-purple-50 to-purple-100/50',
      avatarGrad: 'bg-gradient-to-br from-[#2d1b4e] to-[#5a3d7a]',
      dot: 'bg-purple-500',
    }}
  />
);

export default EncabezadoDireccion;
