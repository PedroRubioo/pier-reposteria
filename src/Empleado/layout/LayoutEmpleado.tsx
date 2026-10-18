import React, { useState, useEffect, useLayoutEffect } from 'react';
import SidebarEmpleado from './SidebarEmpleado';
import EncabezadoEmpleado from './EncabezadoEmpleado';
import TransicionPagina from '../../components/TransicionPagina';

const LayoutEmpleado: React.FC = () => {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  // Acento oliva del panel para las piezas compartidas (index.css)
  useLayoutEffect(() => {
    const raiz = document.documentElement;
    raiz.dataset.panel = 'empleado';
    return () => {
      delete raiz.dataset.panel;
    };
  }, []);

  // Escuchar cambios del sidebar para ajustar el margen
  useEffect(() => {
    const sidebar = document.querySelector('aside');
    if (!sidebar) return;

    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setSidebarCollapsed(entry.contentRect.width < 100);
      }
    });

    observer.observe(sidebar);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Sidebar fijo */}
      <SidebarEmpleado />

      {/* Contenido principal con offset del sidebar */}
      {/* En teléfono y tableta el menú es un cajón: el contenido usa todo el ancho */}
      <div
        className={`transition-all duration-300 ${
          sidebarCollapsed ? 'lg:ml-[72px]' : 'lg:ml-64'
        }`}
      >
        {/* Header fijo */}
        <EncabezadoEmpleado />

        {/* Área de contenido */}
        <main className="p-6 min-h-[calc(100vh-4rem)]">
          <TransicionPagina />
        </main>
      </div>
    </div>
  );
};

export default LayoutEmpleado;