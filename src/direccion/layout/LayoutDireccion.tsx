import React, { useEffect, useLayoutEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import SidebarDireccion from './SidebarDireccion';
import EncabezadoDireccion from './EncabezadoDireccion';
import { useMenuLateral } from '../../components/admin/menuLateral';

// Armazón de Dirección General (contrato §1 y §2): fondo lienzo, menú
// lateral fijo en escritorio (cajón en teléfono y tableta) y el contenido en
// un contenedor de 1320 px; el Editor del sitio va a ancho completo. Sin
// transición entre páginas: el panel no usa animaciones decorativas.
const LayoutDireccion: React.FC = () => {
  const { pathname } = useLocation();
  const { angosto } = useMenuLateral();

  // Las piezas compartidas (comandas, publicaciones, pedidos…) toman el
  // acento morado del panel desde index.css
  useLayoutEffect(() => {
    const raiz = document.documentElement;
    raiz.dataset.panel = 'direccion';
    return () => {
      delete raiz.dataset.panel;
    };
  }, []);

  // Cada página arranca arriba
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  const anchoCompleto = pathname === '/direccion/sitio';

  return (
    <div className="min-h-screen bg-lienzo">
      <SidebarDireccion />
      <div className={`transition-[margin] duration-200 ${angosto ? 'lg:ml-[72px]' : 'lg:ml-64'}`}>
        <EncabezadoDireccion />
        <main
          className={
            anchoCompleto
              ? 'px-4 py-6 sm:px-6 lg:px-8'
              : 'mx-auto max-w-[1320px] px-4 py-6 sm:px-6 lg:px-8'
          }
        >
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default LayoutDireccion;