import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Bell, ChevronDown, LogOut, Menu, MessageSquare, ShoppingCart, Star, Undo2, User, X } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useAutoRefresh } from '../../hooks/useAutoRefresh';
import { actualizarInsignia } from '../../pwa/insignia';
import Logo from '../assets/PierLogo.webp';
import { EVENTO_CARRITO } from '../api/carrito';
import { leerToken, pedirApi } from '../api/http';
import type { Notificacion, RespuestaNotificaciones } from '../api/tipos';
import { urlConAncho } from '../feed/api';
import { iniciales } from '../feed/formatos';
import { NumeroAnimado } from '../movimiento/NumeroAnimado';
import { PRESIONABLE } from '../movimiento/clases';
import { CURVA, DURACION, RESORTE } from '../movimiento/tokens';
import { useMovimientoReducido } from '../movimiento/useMovimientoReducido';
import { destinoNotificacion } from '../utilidades/notificaciones';
import { legible } from '../utilidades/texto';
import { CONTENEDOR } from './contenedor';
import MenuMovil from './MenuMovil';
import PanelNotificaciones from './PanelNotificaciones';
import type { EstadoCarga } from './PanelNotificaciones';

// Encabezado del cliente (Diseno_Panel_Cliente.md §4.1). Fijo, blanco, de
// 80 px (feed/posicion.ts depende de esa altura) y con el CONTENEDOR común.
// - Desde 1024 px: logo · Inicio, Productos, Mis pedidos, Favoritos · campana · carrito · avatar.
// - Menos de 1024 px: logo · campana · carrito · menú (antes la barra de
//   escritorio aparecía desde 768 con 6 enlaces y no cabía).
// - Una sola campana y un solo carrito para todos los anchos: el carrito
//   lleva data-destino-carrito (destino del vuelo de «Agregar»).
// - Campana: GET /api/notificaciones al entrar, cada 30 s, al cambiar de
//   ruta y con el evento 'pier:notificaciones-actualizadas'. Los sin leer
//   van también a la insignia del ícono de la app (Diseno_PWA.md §3.3).
// - Carrito: escucha 'pier:carrito-actualizado'; con detail.count lo toma tal
//   cual, sin él vuelve a pedir /api/carrito/count.
// - Un desplegable a la vez; clic fuera, Escape y cambiar de ruta lo cierran.
// - El logo ya no es h1: el único h1 es el de cada página.

type Desplegable = 'notificaciones' | 'cuenta' | 'menu' | null;

const EVENTO_NOTIFICACIONES = 'pier:notificaciones-actualizadas';
const REFRESCO_MS = 30_000;

const empiezaCon = (prefijo: string) => (ruta: string) => ruta === prefijo || ruta.startsWith(`${prefijo}/`);

const ENLACES = [
  { texto: 'Inicio', a: '/cliente/dashboard', activo: empiezaCon('/cliente/dashboard') },
  // /cliente/producto/15 también marca «Productos»
  { texto: 'Productos', a: '/cliente/productos', activo: (ruta: string) => ruta.startsWith('/cliente/producto') },
  { texto: 'Mis pedidos', a: '/cliente/pedidos', activo: empiezaCon('/cliente/pedidos') },
  { texto: 'Favoritos', a: '/cliente/favoritos', activo: empiezaCon('/cliente/favoritos') },
] as const;

const ENLACES_CUENTA: { texto: string; a: string; Icono: LucideIcon; conGlobo?: boolean }[] = [
  { texto: 'Mi perfil', a: '/cliente/perfil', Icono: User },
  { texto: 'Notificaciones', a: '/cliente/notificaciones', Icono: Bell, conGlobo: true },
  { texto: 'Mis opiniones', a: '/cliente/resenas', Icono: Star },
  { texto: 'Quejas y sugerencias', a: '/cliente/quejas', Icono: MessageSquare },
  { texto: 'Reembolsos', a: '/cliente/reembolsos', Icono: Undo2 },
];

const textoGlobo = (n: number): string => (n > 9 ? '9+' : String(n));

