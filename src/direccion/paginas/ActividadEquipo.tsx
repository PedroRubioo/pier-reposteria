import { useState, useEffect, useCallback, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  UsersRound, Bike, ClipboardList, Clock, MapPin, Timer, Package, Megaphone, History,
  CircleAlert, RefreshCw, ArrowRight
} from 'lucide-react';
import { useAutoRefresh } from '../../hooks/useAutoRefresh';
import EncabezadoPagina from '../../components/admin/EncabezadoPagina';
import { detallesLegibles, estiloEntidad, etiquetaRol, nombreActor } from '../../utils/etiquetasAuditoria';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

interface MiembroEquipo {
  id: number;
  nombre: string;
  apellido: string | null;
  rol: string;
  activo: boolean;
  ultimo_acceso: string | null;
  acciones: number;
  ultima_accion: string | null;
  entregadas: number;
  entregas_activas: number;
}

interface Movimiento {
  accion: string;
  entidad: string | null;
  entidad_id: number | null;
  detalles: string | null;
  created_at: string;
  nombre: string | null;
  apellido: string | null;
  rol: string | null;
}

interface ZonaEntrega {
  zona: string | null;
  colonia: string | null;
  pedidos: number;
}

interface KpisActividad {
  avisos_demora: number;
  clientes_atendidos_30d: number;
  pedidos_cerrados_30d: number;
  productos_movidos_30d: number;
  promos_creadas_30d: number;
}

/** Respuesta tal como llega (detalles se normaliza a texto al recibirla) */
interface RespuestaActividad {
  success: boolean;
  message?: string;
  equipo?: MiembroEquipo[];
  movimientos?: (Omit<Movimiento, 'detalles' | 'entidad_id'> & { detalles: unknown; entidad_id?: number | null })[];
  zonas?: ZonaEntrega[];
  kpis?: KpisActividad;
}

// La misma página se monta en dirección (/direccion/actividad) y en gerencia
// (/gerencia/actividad): los enlaces internos se arman con el área actual
// para no sacar a nadie de su menú.
type AreaActividad = '/direccion' | '/gerencia';

const areaDeRuta = (pathname: string): AreaActividad => (pathname.startsWith('/gerencia/') ? '/gerencia' : '/direccion');

/** Página del registro afectado, si existe en ambas áreas (el detalle de una comanda) */
const enlaceDeMovimiento = (mov: Movimiento, area: AreaActividad): string | null =>
  mov.entidad === 'comanda' && mov.entidad_id !== null ? `${area}/comandas/${mov.entidad_id}` : null;

const ROL_CHIP: Record<string, string> = {
  empleado: 'bg-pier-verde/10 text-pier-verde-oscuro',
  gerencia: 'bg-blue-50 text-blue-700',
  repartidor: 'bg-amber-50 text-amber-700',
  hornos: 'bg-orange-50 text-orange-700',
  decoracion: 'bg-pink-50 text-pink-700',
};

