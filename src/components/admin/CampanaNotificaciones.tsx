import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { AlertTriangle, Bell, CheckCheck, Clock, CreditCard, Gift, Package } from 'lucide-react';
import { useAutoRefresh } from '../../hooks/useAutoRefresh';
import { actualizarInsignia } from '../../pwa/insignia';

// Campana de notificaciones de los paneles internos. La usan el encabezado
// de los paneles con menú lateral (EncabezadoAdmin) y la barra de
// producción (hornos/decoración), para que ambos lean, cuenten y marquen
// las notificaciones de la misma forma. En teléfono el panel va de lado a
// lado bajo la barra que contiene la campana, para que quepa completo (esa
// barra debe estar posicionada: relative o sticky); desde sm se ancla bajo
// la campana.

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
  /** Sin conexión, el service worker explica aquí por qué no hay avisos */
  message?: string;
}

const SIN_CARGAR = 'No pudimos cargar las notificaciones. Revisa tu conexión e intenta de nuevo.';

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
  /** Tableta o teléfono (cocina): botón táctil de 44 px y mensajes completos */
  tactil?: boolean;
}

const cabeceras = (): Record<string, string> => ({
  Authorization: `Bearer ${localStorage.getItem('pierreposteria_token')}`,
  'Content-Type': 'application/json',
});

