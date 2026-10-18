import { useEffect, useId, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronDown, Flame, Loader2, LogOut, Palette } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import Logo from '../cliente/assets/PierLogo.webp';
import { useAuth } from '../context/AuthContext';
import CampanaNotificaciones from '../components/admin/CampanaNotificaciones';
import type { AcentoCampana } from '../components/admin/CampanaNotificaciones';
import type { AreaProduccion } from '../comandas/tipos';
import { ESTILO_AREA, ETIQUETA_AREA, areaDeRol } from '../comandas/utilidades';

// Barra superior del panel de producción (tableta o teléfono de cocina).
// Cabe en 360 px: logo, "Comandas" con el área debajo, campana y la cuenta.
// El área se distingue por color (Hornos naranja, Decoración rosa) con los
// mismos tonos fijos del módulo: los pier-* cambian por temporada.

interface AcentoArea {
  icono: LucideIcon;
  /** Franja superior de la barra */
  franja: string;
  avatar: string;
  campana: AcentoCampana;
}

const ACENTO_AREA: Record<AreaProduccion, AcentoArea> = {
  hornos: {
    icono: Flame,
    franja: 'bg-orange-500',
    avatar: 'bg-gradient-to-br from-orange-500 to-orange-700',
    campana: {
      roleText: 'text-orange-700',
      hoverText: 'hover:text-orange-700',
      hoverBg: 'hover:bg-orange-50',
      headerGrad: 'bg-gradient-to-r from-orange-50 to-orange-100/50',
      dot: 'bg-orange-500',
    },
  },
  decoracion: {
    icono: Palette,
    franja: 'bg-pink-500',
    avatar: 'bg-gradient-to-br from-pink-500 to-pink-700',
    campana: {
      roleText: 'text-pink-700',
      hoverText: 'hover:text-pink-700',
      hoverBg: 'hover:bg-pink-50',
      headerGrad: 'bg-gradient-to-r from-pink-50 to-pink-100/50',
      dot: 'bg-pink-500',
    },
  },
};

/** Sin área reconocida (no debería pasar: la ruta solo admite hornos y decoración) */
const ACENTO_NEUTRO: AcentoCampana = {
  roleText: 'text-gray-700',
  hoverText: 'hover:text-gray-800',
  hoverBg: 'hover:bg-gray-100',
  headerGrad: 'bg-gray-50',
  dot: 'bg-gray-500',
};

