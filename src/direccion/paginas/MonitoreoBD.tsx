import { useState, useEffect, useCallback } from 'react';
import {
  Activity, BarChart3, Search, RefreshCw, Check, X, AlertCircle,
  Zap, HardDrive, TrendingUp, Table2,
  PlayCircle, Clock, Gauge, AlertTriangle, Copy, Layers, Trash2,
  BarChart2, Server, Wind
} from 'lucide-react';

// â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
// TIPOS
// â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
interface Resumen {
  tamano_bd: string;
  conexiones: { activas: number; inactivas: number; total: number };
  total_tablas: number;
  total_indices: number;
  top_tablas: { tabla: string; filas_estimadas: string }[];
  cache_hit_ratio: number;
}

interface QueryActiva {
  pid: number;
  usuario: string;
  estado: string;
  query: string;
  backend_start: string;
  query_start: string | null;
  state_change: string | null;
  wait_event_type: string | null;
  wait_event: string | null;
  duracion_seg: number;
  ip_cliente: string | null;
}

interface EstadisticaTabla {
  tabla: string;
  filas_vivas: string;
  filas_muertas: string;
  escaneos_seq: string;
  escaneos_idx: string;
  inserciones: string;
  actualizaciones: string;
  eliminaciones: string;
  last_vacuum: string | null;
  last_autovacuum: string | null;
  last_analyze: string | null;
  last_autoanalyze: string | null;
  tamano_total: string;
  tamano_bytes: string;
  pct_idx_uso: string;
}

interface Indice {
  tabla: string;
  indice: string;
  escaneos: string;
  tuplas_leidas: string;
  tuplas_obtenidas: string;
  tamano: string;
  tamano_bytes: string;
  es_unico: boolean;
  es_primary: boolean;
  definicion: string;
}

interface ExplainResultado {
  plan_texto: string[];
  tiempo_planificacion: number;
  tiempo_ejecucion: number;
  nodo_raiz: {
    tipo: string;
    costo_total: number;
    filas_estimadas: number;
    filas_reales: number;
    tiempo_real: number;
  } | null;
}

interface QueryEjemplo {
  nombre: string;
  query: string;
  descripcion: string;
}

interface TamanoTabla {
  tabla: string;
  tamano_total: string;
  tamano_datos: string;
  tamano_indices: string;
  bytes_total: string;
}

interface VacuumTabla {
  tabla: string;
  filas_vivas: string;
  filas_muertas: string;
  pct_muertas: string;
  last_vacuum: string | null;
  last_autovacuum: string | null;
  last_analyze: string | null;
  last_autoanalyze: string | null;
  vacuum_count: string;
  autovacuum_count: string;
  analyze_count: string;
  autoanalyze_count: string;
  escaneos_seq: string;
  escaneos_idx: string;
  estado: 'ok' | 'atencion' | 'critico';
}

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

// â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
// COMPONENTES SVG â€” GrÃ¡ficas
// â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•

function DonutChart({ value, max, label, color, size = 120 }: { value: number; max: number; label: string; color: string; size?: number }) {
  const radius = (size - 16) / 2;
  const circumference = 2 * Math.PI * radius;
  const pct = max > 0 ? Math.min(value / max, 1) : 0;
  const offset = circumference - pct * circumference;

  return (
    <div className="flex flex-col items-center">
      <div className="relative">
        <svg width={size} height={size} className="transform -rotate-90">
          <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="#f1f5f9" strokeWidth="10" />
          <circle
            cx={size / 2} cy={size / 2} r={radius} fill="none"
            stroke={color} strokeWidth="10" strokeLinecap="round"
            strokeDasharray={circumference} strokeDashoffset={offset}
            className="transition-all duration-1000 ease-out"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-bold text-gray-800">{max > 0 ? `${Math.round(pct * 100)}%` : 'â€”'}</span>
        </div>
      </div>
      <p className="text-xs text-gray-500 mt-2 font-medium text-center">{label}</p>
    </div>
  );
}

