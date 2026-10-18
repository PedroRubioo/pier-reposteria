import React, { useState, useEffect, useLayoutEffect } from 'react';
import SidebarRepartidor from './SidebarRepartidor';
import EncabezadoRepartidor from './EncabezadoRepartidor';
import TransicionPagina from '../../components/TransicionPagina';

const LayoutRepartidor: React.FC = () => {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  // Menú azul marino como antes (sin esto tomaría el morado de dirección)
  useLayoutEffect(() => {
    const raiz = document.documentElement;
    raiz.dataset.panel = 'repartidor';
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
      <SidebarRepartidor />
      {/* En teléfono y tableta el menú es un cajón: el contenido usa todo el ancho */}
      <div className={`transition-all duration-300 ${sidebarCollapsed ? 'lg:ml-[72px]' : 'lg:ml-64'}`}>
        <EncabezadoRepartidor />
        <main className="p-6 min-h-[calc(100vh-4rem)]">
          <TransicionPagina />
        </main>
      </div>
    </div>
  );
};

export default LayoutRepartidor;
