import { AnimatePresence, motion } from 'motion/react';
import type { ReactNode, Ref } from 'react';
import { Link } from 'react-router-dom';
import { Bell, Heart, Home, LogOut, MessageSquare, Package, ShoppingBag, Star, Undo2, User } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { PRESIONABLE } from '../movimiento/clases';
import { CURVA, DURACION, retrasoEscalon } from '../movimiento/tokens';

// Menú de teléfono y tableta (< 1024 px): panel bajo el encabezado con
// todas las secciones de la cuenta. Antes medía max-h-[600px] con
// overflow-hidden y «Cerrar sesión» quedaba fuera en pantallas bajas; ahora
// se desplaza dentro del alto de la pantalla. Entra bajando 8 px con los
// enlaces escalonados.

interface Enlace {
  texto: string;
  a: string;
  Icono: LucideIcon;
  activo: (ruta: string) => boolean;
  /** Muestra el globo de notificaciones sin leer */
  conGlobo?: boolean;
}

const empiezaCon = (prefijo: string) => (ruta: string) => ruta === prefijo || ruta.startsWith(`${prefijo}/`);

const ENLACES_MOVIL: Enlace[] = [
  { texto: 'Inicio', a: '/cliente/dashboard', Icono: Home, activo: empiezaCon('/cliente/dashboard') },
  { texto: 'Productos', a: '/cliente/productos', Icono: ShoppingBag, activo: (ruta) => ruta.startsWith('/cliente/producto') },
  { texto: 'Mis pedidos', a: '/cliente/pedidos', Icono: Package, activo: empiezaCon('/cliente/pedidos') },
  { texto: 'Favoritos', a: '/cliente/favoritos', Icono: Heart, activo: empiezaCon('/cliente/favoritos') },
  { texto: 'Notificaciones', a: '/cliente/notificaciones', Icono: Bell, activo: empiezaCon('/cliente/notificaciones'), conGlobo: true },
  { texto: 'Mis opiniones', a: '/cliente/resenas', Icono: Star, activo: empiezaCon('/cliente/resenas') },
  { texto: 'Quejas y sugerencias', a: '/cliente/quejas', Icono: MessageSquare, activo: empiezaCon('/cliente/quejas') },
  { texto: 'Reembolsos', a: '/cliente/reembolsos', Icono: Undo2, activo: empiezaCon('/cliente/reembolsos') },
  { texto: 'Mi perfil', a: '/cliente/perfil', Icono: User, activo: empiezaCon('/cliente/perfil') },
];

interface Props {
  id: string;
  abierto: boolean;
  ruta: string;
  noLeidas: number;
  /** Avatar ya armado (foto o iniciales) */
  avatar: ReactNode;
  nombre: string;
  correo: string;
  onCerrar: () => void;
  onCerrarSesion: () => void;
  /** El panel, para detectar clics fuera */
  ref?: Ref<HTMLDivElement>;
}

export default function MenuMovil({ id, abierto, ruta, noLeidas, avatar, nombre, correo, onCerrar, onCerrarSesion, ref }: Props) {
  return (
    <AnimatePresence>
      {abierto && (
        <motion.div
          key="menu"
          ref={ref}
          id={id}
          className="absolute inset-x-0 top-20 z-50 max-h-[calc(100dvh-5rem)] overflow-y-auto overscroll-contain border-t border-gray-100 bg-white shadow-xl lg:hidden"
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0, transition: { duration: DURACION.corta, ease: CURVA.entrada } }}
          exit={{ opacity: 0, y: -8, transition: { duration: DURACION.toque, ease: CURVA.salida } }}
        >
          <nav aria-label="Menú de la cuenta" className="mx-auto w-full max-w-2xl px-4 pb-4 pt-3 sm:px-6">
            <div className="mb-2 flex items-center gap-3 rounded-2xl bg-pier-arena/70 p-3">
              {avatar}
              <div className="min-w-0">
                <p className="truncate text-[15px] font-semibold text-gray-900">{nombre}</p>
                {correo && <p className="truncate text-[13px] text-gray-600">{correo}</p>}
              </div>
            </div>
            <ul>
              {ENLACES_MOVIL.map((enlace, i) => {
                const activo = enlace.activo(ruta);
                return (
                  <motion.li
                    key={enlace.a}
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0, transition: { duration: DURACION.corta, ease: CURVA.entrada, delay: retrasoEscalon(i) } }}
                  >
                    <Link
                      to={enlace.a}
                      onClick={onCerrar}
                      aria-current={activo ? 'page' : undefined}
                      className={`flex h-12 items-center gap-3 rounded-xl px-3 text-[15px] ${PRESIONABLE} ${
                        activo ? 'bg-pier-verde/10 font-semibold text-pier-verde-oscuro' : 'font-medium text-gray-800 hover:bg-pier-arena'
                      }`}
                    >
                      <enlace.Icono size={18} aria-hidden="true" className={activo ? 'text-pier-verde-oscuro' : 'text-gray-500'} />
                      <span className="flex-1">{enlace.texto}</span>
                      {enlace.conGlobo && noLeidas > 0 && (
                        <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[11px] font-bold text-white">
                          {noLeidas > 9 ? '9+' : noLeidas}
                          <span className="sr-only"> sin leer</span>
                        </span>
                      )}
                    </Link>
                  </motion.li>
                );
              })}
            </ul>
            <div className="mt-2 border-t border-gray-100 pt-2">
              <button
                type="button"
                onClick={onCerrarSesion}
                className={`flex h-12 w-full items-center gap-3 rounded-xl px-3 text-[15px] font-medium text-red-700 hover:bg-red-50 ${PRESIONABLE}`}
              >
                <LogOut size={18} aria-hidden="true" />
                Cerrar sesión
              </button>
            </div>
          </nav>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
