import React, { useEffect, useLayoutEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import SidebarEmpleado from './SidebarEmpleado';
import EncabezadoEmpleado from './EncabezadoEmpleado';
import { useMenuLateral } from '../../components/admin/menuLateral';

// Armazón del panel de empleado (contrato Diseno_Panel_Personal.md §2.1),
// igual que el de dirección: fondo lienzo, menú lateral fijo en escritorio
// (cajón en teléfono y tableta) y el contenido en un contenedor de 1320 px,
// sin transición entre páginas. Al imprimir (Corte del día) solo sale el
// contenido, pegado al margen al instante (sin animar el margen del menú).
const LayoutEmpleado: React.FC = () => {
  const { pathname } = useLocation();
  const { angosto } = useMenuLateral();

  // Las piezas compartidas (comandas, publicaciones, pedidos…) toman el
  // acento oliva del panel desde index.css
  useLayoutEffect(() => {
    const raiz = document.documentElement;
    raiz.dataset.panel = 'empleado';
    return () => {
      delete raiz.dataset.panel;
    };
  }, []);

  // Cada página arranca arriba
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  // El Editor del sitio usa todo el ancho, como en dirección
  const anchoCompleto = pathname === '/empleado/sitio';

  return (
    <div className="min-h-screen bg-lienzo">
      <div className="print:hidden">
        <SidebarEmpleado />
      </div>
      <div className={`transition-[margin] duration-200 print:!ml-0 print:transition-none ${angosto ? 'lg:ml-[72px]' : 'lg:ml-64'}`}>
        <div className="print:hidden">
          <EncabezadoEmpleado />
        </div>
        <main
          className={`${anchoCompleto ? '' : 'mx-auto max-w-[1320px] '}px-4 py-6 sm:px-6 lg:px-8 print:max-w-none print:p-0`}
        >
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default LayoutEmpleado;
