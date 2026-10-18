import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronDown, ChevronLeft, ChevronRight, X, type LucideIcon } from 'lucide-react';
import Logo from '../../cliente/assets/PierLogo.webp';
import { alternarMenuAngosto, cerrarMenuLateral, useMenuLateral } from './menuLateral';
import { useCapaModal } from './useCapaModal';

export interface AdminNavItem {
  name: string;
  path: string;
  icon: LucideIcon;
  badge?: number;
}

export interface AdminNavGrupo {
  /** Rótulo del grupo ("Ventas"); sin rótulo sus entradas van sueltas (p. ej. "Resumen") */
  titulo?: string;
  /** Se puede plegar: arranca plegado salvo que contenga la página actual */
  plegable?: boolean;
  items: AdminNavItem[];
}

/**
 * @deprecated El menú ya no usa degradados ni colores por prop: toma su
 * fondo sólido y su acento del panel (index.css, data-panel). Se acepta para
 * no romper los menús que aún lo pasan.
 */
export interface AdminAccent {
  gradient: string;
  activeBar: string;
  activeIcon: string;
}

interface SidebarAdminProps {
  /** Nombre del panel bajo "Pier" (p. ej. "Dirección general") */
  subtitle: string;
  /** Menú agrupado; si se pasa, `items` se ignora */
  grupos?: AdminNavGrupo[];
  /** Menú sin grupos: se pinta como un solo grupo sin rótulo */
  items?: AdminNavItem[];
  /** @deprecated Ya no se pinta (el menú va sin tagline) */
  tagline?: string;
  /** @deprecated Ya no se pinta */
  taglineIcon?: LucideIcon;
  /** @deprecated Ya no se pinta */
  accent?: AdminAccent;
}

/** Desde este ancho el menú queda fijo a la izquierda; abajo es un cajón */
const CONSULTA_ESCRITORIO = '(min-width: 1024px)';

/**
 * Entrada que corresponde a la ruta actual: la exacta o la que es prefijo
 * por segmentos (/x/comandas/5003 marca "Comandas"). Si varias aplican,
 * gana la más larga para no resaltar dos a la vez.
 */
const rutaDeEntradaActiva = (pathname: string, items: AdminNavItem[]): string | null => {
  let activa: string | null = null;
  for (const { path } of items) {
    const coincide = pathname === path || pathname.startsWith(`${path}/`);
    if (coincide && (activa === null || path.length > activa.length)) activa = path;
  }
  return activa;
};

