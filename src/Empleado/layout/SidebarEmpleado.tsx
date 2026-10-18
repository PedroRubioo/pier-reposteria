import React from 'react';
import SidebarAdmin from '../../components/admin/SidebarAdmin';
import { conContadores, contadoresMenu, useResumenTurno } from '../turno/turno';
import { gruposMenuEmpleado } from './menuEmpleado';

// Menú agrupado del empleado (contrato §2.2); los grupos viven en
// menuEmpleado.ts. Pedidos y Atención a clientes llevan el contador del
// turno (el mismo almacén que usa Hoy, cada 30 s); con 0 no se pinta.
const SidebarEmpleado: React.FC = () => {
  const { resumen } = useResumenTurno();
  return (
    <SidebarAdmin subtitle="Empleado" grupos={conContadores(gruposMenuEmpleado, contadoresMenu(resumen, '/empleado'))} />
  );
};

export default SidebarEmpleado;