/** Menú de la cuenta: quién tiene la sesión abierta y cerrar sesión */
const MenuCuenta = ({ area }: { area: AreaProduccion | null }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [abierto, setAbierto] = useState(false);
  const [saliendo, setSaliendo] = useState(false);
  const contenedor = useRef<HTMLDivElement>(null);
  const boton = useRef<HTMLButtonElement>(null);
  const idMenu = useId();

  // Se cierra al tocar fuera o con Escape (salvo mientras cierra la sesión)
  useEffect(() => {
    if (!abierto || saliendo) return;
    const alTocarFuera = (e: PointerEvent) => {
      if (e.target instanceof Node && contenedor.current && !contenedor.current.contains(e.target)) setAbierto(false);
    };
    const alTeclear = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setAbierto(false);
      boton.current?.focus();
    };
    document.addEventListener('pointerdown', alTocarFuera);
    document.addEventListener('keydown', alTeclear);
    return () => {
      document.removeEventListener('pointerdown', alTocarFuera);
      document.removeEventListener('keydown', alTeclear);
    };
  }, [abierto, saliendo]);

  const cerrarSesion = async () => {
    setSaliendo(true);
    // logout() limpia la sesión aunque el servidor no responda
    await logout();
    // En la cocina la tableta es compartida: directo al acceso del siguiente
    navigate('/login', { replace: true });
  };

  const nombre = [user?.nombre, user?.apellido].filter(Boolean).join(' ') || 'Tu cuenta';
  const iniciales = [user?.nombre, user?.apellido]
    .map((parte) => parte?.trim().charAt(0) ?? '')
    .join('')
    .toUpperCase();
  const acento = area ? ACENTO_AREA[area] : null;

  return (
    <div className="relative" ref={contenedor}>
      <button
        ref={boton}
        type="button"
        onClick={() => setAbierto((v) => !v)}
        aria-label={`Tu cuenta: ${nombre}`}
        aria-expanded={abierto}
        aria-controls={abierto ? idMenu : undefined}
        className={`flex min-h-[44px] items-center gap-2 rounded-xl p-0.5 transition-colors presionable sm:pr-2 ${abierto ? 'bg-gray-100' : 'hover:bg-gray-100'}`}
      >
        <span
          aria-hidden="true"
          className={`flex h-10 w-10 items-center justify-center rounded-lg text-sm font-bold text-white ${acento ? acento.avatar : 'bg-gray-500'}`}
        >
          {iniciales || '?'}
        </span>
        <span className="hidden max-w-[9rem] truncate text-sm font-semibold text-gray-800 sm:block">{user?.nombre}</span>
        <ChevronDown
          size={16}
          aria-hidden="true"
          className={`hidden text-gray-400 transition-transform sm:block ${abierto ? 'rotate-180' : ''}`}
        />
      </button>
      <AnimatePresence>
        {abierto && (
          <motion.div
            id={idMenu}
            initial={{ opacity: 0, y: 10, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            style={{ transformOrigin: 'top right' }}
            className="absolute right-0 top-full z-50 mt-2 w-72 max-w-[calc(100vw-1.5rem)]"
          >
            <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-2xl">
              <div className={`px-4 py-3 ${acento ? acento.campana.headerGrad : ACENTO_NEUTRO.headerGrad}`}>
                <p className="truncate text-sm font-bold text-gray-800">{nombre}</p>
                {user?.email && <p className="truncate text-xs text-gray-500">{user.email}</p>}
                {area && (
                  <p className="mt-2 text-xs leading-snug text-gray-600">
                    Lo que confirmes con «Enterado» queda a tu nombre como{' '}
                    <span className={`font-semibold ${ESTILO_AREA[area].texto}`}>{ETIQUETA_AREA[area]}</span>. Si no eres
                    tú, cierra sesión y entra con tu cuenta.
                  </p>
                )}
              </div>
              <div className="p-2">
                <button
                  type="button"
                  onClick={() => void cerrarSesion()}
                  disabled={saliendo}
                  className="flex min-h-[48px] w-full items-center gap-3 rounded-xl px-3 text-sm font-semibold text-red-600 transition-colors presionable hover:bg-red-50 disabled:cursor-wait disabled:opacity-60"
                >
                  {saliendo ? (
                    <Loader2 size={18} className="animate-spin" aria-hidden="true" />
                  ) : (
                    <LogOut size={18} aria-hidden="true" />
                  )}
                  {saliendo ? 'Cerrando sesión…' : 'Cerrar sesión'}
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

const EncabezadoProduccion = () => {
  const { user } = useAuth();
  const area = areaDeRol(user?.rol);
  const acento = area ? ACENTO_AREA[area] : null;
  const IconoArea = acento?.icono;

  return (
    <header className="sticky top-0 z-40 border-b border-gray-200 bg-white shadow-sm">
      <div className={`h-1 ${acento ? acento.franja : 'bg-gray-200'}`} aria-hidden="true" />
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-2 px-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            to="/produccion/comandas"
            aria-label="Ir a la agenda de comandas"
            className="shrink-0 rounded-xl presionable"
          >
            <img
              src={Logo}
              alt=""
              width={40}
              height={40}
              className="h-10 w-10 rounded-xl object-cover ring-2 ring-pier-dorado/40"
            />
          </Link>
          <div className="min-w-0">
            {/* Sin h1: el único h1 es el de la página (la agenda o el folio del detalle) */}
            <p className="truncate text-base font-bold leading-tight text-gray-800 sm:text-lg">Comandas</p>
            {area && IconoArea && (
              <p
                className={`mt-0.5 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold leading-none ${ESTILO_AREA[area].chip}`}
              >
                <IconoArea size={12} aria-hidden="true" />
                {ETIQUETA_AREA[area]}
              </p>
            )}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          <CampanaNotificaciones acento={acento ? acento.campana : ACENTO_NEUTRO} tactil />
          <MenuCuenta area={area} />
        </div>
      </div>
    </header>
  );
};

export default EncabezadoProduccion;