// Menú lateral de los paneles (contrato §2): fondo sólido del panel,
// indicador activo fino en miel y grupos opcionales (plegables). En
// escritorio se puede contraer a íconos (72 px); en teléfono y tableta es un
// cajón que abre el botón del encabezado (EncabezadoAdmin) y se cierra con
// Escape, al tocar fuera o al navegar.
const SidebarAdmin: React.FC<SidebarAdminProps> = ({ subtitle, grupos, items }) => {
  const { pathname } = useLocation();
  const { abierto, angosto } = useMenuLateral();
  const refMenu = useRef<HTMLElement>(null);
  // Plegables abiertos o cerrados a mano; sin elección, abierto si contiene la página actual
  const [elegidos, setElegidos] = useState<Record<string, boolean>>({});

  const listaGrupos: AdminNavGrupo[] = grupos ?? [{ items: items ?? [] }];
  const rutaActiva = rutaDeEntradaActiva(pathname, listaGrupos.flatMap((grupo) => grupo.items));

  // El cajón se cierra al navegar y al pasar a escritorio
  useEffect(() => {
    cerrarMenuLateral();
  }, [pathname]);

  useEffect(() => {
    const consulta = window.matchMedia(CONSULTA_ESCRITORIO);
    const alCambiar = () => {
      if (consulta.matches) cerrarMenuLateral();
    };
    consulta.addEventListener('change', alCambiar);
    return () => consulta.removeEventListener('change', alCambiar);
  }, []);

  // Cajón abierto: foco adentro y Escape lo cierra
  useCapaModal(refMenu, abierto, { alEscape: cerrarMenuLateral });

  // Textos que se ocultan cuando el menú de escritorio va contraído
  const soloIconos = angosto ? 'lg:hidden' : '';

  return (
    <>
      {abierto && (
        <div className="fixed inset-0 z-40 bg-stone-900/40 lg:hidden" aria-hidden="true" onClick={cerrarMenuLateral} />
      )}
      {/* Al abrir, visible al instante (para poder enfocarlo); al cerrar, se
          oculta al terminar de deslizarse */}
      <aside
        id="menu-lateral-admin"
        ref={refMenu}
        aria-label="Menú principal"
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-[rgb(var(--fondo-menu-panel))] text-white duration-200 lg:visible lg:z-40 lg:translate-x-0 ${
          abierto
            ? 'visible translate-x-0 transition-[transform,width]'
            : 'invisible -translate-x-full transition-[transform,visibility,width]'
        } ${angosto ? 'lg:w-[72px]' : 'lg:w-64'}`}
      >
        <div className="flex h-16 flex-shrink-0 items-center gap-3 border-b border-white/10 px-4">
          <img src={Logo} alt="" className="h-9 w-9 flex-shrink-0 rounded-lg object-cover" />
          <div className={`min-w-0 flex-1 ${soloIconos}`}>
            <p className="font-heading text-lg font-semibold leading-tight text-white">Pier</p>
            <p className="truncate text-xs text-white/60">{subtitle}</p>
          </div>
          <button
            type="button"
            onClick={cerrarMenuLateral}
            aria-label="Cerrar menú"
            className="-mr-1 inline-flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg text-white/70 transition-colors hover:bg-white/5 hover:text-white lg:hidden"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <nav aria-label="Secciones" className="flex-1 overflow-y-auto px-3 py-3">
          {listaGrupos.map((grupo, indice) => {
            const clave = grupo.titulo ?? `grupo-${indice}`;
            const idLista = `menu-lateral-grupo-${indice}`;
            const contieneActiva = grupo.items.some((item) => item.path === rutaActiva);
            const desplegado = !grupo.plegable || (elegidos[clave] ?? contieneActiva);

            return (
              <div key={clave} className={indice > 0 ? 'mt-4' : ''}>
                {grupo.titulo && grupo.plegable && (
                  <button
                    type="button"
                    onClick={() => setElegidos((previos) => ({ ...previos, [clave]: !desplegado }))}
                    aria-expanded={desplegado}
                    aria-controls={idLista}
                    title={angosto ? grupo.titulo : undefined}
                    className={`mb-1 flex h-8 w-full items-center gap-2 rounded-lg px-3 text-xs font-medium text-white/60 transition-colors hover:bg-white/5 hover:text-white ${
                      angosto ? 'lg:justify-center lg:px-0' : ''
                    }`}
                  >
                    <span className={`flex-1 text-left ${soloIconos}`}>{grupo.titulo}</span>
                    {!desplegado && contieneActiva && (
                      <span className="h-1.5 w-1.5 flex-shrink-0 rounded-full bg-miel-400" aria-hidden="true" />
                    )}
                    <ChevronDown
                      size={14}
                      aria-hidden="true"
                      className={`flex-shrink-0 transition-transform ${desplegado ? '' : '-rotate-90'}`}
                    />
                  </button>
                )}
                {grupo.titulo && !grupo.plegable && (
                  <>
                    <p className={`mb-1 px-3 text-xs font-medium text-white/60 ${soloIconos}`}>{grupo.titulo}</p>
                    {angosto && <div className="mx-2 mb-2 hidden border-t border-white/10 lg:block" aria-hidden="true" />}
                  </>
                )}
                <ul id={idLista} hidden={!desplegado} className="space-y-0.5">
                  {grupo.items.map((item) => {
                    const Icono = item.icon;
                    const activa = item.path === rutaActiva;
                    return (
                      <li key={item.path}>
                        <Link
                          to={item.path}
                          title={angosto ? item.name : undefined}
                          aria-current={activa ? (pathname === item.path ? 'page' : 'true') : undefined}
                          className={`relative flex h-9 items-center gap-3 rounded-lg px-3 text-sm transition-colors ${
                            angosto ? 'lg:justify-center lg:px-0' : ''
                          } ${activa ? 'bg-white/10 font-medium text-white' : 'text-white/75 hover:bg-white/5 hover:text-white'}`}
                        >
                          {activa && (
                            <span className="absolute inset-y-2 left-0 w-0.5 rounded-full bg-miel-400" aria-hidden="true" />
                          )}
                          <Icono size={18} className="flex-shrink-0" aria-hidden="true" />
                          <span className={`min-w-0 truncate ${soloIconos}`}>{item.name}</span>
                          {item.badge !== undefined && item.badge > 0 && (
                            <span
                              className={`ml-auto inline-flex h-5 min-w-[20px] items-center justify-center rounded-md bg-red-600 px-1 text-xs font-semibold tabular-nums text-white ${
                                angosto ? 'lg:absolute lg:right-1 lg:top-0 lg:ml-0' : ''
                              }`}
                            >
                              {item.badge}
                            </span>
                          )}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={alternarMenuAngosto}
          aria-label={angosto ? 'Expandir menú' : 'Contraer menú'}
          title={angosto ? 'Expandir menú' : 'Contraer menú'}
          className="hidden h-11 flex-shrink-0 items-center justify-center border-t border-white/10 text-white/60 transition-colors hover:bg-white/5 hover:text-white lg:flex"
        >
          {angosto ? <ChevronRight size={18} aria-hidden="true" /> : <ChevronLeft size={18} aria-hidden="true" />}
        </button>
      </aside>
    </>
  );
};

export default SidebarAdmin;
