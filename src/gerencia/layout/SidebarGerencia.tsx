import React from 'react';
import SidebarAdmin from '../../components/admin/SidebarAdmin';
import { conContadores, contadoresMenu, useResumenTurno } from '../../Empleado/turno/turno';
import { gruposMenuGerencia } from './menuGerencia';

// Menú agrupado de gerencia (contrato §2.3); los grupos viven en
// menuGerencia.ts. Pedidos y Atención a clientes llevan el contador del
// turno (el mismo almacén que usa Hoy, cada 30 s); con 0 no se pinta.
const SidebarGerencia: React.FC = () => {
  const { resumen } = useResumenTurno();
  return (
    <SidebarAdmin subtitle="Gerencia" grupos={conContadores(gruposMenuGerencia, contadoresMenu(resumen, '/gerencia'))} />
  );
};

export default SidebarGerencia;