const haceCuanto = (fecha: string | null) => {
  if (!fecha) return 'Nunca';
  const min = Math.floor((Date.now() - new Date(fecha).getTime()) / 60000);
  if (min < 1) return 'Ahora mismo';
  if (min < 60) return `Hace ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `Hace ${h} h`;
  const d = Math.floor(h / 24);
  return `Hace ${d} día${d > 1 ? 's' : ''}`;
};

/** Mensaje para la persona: el del servidor o uno de conexión (fetch falla con TypeError en inglés) */
const textoError = (e: unknown): string =>
  e instanceof Error && !(e instanceof TypeError) && e.message
    ? e.message
    : 'No se pudo conectar con el servidor. Revisa tu conexión e intenta de nuevo.';

const ActividadEquipo = () => {
  const { pathname } = useLocation();
  const area = areaDeRuta(pathname);
  const [equipo, setEquipo] = useState<MiembroEquipo[]>([]);
  const [movimientos, setMovimientos] = useState<Movimiento[]>([]);
  const [zonas, setZonas] = useState<ZonaEntrega[]>([]);
  const [kpis, setKpis] = useState<KpisActividad | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const hayDatos = useRef(false);

  const cargar = useCallback(async (silencioso = false) => {
    if (!silencioso) {
      setCargando(true);
      setError(null);
    }
    try {
      const res = await fetch(`${API_URL}/api/reportes/actividad-equipo`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('pierreposteria_token')}` },
      });
      let data: RespuestaActividad | null;
      try {
        data = await res.json();
      } catch {
        data = null;
      }
      if (!res.ok || !data?.success) throw new Error(data?.message || 'No se pudo cargar la actividad del equipo. Intenta de nuevo.');
      setEquipo(data.equipo ?? []);
      setMovimientos((data.movimientos ?? []).map(m => ({ ...m, entidad_id: m.entidad_id ?? null, detalles: detallesLegibles(m.detalles) })));
      setZonas(data.zonas ?? []);
      setKpis(data.kpis ?? null);
      setError(null);
      hayDatos.current = true;
    } catch (e) {
      // Un refresco que falla conserva el último dato; sin datos, se avisa
      if (!hayDatos.current) setError(textoError(e));
    }
    finally { setCargando(false); }
  }, []);

  useEffect(() => { cargar(); }, [cargar]);

  // Datos al momento: la actividad se refresca sola
  useAutoRefresh(() => cargar(true), 30000);

  const encabezado = (
    <EncabezadoPagina
      titulo="Actividad del Equipo"
      subtitulo="Qué está haciendo tu equipo y cómo se mueve la operación, en vivo"
      icono={UsersRound}
      acento={area === '/gerencia' ? 'bg-blue-100 text-blue-700' : 'bg-purple-100 text-purple-700'}
    />
  );

  if (cargando) {
    return (
      <div className="space-y-6">
        <p role="status" className="sr-only">Cargando la actividad del equipo…</p>
        <div className="h-16 esqueleto" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="h-28 esqueleto" /><div className="h-28 esqueleto" /><div className="h-28 esqueleto" /><div className="h-28 esqueleto" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="h-80 esqueleto" /><div className="h-80 esqueleto" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6">
        {encabezado}
        <div role="alert" className="tarjeta-admin px-6 py-12 text-center anim-aparicion">
          <div className="mx-auto mb-4 w-14 h-14 rounded-2xl bg-red-50 text-red-500 flex items-center justify-center">
            <CircleAlert size={28} aria-hidden="true" />
          </div>
          <h3 className="text-base font-semibold text-gray-700">No pudimos cargar la actividad del equipo</h3>
          <p className="mx-auto mt-1 max-w-md text-sm text-gray-500">{error}</p>
          <button
            type="button"
            onClick={() => cargar()}
            className="mt-5 inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl text-sm font-semibold border border-gray-200 bg-white text-gray-700 hover:bg-gray-50 transition-colors presionable"
          >
            <RefreshCw size={16} aria-hidden="true" /> Reintentar
          </button>
        </div>
      </div>
    );
  }

  const maxZona = zonas.length > 0 ? Math.max(...zonas.map(z => z.pedidos)) : 1;

  return (
    <div className="space-y-6">
      {encabezado}

      {/* KPIs de operación */}
      {kpis && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 lista-escalonada">
          {[
            { icon: UsersRound, val: kpis.clientes_atendidos_30d, label: 'Clientes atendidos (30 días)', color: 'bg-purple-50 text-purple-600' },
            { icon: ClipboardList, val: kpis.pedidos_cerrados_30d, label: 'Pedidos cerrados (30 días)', color: 'bg-green-50 text-green-600' },
            { icon: Package, val: kpis.productos_movidos_30d, label: 'Productos con movimiento (30 días)', color: 'bg-blue-50 text-blue-600' },
            { icon: Timer, val: kpis.avisos_demora, label: 'Avisos de demora enviados', color: 'bg-amber-50 text-amber-600' },
          ].map((k, i) => (
            <div key={i} className="tarjeta-admin tarjeta-admin-hover p-5">
              <div className={`w-10 h-10 ${k.color.split(' ')[0]} rounded-lg flex items-center justify-center mb-3`}>
                <k.icon size={20} className={k.color.split(' ')[1]} />
              </div>
              <p className="text-2xl font-bold text-gray-800">{k.val}</p>
              <p className="text-xs text-gray-500 mt-1">{k.label}</p>
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Equipo */}
        <div className="tarjeta-admin p-5 anim-aparicion">
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 mb-1">
            <h3 className="font-bold text-gray-800">Tu equipo</h3>
            {kpis && <span className="text-xs text-gray-400"><Megaphone size={11} className="inline mr-1" />{kpis.promos_creadas_30d} promociones creadas (30 días)</span>}
          </div>
          <p className="text-xs text-gray-500 mb-4">Último acceso, movimientos registrados y entregas por persona.</p>
          {equipo.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-10">Aún no hay personal registrado</p>
          ) : (
            <div className="space-y-2 lista-escalonada">
              {equipo.map(m => (
                <div key={m.id} className={`flex items-center justify-between gap-3 rounded-xl border border-gray-100 p-3 ${!m.activo ? 'opacity-60' : ''}`}>
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 bg-gradient-to-br from-[#2d1b4e] to-[#5a3d7a] rounded-lg flex items-center justify-center text-white text-[10px] font-bold flex-shrink-0">
                      {m.nombre.charAt(0)}{m.apellido?.charAt(0) || ''}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-gray-800 truncate">{m.nombre} {m.apellido || ''}</p>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold capitalize ${ROL_CHIP[m.rol] || 'bg-gray-100 text-gray-600'}`}>{etiquetaRol(m.rol)}</span>
                        <span className="text-[10px] text-gray-400 flex items-center gap-1"><Clock size={9} /> {haceCuanto(m.ultimo_acceso)}</span>
                      </div>
                    </div>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="text-sm font-bold text-gray-800">{m.rol === 'repartidor' ? m.entregadas : m.acciones}</p>
                    <p className="text-[10px] text-gray-400">
                      {m.rol === 'repartidor' ? `entrega${m.entregadas !== 1 ? 's' : ''}${m.entregas_activas > 0 ? ` · ${m.entregas_activas} activa${m.entregas_activas > 1 ? 's' : ''}` : ''}` : `movimiento${m.acciones !== 1 ? 's' : ''}`}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Zonas con más entregas */}
        <div className="tarjeta-admin p-5 anim-aparicion">
          <h3 className="font-bold text-gray-800 mb-1">Zonas con más entregas</h3>
          <p className="text-xs text-gray-500 mb-4">Colonias y comunidades a donde más se envía (pedidos a domicilio no cancelados).</p>
          {zonas.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-10">Aún no hay entregas a domicilio registradas</p>
          ) : (
            <div className="space-y-2.5">
              {zonas.map((z, i) => (
                <div key={i} className="flex items-center gap-3">
                  <span className="w-40 text-sm text-gray-600 truncate flex-shrink-0 flex items-center gap-1.5">
                    <MapPin size={12} className="text-purple-400 flex-shrink-0" />{z.colonia || 'Sin colonia'}
                  </span>
                  <span className="w-8 text-sm font-bold text-gray-800 text-right flex-shrink-0">{z.pedidos}</span>
                  <div className="flex-1 h-2.5 bg-pier-arena rounded-full overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-pier-verde-claro to-pier-verde rounded-full"
                      style={{ width: `${Math.round((z.pedidos / maxZona) * 100)}%` }} />
                  </div>
                </div>
              ))}
            </div>
          )}
          <p className="text-[11px] text-gray-400 mt-4 pt-3 border-t border-gray-100">
            <Bike size={11} className="inline mr-1" />Los avisos de demora quedan registrados con su destino, así verás a qué zonas se avisa más seguido.
          </p>
        </div>
      </div>

      {/* Últimos movimientos */}
      <div className="tarjeta-admin p-5 anim-aparicion">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 mb-1">
          <h3 className="font-bold text-gray-800 flex items-center gap-2"><History size={16} className="text-purple-500" /> Últimos movimientos del equipo</h3>
          {/* La bitácora completa (Reportes y Auditoría) solo existe en dirección */}
          {area === '/direccion' && (
            <Link
              to="/direccion/reportes?vista=auditoria"
              className="inline-flex items-center gap-1 rounded text-xs font-semibold text-purple-700 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-400"
            >
              Ver la bitácora completa <ArrowRight size={12} aria-hidden="true" />
            </Link>
          )}
        </div>
        <p className="text-xs text-gray-500 mb-4">Productos, promociones, estados de pedido, aprobaciones y avisos — con quién lo hizo.</p>
        {movimientos.length === 0 ? (
          <div className="text-center py-10">
            <History size={40} className="mx-auto text-gray-300 mb-3" />
            <p className="text-sm text-gray-500 font-medium">Aún no hay movimientos registrados</p>
            <p className="text-xs text-gray-400 mt-1">Se registran automáticamente desde hoy: crea un producto, cambia el estado de un pedido o avisa una demora y aparecerá aquí.</p>
          </div>
        ) : (
          <ul className="divide-y divide-gray-50 lista-escalonada">
            {movimientos.map((mov, i) => {
              const estilo = estiloEntidad(mov.entidad);
              const IconoEntidad = estilo.icono;
              const enlace = enlaceDeMovimiento(mov, area);
              return (
                <li key={i} className="flex items-start justify-between gap-3 py-2.5">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-gray-800 break-words">
                      <b>{nombreActor(mov.nombre, mov.apellido)}</b>
                      <span className="text-gray-600"> · {mov.accion}</span>
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 min-w-0">
                      <span className={`inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full font-semibold flex-shrink-0 ${estilo.chip}`}>
                        <IconoEntidad size={10} aria-hidden="true" />{estilo.etiqueta}
                      </span>
                      {/* Detalles: hasta dos líneas en el teléfono (ahí no hay title al pasar el cursor), una en pantallas anchas */}
                      {enlace ? (
                        <Link
                          to={enlace}
                          aria-label={mov.detalles ? `Abrir comanda: ${mov.detalles}` : undefined}
                          className="min-w-0 max-w-full line-clamp-2 sm:line-clamp-1 break-words rounded text-xs text-gray-700 underline decoration-gray-300 underline-offset-2 hover:decoration-gray-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-400"
                        >
                          {mov.detalles ?? 'Ver comanda'}
                        </Link>
                      ) : mov.detalles && (
                        <span className="min-w-0 max-w-full line-clamp-2 sm:line-clamp-1 break-words text-xs text-gray-500" title={mov.detalles}>{mov.detalles}</span>
                      )}
                    </div>
                  </div>
                  <span className="text-[11px] text-gray-400 flex-shrink-0 mt-0.5">{haceCuanto(mov.created_at)}</span>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
};

export default ActividadEquipo;
