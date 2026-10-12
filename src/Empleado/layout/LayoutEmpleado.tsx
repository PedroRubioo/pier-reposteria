import React, { useState, useEffect } from 'react';
import SidebarEmpleado from './SidebarEmpleado';
import EncabezadoEmpleado from './EncabezadoEmpleado';
import TransicionPagina from '../../components/TransicionPagina';

const LayoutEmpleado: React.FC = () => {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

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
      {/* En teléfono el menú desplegado se encima: el contenido no se encoge */}
      <div
        className={`transition-all duration-300 ${
          sidebarCollapsed ? 'ml-[72px]' : 'ml-[72px] md:ml-64'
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