function HorizontalBarChart({ data, maxValue }: { data: { label: string; value: number; color: string }[]; maxValue: number }) {
  return (
    <div className="space-y-2.5">
      {data.map((item, i) => (
        <div key={i} className="flex items-center gap-3">
          <span className="text-xs text-gray-600 w-32 truncate font-mono" title={item.label}>{item.label}</span>
          <div className="flex-1 bg-gray-100 rounded-full h-5 overflow-hidden relative">
            <div
              className="h-full rounded-full transition-all duration-700 ease-out"
              style={{ width: `${maxValue > 0 ? Math.max((item.value / maxValue) * 100, 1.5) : 0}%`, background: item.color }}
            />
            <span className="absolute inset-0 flex items-center justify-end pr-2 text-[10px] font-semibold text-gray-600">
              {item.value.toLocaleString()}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}

function MiniStat({ icon: Icon, label, value, sub, accent }: {
  icon: typeof Activity; label: string; value: string | number; sub?: string; accent?: string;
}) {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-center gap-2 mb-2">
        <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${accent || 'bg-purple-50'}`}>
          <Icon size={16} className={accent ? 'text-white' : 'text-purple-600'} />
        </div>
        <span className="text-[11px] uppercase tracking-wider text-gray-400 font-semibold">{label}</span>
      </div>
      <p className="text-2xl font-bold text-gray-800">{value}</p>
      {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
    </div>
  );
}

// â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
// COLORES DE ESTADO
// â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
const ESTADO_CONFIG: Record<string, { label: string; dot: string; bg: string; text: string }> = {
  active: { label: 'Activa', dot: 'bg-emerald-500', bg: 'bg-emerald-50', text: 'text-emerald-700' },
  idle: { label: 'Inactiva', dot: 'bg-gray-400', bg: 'bg-gray-50', text: 'text-gray-600' },
  'idle in transaction': { label: 'En transacciÃ³n', dot: 'bg-amber-500', bg: 'bg-amber-50', text: 'text-amber-700' },
  'idle in transaction (aborted)': { label: 'TX abortada', dot: 'bg-red-500', bg: 'bg-red-50', text: 'text-red-700' },
  disabled: { label: 'Deshabilitada', dot: 'bg-gray-300', bg: 'bg-gray-50', text: 'text-gray-500' }
};

const VACUUM_ESTADO: Record<string, { label: string; color: string; bg: string }> = {
  ok: { label: 'OK', color: 'text-emerald-700', bg: 'bg-emerald-50 border-emerald-200' },
  atencion: { label: 'AtenciÃ³n', color: 'text-amber-700', bg: 'bg-amber-50 border-amber-200' },
  critico: { label: 'CrÃ­tico', color: 'text-red-700', bg: 'bg-red-50 border-red-200' }
};

// â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
// COMPONENTE PRINCIPAL
// â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
export default function MonitoreoBD() {
  const [toast, setToast] = useState<{ msg: string; tipo: 'exito' | 'error' } | null>(null);
  const [seccionAbierta, setSeccionAbierta] = useState<string>('resumen');

  const [resumen, setResumen] = useState<Resumen | null>(null);
  const [queries, setQueries] = useState<QueryActiva[]>([]);
  const [tablas, setTablas] = useState<EstadisticaTabla[]>([]);
  const [indices, setIndices] = useState<Indice[]>([]);
  const [indicesSinUsar, setIndicesSinUsar] = useState(0);
  const [tamanos, setTamanos] = useState<TamanoTabla[]>([]);
  const [vacuumTablas, setVacuumTablas] = useState<VacuumTabla[]>([]);

  const [cargandoQueries, setCargandoQueries] = useState(false);
  const [cargandoTablas, setCargandoTablas] = useState(false);
  const [cargandoIndices, setCargandoIndices] = useState(false);
  const [cargandoVacuum, setCargandoVacuum] = useState(false);
  const [ejecutandoVacuum, setEjecutandoVacuum] = useState<string | null>(null);
  const [ejecutandoAnalyze, setEjecutandoAnalyze] = useState<string | null>(null);

  const [queryExplain, setQueryExplain] = useState('');
  const [ejecutandoExplain, setEjecutandoExplain] = useState(false);
  const [explainResult, setExplainResult] = useState<ExplainResultado | null>(null);
  const [queryEjemplos, setQueryEjemplos] = useState<QueryEjemplo[]>([]);

  const [autoRefresh, setAutoRefresh] = useState(false);
  const [ultimaActualizacion, setUltimaActualizacion] = useState<Date | null>(null);

  const [filtroEstadoQuery, setFiltroEstadoQuery] = useState<string>('todos');
  const [filtroIndice, setFiltroIndice] = useState<'todos' | 'sin_usar' | 'primary' | 'unique'>('todos');
  const [ordenTablas, setOrdenTablas] = useState<'tamano' | 'filas' | 'operaciones'>('tamano');

  const mostrarToast = (msg: string, tipo: 'exito' | 'error') => {
    setToast({ msg, tipo });
    setTimeout(() => setToast(null), 4000);
  };

  const getToken = () => localStorage.getItem('pierreposteria_token');
  const headers = () => ({ 'Authorization': `Bearer ${getToken()}`, 'Content-Type': 'application/json' });

  useEffect(() => { cargarResumen(); cargarQueryEjemplos(); }, []);

  useEffect(() => {
    if (!autoRefresh) return;
    const interval = setInterval(() => { cargarResumen(); if (seccionAbierta === 'queries') cargarQueries(); }, 10000);
    return () => clearInterval(interval);
  }, [autoRefresh, seccionAbierta]);

  const cargarResumen = async () => {
    try {
      const res = await fetch(`${API_URL}/api/monitoreo/resumen`, { headers: headers() });
      const data = await res.json();
      if (data.success) { setResumen(data.resumen); setUltimaActualizacion(new Date()); }
    } catch { /* silencioso */ }
  };

  const cargarQueries = useCallback(async () => {
    setCargandoQueries(true);
    try { const res = await fetch(`${API_URL}/api/monitoreo/queries-activas`, { headers: headers() }); const data = await res.json(); if (data.success) setQueries(data.queries); }
    catch { mostrarToast('Error al cargar queries', 'error'); }
    finally { setCargandoQueries(false); }
  }, []);

  const cargarTablas = async () => {
    setCargandoTablas(true);
    try {
      const [t, s] = await Promise.all([fetch(`${API_URL}/api/monitoreo/tablas`, { headers: headers() }), fetch(`${API_URL}/api/monitoreo/tamanos`, { headers: headers() })]);
      const td = await t.json(); const sd = await s.json();
      if (td.success) setTablas(td.tablas); if (sd.success) setTamanos(sd.tablas);
    } catch { mostrarToast('Error al cargar tablas', 'error'); } finally { setCargandoTablas(false); }
  };

  const cargarIndices = async () => {
    setCargandoIndices(true);
    try { const res = await fetch(`${API_URL}/api/monitoreo/indices`, { headers: headers() }); const data = await res.json(); if (data.success) { setIndices(data.indices); setIndicesSinUsar(data.indices_sin_usar); } }
    catch { mostrarToast('Error al cargar Ã­ndices', 'error'); } finally { setCargandoIndices(false); }
  };

  const cargarVacuum = async () => {
    setCargandoVacuum(true);
    try { const res = await fetch(`${API_URL}/api/monitoreo/vacuum-status`, { headers: headers() }); const data = await res.json(); if (data.success) setVacuumTablas(data.tablas); }
    catch { mostrarToast('Error al cargar VACUUM', 'error'); } finally { setCargandoVacuum(false); }
  };

  const cargarQueryEjemplos = async () => {
    try { const res = await fetch(`${API_URL}/api/monitoreo/queries-ejemplo`, { headers: headers() }); const data = await res.json(); if (data.success) setQueryEjemplos(data.ejemplos); } catch { /* silencioso */ }
  };

  const ejecutarExplain = async () => {
    if (!queryExplain.trim()) { mostrarToast('Escribe una consulta SELECT', 'error'); return; }
    setEjecutandoExplain(true); setExplainResult(null);
    try {
      const res = await fetch(`${API_URL}/api/monitoreo/explain`, { method: 'POST', headers: headers(), body: JSON.stringify({ query: queryExplain.trim() }) });
      const data = await res.json();
      if (data.success) { setExplainResult(data.resultado); mostrarToast('EXPLAIN ANALYZE ejecutado', 'exito'); }
      else mostrarToast(data.message || 'Error', 'error');
    } catch { mostrarToast('Error de conexiÃ³n', 'error'); } finally { setEjecutandoExplain(false); }
  };

  const ejecutarVacuumTabla = async (tabla?: string) => {
    setEjecutandoVacuum(tabla || '__todas__');
    try {
      const res = await fetch(`${API_URL}/api/monitoreo/vacuum`, { method: 'POST', headers: headers(), body: JSON.stringify({ tabla: tabla || null }) });
      const data = await res.json();
      if (data.success) { mostrarToast(data.message, 'exito'); cargarVacuum(); } else mostrarToast(data.message, 'error');
    } catch { mostrarToast('Error al ejecutar VACUUM', 'error'); } finally { setEjecutandoVacuum(null); }
  };

  const ejecutarAnalyzeTabla = async (tabla?: string) => {
    setEjecutandoAnalyze(tabla || '__todas__');
    try {
      const res = await fetch(`${API_URL}/api/monitoreo/analyze`, { method: 'POST', headers: headers(), body: JSON.stringify({ tabla: tabla || null }) });
      const data = await res.json();
      if (data.success) { mostrarToast(data.message, 'exito'); cargarVacuum(); } else mostrarToast(data.message, 'error');
    } catch { mostrarToast('Error al ejecutar ANALYZE', 'error'); } finally { setEjecutandoAnalyze(null); }
  };

  const copiarAlPortapapeles = (texto: string) => { navigator.clipboard.writeText(texto); mostrarToast('Copiado', 'exito'); };

  const formatearFecha = (fecha: string | null) => {
    if (!fecha) return 'Nunca';
    return new Date(fecha).toLocaleString('es-MX', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
  };

  const formatearDuracion = (seg: number) => {
    if (seg < 1) return '<1s'; if (seg < 60) return `${seg}s`;
    if (seg < 3600) return `${Math.floor(seg / 60)}m ${seg % 60}s`;
    return `${Math.floor(seg / 3600)}h ${Math.floor((seg % 3600) / 60)}m`;
  };

  const queriesFiltradas = queries.filter(q => filtroEstadoQuery === 'todos' || q.estado === filtroEstadoQuery);
  const indicesFiltrados = indices.filter(idx => {
    if (filtroIndice === 'sin_usar') return parseInt(idx.escaneos) === 0 && !idx.es_primary && !idx.es_unico;
    if (filtroIndice === 'primary') return idx.es_primary;
    if (filtroIndice === 'unique') return idx.es_unico;
    return true;
  });
  const tablasOrdenadas = [...tablas].sort((a, b) => {
    if (ordenTablas === 'tamano') return parseInt(b.tamano_bytes) - parseInt(a.tamano_bytes);
    if (ordenTablas === 'filas') return parseInt(b.filas_vivas) - parseInt(a.filas_vivas);
    return (parseInt(b.inserciones) + parseInt(b.actualizaciones) + parseInt(b.eliminaciones)) - (parseInt(a.inserciones) + parseInt(a.actualizaciones) + parseInt(a.eliminaciones));
  });

  const secciones = [
    { id: 'resumen', label: 'Dashboard', icon: Gauge },
    { id: 'queries', label: 'Queries Activas', icon: Activity },
    { id: 'tablas', label: 'Tablas', icon: Table2 },
    { id: 'indices', label: 'Ãndices', icon: Layers },
    { id: 'explain', label: 'EXPLAIN ANALYZE', icon: Search },
    { id: 'vacuum', label: 'VACUUM & ANALYZE', icon: Wind },
  ];

  const abrirSeccion = (id: string) => {
    setSeccionAbierta(id);
    if (id === 'queries' && queries.length === 0) cargarQueries();
    if (id === 'tablas' && tablas.length === 0) cargarTablas();
    if (id === 'indices' && indices.length === 0) cargarIndices();
    if (id === 'vacuum' && vacuumTablas.length === 0) cargarVacuum();
  };

  const topTablasChart = resumen?.top_tablas.map((t, i) => ({
    label: t.tabla.replace('tbl', ''), value: parseInt(t.filas_estimadas) || 0,
    color: ['#7c3aed', '#a855f7', '#c084fc', '#d8b4fe', '#ede9fe'][i] || '#e2e8f0'
  })) || [];

  return (
    <div className="space-y-6 pb-8">
      {/* â”€â”€ ENCABEZADO â”€â”€ */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-600 to-violet-700 flex items-center justify-center shadow-lg shadow-purple-200">
              <Gauge size={22} className="text-white" />
            </div>
            Monitoreo de Rendimiento
          </h1>
          <p className="text-gray-500 mt-1 text-sm">
            PostgreSQL en Neon â€” Esquema <code className="px-1.5 py-0.5 bg-purple-50 text-purple-700 rounded text-xs font-mono">core</code>
            {ultimaActualizacion && (
              <span className="ml-3 text-xs text-gray-400"><Clock size={11} className="inline mr-1" />{ultimaActualizacion.toLocaleTimeString('es-MX')}</span>
            )}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={() => setAutoRefresh(!autoRefresh)}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium border transition-all ${autoRefresh ? 'bg-emerald-50 border-emerald-200 text-emerald-700 shadow-sm shadow-emerald-100' : 'bg-white border-gray-200 text-gray-500 hover:bg-gray-50'}`}>
            <div className={`w-2 h-2 rounded-full ${autoRefresh ? 'bg-emerald-500 animate-pulse' : 'bg-gray-300'}`} />
            Auto-refresh {autoRefresh ? 'ON' : 'OFF'}
          </button>
          <button onClick={cargarResumen}
            className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-purple-600 to-violet-600 text-white rounded-xl text-sm font-medium hover:from-purple-700 hover:to-violet-700 transition-all shadow-sm shadow-purple-200">
            <RefreshCw size={15} /> Actualizar
          </button>
        </div>
      </div>

      {/* â”€â”€ NAV TABS â”€â”€ */}
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {secciones.map((sec) => (
          <button key={sec.id} onClick={() => abrirSeccion(sec.id)}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium whitespace-nowrap transition-all ${seccionAbierta === sec.id ? 'bg-purple-600 text-white shadow-md shadow-purple-200' : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'}`}>
            <sec.icon size={16} />{sec.label}
          </button>
        ))}
      </div>

      {/* â•â•â•â•â•â•â•â•â•â• DASHBOARD GENERAL â•â•â•â•â•â•â•â•â•â• */}
      {seccionAbierta === 'resumen' && resumen && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            <MiniStat icon={HardDrive} label="TamaÃ±o BD" value={resumen.tamano_bd} />
            <MiniStat icon={Activity} label="Conexiones" value={`${resumen.conexiones.activas}/${resumen.conexiones.total}`} sub={`${resumen.conexiones.inactivas} inactivas`} />
            <MiniStat icon={Table2} label="Tablas" value={resumen.total_tablas} />
            <MiniStat icon={Layers} label="Ãndices" value={resumen.total_indices} />
            <MiniStat icon={Zap} label="Cache Hit" value={`${resumen.cache_hit_ratio}%`} sub={resumen.cache_hit_ratio >= 90 ? 'Excelente' : 'Revisar'} accent={resumen.cache_hit_ratio >= 90 ? 'bg-emerald-500' : 'bg-amber-500'} />
            <MiniStat icon={TrendingUp} label="Top Tabla" value={resumen.top_tablas[0]?.tabla.replace('tbl', '') || 'â€”'} sub={`${resumen.top_tablas[0]?.filas_estimadas || 0} filas`} />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm flex flex-col items-center">
              <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center gap-2"><Zap size={16} className="text-purple-500" /> Eficiencia de CachÃ©</h3>
              <DonutChart value={resumen.cache_hit_ratio} max={100} label="Hit Rate â€” consultas desde memoria" color="#7c3aed" size={140} />
            </div>
            <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm flex flex-col items-center">
              <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center gap-2"><Server size={16} className="text-emerald-500" /> Pool de Conexiones</h3>
              <DonutChart value={resumen.conexiones.activas} max={Math.max(resumen.conexiones.total, 1)} label="Activas / Total" color="#10b981" size={140} />
              <div className="flex items-center gap-4 mt-2 text-xs text-gray-500">
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-500" />{resumen.conexiones.activas} activas</span>
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-gray-300" />{resumen.conexiones.inactivas} idle</span>
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
              <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center gap-2"><BarChart2 size={16} className="text-violet-500" /> Top 5 Tablas por Filas</h3>
              {topTablasChart.length > 0 ? <HorizontalBarChart data={topTablasChart} maxValue={Math.max(...topTablasChart.map(t => t.value), 1)} /> : <p className="text-sm text-gray-400 text-center py-8">Sin datos</p>}
            </div>
          </div>
        </div>
      )}
      {seccionAbierta === 'resumen' && !resumen && (
        <div className="flex items-center justify-center py-20 text-gray-400"><RefreshCw size={24} className="animate-spin mr-3" /> Cargando dashboard...</div>
      )}

      {/* â•â•â•â•â•â•â•â•â•â• QUERIES ACTIVAS â•â•â•â•â•â•â•â•â•â• */}
      {seccionAbierta === 'queries' && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 bg-gray-50/50">
            <div className="flex items-center gap-3">
              <Activity size={18} className="text-purple-600" />
              <span className="font-semibold text-gray-700">pg_stat_activity</span>
              <select value={filtroEstadoQuery} onChange={(e) => setFiltroEstadoQuery(e.target.value)}
                className="text-sm border border-gray-200 rounded-lg px-3 py-1.5 text-gray-600 focus:outline-none focus:ring-2 focus:ring-purple-200 bg-white">
                <option value="todos">Todos ({queries.length})</option>
                <option value="active">Activas</option>
                <option value="idle">Inactivas</option>
                <option value="idle in transaction">En transacciÃ³n</option>
              </select>
            </div>
            <button onClick={cargarQueries} disabled={cargandoQueries} className="flex items-center gap-1.5 text-sm text-purple-600 hover:text-purple-800 disabled:opacity-50 font-medium">
              <RefreshCw size={14} className={cargandoQueries ? 'animate-spin' : ''} /> Recargar
            </button>
          </div>
          <div className="p-6">
            {cargandoQueries ? (
              <div className="flex items-center justify-center py-16 text-gray-400"><RefreshCw size={20} className="animate-spin mr-2" /> Cargando...</div>
            ) : queriesFiltradas.length === 0 ? (
              <div className="text-center py-16 text-gray-400"><Activity size={44} className="mx-auto mb-3 opacity-30" /><p className="text-sm">Sin conexiones</p></div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead><tr className="text-left text-[11px] text-gray-400 uppercase tracking-wider border-b border-gray-100">
                    <th className="pb-3 pr-4 font-semibold">PID</th><th className="pb-3 pr-4 font-semibold">Estado</th><th className="pb-3 pr-4 font-semibold">Usuario</th>
                    <th className="pb-3 pr-4 font-semibold">DuraciÃ³n</th><th className="pb-3 pr-4 font-semibold">Wait Event</th><th className="pb-3 font-semibold">Query</th>
                  </tr></thead>
                  <tbody className="divide-y divide-gray-50">
                    {queriesFiltradas.map((q) => {
                      const ec = ESTADO_CONFIG[q.estado] || ESTADO_CONFIG['disabled'];
                      return (
                        <tr key={q.pid} className="hover:bg-purple-50/30 transition-colors">
                          <td className="py-3 pr-4 font-mono text-xs text-gray-500">{q.pid}</td>
                          <td className="py-3 pr-4">
                            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium ${ec.bg} ${ec.text}`}>
                              <span className={`w-1.5 h-1.5 rounded-full ${ec.dot}`} />{ec.label}
                            </span>
                          </td>
                          <td className="py-3 pr-4 text-gray-700 text-sm">{q.usuario || 'â€”'}</td>
                          <td className="py-3 pr-4">
                            {q.estado === 'active' && q.duracion_seg > 0 ? (
                              <span className={`font-mono text-xs px-2 py-0.5 rounded ${q.duracion_seg > 30 ? 'bg-red-100 text-red-700 font-bold' : q.duracion_seg > 5 ? 'bg-amber-100 text-amber-700' : 'text-gray-600'}`}>{formatearDuracion(q.duracion_seg)}</span>
                            ) : <span className="text-gray-300 text-xs">â€”</span>}
                          </td>
                          <td className="py-3 pr-4 text-xs text-gray-400">{q.wait_event_type ? `${q.wait_event_type}: ${q.wait_event}` : 'â€”'}</td>
                          <td className="py-3 max-w-sm">
                            <div className="group relative">
                              <code className="text-xs text-gray-600 block truncate max-w-[350px] bg-gray-50 px-2 py-1 rounded">{q.query || 'â€”'}</code>
                              {q.query && <button onClick={() => copiarAlPortapapeles(q.query)} className="absolute -top-1 -right-1 opacity-0 group-hover:opacity-100 transition-opacity p-1 bg-white border rounded-lg shadow-sm" title="Copiar"><Copy size={11} className="text-gray-400" /></button>}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* â•â•â•â•â•â•â•â•â•â• TABLAS â•â•â•â•â•â•â•â•â•â• */}
      {seccionAbierta === 'tablas' && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 bg-gray-50/50">
              <div className="flex items-center gap-3">
                <Table2 size={18} className="text-purple-600" />
                <span className="font-semibold text-gray-700">pg_stat_user_tables</span>
                <div className="flex gap-1 ml-2">
                  {(['tamano', 'filas', 'operaciones'] as const).map((o) => (
                    <button key={o} onClick={() => setOrdenTablas(o)} className={`text-xs px-2.5 py-1 rounded-lg transition-colors ${ordenTablas === o ? 'bg-purple-100 text-purple-700 font-semibold' : 'text-gray-400 hover:text-gray-600'}`}>
                      {o === 'tamano' ? 'TamaÃ±o' : o === 'filas' ? 'Filas' : 'Ops'}
                    </button>
                  ))}
                </div>
              </div>
              <button onClick={cargarTablas} disabled={cargandoTablas} className="flex items-center gap-1.5 text-sm text-purple-600 hover:text-purple-800 disabled:opacity-50 font-medium">
                <RefreshCw size={14} className={cargandoTablas ? 'animate-spin' : ''} /> Recargar
              </button>
            </div>
            <div className="p-6">
              {cargandoTablas ? (
                <div className="flex items-center justify-center py-16 text-gray-400"><RefreshCw size={20} className="animate-spin mr-2" /> Cargando...</div>
              ) : tablasOrdenadas.length === 0 ? (
                <div className="text-center py-16 text-gray-400"><Table2 size={44} className="mx-auto mb-3 opacity-30" /><p className="text-sm">Sin tablas</p></div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead><tr className="text-left text-[11px] text-gray-400 uppercase tracking-wider border-b border-gray-100">
                      <th className="pb-3 pr-4 font-semibold">Tabla</th><th className="pb-3 pr-4 font-semibold text-right">TamaÃ±o</th>
                      <th className="pb-3 pr-4 font-semibold text-right">Filas</th><th className="pb-3 pr-4 font-semibold text-right">Dead</th>
                      <th className="pb-3 pr-4 font-semibold text-right">Seq</th><th className="pb-3 pr-4 font-semibold text-right">Idx</th>
                      <th className="pb-3 pr-4 font-semibold text-right">% Idx</th><th className="pb-3 pr-4 font-semibold text-right">INS</th>
                      <th className="pb-3 pr-4 font-semibold text-right">UPD</th><th className="pb-3 font-semibold text-right">DEL</th>
                    </tr></thead>
                    <tbody className="divide-y divide-gray-50">
                      {tablasOrdenadas.map((t) => {
                        const pctIdx = parseFloat(t.pct_idx_uso); const dead = parseInt(t.filas_muertas);
                        return (
                          <tr key={t.tabla} className="hover:bg-purple-50/30 transition-colors">
                            <td className="py-3 pr-4"><span className="font-mono text-xs font-semibold text-purple-700">{t.tabla}</span></td>
                            <td className="py-3 pr-4 text-right font-mono text-xs text-gray-600">{t.tamano_total}</td>
                            <td className="py-3 pr-4 text-right font-mono text-xs text-gray-700 font-semibold">{parseInt(t.filas_vivas).toLocaleString()}</td>
                            <td className="py-3 pr-4 text-right"><span className={`font-mono text-xs ${dead > 100 ? 'text-amber-600 font-semibold' : 'text-gray-300'}`}>{dead.toLocaleString()}</span></td>
                            <td className="py-3 pr-4 text-right font-mono text-xs text-gray-500">{parseInt(t.escaneos_seq).toLocaleString()}</td>
                            <td className="py-3 pr-4 text-right font-mono text-xs text-gray-500">{parseInt(t.escaneos_idx).toLocaleString()}</td>
                            <td className="py-3 pr-4 text-right">
                              <span className={`text-xs font-mono font-semibold px-1.5 py-0.5 rounded ${pctIdx >= 80 ? 'bg-emerald-50 text-emerald-700' : pctIdx >= 50 ? 'bg-amber-50 text-amber-700' : pctIdx > 0 ? 'bg-red-50 text-red-700' : 'text-gray-300'}`}>{pctIdx > 0 ? `${pctIdx}%` : 'â€”'}</span>
                            </td>
                            <td className="py-3 pr-4 text-right font-mono text-xs text-gray-400">{parseInt(t.inserciones).toLocaleString()}</td>
                            <td className="py-3 pr-4 text-right font-mono text-xs text-gray-400">{parseInt(t.actualizaciones).toLocaleString()}</td>
                            <td className="py-3 text-right font-mono text-xs text-gray-400">{parseInt(t.eliminaciones).toLocaleString()}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
          {tamanos.length > 0 && (
            <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
              <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center gap-2"><HardDrive size={16} className="text-purple-500" /> DistribuciÃ³n de Almacenamiento</h3>
              <HorizontalBarChart data={tamanos.slice(0, 12).map((t, i) => ({ label: t.tabla.replace('tbl', ''), value: parseInt(t.bytes_total), color: i < 3 ? '#7c3aed' : i < 6 ? '#a855f7' : '#c084fc' }))} maxValue={Math.max(parseInt(tamanos[0]?.bytes_total || '1'), 1)} />
            </div>
          )}
        </div>
      )}

      {/* â•â•â•â•â•â•â•â•â•â• ÃNDICES â•â•â•â•â•â•â•â•â•â• */}
      {seccionAbierta === 'indices' && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 bg-gray-50/50">
            <div className="flex items-center gap-3">
              <Layers size={18} className="text-purple-600" />
              <span className="font-semibold text-gray-700">pg_stat_user_indexes</span>
              <div className="flex gap-1 ml-2">
                {(['todos', 'sin_usar', 'primary', 'unique'] as const).map((f) => (
                  <button key={f} onClick={() => setFiltroIndice(f)} className={`text-xs px-2.5 py-1 rounded-lg transition-colors ${filtroIndice === f ? (f === 'sin_usar' ? 'bg-amber-100 text-amber-700 font-semibold' : 'bg-purple-100 text-purple-700 font-semibold') : 'text-gray-400 hover:text-gray-600'}`}>
                    {f === 'todos' ? `Todos (${indices.length})` : f === 'sin_usar' ? `Sin usar (${indicesSinUsar})` : f === 'primary' ? 'PK' : 'Unique'}
                  </button>
                ))}
              </div>
            </div>
            <button onClick={cargarIndices} disabled={cargandoIndices} className="flex items-center gap-1.5 text-sm text-purple-600 hover:text-purple-800 disabled:opacity-50 font-medium">
              <RefreshCw size={14} className={cargandoIndices ? 'animate-spin' : ''} /> Recargar
            </button>
          </div>
          <div className="p-6">
            {indicesSinUsar > 0 && filtroIndice === 'todos' && (
              <div className="flex items-start gap-3 p-4 mb-5 bg-amber-50 border border-amber-200 rounded-xl">
                <AlertTriangle size={18} className="text-amber-600 mt-0.5 shrink-0" />
                <div>
                  <p className="text-sm font-semibold text-amber-800">{indicesSinUsar} Ã­ndice{indicesSinUsar > 1 ? 's' : ''} sin usar</p>
                  <p className="text-xs text-amber-600 mt-0.5">Ocupan espacio sin beneficiar consultas.</p>
                </div>
              </div>
            )}
            {cargandoIndices ? (
              <div className="flex items-center justify-center py-16 text-gray-400"><RefreshCw size={20} className="animate-spin mr-2" /> Cargando...</div>
            ) : indicesFiltrados.length === 0 ? (
              <div className="text-center py-16 text-gray-400"><Layers size={44} className="mx-auto mb-3 opacity-30" /><p className="text-sm">Sin Ã­ndices</p></div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead><tr className="text-left text-[11px] text-gray-400 uppercase tracking-wider border-b border-gray-100">
                    <th className="pb-3 pr-4 font-semibold">Ãndice</th><th className="pb-3 pr-4 font-semibold">Tabla</th><th className="pb-3 pr-4 font-semibold">Tipo</th>
                    <th className="pb-3 pr-4 font-semibold text-right">Escaneos</th><th className="pb-3 pr-4 font-semibold text-right">Tuplas</th><th className="pb-3 font-semibold text-right">TamaÃ±o</th>
                  </tr></thead>
                  <tbody className="divide-y divide-gray-50">
                    {indicesFiltrados.map((idx) => {
                      const esc = parseInt(idx.escaneos); const sinUsar = esc === 0 && !idx.es_primary && !idx.es_unico;
                      return (
                        <tr key={idx.indice} className={`hover:bg-purple-50/30 transition-colors ${sinUsar ? 'bg-amber-50/40' : ''}`}>
                          <td className="py-3 pr-4">
                            <div className="group flex items-center gap-1.5">
                              <span className="font-mono text-xs text-gray-700">{idx.indice}</span>
                              <button onClick={() => copiarAlPortapapeles(idx.definicion)} className="opacity-0 group-hover:opacity-100 transition-opacity" title="Copiar definiciÃ³n"><Copy size={11} className="text-gray-400" /></button>
                            </div>
                          </td>
                          <td className="py-3 pr-4 font-mono text-xs text-purple-600">{idx.tabla}</td>
                          <td className="py-3 pr-4">
                            {idx.es_primary ? <span className="text-[11px] px-2 py-0.5 rounded-lg bg-blue-50 border border-blue-200 text-blue-700 font-semibold">PK</span>
                            : idx.es_unico ? <span className="text-[11px] px-2 py-0.5 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-700 font-semibold">Unique</span>
                            : sinUsar ? <span className="text-[11px] px-2 py-0.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-700 font-semibold">Sin usar</span>
                            : <span className="text-[11px] px-2 py-0.5 rounded-lg bg-gray-50 border border-gray-200 text-gray-500">Regular</span>}
                          </td>
                          <td className="py-3 pr-4 text-right"><span className={`font-mono text-xs ${esc === 0 ? 'text-amber-600 font-semibold' : 'text-gray-600'}`}>{esc.toLocaleString()}</span></td>
                          <td className="py-3 pr-4 text-right font-mono text-xs text-gray-500">{parseInt(idx.tuplas_leidas).toLocaleString()}</td>
                          <td className="py-3 text-right font-mono text-xs text-gray-500">{idx.tamano}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* â•â•â•â•â•â•â•â•â•â• EXPLAIN ANALYZE â•â•â•â•â•â•â•â•â•â• */}
      {seccionAbierta === 'explain' && (
        <div className="space-y-5">
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
            <div className="flex items-center gap-2 mb-4">
              <Search size={18} className="text-purple-600" />
              <h3 className="font-semibold text-gray-700">EXPLAIN ANALYZE</h3>
              <span className="text-xs text-gray-400 ml-2">Analiza planes de ejecuciÃ³n de consultas SELECT</span>
            </div>
            {queryEjemplos.length > 0 && (
              <div className="mb-4">
                <p className="text-xs text-gray-400 font-medium mb-2">Queries de ejemplo:</p>
                <div className="flex flex-wrap gap-1.5">
                  {queryEjemplos.map((ej, i) => (
                    <button key={i} onClick={() => { setQueryExplain(ej.query); setExplainResult(null); }}
                      className="text-xs px-3 py-1.5 bg-gray-50 border border-gray-200 text-gray-600 rounded-lg hover:bg-purple-50 hover:border-purple-200 hover:text-purple-700 transition-all" title={ej.descripcion}>{ej.nombre}</button>
                  ))}
                </div>
              </div>
            )}
            <div className="relative">
              <textarea value={queryExplain} onChange={(e) => setQueryExplain(e.target.value)}
                placeholder="SELECT p.nombre, p.precio_chico FROM core.tblproductos p WHERE p.activo = true..."
                className="w-full h-28 p-4 pr-12 font-mono text-sm bg-[#1e1b2e] text-emerald-400 rounded-xl border border-gray-700 focus:outline-none focus:ring-2 focus:ring-purple-500 resize-none placeholder:text-gray-600" spellCheck={false} />
              {queryExplain && <button onClick={() => { setQueryExplain(''); setExplainResult(null); }} className="absolute top-3 right-3 p-1 text-gray-500 hover:text-gray-300"><X size={16} /></button>}
            </div>
            <div className="flex items-center justify-between mt-3">
              <p className="text-xs text-gray-400">Solo <code className="font-mono bg-gray-100 px-1 rounded">SELECT</code> â€” escrituras bloqueadas</p>
              <button onClick={ejecutarExplain} disabled={ejecutandoExplain || !queryExplain.trim()}
                className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-purple-600 to-violet-600 text-white rounded-xl text-sm font-medium hover:from-purple-700 hover:to-violet-700 transition-all disabled:opacity-40 shadow-sm">
                {ejecutandoExplain ? <><RefreshCw size={15} className="animate-spin" /> Analizando...</> : <><PlayCircle size={15} /> Ejecutar EXPLAIN</>}
              </button>
            </div>
          </div>
          {explainResult && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-4">
                  <p className="text-[11px] uppercase tracking-wider text-emerald-600 font-semibold mb-1">PlanificaciÃ³n</p>
                  <p className="text-xl font-bold text-emerald-800">{explainResult.tiempo_planificacion.toFixed(3)} <span className="text-sm font-normal">ms</span></p>
                </div>
                <div className="bg-blue-50 border border-blue-100 rounded-2xl p-4">
                  <p className="text-[11px] uppercase tracking-wider text-blue-600 font-semibold mb-1">EjecuciÃ³n</p>
                  <p className="text-xl font-bold text-blue-800">{explainResult.tiempo_ejecucion.toFixed(3)} <span className="text-sm font-normal">ms</span></p>
                </div>
                {explainResult.nodo_raiz && (<>
                  <div className="bg-purple-50 border border-purple-100 rounded-2xl p-4">
                    <p className="text-[11px] uppercase tracking-wider text-purple-600 font-semibold mb-1">Tipo Nodo</p>
                    <p className="text-base font-bold text-purple-800">{explainResult.nodo_raiz.tipo}</p>
                  </div>
                  <div className="bg-amber-50 border border-amber-100 rounded-2xl p-4">
                    <p className="text-[11px] uppercase tracking-wider text-amber-600 font-semibold mb-1">Filas Reales</p>
                    <p className="text-xl font-bold text-amber-800">{explainResult.nodo_raiz.filas_reales.toLocaleString()}
                      {explainResult.nodo_raiz.filas_estimadas !== explainResult.nodo_raiz.filas_reales && <span className="text-xs font-normal text-amber-500 ml-1">(est. {explainResult.nodo_raiz.filas_estimadas})</span>}
                    </p>
                  </div>
                </>)}
              </div>
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
                <div className="flex items-center justify-between mb-3">
                  <p className="text-sm font-semibold text-gray-700">Plan de EjecuciÃ³n</p>
                  <button onClick={() => copiarAlPortapapeles(explainResult.plan_texto.join('\n'))} className="flex items-center gap-1 text-xs text-gray-400 hover:text-gray-600 font-medium"><Copy size={12} /> Copiar</button>
                </div>
                <div className="bg-[#1e1b2e] rounded-xl p-4 overflow-x-auto">
                  <pre className="text-xs text-emerald-400 font-mono whitespace-pre leading-relaxed">{explainResult.plan_texto.join('\n')}</pre>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* â•â•â•â•â•â•â•â•â•â• VACUUM & ANALYZE â•â•â•â•â•â•â•â•â•â• */}
      {seccionAbierta === 'vacuum' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-gradient-to-br from-purple-50 to-violet-50 border border-purple-100 rounded-2xl p-5">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-8 h-8 rounded-lg bg-purple-600 flex items-center justify-center"><Trash2 size={16} className="text-white" /></div>
                <h3 className="font-bold text-purple-900">VACUUM</h3>
              </div>
              <p className="text-sm text-purple-700 leading-relaxed">Libera espacio de filas eliminadas o actualizadas que PostgreSQL no reutiliza automÃ¡ticamente. Mejora el rendimiento y evita el <em>transaction ID wraparound</em>.</p>
            </div>
            <div className="bg-gradient-to-br from-emerald-50 to-teal-50 border border-emerald-100 rounded-2xl p-5">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-8 h-8 rounded-lg bg-emerald-600 flex items-center justify-center"><BarChart3 size={16} className="text-white" /></div>
                <h3 className="font-bold text-emerald-900">ANALYZE</h3>
              </div>
              <p className="text-sm text-emerald-700 leading-relaxed">Actualiza las estadÃ­sticas internas del planificador de consultas. Con estadÃ­sticas actualizadas, PostgreSQL elige rutas de ejecuciÃ³n mÃ¡s eficientes.</p>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 bg-gray-50/50">
              <div className="flex items-center gap-3">
                <Wind size={18} className="text-purple-600" />
                <span className="font-semibold text-gray-700">Estado de Tablas</span>
                <span className="text-xs text-gray-400">{vacuumTablas.length} tablas</span>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={() => ejecutarVacuumTabla()} disabled={ejecutandoVacuum === '__todas__'}
                  className="flex items-center gap-1.5 text-xs px-3 py-1.5 bg-purple-50 border border-purple-200 text-purple-700 rounded-lg hover:bg-purple-100 transition-colors disabled:opacity-50 font-medium">
                  {ejecutandoVacuum === '__todas__' ? <RefreshCw size={12} className="animate-spin" /> : <Trash2 size={12} />} VACUUM todas
                </button>
                <button onClick={() => ejecutarAnalyzeTabla()} disabled={ejecutandoAnalyze === '__todas__'}
                  className="flex items-center gap-1.5 text-xs px-3 py-1.5 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-lg hover:bg-emerald-100 transition-colors disabled:opacity-50 font-medium">
                  {ejecutandoAnalyze === '__todas__' ? <RefreshCw size={12} className="animate-spin" /> : <BarChart3 size={12} />} ANALYZE todas
                </button>
                <button onClick={cargarVacuum} disabled={cargandoVacuum} className="text-purple-600 hover:text-purple-800 disabled:opacity-50 ml-2">
                  <RefreshCw size={14} className={cargandoVacuum ? 'animate-spin' : ''} />
                </button>
              </div>
            </div>
            <div className="p-6">
              {cargandoVacuum ? (
                <div className="flex items-center justify-center py-16 text-gray-400"><RefreshCw size={20} className="animate-spin mr-2" /> Cargando...</div>
              ) : vacuumTablas.length === 0 ? (
                <div className="text-center py-16 text-gray-400"><Wind size={44} className="mx-auto mb-3 opacity-30" /><p className="text-sm">Sin datos</p></div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead><tr className="text-left text-[11px] text-gray-400 uppercase tracking-wider border-b border-gray-100">
                      <th className="pb-3 pr-4 font-semibold">Tabla</th>
                      <th className="pb-3 pr-4 font-semibold text-right">Filas vivas</th>
                      <th className="pb-3 pr-4 font-semibold text-right">Filas muertas</th>
                      <th className="pb-3 pr-4 font-semibold">Estado</th>
                      <th className="pb-3 pr-4 font-semibold">Ãšltimo VACUUM</th>
                      <th className="pb-3 pr-4 font-semibold">Ãšltimo ANALYZE</th>
                      <th className="pb-3 pr-4 font-semibold text-right">Seq / Idx</th>
                      <th className="pb-3 font-semibold text-center">Acciones</th>
                    </tr></thead>
                    <tbody className="divide-y divide-gray-50">
                      {vacuumTablas.map((t) => {
                        const vc = VACUUM_ESTADO[t.estado];
                        const dead = parseInt(t.filas_muertas);
                        const seq = parseInt(t.escaneos_seq); const idx = parseInt(t.escaneos_idx);
                        const seqAlto = seq > 0 && idx === 0 && parseInt(t.filas_vivas) > 50;
                        return (
                          <tr key={t.tabla} className={`hover:bg-purple-50/30 transition-colors ${t.estado === 'critico' ? 'bg-red-50/30' : t.estado === 'atencion' ? 'bg-amber-50/30' : ''}`}>
                            <td className="py-3 pr-4"><span className="font-mono text-xs font-semibold text-purple-700">{t.tabla}</span></td>
                            <td className="py-3 pr-4 text-right font-mono text-xs text-gray-600">{parseInt(t.filas_vivas).toLocaleString()}</td>
                            <td className="py-3 pr-4 text-right">
                              <span className={`font-mono text-xs font-semibold ${dead > 100 ? 'text-red-600' : dead > 0 ? 'text-amber-600' : 'text-gray-300'}`}>{dead.toLocaleString()}</span>
                            </td>
                            <td className="py-3 pr-4"><span className={`text-[11px] px-2 py-0.5 rounded-lg border font-semibold ${vc.bg} ${vc.color}`}>{vc.label}</span></td>
                            <td className="py-3 pr-4 text-xs text-gray-500">{formatearFecha(t.last_vacuum || t.last_autovacuum)}</td>
                            <td className="py-3 pr-4 text-xs text-gray-500">{formatearFecha(t.last_analyze || t.last_autoanalyze)}</td>
                            <td className="py-3 pr-4 text-right">
                              <span className={`font-mono text-xs ${seqAlto ? 'text-red-600 font-semibold' : 'text-gray-500'}`}>{seq.toLocaleString()} / {idx.toLocaleString()}</span>
                            </td>
                            <td className="py-3 text-center">
                              <div className="flex items-center justify-center gap-1">
                                <button onClick={() => ejecutarVacuumTabla(t.tabla)} disabled={ejecutandoVacuum === t.tabla}
                                  className="text-[10px] px-2 py-1 bg-purple-50 text-purple-700 rounded-md hover:bg-purple-100 transition-colors disabled:opacity-50 font-semibold" title="VACUUM">
                                  {ejecutandoVacuum === t.tabla ? <RefreshCw size={10} className="animate-spin" /> : 'V'}
                                </button>
                                <button onClick={() => ejecutarAnalyzeTabla(t.tabla)} disabled={ejecutandoAnalyze === t.tabla}
                                  className="text-[10px] px-2 py-1 bg-emerald-50 text-emerald-700 rounded-md hover:bg-emerald-100 transition-colors disabled:opacity-50 font-semibold" title="ANALYZE">
                                  {ejecutandoAnalyze === t.tabla ? <RefreshCw size={10} className="animate-spin" /> : 'A'}
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* â”€â”€ TOAST â”€â”€ */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 animate-fade-in-up animate-[fadeInUp_0.3s_ease-out]">
          <div className={`flex items-center gap-3 px-5 py-3 rounded-2xl shadow-lg border backdrop-blur-sm ${toast.tipo === 'exito' ? 'bg-emerald-50/95 border-emerald-200 text-emerald-800' : 'bg-red-50/95 border-red-200 text-red-800'}`}>
            {toast.tipo === 'exito' ? <Check size={18} className="text-emerald-600" /> : <AlertCircle size={18} className="text-red-600" />}
            <p className="text-sm font-medium">{toast.msg}</p>
            <button onClick={() => setToast(null)} className="ml-2 text-gray-400 hover:text-gray-600"><X size={14} /></button>
          </div>
        </div>
      )}
    </div>
  );
}