/** Notificaciones de la campana: carga, refrescos y marcas de leída (optimistas) */
function useNotificaciones(ruta: string) {
  const [lista, setLista] = useState<Notificacion[]>([]);
  const [noLeidas, setNoLeidas] = useState(0);
  const [estado, setEstado] = useState<EstadoCarga>('cargando');
  const [sacudidas, setSacudidas] = useState(0);
  const [rebotes, setRebotes] = useState(0);
  const ultimoId = useRef<number | null>(null);
  const noLeidasPrevias = useRef<number | null>(null);
  const turno = useRef(0);

  const cargar = useCallback(async () => {
    if (!leerToken()) return;
    const miTurno = ++turno.current;
    try {
      const respuesta = await pedirApi<RespuestaNotificaciones>('/api/notificaciones');
      if (miTurno !== turno.current) return;
      const mayorId = respuesta.notificaciones.reduce((mayor, n) => Math.max(mayor, n.id), 0);
      // Llegó una notificación nueva (no en la primera carga): la campana se sacude
      if (ultimoId.current !== null && mayorId > ultimoId.current) setSacudidas((n) => n + 1);
      ultimoId.current = Math.max(ultimoId.current ?? 0, mayorId);
      // Subió el número: el globo salta una vez
      if (noLeidasPrevias.current !== null && respuesta.no_leidas > noLeidasPrevias.current) setRebotes((n) => n + 1);
      noLeidasPrevias.current = respuesta.no_leidas;
      setLista(respuesta.notificaciones);
      setNoLeidas(respuesta.no_leidas);
      setEstado('listo');
    } catch {
      if (miTurno !== turno.current) return;
      // Si ya había datos se conservan; el siguiente ciclo reintenta
      setEstado((previo) => (previo === 'listo' ? 'listo' : 'error'));
    }
  }, []);

  // Al entrar y en cada cambio de ruta
  useEffect(() => {
    void cargar();
  }, [cargar, ruta]);

  useAutoRefresh(cargar, REFRESCO_MS);

  // Insignia del ícono de la app: solo con el número de una carga correcta
  // (y lo que se marque después). Con el 0 inicial o tras una carga fallida
  // no se toca: recargar sin red no debe borrarla
  useEffect(() => {
    if (estado === 'listo') actualizarInsignia(noLeidas);
  }, [estado, noLeidas]);

  // La página Notificaciones avisa cuando marca
  useEffect(() => {
    const alActualizar = () => void cargar();
    window.addEventListener(EVENTO_NOTIFICACIONES, alActualizar);
    return () => window.removeEventListener(EVENTO_NOTIFICACIONES, alActualizar);
  }, [cargar]);

  const marcarLeida = useCallback(
    (notificacion: Notificacion) => {
      if (notificacion.leida) return;
      setLista((actual) => actual.map((n) => (n.id === notificacion.id ? { ...n, leida: true } : n)));
      setNoLeidas((n) => {
        const nuevo = Math.max(0, n - 1);
        noLeidasPrevias.current = nuevo;
        return nuevo;
      });
      pedirApi(`/api/notificaciones/${notificacion.id}/leer`, { metodo: 'PUT' }).catch(() => void cargar());
    },
    [cargar],
  );

  const marcarTodas = useCallback(() => {
    setLista((actual) => actual.map((n) => ({ ...n, leida: true })));
    setNoLeidas(0);
    noLeidasPrevias.current = 0;
    pedirApi('/api/notificaciones/leer-todas', { metodo: 'PUT' }).catch(() => void cargar());
  }, [cargar]);

  return { lista, noLeidas, estado, sacudidas, rebotes, cargar, marcarLeida, marcarTodas };
}

/** Piezas del carrito para el globo */
function useCuentaCarrito(ruta: string) {
  const [cuenta, setCuenta] = useState(0);
  const [rebotes, setRebotes] = useState(0);
  const previa = useRef<number | null>(null);
  const turno = useRef(0);

  const aplicar = useCallback((nueva: number) => {
    if (previa.current !== null && nueva > previa.current) setRebotes((n) => n + 1);
    previa.current = nueva;
    setCuenta(nueva);
  }, []);

  const cargar = useCallback(async () => {
    if (!leerToken()) return;
    const miTurno = ++turno.current;
    try {
      const { count } = await pedirApi<{ success: true; count: number }>('/api/carrito/count');
      if (miTurno === turno.current && typeof count === 'number') aplicar(count);
    } catch {
      // El siguiente refresco lo corrige
    }
  }, [aplicar]);

  useEffect(() => {
    void cargar();
  }, [cargar, ruta]);

  useAutoRefresh(cargar, REFRESCO_MS);

  useEffect(() => {
    const alCambiar = (evento: Event) => {
      const detalle: unknown = evento instanceof CustomEvent ? evento.detail : null;
      const count =
        detalle !== null && typeof detalle === 'object' && 'count' in detalle ? (detalle as { count: unknown }).count : null;
      if (typeof count === 'number') {
        // Una respuesta en vuelo de /count ya no debe pisar este valor
        turno.current += 1;
        aplicar(count);
      } else {
        void cargar();
      }
    };
    window.addEventListener(EVENTO_CARRITO, alCambiar);
    return () => window.removeEventListener(EVENTO_CARRITO, alCambiar);
  }, [aplicar, cargar]);

  return { cuenta, rebotes };
}

