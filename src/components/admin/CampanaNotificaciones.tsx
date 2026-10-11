import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { AlertTriangle, Bell, CheckCheck, Clock, CreditCard, Gift, Package } from 'lucide-react';
import { useAutoRefresh } from '../../hooks/useAutoRefresh';

// Campana de notificaciones de los paneles internos. La usan el encabezado
// de los paneles con menú lateral (EncabezadoAdmin) y la barra de
// producción (hornos/decoración), para que ambos lean, cuenten y marquen
// las notificaciones de la misma forma.

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
const INTERVALO_MS = 30000;
const VISIBLES = 6;

interface Notificacion {
  id: number;
  tipo: string;
  titulo: string;
  mensaje: string;
  leida: boolean;
  created_at: string;
}

interface RespuestaNotificaciones {
  success: boolean;
  notificaciones?: Notificacion[];
  no_leidas?: number;
}

/** Colores del panel que muestra la campana */
export interface AcentoCampana {
  roleText: string;
  hoverText: string;
  hoverBg: string;
  headerGrad: string;
  dot: string;
}

interface CampanaNotificacionesProps {
  acento: AcentoCampana;
  /**
   * Tableta o teléfono (cocina): botón táctil de 44 px, mensajes completos
   * y, en pantallas chicas, el panel de lado a lado bajo la barra que la
   * contiene (esa barra debe estar posicionada: relative o sticky).
   */
  tactil?: boolean;
}

const cabeceras = (): Record<string, string> => ({
  Authorization: `Bearer ${localStorage.getItem('pierreposteria_token')}`,
  'Content-Type': 'application/json',
});

const getIcono = (tipo: string) => {
  if (tipo === 'pedido') return <Package size={16} className="text-white" />;
  if (tipo === 'pago') return <CreditCard size={16} className="text-white" />;
  if (tipo === 'promocion') return <Gift size={16} className="text-white" />;
  if (tipo === 'alerta') return <AlertTriangle size={16} className="text-white" />;
  return <Bell size={16} className="text-white" />;
};

const getColor = (tipo: string) => {
  if (tipo === 'pedido') return 'bg-blue-500';
  if (tipo === 'pago') return 'bg-green-500';
  if (tipo === 'promocion') return 'bg-pink-500';
  if (tipo === 'alerta') return 'bg-orange-500';
  return 'bg-gray-500';
};

const formatFecha = (f: string) => {
  const ms = Date.now() - new Date(f).getTime();
  if (Number.isNaN(ms)) return '';
  const h = Math.floor(ms / 3600000);
  if (h < 1) return 'Hace minutos';
  if (h < 24) return `Hace ${h}h`;
  return `Hace ${Math.floor(h / 24)}d`;
};

