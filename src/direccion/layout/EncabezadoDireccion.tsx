import React from 'react';
import EncabezadoAdmin from '../../components/admin/EncabezadoAdmin';
import { migasDireccion, titulosDireccion } from './menuDireccion';

// Migas "Grupo / Página" de todas las rutas de dirección (el detalle y la
// edición de una comanda, /direccion/comandas/:id…, toman las de la agenda)
const EncabezadoDireccion: React.FC = () => (
  <EncabezadoAdmin
    pageTitles={titulosDireccion}
    migas={migasDireccion}
    rutaCuenta="/direccion/cuenta"
    fallbackTitle="Dirección general"
    roleLabel="Dirección general"
    accent={{
      roleText: 'text-morado-700',
      hoverText: 'hover:text-stone-900',
      hoverBg: 'hover:bg-stone-100',
      headerGrad: 'bg-stone-50 border-b border-stone-200',
      avatarGrad: 'bg-morado-800',
      dot: 'bg-morado-700',
    }}
  />
);

export default EncabezadoDireccion;