function Avatar({ nombre, url, tamano }: { nombre: string; url: string | null; tamano: 36 | 44 }) {
  const [fallo, setFallo] = useState(false);
  const clase = tamano === 44 ? 'h-11 w-11 text-[15px]' : 'h-9 w-9 text-[13px]';
  if (url && !fallo) {
    return (
      <img
        src={urlConAncho(url, 96)}
        alt=""
        width={tamano}
        height={tamano}
        onError={() => setFallo(true)}
        className={`${clase} shrink-0 rounded-full object-cover ring-1 ring-black/5`}
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className={`${clase} inline-flex shrink-0 items-center justify-center rounded-full bg-pier-dorado-claro/60 font-semibold text-pier-verde-oscuro`}
    >
      {iniciales(nombre)}
    </span>
  );
}

function Globo({ valor, rebotes, color }: { valor: number; rebotes: number; color: string }) {
  const reducido = useMovimientoReducido();
  return (
    <motion.span
      key={rebotes}
      aria-hidden="true"
      initial={rebotes > 0 && !reducido ? { scale: 1.4 } : false}
      animate={{ scale: 1 }}
      transition={RESORTE.rebote}
      className={`pointer-events-none absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[11px] font-bold leading-none text-white ring-2 ring-white ${color}`}
    >
      {textoGlobo(valor)}
    </motion.span>
  );
}

const EncabezadoCliente = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const reducido = useMovimientoReducido();
  const ruta = location.pathname;

  const [abierto, setAbierto] = useState<Desplegable>(null);
  const [desplazado, setDesplazado] = useState(false);
  const notificaciones = useNotificaciones(ruta);
  const carrito = useCuentaCarrito(ruta);

  const idNotificaciones = useId();
  const idCuenta = useId();
  const idMenu = useId();
  const campanaRef = useRef<HTMLDivElement>(null);
  const botonCampanaRef = useRef<HTMLButtonElement>(null);
  const cuentaRef = useRef<HTMLDivElement>(null);
  const botonCuentaRef = useRef<HTMLButtonElement>(null);
  const botonMenuRef = useRef<HTMLButtonElement>(null);
  const panelMenuRef = useRef<HTMLDivElement>(null);

  const nombreCompleto = legible(`${user?.nombre ?? ''} ${user?.apellido ?? ''}`) || 'Cliente';
  const nombreCorto = legible(user?.nombre) || 'Cliente';
  const avatarUrl = user?.avatar_url ?? null;

  // Cambiar de ruta cierra cualquier desplegable
  useEffect(() => {
    setAbierto(null);
  }, [ruta]);

  // Fondo esmerilado solo después de 20 px de scroll
  useEffect(() => {
    const alDesplazar = () => setDesplazado(window.scrollY > 20);
    alDesplazar();
    window.addEventListener('scroll', alDesplazar, { passive: true });
    return () => window.removeEventListener('scroll', alDesplazar);
  }, []);

  // Clic fuera y Escape
  useEffect(() => {
    if (!abierto) return;
    const contenedores =
      abierto === 'notificaciones' ? [campanaRef] : abierto === 'cuenta' ? [cuentaRef] : [botonMenuRef, panelMenuRef];
    const disparador =
      abierto === 'notificaciones' ? botonCampanaRef : abierto === 'cuenta' ? botonCuentaRef : botonMenuRef;

    const alPulsar = (evento: PointerEvent) => {
      const objetivo = evento.target;
      if (objetivo instanceof Node && contenedores.some((ref) => ref.current?.contains(objetivo))) return;
      setAbierto(null);
    };
    const alTeclear = (evento: KeyboardEvent) => {
      if (evento.key !== 'Escape' || evento.defaultPrevented) return;
      setAbierto(null);
      disparador.current?.focus();
    };
    document.addEventListener('pointerdown', alPulsar);
    document.addEventListener('keydown', alTeclear);
    return () => {
      document.removeEventListener('pointerdown', alPulsar);
      document.removeEventListener('keydown', alTeclear);
    };
  }, [abierto]);

  const alternar = (cual: Exclude<Desplegable, null>) => setAbierto((actual) => (actual === cual ? null : cual));

  const elegirNotificacion = (notificacion: Notificacion) => {
    notificaciones.marcarLeida(notificacion);
    setAbierto(null);
    const destino = destinoNotificacion(notificacion);
    if (destino) navigate(destino);
  };

  const cerrarSesion = async () => {
    setAbierto(null);
    await logout();
    navigate('/');
  };

  const { noLeidas } = notificaciones;
  const piezas = carrito.cuenta;

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 h-20 bg-white/95 transition-shadow duration-200 ${
        desplazado ? 'shadow-sm ring-1 ring-black/5 backdrop-blur-sm' : ''
      }`}
    >
      <div className={`${CONTENEDOR} flex h-20 items-center justify-between gap-3`}>
        <Link
          to="/cliente/dashboard"
          aria-label="Pier Repostería, ir al inicio"
          className="flex shrink-0 items-center gap-2.5 rounded-xl"
        >
          <img src={Logo} alt="" width={44} height={44} className="h-11 w-11 rounded-xl object-cover" />
          <span className="font-heading text-lg font-bold text-gray-900 max-[379px]:hidden sm:text-xl">Pier Repostería</span>
        </Link>

        <nav aria-label="Principal" className="hidden lg:block">
          <ul className="flex items-center gap-1">
            {ENLACES.map((enlace) => {
              const activo = enlace.activo(ruta);
              return (
                <li key={enlace.a}>
                  <Link
                    to={enlace.a}
                    aria-current={activo ? 'page' : undefined}
                    className={`relative flex h-11 items-center rounded-xl px-3 text-[15px] font-medium transition-colors duration-150 ${
                      activo ? 'text-pier-verde-oscuro' : 'text-gray-700 hover:text-pier-verde-oscuro'
                    }`}
                  >
                    {enlace.texto}
                    {activo && (
                      <motion.span
                        // Con movimiento reducido el subrayado aparece en su lugar (sin FLIP)
                        layoutId={reducido ? undefined : 'enlace-activo'}
                        aria-hidden="true"
                        className="absolute inset-x-3 bottom-1 h-0.5 rounded-full bg-pier-verde"
                        transition={RESORTE.ui}
                      />
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="flex shrink-0 items-center gap-1">
          {/* Campana (la misma en todos los anchos) */}
          <div ref={campanaRef} className="lg:relative">
            <button
              ref={botonCampanaRef}
              type="button"
              onClick={() => alternar('notificaciones')}
              aria-label={`Notificaciones, ${noLeidas} sin leer`}
              aria-expanded={abierto === 'notificaciones'}
              aria-controls={idNotificaciones}
              className={`relative flex h-11 w-11 items-center justify-center rounded-xl ${PRESIONABLE} ${
                abierto === 'notificaciones'
                  ? 'bg-pier-verde/10 text-pier-verde-oscuro'
                  : 'text-gray-700 hover:bg-pier-verde/10 hover:text-pier-verde-oscuro'
              }`}
            >
              <motion.span
                key={notificaciones.sacudidas}
                className="inline-flex"
                style={{ transformOrigin: '50% 10%' }}
                initial={notificaciones.sacudidas > 0 && !reducido ? { rotate: 0 } : false}
                animate={notificaciones.sacudidas > 0 && !reducido ? { rotate: [0, -12, 10, -6, 0] } : { rotate: 0 }}
                transition={{ duration: 0.6, ease: 'easeInOut' }}
              >
                <Bell size={22} aria-hidden="true" />
              </motion.span>
              {noLeidas > 0 && <Globo valor={noLeidas} rebotes={notificaciones.rebotes} color="bg-red-600" />}
            </button>
            <PanelNotificaciones
              id={idNotificaciones}
              abierto={abierto === 'notificaciones'}
              notificaciones={notificaciones.lista}
              noLeidas={noLeidas}
              estado={notificaciones.estado}
              onElegir={elegirNotificacion}
              onMarcarTodas={notificaciones.marcarTodas}
              onReintentar={() => void notificaciones.cargar()}
              onCerrar={() => setAbierto(null)}
            />
          </div>

          {/* Carrito: destino del vuelo de «Agregar» */}
          <Link
            to="/cliente/carrito"
            data-destino-carrito=""
            aria-label={`Carrito, ${piezas} ${piezas === 1 ? 'producto' : 'productos'}`}
            className={`relative flex h-11 w-11 items-center justify-center rounded-xl text-gray-700 hover:bg-pier-verde/10 hover:text-pier-verde-oscuro ${PRESIONABLE}`}
          >
            <ShoppingCart size={22} aria-hidden="true" />
            {piezas > 0 && (
              <motion.span
                key={carrito.rebotes}
                aria-hidden="true"
                initial={carrito.rebotes > 0 && !reducido ? { scale: 1.4 } : false}
                animate={{ scale: 1 }}
                transition={RESORTE.rebote}
                className="pointer-events-none absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-pier-verde px-1 text-[11px] font-bold leading-none text-white ring-2 ring-white"
              >
                <NumeroAnimado valor={piezas} formato={textoGlobo} />
              </motion.span>
            )}
          </Link>

          {/* Escritorio: avatar con el menú de la cuenta */}
          <div ref={cuentaRef} className="relative hidden lg:block">
            <button
              ref={botonCuentaRef}
              type="button"
              onClick={() => alternar('cuenta')}
              aria-label={`Tu cuenta, ${nombreCorto}`}
              aria-expanded={abierto === 'cuenta'}
              aria-controls={idCuenta}
              className={`ml-1 flex h-11 items-center gap-1.5 rounded-xl pl-1 pr-2 hover:bg-pier-arena ${PRESIONABLE}`}
            >
              <Avatar nombre={nombreCompleto} url={avatarUrl} tamano={36} />
              <ChevronDown
                size={16}
                aria-hidden="true"
                className={`text-gray-500 motion-safe:transition-transform motion-safe:duration-200 ${abierto === 'cuenta' ? 'rotate-180' : ''}`}
              />
            </button>
            <AnimatePresence>
              {abierto === 'cuenta' && (
                <motion.div
                  key="cuenta"
                  id={idCuenta}
                  className="absolute right-0 top-full z-50 mt-2 w-72"
                  style={{ transformOrigin: 'top right' }}
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1, transition: RESORTE.ui }}
                  exit={{ opacity: 0, transition: { duration: DURACION.toque, ease: CURVA.salida } }}
                >
                  <nav
                    aria-label="Tu cuenta"
                    className="overflow-hidden rounded-2xl bg-white py-2 shadow-xl ring-1 ring-black/5"
                  >
                    <div className="flex items-center gap-3 px-4 pb-3 pt-2">
                      <Avatar nombre={nombreCompleto} url={avatarUrl} tamano={44} />
                      <div className="min-w-0">
                        <p className="truncate text-[15px] font-semibold text-gray-900">{nombreCompleto}</p>
                        {user?.email && <p className="truncate text-[13px] text-gray-600">{user.email}</p>}
                      </div>
                    </div>
                    <ul className="border-t border-gray-100 px-2 pt-2">
                      {ENLACES_CUENTA.map(({ texto, a, Icono, conGlobo }) => (
                        <li key={a}>
                          <Link
                            to={a}
                            aria-current={empiezaCon(a)(ruta) ? 'page' : undefined}
                            className={`flex h-11 items-center gap-3 rounded-xl px-3 text-[15px] text-gray-800 hover:bg-pier-arena ${PRESIONABLE}`}
                          >
                            <Icono size={18} aria-hidden="true" className="text-gray-500" />
                            <span className="flex-1">{texto}</span>
                            {conGlobo && noLeidas > 0 && (
                              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[11px] font-bold text-white">
                                {textoGlobo(noLeidas)}
                                <span className="sr-only"> sin leer</span>
                              </span>
                            )}
                          </Link>
                        </li>
                      ))}
                    </ul>
                    <div className="mt-2 border-t border-gray-100 px-2 pt-2">
                      <button
                        type="button"
                        onClick={() => void cerrarSesion()}
                        className={`flex h-11 w-full items-center gap-3 rounded-xl px-3 text-[15px] text-red-700 hover:bg-red-50 ${PRESIONABLE}`}
                      >
                        <LogOut size={18} aria-hidden="true" />
                        Cerrar sesión
                      </button>
                    </div>
                  </nav>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Teléfono y tableta: menú */}
          <button
            ref={botonMenuRef}
            type="button"
            onClick={() => alternar('menu')}
            aria-label={abierto === 'menu' ? 'Cerrar menú' : 'Abrir menú'}
            aria-expanded={abierto === 'menu'}
            aria-controls={idMenu}
            className={`flex h-11 w-11 items-center justify-center rounded-xl text-gray-800 hover:bg-pier-verde/10 lg:hidden ${PRESIONABLE}`}
          >
            {abierto === 'menu' ? <X size={24} aria-hidden="true" /> : <Menu size={24} aria-hidden="true" />}
          </button>
        </div>
      </div>

      <MenuMovil
        ref={panelMenuRef}
        id={idMenu}
        abierto={abierto === 'menu'}
        ruta={ruta}
        noLeidas={noLeidas}
        avatar={<Avatar nombre={nombreCompleto} url={avatarUrl} tamano={44} />}
        nombre={nombreCompleto}
        correo={user?.email ?? ''}
        onCerrar={() => setAbierto(null)}
        onCerrarSesion={() => void cerrarSesion()}
      />
    </header>
  );
};

export default EncabezadoCliente;
