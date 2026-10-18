import React, { useState, useEffect, useLayoutEffect } from 'react';
import SidebarGerencia from './SidebarGerencia';
import EncabezadoGerencia from './EncabezadoGerencia';
import TransicionPagina from '../../components/TransicionPagina';

const LayoutGerencia: React.FC = () => {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  // Acento azul marino del panel para las piezas compartidas (index.css)
  useLayoutEffect(() => {
    const raiz = document.documentElement;
    raiz.dataset.panel = 'gerencia';
    return () => {
      delete raiz.dataset.panel;
    };
  }, []);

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
      {/* En teléfono y tableta el menú es un cajón: el contenido usa todo el ancho */}
      <div className={`transition-all duration-300 ${sidebarCollapsed ? 'lg:ml-[72px]' : 'lg:ml-64'}`}>
        <EncabezadoGerencia />
        <main className="p-6 min-h-[calc(100vh-4rem)]">
          <TransicionPagina />
        </main>
      </div>
    </div>
  );
};

export default LayoutGerencia;