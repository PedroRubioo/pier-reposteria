import React from 'react';
import EncabezadoAdmin from '../../components/admin/EncabezadoAdmin';

const pageTitles: Record<string, string> = {
  '/empleado/dashboard': 'Dashboard',
  '/empleado/categorias': 'Gestión de Categorías',
  '/empleado/productos': 'Gestión de Productos',
  '/empleado/promociones': 'Promociones y Marketing',
  '/empleado/publicaciones': 'Publicaciones del inicio',
  '/empleado/pedidos': 'Gestión de Pedidos',
  '/empleado/pagos': 'Gestión de Pagos',
  '/empleado/reembolsos': 'Gestión de Reembolsos',
  '/empleado/quejas': 'Quejas y Sugerencias',
  '/empleado/resenas': 'Gestión de Reseñas',
  '/empleado/reportes': 'Reportes Operativos',
  '/empleado/notificaciones': 'Notificaciones',
  // El detalle y la edición (/empleado/comandas/:id…) toman el de la agenda
  '/empleado/comandas': 'Comandas',
  '/empleado/comandas/nueva': 'Nueva comanda',
};

const EncabezadoEmpleado: React.FC = () => (
  <EncabezadoAdmin
    pageTitles={pageTitles}
    fallbackTitle="Panel Empleado"
    roleLabel="Empleado"
    accent={{
      roleText: 'text-pier-verde',
      hoverText: 'hover:text-pier-verde',
      hoverBg: 'hover:bg-green-50',
      headerGrad: 'bg-gradient-to-r from-green-50 to-green-100/50',
      avatarGrad: 'bg-gradient-to-br from-pier-verde-oscuro to-pier-verde',
      dot: 'bg-pier-verde',
    }}
  />
);

export default EncabezadoEmpleado;
