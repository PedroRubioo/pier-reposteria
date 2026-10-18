import React from 'react';
import EncabezadoAdmin from '../../components/admin/EncabezadoAdmin';
import { migasGerencia, titulosGerencia } from './menuGerencia';

// Migas "Grupo / Página" de todas las rutas de gerencia (el detalle y la
// edición de una comanda, /gerencia/comandas/:id…, toman las de la agenda) y
// el acento azul marino del panel, sin degradados
const EncabezadoGerencia: React.FC = () => (
  <EncabezadoAdmin
    pageTitles={titulosGerencia}
    migas={migasGerencia}
    rutaCuenta="/gerencia/cuenta"
    fallbackTitle="Gerencia"
    roleLabel="Gerencia"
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

export default EncabezadoGerencia;
