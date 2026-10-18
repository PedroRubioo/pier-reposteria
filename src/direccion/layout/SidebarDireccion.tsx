import React from 'react';
import SidebarAdmin from '../../components/admin/SidebarAdmin';
import { gruposMenuDireccion } from './menuDireccion';

// Menú agrupado de dirección (contrato §2); los grupos viven en menuDireccion.ts
const SidebarDireccion: React.FC = () => (
  <SidebarAdmin subtitle="Dirección general" grupos={gruposMenuDireccion} />
);

export default SidebarDireccion;
