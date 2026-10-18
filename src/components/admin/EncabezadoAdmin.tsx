import React, { useEffect, useId, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ChevronDown, LogOut, Menu, UserRound } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import CampanaNotificaciones from './CampanaNotificaciones';
import type { AcentoCampana } from './CampanaNotificaciones';
import { abrirMenuLateral, useMenuLateral } from './menuLateral';

export interface HeaderAccent extends AcentoCampana {
  /** Fondo del avatar (clase de Tailwind) */
  avatarGrad: string;
}

/** Un nivel de las migas antes de la página actual ("Ventas", o "Comandas" con enlace) */
export interface MigaAdmin {
  texto: string;
  ruta?: string;
}

interface EncabezadoAdminProps {
  pageTitles: Record<string, string>;
  fallbackTitle: string;
  roleLabel: string;
  accent: HeaderAccent;
  /**
   * Migas "Grupo / Página": por ruta, los niveles antes del título (misma
   * búsqueda que pageTitles). Si se pasa, el encabezado muestra las migas en
   * lugar del título grande (el h1 es de la página).
   */
  migas?: Record<string, MigaAdmin[]>;
  /** Ruta de "Mi cuenta" en el menú del avatar; sin ella la opción no aparece */
  rutaCuenta?: string;
}

/**
 * Clave de la ruta en los títulos: la exacta o, si no la hay, la más larga
 * que sea prefijo por segmentos (/x/comandas/5003 toma la de /x/comandas).
 */
const claveDeRuta = (claves: string[], ruta: string): string | null => {
  if (claves.includes(ruta)) return ruta;
  let mejor: string | null = null;
  for (const clave of claves) {
    if (ruta.startsWith(`${clave}/`) && (mejor === null || clave.length > mejor.length)) mejor = clave;
  }
  return mejor;
};

const getInitials = (n: string) => n.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);

