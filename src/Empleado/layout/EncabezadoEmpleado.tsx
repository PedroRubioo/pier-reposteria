import React from 'react';
import EncabezadoAdmin from '../../components/admin/EncabezadoAdmin';
import { migasEmpleado, titulosEmpleado } from './menuEmpleado';

// Migas "Grupo / Página" de todas las rutas del empleado (el detalle y la
// edición de una comanda, /empleado/comandas/:id…, toman las de la agenda) y
// el acento oliva del panel, sin degradados
const EncabezadoEmpleado: React.FC = () => (
  <EncabezadoAdmin
    pageTitles={titulosEmpleado}
    migas={migasEmpleado}
    rutaCuenta="/empleado/cuenta"
    fallbackTitle="Empleado"
    roleLabel="Empleado"
    accent={{
      roleText: 'text-acento',
      hoverText: 'hover:text-stone-900',
      hoverBg: 'hover:bg-stone-100',
      headerGrad: 'bg-stone-50 border-b border-stone-200',
      avatarGrad: 'bg-acento',
      dot: 'bg-acento',
    }}
  />
);

export default EncabezadoEmpleado;
