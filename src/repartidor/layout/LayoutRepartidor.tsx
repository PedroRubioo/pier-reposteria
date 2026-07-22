import React, { useState, useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import SidebarRepartidor from './SidebarRepartidor';
import EncabezadoRepartidor from './EncabezadoRepartidor';
import TransicionPagina from '../../components/TransicionPagina';

const LayoutRepartidor: React.FC = () => {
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
      <SidebarRepartidor />
      <div className={`transition-all duration-300 ${sidebarCollapsed ? 'ml-[72px]' : 'ml-64'}`}>
        <EncabezadoRepartidor />
        <main className="p-6 min-h-[calc(100vh-4rem)]">
          <TransicionPagina>
            <Outlet />
          </TransicionPagina>
        </main>
      </div>
    </div>
  );
};

export default LayoutRepartidor;