const CampanaNotificaciones = ({ acento, tactil = false }: CampanaNotificacionesProps) => {
  const [abierta, setAbierta] = useState(false);
  const [notificaciones, setNotificaciones] = useState<Notificacion[]>([]);
  const [noLeidas, setNoLeidas] = useState(0);
  const contenedor = useRef<HTMLDivElement>(null);
  const boton = useRef<HTMLButtonElement>(null);
  const idPanel = useId();
  const { pathname } = useLocation();

  const cargar = useCallback(async () => {
    try {
      const res = await fetch(`${API_URL}/api/notificaciones`, { headers: cabeceras() });
      const data = (await res.json()) as RespuestaNotificaciones;
      if (data.success && Array.isArray(data.notificaciones)) {
        setNotificaciones(data.notificaciones.slice(0, VISIBLES));
        setNoLeidas(Number(data.no_leidas) || 0);
      }
    } catch {
      // Un fallo de notificaciones no debe bloquear el panel
    }
  }, []);

  // Al entrar a cada pantalla, y cada 30 s mientras la pestaña está visible
  useEffect(() => {
    void cargar();
  }, [cargar, pathname]);
  useAutoRefresh(cargar, INTERVALO_MS);

  // Se cierra al tocar fuera o con Escape (y el foco vuelve a la campana)
  useEffect(() => {
    if (!abierta) return;
    const alTocarFuera = (e: PointerEvent) => {
      if (e.target instanceof Node && contenedor.current && !contenedor.current.contains(e.target)) setAbierta(false);
    };
    const alTeclear = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setAbierta(false);
      boton.current?.focus();
    };
    document.addEventListener('pointerdown', alTocarFuera);
    document.addEventListener('keydown', alTeclear);
    return () => {
      document.removeEventListener('pointerdown', alTocarFuera);
      document.removeEventListener('keydown', alTeclear);
    };
  }, [abierta]);

  const marcarLeida = async (id: number) => {
    try {
      await fetch(`${API_URL}/api/notificaciones/${id}/leer`, { method: 'PUT', headers: cabeceras() });
      setNotificaciones(prev => prev.map(n => n.id === id ? { ...n, leida: true } : n));
      setNoLeidas(prev => Math.max(prev - 1, 0));
    } catch { /* se corrige en la siguiente carga */ }
  };

  const marcarTodas = async () => {
    try {
      await fetch(`${API_URL}/api/notificaciones/leer-todas`, { method: 'PUT', headers: cabeceras() });
      setNotificaciones(prev => prev.map(n => ({ ...n, leida: true })));
      setNoLeidas(0);
    } catch { /* se corrige en la siguiente carga */ }
  };

  const insignia = noLeidas > 99 ? '99+' : String(noLeidas);

  return (
    <div className={tactil ? 'sm:relative' : 'relative'} ref={contenedor}>
      <button
        ref={boton}
        type="button"
        onClick={() => setAbierta(v => !v)}
        aria-label={noLeidas > 0 ? `Notificaciones: ${noLeidas} sin leer` : 'Notificaciones'}
        aria-expanded={abierta}
        aria-controls={abierta ? idPanel : undefined}
        className={tactil
          ? `relative flex h-11 w-11 items-center justify-center rounded-xl transition-colors presionable ${acento.hoverText} ${acento.hoverBg} ${abierta ? 'bg-gray-100 text-gray-800' : 'text-gray-600'}`
          : `relative p-2 text-gray-500 ${acento.hoverText} ${acento.hoverBg} rounded-xl transition-all`}
      >
        <Bell size={tactil ? 22 : 20} aria-hidden="true" />
        {noLeidas > 0 && (
          <span
            aria-hidden="true"
            className={`absolute ${tactil ? 'top-1.5 right-1.5' : 'top-1 right-1'} min-w-[1rem] h-4 px-1 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center`}
          >
            {insignia}
          </span>
        )}
      </button>
      <AnimatePresence>
        {abierta && (
          <motion.div
            id={idPanel}
            initial={{ opacity: 0, y: 10, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            style={{ transformOrigin: 'top right' }}
            className={tactil
              ? 'absolute inset-x-3 top-full mt-2 z-50 sm:inset-x-auto sm:right-0 sm:mt-3 sm:w-96'
              : 'absolute right-0 top-full mt-3 w-80 z-50'}
          >
            {/* Flecha apuntando a la campana (en teléfono el panel va de lado a lado) */}
            <span className={`absolute -top-1.5 right-5 w-3 h-3 bg-white rotate-45 border-l border-t border-gray-100 ${tactil ? 'hidden sm:block' : ''}`} />
            <div className="bg-white rounded-2xl shadow-2xl border border-gray-100 overflow-hidden">
              <div className={`px-4 py-3 ${acento.headerGrad} flex items-center justify-between gap-3`}>
                <div>
                  <h3 className="font-bold text-gray-800 text-sm">Notificaciones</h3>
                  <p className="text-[11px] text-gray-500">{noLeidas > 0 ? `${noLeidas} sin leer` : 'Todas leídas'}</p>
                </div>
                {noLeidas > 0 && (
                  <button
                    type="button"
                    onClick={marcarTodas}
                    className={`font-medium flex items-center gap-1 ${acento.roleText} ${tactil ? 'min-h-[40px] -mr-2 px-2 rounded-lg text-xs' : 'text-[11px]'}`}
                  >
                    <CheckCheck size={tactil ? 14 : 12} aria-hidden="true" />Marcar todas
                  </button>
                )}
              </div>
              <div className={tactil ? 'max-h-[min(24rem,60vh)] overflow-y-auto overscroll-contain' : 'max-h-72 overflow-y-auto'}>
                {notificaciones.length === 0 && (
                  <p className="px-4 py-6 text-center text-xs text-gray-400">Sin notificaciones</p>
                )}
                {notificaciones.map(n => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => { if (!n.leida) void marcarLeida(n.id); setAbierta(false); }}
                    className={`w-full px-4 ${tactil ? 'py-3.5' : 'py-3'} flex items-start gap-3 hover:bg-gray-50 transition-colors text-left border-b border-gray-50 ${!n.leida ? 'bg-gray-50/80' : ''}`}
                  >
                    <div className={`w-8 h-8 ${getColor(n.tipo)} rounded-lg flex items-center justify-center flex-shrink-0`} aria-hidden="true">{getIcono(n.tipo)}</div>
                    <div className="flex-1 min-w-0">
                      <p className={`${tactil ? 'text-sm' : 'text-xs'} ${!n.leida ? 'font-semibold text-gray-800' : 'font-medium text-gray-600'}`}>
                        {!n.leida && <span className="sr-only">Sin leer: </span>}{n.titulo}
                      </p>
                      <p className={tactil ? 'text-xs text-gray-500 line-clamp-3' : 'text-[11px] text-gray-500 truncate'}>{n.mensaje}</p>
                      <p className="text-[10px] text-gray-400 mt-0.5 flex items-center gap-1"><Clock size={10} aria-hidden="true" />{formatFecha(n.created_at)}</p>
                    </div>
                    {!n.leida && <span className={`w-2 h-2 ${acento.dot} rounded-full flex-shrink-0 mt-1.5`} aria-hidden="true" />}
                  </button>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default CampanaNotificaciones;
