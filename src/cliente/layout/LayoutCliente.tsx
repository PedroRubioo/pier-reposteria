import React from 'react';
import { Outlet } from 'react-router-dom';
import EncabezadoCliente from './EncabezadoCliente';
import PieDePaginaCliente from './PieDePaginaCliente';

const LayoutCliente: React.FC = () => {
  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-pier-arena/20 to-white">
      <EncabezadoCliente />
      <main className="flex-1">
        <Outlet />
      </main>
      <PieDePaginaCliente />
    </div>
  );
};

export default LayoutCliente;