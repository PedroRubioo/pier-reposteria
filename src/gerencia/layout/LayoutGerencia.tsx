import React, { useState, useEffect } from 'react';
import SidebarGerencia from './SidebarGerencia';
import EncabezadoGerencia from './EncabezadoGerencia';
import TransicionPagina from '../../components/TransicionPagina';

const LayoutGerencia: React.FC = () => {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  useEffect(() => {
    const sidebar = document.querySelector('aside');
    if (!sidebar) return;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) setSidebarCollapsed(entry.contentRect.width < 100);
    });
    observer.observe(sidebar);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="min-h-screen bg-gray-50">
      <SidebarGerencia />
      {/* En teléfono el menú desplegado se encima: el contenido no se encoge */}
      <div className={`transition-all duration-300 ${sidebarCollapsed ? 'ml-[72px]' : 'ml-[72px] md:ml-64'}`}>
        <EncabezadoGerencia />
        <main className="p-6 min-h-[calc(100vh-4rem)]">
          <TransicionPagina />
        </main>
      </div>
    </div>
  );
};

export default LayoutGerencia;