// Barra superior de los paneles (contrato §2): en teléfono y tableta, el
// botón que abre el menú lateral; el título (o las migas "Grupo / Página"
// si el panel las pasa); la campana y el menú del avatar con "Mi cuenta" y
// "Cerrar sesión". Sin h1: el único h1 es el de la página. Va posicionada
// (relative) porque en teléfono el panel de la campana se abre de lado a
// lado bajo ella.
const EncabezadoAdmin: React.FC<EncabezadoAdminProps> = ({ pageTitles, fallbackTitle, roleLabel, accent, migas, rutaCuenta }) => {
  const [perfilAbierto, setPerfilAbierto] = useState(false);
  const refPerfil = useRef<HTMLDivElement>(null);
  const refBotonPerfil = useRef<HTMLButtonElement>(null);
  const idMenuPerfil = useId();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { user, logout } = useAuth();
  const { abierto: menuAbierto } = useMenuLateral();

  // El menú del avatar se cierra al tocar fuera o con Escape (el foco vuelve al avatar)
  useEffect(() => {
    if (!perfilAbierto) return;
    const alTocar = (evento: MouseEvent) => {
      if (evento.target instanceof Node && refPerfil.current && !refPerfil.current.contains(evento.target)) {
        setPerfilAbierto(false);
      }
    };
    const alTeclear = (evento: KeyboardEvent) => {
      if (evento.key !== 'Escape') return;
      setPerfilAbierto(false);
      refBotonPerfil.current?.focus();
    };
    document.addEventListener('mousedown', alTocar);
    document.addEventListener('keydown', alTeclear);
    return () => {
      document.removeEventListener('mousedown', alTocar);
      document.removeEventListener('keydown', alTeclear);
    };
  }, [perfilAbierto]);

  const handleLogout = async () => {
    setPerfilAbierto(false);
    await logout();
    navigate('/');
  };
  const userName = user?.nombre || roleLabel;
  const clave = claveDeRuta(Object.keys(pageTitles), pathname);
  const pageTitle = clave === null ? fallbackTitle : pageTitles[clave];
  const niveles = migas && clave !== null ? (migas[clave] ?? []) : [];
  // Subpágina sin título propio (p. ej. el detalle de una comanda): la última miga regresa a la lista
  const rutaRegreso = clave !== null && clave !== pathname ? clave : null;

  return (
    <header className="relative flex h-16 flex-shrink-0 items-center justify-between gap-3 border-b border-stone-200 bg-white px-4 sm:px-6">
      <div className="flex min-w-0 items-center gap-2">
        <button
          type="button"
          onClick={abrirMenuLateral}
          aria-label="Abrir menú"
          aria-expanded={menuAbierto}
          aria-controls="menu-lateral-admin"
          className="-ml-2 inline-flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg text-stone-600 transition-colors hover:bg-stone-100 hover:text-stone-900 lg:hidden"
        >
          <Menu size={20} aria-hidden="true" />
        </button>

        {migas ? (
          <nav aria-label="Ubicación" className="min-w-0">
            <ol className="flex min-w-0 items-center gap-1.5 text-sm">
              {niveles.map((nivel) => (
                <li key={nivel.texto} className="hidden flex-shrink-0 items-center gap-1.5 text-stone-500 sm:flex">
                  {nivel.ruta ? (
                    <Link to={nivel.ruta} className="transition-colors hover:text-stone-900">{nivel.texto}</Link>
                  ) : (
                    <span>{nivel.texto}</span>
                  )}
                  <span aria-hidden="true" className="text-stone-300">/</span>
                </li>
              ))}
              <li className="min-w-0 truncate font-medium text-stone-900">
                {rutaRegreso ? (
                  <Link to={rutaRegreso} className="transition-colors hover:text-stone-600">{pageTitle}</Link>
                ) : (
                  <span aria-current="page">{pageTitle}</span>
                )}
              </li>
            </ol>
          </nav>
        ) : (
          <p className="truncate text-lg font-semibold text-stone-800">{pageTitle}</p>
        )}
      </div>

      <div className="flex flex-shrink-0 items-center gap-1 sm:gap-2">
        {/* La campana se cierra sola al tocar fuera (p. ej. el avatar) */}
        <CampanaNotificaciones acento={accent} />

        <div className="mx-1 h-8 w-px bg-stone-200" aria-hidden="true" />

        <div className="relative" ref={refPerfil}>
          <button
            ref={refBotonPerfil}
            type="button"
            onClick={() => setPerfilAbierto((abierto) => !abierto)}
            aria-expanded={perfilAbierto}
            aria-controls={idMenuPerfil}
            aria-label={`Cuenta de ${userName}`}
            className="flex items-center gap-2 rounded-lg px-1.5 py-1.5 transition-colors hover:bg-stone-100 sm:px-2"
          >
            <span className={`flex h-8 w-8 items-center justify-center rounded-lg text-xs font-semibold text-white ${accent.avatarGrad}`}>
              {getInitials(userName)}
            </span>
            <span className="hidden text-left lg:block">
              <span className="block text-sm font-medium leading-tight text-stone-800">{userName.split(' ')[0]}</span>
              <span className={`block text-xs ${accent.roleText}`}>{roleLabel}</span>
            </span>
            <ChevronDown
              size={14}
              aria-hidden="true"
              className={`hidden text-stone-400 transition-transform lg:block ${perfilAbierto ? 'rotate-180' : ''}`}
            />
          </button>

          {perfilAbierto && (
            <div
              id={idMenuPerfil}
              className="absolute right-0 top-full z-50 mt-2 w-64 overflow-hidden rounded-xl border border-stone-200 bg-white shadow-lg"
            >
              <div className="border-b border-stone-200 px-4 py-3">
                <p className="truncate text-sm font-semibold text-stone-900">{userName}</p>
                {user?.email && <p className="truncate text-xs text-stone-500">{user.email}</p>}
              </div>
              <div className="py-1">
                {rutaCuenta && (
                  <Link
                    to={rutaCuenta}
                    onClick={() => setPerfilAbierto(false)}
                    className="flex items-center gap-3 px-4 py-2.5 text-sm text-stone-700 transition-colors hover:bg-stone-50 hover:text-stone-900"
                  >
                    <UserRound size={16} aria-hidden="true" />
                    Mi cuenta
                  </Link>
                )}
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full items-center gap-3 px-4 py-2.5 text-sm text-red-700 transition-colors hover:bg-red-50"
                >
                  <LogOut size={16} aria-hidden="true" />
                  Cerrar sesión
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default EncabezadoAdmin;