// Ícono del tipo, en el gris del texto (contrato §1: sin cuadritos de color)
const getIcono = (tipo: string) => {
  if (tipo === 'pedido') return <Package size={16} />;
  if (tipo === 'pago') return <CreditCard size={16} />;
  if (tipo === 'promocion') return <Gift size={16} />;
  if (tipo === 'alerta') return <AlertTriangle size={16} />;
  return <Bell size={16} />;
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
  // Hasta la primera respuesta no se afirma «Sin notificaciones»; si la
  // última carga falló, se guarda su motivo (sin conexión y sin copia, el
  // mensaje del service worker) para no pintar un falso vacío
  const [cargada, setCargada] = useState(false);
  const [errorCarga, setErrorCarga] = useState<string | null>(null);
  // La insignia del ícono solo se toca después de una carga correcta: con el
  // 0 inicial o tras un fallo, recargar sin red la borraría
  const cargaCorrecta = useRef(false);
  const contenedor = useRef<HTMLDivElement>(null);
  const boton = useRef<HTMLButtonElement>(null);
  const idPanel = useId();
  const { pathname } = useLocation();

  const cargar = useCallback(async () => {
    try {
      const res = await fetch(`${API_URL}/api/notificaciones`, { headers: cabeceras() });
      const data = (await res.json()) as RespuestaNotificaciones;
      if (data.success && Array.isArray(data.notificaciones)) {
        const pendientes = Number(data.no_leidas) || 0;
        setNotificaciones(data.notificaciones.slice(0, VISIBLES));
        setNoLeidas(pendientes);
        setErrorCarga(null);
        cargaCorrecta.current = true;
        actualizarInsignia(pendientes);
      } else {
        setErrorCarga(data.message || SIN_CARGAR);
      }
    } catch {
      // Un fallo de notificaciones no debe bloquear el panel: se explica dentro de la campana
      setErrorCarga(SIN_CARGAR);
    } finally {
      setCargada(true);
    }
  }, []);

  // Al marcar avisos como leídos (también en la cola sin conexión) la insignia acompaña al número
  useEffect(() => {
    if (cargaCorrecta.current) actualizarInsignia(noLeidas);
  }, [noLeidas]);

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

  // Sin conexión, el service worker deja la marca en la cola y responde 202:
  // cuenta como hecha. Un rechazo (4xx o 5xx) no cambia la pantalla
  const marcarLeida = async (id: number) => {
    try {
      const res = await fetch(`${API_URL}/api/notificaciones/${id}/leer`, { method: 'PUT', headers: cabeceras() });
      if (!res.ok) return;
      setNotificaciones(prev => prev.map(n => n.id === id ? { ...n, leida: true } : n));
      setNoLeidas(prev => Math.max(prev - 1, 0));
    } catch { /* se corrige en la siguiente carga */ }
  };

  const marcarTodas = async () => {
    try {
      const res = await fetch(`${API_URL}/api/notificaciones/leer-todas`, { method: 'PUT', headers: cabeceras() });
      if (!res.ok) return;
      setNotificaciones(prev => prev.map(n => ({ ...n, leida: true })));
      setNoLeidas(0);
    } catch { /* se corrige en la siguiente carga */ }
  };

  const insignia = noLeidas > 99 ? '99+' : String(noLeidas);
  // Nada en pantalla y la última carga falló: no se sabe si hay avisos
  const sinDatos = notificaciones.length === 0 && errorCarga !== null;

  return (
    <div className="sm:relative" ref={contenedor}>
      <button
        ref={boton}
        type="button"
        onClick={() => setAbierta(v => !v)}
        aria-label={noLeidas > 0 ? `Notificaciones: ${noLeidas} sin leer` : 'Notificaciones'}
        aria-expanded={abierta}
        aria-controls={abierta ? idPanel : undefined}
        className={tactil
          ? `relative flex h-11 w-11 items-center justify-center rounded-xl transition-colors presionable ${acento.hoverText} ${acento.hoverBg} ${abierta ? 'bg-stone-100 text-stone-800' : 'text-stone-600'}`
          : `relative p-2 text-stone-500 ${acento.hoverText} ${acento.hoverBg} rounded-lg transition-colors`}
      >
        <Bell size={tactil ? 22 : 20} aria-hidden="true" />
        {noLeidas > 0 && (
          <span
            aria-hidden="true"
            className={`absolute ${tactil ? 'top-1 right-1' : 'top-0.5 right-0.5'} min-w-[1.125rem] h-[1.125rem] px-1 bg-red-700 text-white text-xs leading-none font-semibold rounded-full flex items-center justify-center tabular-nums`}
          >
            {insignia}
          </span>
        )}
      </button>
      {/* Menú desplegable del panel (contrato §1): rounded-xl, borde y shadow-lg, sin flecha ni animación */}
      {abierta && (
        <div
          id={idPanel}
          className={tactil
            ? 'absolute inset-x-3 top-full mt-2 z-50 sm:inset-x-auto sm:right-0 sm:w-96'
            : 'absolute inset-x-4 top-full mt-2 z-50 sm:inset-x-auto sm:right-0 sm:w-80'}
        >
          <div className="bg-white rounded-xl shadow-lg border border-stone-200 overflow-hidden">
            <div className={`px-4 py-3 ${acento.headerGrad} flex items-center justify-between gap-3`}>
              <div>
                <h3 className="font-semibold text-stone-900 text-sm">Notificaciones</h3>
                {cargada && !sinDatos && (
                  <p className="text-xs text-stone-500">{noLeidas > 0 ? `${noLeidas} sin leer` : 'Todas leídas'}</p>
                )}
              </div>
              {noLeidas > 0 && (
                <button
                  type="button"
                  onClick={marcarTodas}
                  className={`font-medium text-xs flex items-center gap-1 ${acento.roleText} ${tactil ? 'min-h-[40px] -mr-2 px-2 rounded-lg' : ''}`}
                >
                  <CheckCheck size={14} aria-hidden="true" />Marcar todas
                </button>
              )}
            </div>
            <div className={tactil ? 'max-h-[min(24rem,60vh)] overflow-y-auto overscroll-contain' : 'max-h-72 overflow-y-auto'}>
              {notificaciones.length === 0 && (
                sinDatos ? (
                  <div role="status" className="px-4 py-6 text-center">
                    <p className="text-xs text-stone-600">{errorCarga}</p>
                    <button
                      type="button"
                      onClick={() => void cargar()}
                      className={`mt-2 font-medium text-xs ${acento.roleText} ${tactil ? 'min-h-[40px] px-2 rounded-lg' : ''}`}
                    >
                      Reintentar
                    </button>
                  </div>
                ) : (
                  <p className="px-4 py-6 text-center text-xs text-stone-500">
                    {cargada ? 'Sin notificaciones' : 'Cargando notificaciones…'}
                  </p>
                )
              )}
              {notificaciones.map(n => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => { if (!n.leida) void marcarLeida(n.id); setAbierta(false); }}
                  className={`w-full px-4 ${tactil ? 'py-3.5' : 'py-3'} flex items-start gap-3 hover:bg-stone-50 transition-colors text-left border-b border-stone-100 last:border-b-0`}
                >
                  <span className="mt-0.5 flex-shrink-0 text-stone-500" aria-hidden="true">{getIcono(n.tipo)}</span>
                  <div className="flex-1 min-w-0">
                    <p className={`${tactil ? 'text-sm' : 'text-xs'} ${!n.leida ? 'font-semibold text-stone-900' : 'font-medium text-stone-600'}`}>
                      {!n.leida && <span className="sr-only">Sin leer: </span>}{n.titulo}
                    </p>
                    <p className={tactil ? 'text-xs text-stone-500 line-clamp-3' : 'text-xs text-stone-500 truncate'}>{n.mensaje}</p>
                    <p className="text-xs text-stone-500 mt-0.5 flex items-center gap-1"><Clock size={12} aria-hidden="true" />{formatFecha(n.created_at)}</p>
                  </div>
                  {!n.leida && <span className={`w-2 h-2 ${acento.dot} rounded-full flex-shrink-0 mt-1.5`} aria-hidden="true" />}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CampanaNotificaciones;
