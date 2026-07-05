import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  TrendingUp, TrendingDown, Minus, Calendar, DollarSign, ShoppingBag, Package,
  Target, Trophy, Clock, AlertCircle, RefreshCw, Check, X, Sparkles, Activity
} from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
const getToken = () => localStorage.getItem('pierreposteria_token');
const authHeaders = () => ({ 'Authorization': `Bearer ${getToken()}`, 'Content-Type': 'application/json' });

interface Producto {
  id: number;
  nombre: string;
  categoria_id: number;
  categoria: string;
}

interface KPIs {
  total_pedidos: number;
  ingresos_totales: number;
  unidades_vendidas: number;
  ticket_promedio: number;
  var_pedidos: number;
  var_ingresos: number;
  var_unidades: number;
}

interface VentaDia {
  dia: string;
  pedidos: number;
  unidades: number;
  ingresos: number | string;
}

interface VentaDiaSemana {
  dia_num: number;
  pedidos: number;
  unidades: number;
  ingresos: number | string;
}

interface VentaHora {
  hora: number;
  pedidos: number;
}

interface VentaCategoria {
  categoria: string;
  unidades: number;
  ingresos: number | string;
}

interface TopProducto {
  id: number;
  nombre: string;
  imagen_url: string | null;
  categoria: string;
  unidades: number;
  ingresos: number | string;
}

interface PorEstado {
  estado: string;
  total: number;
}

interface ProductoSinVenta {
  id: number;
  nombre: string;
  categoria: string;
}

interface AnalisisResponse {
  success: boolean;
  kpis: KPIs;
  ventas_por_dia: VentaDia[];
  ventas_por_dia_semana: VentaDiaSemana[];
  ventas_por_hora: VentaHora[];
  ventas_por_categoria: VentaCategoria[];
  top_productos: TopProducto[];
  por_estado: PorEstado[];
  dia_top: VentaDia | null;
  productos_sin_ventas: ProductoSinVenta[];
}

// Prediccion (endpoint /ventas-mensuales/:productoId)
interface VentaMensual {
  mes: string;
  mes_label: string;
  unidades: number;
  ingresos: number;
}
interface MesFuturo {
  mes: string;
  mes_label: string;
  offset: number;
  unidades: number;
  unidades_chico: number;
  unidades_grande: number;
  ingresos_estimados: number;
}
interface PrediccionResponse {
  success: boolean;
  tiene_dos_precios: boolean;
  ventas_total: VentaMensual[];
  ventas_chico: VentaMensual[];
  ventas_grande: VentaMensual[] | null;
  prediccion: {
    total: { unidades: number; ingresos_estimados: number };
    chico: { K: number; T0: number; Tf: number; promedio: number; moda: number };
    grande: { K: number; T0: number; Tf: number; promedio: number; moda: number } | null;
    meses_futuro?: MesFuturo[];
    tendencia: 'subiendo' | 'bajando' | 'estable';
    K_total: number;
  };
}

const DIAS_SEMANA = ['Dom', 'Lun', 'Mar', 'Mie', 'Jue', 'Vie', 'Sab'];
const COLORES_CATEGORIA = ['#8b5cf6', '#22c55e', '#f59e0b', '#ef4444', '#3b82f6', '#ec4899', '#14b8a6', '#f97316'];
const COLORES_ESTADO: Record<string, string> = {
  completado: '#22c55e', pendiente: '#f59e0b', en_preparacion: '#3b82f6',
  listo: '#8b5cf6', cancelado: '#ef4444'
};
const fallbackImg = 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=100';

const hoyStr = () => new Date().toISOString().split('T')[0];
const hace30Dias = () => {
  const d = new Date();
  d.setDate(d.getDate() - 29);
  return d.toISOString().split('T')[0];
};

interface Props {
  productos: Producto[];
}

const AnalisisVentas = ({ productos }: Props) => {
  const [desde, setDesde] = useState(hace30Dias());
  const [hasta, setHasta] = useState(hoyStr());
  const [categoriaId, setCategoriaId] = useState<string>('todas');
  const [productoId, setProductoId] = useState<string>('todos');
  const [data, setData] = useState<AnalisisResponse | null>(null);
  const [prediccion, setPrediccion] = useState<PrediccionResponse | null>(null);
  const [cargando, setCargando] = useState(false);
  const [cargandoPred, setCargandoPred] = useState(false);
  const [reintentoPred, setReintentoPred] = useState(0); // 0 = no retry, >0 = intento numero
  const [toast, setToast] = useState<{ msg: string; tipo: 'exito' | 'error' } | null>(null);

  const mostrarToast = useCallback((m: string, t: 'exito' | 'error') => {
    setToast({ msg: m, tipo: t });
    setTimeout(() => setToast(null), 3000);
  }, []);

  // Categorias derivadas de productos (unicas)
  const categorias = useMemo(() => {
    const map = new Map<number, string>();
    productos.forEach(p => map.set(p.categoria_id, p.categoria));
    return Array.from(map.entries()).map(([id, nombre]) => ({ id, nombre })).sort((a, b) => a.nombre.localeCompare(b.nombre));
  }, [productos]);

  // Productos filtrados por categoria seleccionada (para el dropdown de producto)
  const productosFiltrados = useMemo(() => {
    if (categoriaId === 'todas') return productos;
    return productos.filter(p => String(p.categoria_id) === categoriaId);
  }, [productos, categoriaId]);

  // Si cambia la categoria y el producto seleccionado no pertenece a esa categoria, resetear
  useEffect(() => {
    if (productoId !== 'todos' && categoriaId !== 'todas') {
      const p = productos.find(pr => String(pr.id) === productoId);
      if (p && String(p.categoria_id) !== categoriaId) {
        setProductoId('todos');
      }
    }
  }, [categoriaId, productoId, productos]);

  const cargar = useCallback(async () => {
    setCargando(true);
    try {
      const params = new URLSearchParams({ desde, hasta });
      if (productoId !== 'todos') params.append('producto_id', productoId);
      else if (categoriaId !== 'todas') params.append('categoria_id', categoriaId);

      const res = await fetch(`${API_URL}/api/simulador/analisis-ventas?${params}`, { headers: authHeaders() });
      const json: AnalisisResponse = await res.json();
      if (json.success) setData(json);
      else mostrarToast('Error cargando analisis', 'error');
    } catch { mostrarToast('Error cargando analisis', 'error'); }
    finally { setCargando(false); }
  }, [desde, hasta, categoriaId, productoId, mostrarToast]);

  // Auto-recarga cuando cambia cualquier filtro
  useEffect(() => { cargar(); }, [cargar]);

  // Cargar prediccion cuando se selecciona un producto especifico
  // Usa las mismas fechas desde/hasta que el resto del analisis
  // Auto-retry con backoff cuando el backend viejo aun no desplego
  useEffect(() => {
    if (productoId === 'todos') {
      setPrediccion(null);
      setReintentoPred(0);
      return;
    }

    let cancelado = false;
    let timeoutId: ReturnType<typeof setTimeout> | null = null;

    const cargarPred = async (intento: number) => {
      if (intento === 0) setCargandoPred(true);
      try {
        const params = new URLSearchParams({ desde, hasta });
        const res = await fetch(`${API_URL}/api/simulador/ventas-mensuales/${productoId}?${params}`, { headers: authHeaders() });
        const json: PrediccionResponse = await res.json();
        if (cancelado) return;

        if (json.success) {
          // Detectar backend viejo: no trae meses_futuro Y hay historial con ventas
          const backendViejo = json.prediccion && !json.prediccion.meses_futuro;
          const hayVentas = (json.ventas_total ?? []).some(v => v.unidades > 0);

          if (backendViejo && hayVentas && intento < 6) {
            // Reintentar en 8s (hasta 6 veces = ~48s)
            setReintentoPred(intento + 1);
            setPrediccion(json); // guardamos para mostrar al menos el historial
            timeoutId = setTimeout(() => cargarPred(intento + 1), 8000);
          } else {
            setPrediccion(json);
            if (intento > 0) mostrarToast('Prediccion actualizada', 'exito');
            setReintentoPred(0);
          }
        }
      } catch {
        if (!cancelado) mostrarToast('Error cargando prediccion', 'error');
      } finally {
        if (!cancelado && intento === 0) setCargandoPred(false);
      }
    };

    cargarPred(0);

    return () => {
      cancelado = true;
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, [productoId, desde, hasta, mostrarToast]);

  const fmt = (n: number | string) => `$${parseFloat(String(n)).toLocaleString('es-MX', { maximumFractionDigits: 0 })}`;
  const fmtFecha = (s: string) => {
    const d = new Date(s);
    return d.toLocaleDateString('es-MX', { day: '2-digit', month: 'short' });
  };

  const maxVentasDia = Math.max(...(data?.ventas_por_dia.map(v => v.pedidos) || [1]), 1);
  const maxVentasDoW = Math.max(...(data?.ventas_por_dia_semana.map(v => v.pedidos) || [1]), 1);
  const maxVentasHora = Math.max(...(data?.ventas_por_hora.map(v => v.pedidos) || [1]), 1);
  const totalCategoriaUnidades = data?.ventas_por_categoria.reduce((a, c) => a + c.unidades, 0) || 1;
  const totalEstado = data?.por_estado.reduce((a, e) => a + e.total, 0) || 1;
  const horaPico = data?.ventas_por_hora.reduce((max, h) => h.pedidos > (max?.pedidos || 0) ? h : max, null as VentaHora | null);
  const diaSemanaTop = data?.ventas_por_dia_semana.reduce((max, d) => d.pedidos > (max?.pedidos || 0) ? d : max, null as VentaDiaSemana | null);

  // Indicador visual del filtro activo
  const filtroActivo = productoId !== 'todos'
    ? `Producto: ${productos.find(p => String(p.id) === productoId)?.nombre || ''}`
    : categoriaId !== 'todas'
    ? `Categoria: ${categorias.find(c => String(c.id) === categoriaId)?.nombre || ''}`
    : 'Todas las categorias y productos';

  return (
    <div className="space-y-6">
      {/* Filtros */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-3 items-end">
          <div>
            <label className="text-xs font-semibold text-gray-600 uppercase tracking-wide">Desde</label>
            <input
              type="date"
              value={desde}
              onChange={e => setDesde(e.target.value)}
              max={hasta}
              className="mt-1 w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-purple-400"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-gray-600 uppercase tracking-wide">Hasta</label>
            <input
              type="date"
              value={hasta}
              onChange={e => setHasta(e.target.value)}
              min={desde}
              max={hoyStr()}
              className="mt-1 w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-purple-400"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-gray-600 uppercase tracking-wide">Categoria</label>
            <select
              value={categoriaId}
              onChange={e => setCategoriaId(e.target.value)}
              className="mt-1 w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-purple-400 bg-white"
            >
              <option value="todas">Todas</option>
              {categorias.map(c => <option key={c.id} value={c.id}>{c.nombre}</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold text-gray-600 uppercase tracking-wide">Producto</label>
            <select
              value={productoId}
              onChange={e => setProductoId(e.target.value)}
              className="mt-1 w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-purple-400 bg-white"
            >
              <option value="todos">Todos los productos</option>
              {productosFiltrados.map(p => <option key={p.id} value={p.id}>{p.nombre}</option>)}
            </select>
          </div>
          <button
            onClick={cargar}
            disabled={cargando}
            className="px-4 py-2 bg-purple-600 text-white rounded-lg text-sm font-semibold hover:bg-purple-700 disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {cargando ? <RefreshCw size={16} className="animate-spin" /> : <RefreshCw size={16} />}
            Actualizar
          </button>
        </div>
        <div className="mt-3 pt-3 border-t border-gray-100 flex items-center gap-2 text-xs text-gray-500">
          <Target size={12} className="text-purple-500" />
          <span>Mostrando datos de: <span className="font-semibold text-gray-700">{filtroActivo}</span></span>
        </div>
      </div>

      {cargando && !data ? (
        <div className="flex items-center justify-center py-20">
          <RefreshCw size={32} className="animate-spin text-purple-500" />
        </div>
      ) : !data ? (
        <div className="text-center py-20 text-gray-400">Sin datos</div>
      ) : (
        <>
          {/* KPIs */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <KpiCard
              icon={<ShoppingBag size={18} />}
              label="Total pedidos"
              value={String(data.kpis.total_pedidos)}
              variacion={data.kpis.var_pedidos}
              color="purple"
            />
            <KpiCard
              icon={<DollarSign size={18} />}
              label="Ingresos totales"
              value={fmt(data.kpis.ingresos_totales)}
              variacion={data.kpis.var_ingresos}
              color="green"
            />
            <KpiCard
              icon={<Package size={18} />}
              label="Unidades vendidas"
              value={String(data.kpis.unidades_vendidas)}
              variacion={data.kpis.var_unidades}
              color="blue"
            />
            <KpiCard
              icon={<Target size={18} />}
              label="Ticket promedio"
              value={fmt(data.kpis.ticket_promedio)}
              color="amber"
            />
          </div>

          {/* Insights destacados */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {data.dia_top && (
              <div className="bg-gradient-to-br from-green-50 to-white rounded-xl border border-green-100 p-4">
                <div className="flex items-center gap-2 mb-1"><Trophy size={14} className="text-green-600" /><span className="text-xs font-semibold text-green-700 uppercase">Dia con mayor venta</span></div>
                <p className="text-2xl font-bold text-gray-800">{fmtFecha(data.dia_top.dia)}</p>
                <p className="text-xs text-gray-500">{data.dia_top.pedidos} pedidos Â· {fmt(data.dia_top.ingresos)}</p>
              </div>
            )}
            {diaSemanaTop && (
              <div className="bg-gradient-to-br from-purple-50 to-white rounded-xl border border-purple-100 p-4">
                <div className="flex items-center gap-2 mb-1"><Calendar size={14} className="text-purple-600" /><span className="text-xs font-semibold text-purple-700 uppercase">Dia mas concurrido</span></div>
                <p className="text-2xl font-bold text-gray-800">{DIAS_SEMANA[diaSemanaTop.dia_num]}</p>
                <p className="text-xs text-gray-500">{diaSemanaTop.pedidos} pedidos</p>
              </div>
            )}
            {horaPico && (
              <div className="bg-gradient-to-br from-amber-50 to-white rounded-xl border border-amber-100 p-4">
                <div className="flex items-center gap-2 mb-1"><Clock size={14} className="text-amber-600" /><span className="text-xs font-semibold text-amber-700 uppercase">Hora pico</span></div>
                <p className="text-2xl font-bold text-gray-800">{String(horaPico.hora).padStart(2, '0')}:00 hrs</p>
                <p className="text-xs text-gray-500">{horaPico.pedidos} pedidos</p>
              </div>
            )}
          </div>

          {/* MODELO PREDICTIVO (solo cuando hay producto seleccionado) */}
          <PrediccionSection
            productoId={productoId}
            productoNombre={productos.find(p => String(p.id) === productoId)?.nombre || ''}
            prediccion={prediccion}
            cargando={cargandoPred}
            reintento={reintentoPred}
            fmt={fmt}
          />

          {/* Tendencia diaria */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
            <h4 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
              <Calendar size={16} className="text-purple-500" /> Tendencia de pedidos por dia
            </h4>
            {data.ventas_por_dia.length === 0 ? (
              <p className="text-sm text-gray-400 text-center py-8">Sin ventas en el periodo con los filtros aplicados</p>
            ) : (
              <div className="flex items-end gap-1 h-48 overflow-x-auto">
                {data.ventas_por_dia.map(v => {
                  const h = (v.pedidos / maxVentasDia) * 100;
                  return (
                    <div key={v.dia} className="flex-1 min-w-[30px] flex flex-col items-center gap-1 group relative">
                      <div className="w-full h-40 flex items-end">
                        <div
                          className="w-full bg-gradient-to-t from-purple-600 to-purple-400 rounded-t transition-all hover:from-purple-700 hover:to-purple-500"
                          style={{ height: `${Math.max(h, 3)}%` }}
                          title={`${fmtFecha(v.dia)}: ${v.pedidos} pedidos, ${v.unidades} uds, ${fmt(v.ingresos)}`}
                        />
                      </div>
                      <span className="text-[9px] text-gray-500 rotate-[-45deg] origin-top-left whitespace-nowrap mt-1">{fmtFecha(v.dia)}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Dia de la semana */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
              <h4 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
                <Calendar size={16} className="text-green-500" /> Ventas por dia de la semana
              </h4>
              {data.ventas_por_dia_semana.length === 0 ? (
                <p className="text-sm text-gray-400 text-center py-8">Sin datos</p>
              ) : (
                <div className="flex items-end gap-2 h-40">
                  {DIAS_SEMANA.map((nombre, i) => {
                    const v = data.ventas_por_dia_semana.find(d => d.dia_num === i);
                    const pedidos = v?.pedidos || 0;
                    const h = (pedidos / maxVentasDoW) * 100;
                    return (
                      <div key={i} className="flex-1 flex flex-col items-center gap-1">
                        <span className="text-[10px] font-bold text-gray-700">{pedidos}</span>
                        <div className="w-full h-28 flex items-end">
                          <div
                            className="w-full bg-gradient-to-t from-green-600 to-green-400 rounded-t"
                            style={{ height: `${Math.max(h, 3)}%` }}
                          />
                        </div>
                        <span className="text-[10px] text-gray-500">{nombre}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Hora del dÃ­a */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
              <h4 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
                <Clock size={16} className="text-amber-500" /> Pedidos por hora del dia
              </h4>
              {data.ventas_por_hora.length === 0 ? (
                <p className="text-sm text-gray-400 text-center py-8">Sin datos</p>
              ) : (
                <div className="flex items-end gap-[2px] h-40">
                  {Array.from({ length: 24 }).map((_, h) => {
                    const v = data.ventas_por_hora.find(x => x.hora === h);
                    const pedidos = v?.pedidos || 0;
                    const ht = (pedidos / maxVentasHora) * 100;
                    return (
                      <div key={h} className="flex-1 flex flex-col items-center gap-1" title={`${String(h).padStart(2,'0')}:00 - ${pedidos} pedidos`}>
                        <div className="w-full h-32 flex items-end">
                          <div
                            className="w-full bg-gradient-to-t from-amber-600 to-amber-400 rounded-t"
                            style={{ height: `${Math.max(ht, 2)}%` }}
                          />
                        </div>
                        {h % 3 === 0 && <span className="text-[9px] text-gray-500">{String(h).padStart(2,'0')}</span>}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* DistribuciÃ³n por categorÃ­a (donut) */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
              <h4 className="font-bold text-gray-800 mb-4">Distribucion por categoria</h4>
              {data.ventas_por_categoria.length === 0 ? (
                <p className="text-sm text-gray-400 text-center py-8">Sin ventas</p>
              ) : (
                <div className="flex items-center gap-6">
                  <Donut data={data.ventas_por_categoria.map((c, i) => ({
                    label: c.categoria,
                    value: c.unidades,
                    color: COLORES_CATEGORIA[i % COLORES_CATEGORIA.length],
                  }))} total={totalCategoriaUnidades} />
                  <div className="flex-1 space-y-2">
                    {data.ventas_por_categoria.map((c, i) => {
                      const pct = (c.unidades / totalCategoriaUnidades) * 100;
                      return (
                        <div key={c.categoria} className="flex items-center gap-2 text-sm">
                          <div className="w-3 h-3 rounded" style={{ background: COLORES_CATEGORIA[i % COLORES_CATEGORIA.length] }} />
                          <span className="flex-1 truncate">{c.categoria}</span>
                          <span className="font-semibold text-gray-700">{pct.toFixed(1)}%</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Estado de pedidos */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
              <h4 className="font-bold text-gray-800 mb-4">Estado de pedidos</h4>
              {data.por_estado.length === 0 ? (
                <p className="text-sm text-gray-400 text-center py-8">Sin pedidos</p>
              ) : (
                <div className="flex items-center gap-6">
                  <Donut data={data.por_estado.map(e => ({
                    label: e.estado,
                    value: e.total,
                    color: COLORES_ESTADO[e.estado] || '#6b7280',
                  }))} total={totalEstado} />
                  <div className="flex-1 space-y-2">
                    {data.por_estado.map(e => {
                      const pct = (e.total / totalEstado) * 100;
                      return (
                        <div key={e.estado} className="flex items-center gap-2 text-sm">
                          <div className="w-3 h-3 rounded" style={{ background: COLORES_ESTADO[e.estado] || '#6b7280' }} />
                          <span className="flex-1 capitalize">{e.estado.replace('_', ' ')}</span>
                          <span className="font-semibold text-gray-700">{e.total} ({pct.toFixed(0)}%)</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Top productos */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
            <h4 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
              <Trophy size={16} className="text-amber-500" /> Top 10 productos del periodo
            </h4>
            {data.top_productos.length === 0 ? (
              <p className="text-sm text-gray-400 text-center py-8">Sin ventas en el periodo</p>
            ) : (
              <div className="space-y-2">
                {data.top_productos.map((p, i) => {
                  const maxU = data.top_productos[0].unidades;
                  const pct = (p.unidades / maxU) * 100;
                  return (
                    <div key={p.id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-50">
                      <span className="w-6 h-6 bg-purple-100 text-purple-700 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0">{i + 1}</span>
                      <img
                        src={p.imagen_url || fallbackImg}
                        alt={p.nombre}
                        className="w-10 h-10 rounded-lg object-cover flex-shrink-0"
                        onError={(e) => { (e.target as HTMLImageElement).src = fallbackImg; }}
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-gray-800 truncate">{p.nombre}</p>
                        <p className="text-[10px] text-gray-400">{p.categoria}</p>
                        <div className="mt-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                          <div className="h-full bg-gradient-to-r from-purple-500 to-purple-400" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <p className="text-sm font-bold text-purple-600">{p.unidades}</p>
                        <p className="text-[10px] text-gray-400">{fmt(p.ingresos)}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Productos sin ventas */}
          {data.productos_sin_ventas.length > 0 && (
            <div className="bg-gradient-to-br from-red-50 to-white rounded-2xl border border-red-100 shadow-sm p-6">
              <h4 className="font-bold text-gray-800 mb-3 flex items-center gap-2">
                <AlertCircle size={16} className="text-red-500" /> Productos activos sin ventas en el periodo ({data.productos_sin_ventas.length})
              </h4>
              <p className="text-xs text-gray-500 mb-3">Estos productos estan activos pero no registraron ventas. Considera promocionarlos o revisar su disponibilidad.</p>
              <div className="flex flex-wrap gap-2">
                {data.productos_sin_ventas.map(p => (
                  <span key={p.id} className="px-3 py-1 bg-white border border-red-200 rounded-full text-xs text-gray-700">
                    {p.nombre} <span className="text-gray-400">Â· {p.categoria}</span>
                  </span>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 animate-fade-in-up">
          <div className={`flex items-center gap-3 px-5 py-3 rounded-xl shadow-lg border ${
            toast.tipo === 'exito' ? 'bg-green-50 border-green-200 text-green-800' : 'bg-red-50 border-red-200 text-red-800'
          }`}>
            {toast.tipo === 'exito' ? <Check size={18} /> : <AlertCircle size={18} />}
            <p className="text-sm font-medium">{toast.msg}</p>
            <button onClick={() => setToast(null)}><X size={14} /></button>
          </div>
        </div>
      )}
    </div>
  );
};

const KpiCard = ({ icon, label, value, variacion, color }: {
  icon: React.ReactNode;
  label: string;
  value: string;
  variacion?: number;
  color: 'purple' | 'green' | 'blue' | 'amber';
}) => {
  const colores = {
    purple: 'bg-purple-50 text-purple-500',
    green: 'bg-green-50 text-green-500',
    blue: 'bg-blue-50 text-blue-500',
    amber: 'bg-amber-50 text-amber-500',
  };
  const variacionColor = variacion === undefined ? '' :
    variacion > 0 ? 'text-green-600' : variacion < 0 ? 'text-red-500' : 'text-gray-400';

  return (
    <div className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm">
      <div className={`w-8 h-8 rounded-lg flex items-center justify-center mb-2 ${colores[color]}`}>
        {icon}
      </div>
      <p className="text-2xl font-bold text-gray-800">{value}</p>
      <p className="text-xs text-gray-500">{label}</p>
      {variacion !== undefined && (
        <p className={`text-[11px] mt-1 font-semibold flex items-center gap-1 ${variacionColor}`}>
          {variacion > 0 ? <TrendingUp size={12} /> : variacion < 0 ? <TrendingDown size={12} /> : null}
          {variacion > 0 ? '+' : ''}{variacion}% vs periodo anterior
        </p>
      )}
    </div>
  );
};

const Donut = ({ data, total }: { data: Array<{ label: string; value: number; color: string }>; total: number }) => {
  const radius = 45;
  const circumference = 2 * Math.PI * radius;
  let acumulado = 0;

  return (
    <svg viewBox="0 0 120 120" className="w-32 h-32 flex-shrink-0 -rotate-90">
      <circle cx="60" cy="60" r={radius} fill="none" stroke="#f3f4f6" strokeWidth="14" />
      {data.map((d, i) => {
        const pct = total > 0 ? d.value / total : 0;
        const dashLen = pct * circumference;
        const offset = -acumulado;
        acumulado += dashLen;
        return (
          <circle
            key={i}
            cx="60" cy="60" r={radius}
            fill="none"
            stroke={d.color}
            strokeWidth="14"
            strokeDasharray={`${dashLen} ${circumference - dashLen}`}
            strokeDashoffset={offset}
          />
        );
      })}
    </svg>
  );
};

// â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
// SECCIÃ“N DE PREDICCIÃ“N (Modelo Exponencial dT/dt = KT)
// Se muestra solo cuando el usuario selecciona un producto especÃ­fico
// Predice 3 meses usando la fÃ³rmula del backend (coincide con Excel)
// â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
interface PrediccionSectionProps {
  productoId: string;
  productoNombre: string;
  prediccion: PrediccionResponse | null;
  cargando: boolean;
  reintento: number;
  fmt: (n: number | string) => string;
}

const PrediccionSection = ({ productoId, productoNombre, prediccion, cargando, reintento, fmt }: PrediccionSectionProps) => {
  if (productoId === 'todos') {
    return (
      <div className="bg-gradient-to-br from-indigo-50 via-white to-purple-50 rounded-2xl border border-indigo-100 shadow-sm p-6">
        <div className="flex items-center gap-2 mb-2">
          <Sparkles size={18} className="text-indigo-500" />
          <h4 className="font-bold text-gray-800">Modelo Predictivo de Demanda</h4>
        </div>
        <p className="text-sm text-gray-500">
          Selecciona un <span className="font-semibold text-indigo-600">producto especifico</span> en los filtros para ver la prediccion de los proximos 3 meses.
        </p>
      </div>
    );
  }

  if (cargando || !prediccion) {
    return (
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-8 flex items-center justify-center">
        <RefreshCw size={24} className="animate-spin text-indigo-500" />
      </div>
    );
  }

  const ventas_total = prediccion.ventas_total ?? [];
  const ventas_chico = prediccion.ventas_chico ?? [];
  const ventas_grande = prediccion.ventas_grande ?? [];
  const tiene_dos_precios = prediccion.tiene_dos_precios;
  const pred = prediccion.prediccion;
  const mesesFuturo = pred?.meses_futuro ?? [];
  const Ktotal = pred?.K_total ?? 0;
  const tendencia = pred?.tendencia ?? 'estable';
  const TendIcon = tendencia === 'subiendo' ? TrendingUp : tendencia === 'bajando' ? TrendingDown : Minus;
  const tendColor = tendencia === 'subiendo' ? 'text-green-600' : tendencia === 'bajando' ? 'text-red-500' : 'text-gray-500';
  const tendBg = tendencia === 'subiendo' ? 'bg-green-50' : tendencia === 'bajando' ? 'bg-red-50' : 'bg-gray-50';

  // Encontrar T0 y Tf del histÃ³rico
  const T0 = ventas_total.find(v => v.unidades > 0);
  const Tf = ventas_total[ventas_total.length - 1];

  // Totales del periodo
  const totalUnidadesPeriodo = ventas_total.reduce((a, v) => a + v.unidades, 0);
  const totalUnidadesChico = ventas_chico.reduce((a, v) => a + v.unidades, 0);
  const totalUnidadesGrande = ventas_grande.reduce((a, v) => a + v.unidades, 0);
  const totalIngresosPeriodo = ventas_total.reduce((a, v) => a + v.ingresos, 0);

  // Combinar histÃ³rico + predicciones para la grÃ¡fica
  const todosLosMeses = [
    ...ventas_total.map(v => ({ ...v, esPred: false, unidades_pred: 0 })),
    ...mesesFuturo.map(m => ({
      mes: m.mes, mes_label: m.mes_label,
      unidades: 0, ingresos: 0,
      esPred: true, unidades_pred: m.unidades,
    })),
  ];
  const maxU = Math.max(...todosLosMeses.map(m => Math.max(m.unidades, m.unidades_pred)), 1);
  const noHayPrediccion = mesesFuturo.length === 0;
  const pocosMeses = ventas_total.length < 2;

  return (
    <div className="bg-gradient-to-br from-indigo-50 via-white to-purple-50 rounded-2xl border border-indigo-100 shadow-sm p-6 space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <Sparkles size={18} className="text-indigo-500" />
          <h4 className="font-bold text-gray-800">Modelo Predictivo â€” {productoNombre}</h4>
        </div>
        <div className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${tendBg} ${tendColor}`}>
          <TendIcon size={14} />
          {tendencia === 'subiendo' ? 'Demanda en alza' : tendencia === 'bajando' ? 'Demanda en baja' : 'Demanda estable'}
        </div>
      </div>

      {reintento > 0 && (
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 flex items-center gap-3 text-sm text-blue-800">
          <RefreshCw size={16} className="animate-spin text-blue-500" />
          <div>
            <p className="font-semibold">Actualizando prediccion automaticamente...</p>
            <p className="text-xs text-blue-600">Intento {reintento} de 6 Â· esperando al servidor (~8s)</p>
          </div>
        </div>
      )}

      {/* Resumen del periodo seleccionado */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-white/70 backdrop-blur-sm rounded-xl p-4 border border-purple-100">
          <div className="flex items-center gap-2 mb-1">
            <Package size={14} className="text-purple-500" />
            <span className="text-[10px] font-bold text-purple-700 uppercase tracking-wide">Unidades vendidas</span>
          </div>
          <p className="text-2xl font-bold text-gray-800">{totalUnidadesPeriodo}</p>
          {tiene_dos_precios && (
            <p className="text-[10px] text-gray-500">Chico: {totalUnidadesChico} Â· Grande: {totalUnidadesGrande}</p>
          )}
          <p className="text-[10px] text-gray-400 mt-1">Periodo seleccionado</p>
        </div>
        <div className="bg-white/70 backdrop-blur-sm rounded-xl p-4 border border-green-100">
          <div className="flex items-center gap-2 mb-1">
            <DollarSign size={14} className="text-green-500" />
            <span className="text-[10px] font-bold text-green-700 uppercase tracking-wide">Ingresos</span>
          </div>
          <p className="text-2xl font-bold text-gray-800">{fmt(totalIngresosPeriodo)}</p>
          <p className="text-[10px] text-gray-400 mt-1">Periodo seleccionado</p>
        </div>
        <div className="bg-white/70 backdrop-blur-sm rounded-xl p-4 border border-blue-100">
          <div className="flex items-center gap-2 mb-1">
            <Calendar size={14} className="text-blue-500" />
            <span className="text-[10px] font-bold text-blue-700 uppercase tracking-wide">Meses de datos</span>
          </div>
          <p className="text-2xl font-bold text-gray-800">{ventas_total.length}</p>
          <p className="text-[10px] text-gray-400 mt-1">{T0?.mes_label ?? 'â€”'} â†’ {Tf?.mes_label ?? 'â€”'}</p>
        </div>
        <div className={`bg-white/70 backdrop-blur-sm rounded-xl p-4 border ${tendBg.replace('bg-', 'border-').replace('-50', '-100')}`}>
          <div className="flex items-center gap-2 mb-1">
            <TendIcon size={14} className={tendColor} />
            <span className={`text-[10px] font-bold uppercase tracking-wide ${tendColor}`}>Cambio mensual</span>
          </div>
          <p className={`text-2xl font-bold ${tendColor}`}>
            {((Math.exp(Ktotal) - 1) * 100).toFixed(1)}%
          </p>
          <p className="text-[10px] text-gray-400 mt-1">
            {Ktotal > 0.01 ? 'Crecimiento' : Ktotal < -0.01 ? 'Decrecimiento' : 'Sin cambio significativo'} promedio
          </p>
        </div>
      </div>

      {/* Comparativo inicio vs fin del periodo */}
      <div className="bg-white/70 backdrop-blur-sm rounded-xl p-4 border border-indigo-100">
        <div className="flex items-center gap-2 mb-3">
          <Target size={14} className="text-indigo-500" />
          <span className="text-xs font-bold text-indigo-700 uppercase tracking-wide">Comparativo del periodo</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-center">
          <div className="text-center md:text-left">
            <p className="text-[11px] text-gray-500">Mes inicial</p>
            <p className="text-xl font-bold text-gray-800">{T0?.unidades ?? 0} <span className="text-xs font-normal text-gray-400">unidades</span></p>
            <p className="text-[10px] text-gray-400 capitalize">{T0?.mes_label ?? 'â€”'}</p>
          </div>
          <div className="text-center">
            <div className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold ${tendBg} ${tendColor}`}>
              <TendIcon size={14} />
              {Ktotal > 0 ? '+' : ''}{((Math.exp(Ktotal) - 1) * 100).toFixed(1)}% / mes
            </div>
          </div>
          <div className="text-center md:text-right">
            <p className="text-[11px] text-gray-500">Mes mas reciente</p>
            <p className="text-xl font-bold text-gray-800">{Tf?.unidades ?? 0} <span className="text-xs font-normal text-gray-400">unidades</span></p>
            <p className="text-[10px] text-gray-400 capitalize">{Tf?.mes_label ?? 'â€”'}</p>
          </div>
        </div>
      </div>

      {/* Predicciones 3 meses en cards */}
      {noHayPrediccion || pocosMeses ? (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm text-amber-800">
          <p className="font-semibold mb-1">No hay suficientes datos para predecir</p>
          <p className="text-xs">
            {totalUnidadesPeriodo === 0
              ? `No se registraron ventas de este producto en el rango seleccionado (${T0?.mes_label ?? ''} a ${Tf?.mes_label ?? ''}). Amplia el rango de fechas para obtener una prediccion.`
              : `Se necesitan al menos 2 meses con datos para calcular la prediccion. Amplia el rango de fechas.`}
          </p>
        </div>
      ) : (
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {mesesFuturo.map((m, i) => {
          const shade = i === 0 ? 'from-indigo-600 to-purple-600' : i === 1 ? 'from-indigo-500 to-purple-500' : 'from-indigo-400 to-purple-400';
          return (
            <div key={m.mes} className={`bg-gradient-to-br ${shade} rounded-xl p-4 text-white shadow-md`}>
              <p className="text-[10px] text-white/80 uppercase tracking-wide">Prediccion Â· Mes {m.offset}</p>
              <p className="text-xs capitalize font-semibold text-white/90">{m.mes_label}</p>
              <p className="text-3xl font-bold mt-1">{m.unidades} <span className="text-sm font-normal text-white/80">uds</span></p>
              {tiene_dos_precios && (
                <p className="text-[10px] text-white/80 mt-1">Chico: {m.unidades_chico} Â· Grande: {m.unidades_grande}</p>
              )}
              <p className="text-[10px] text-white/80 mt-1">Ingreso estimado: {fmt(m.ingresos_estimados)}</p>
            </div>
          );
        })}
      </div>
      )}

      {/* GrÃ¡fica histÃ³rico + predicciÃ³n */}
      <div className="bg-white rounded-xl p-4 border border-indigo-100">
        <div className="flex items-center gap-2 mb-3">
          <Activity size={14} className="text-indigo-500" />
          <span className="text-sm font-bold text-gray-800">Historico + Prediccion (3 meses)</span>
          <span className="ml-auto text-[10px] text-gray-400">Linea punteada = proyeccion</span>
        </div>
        <div className="flex items-end gap-2 h-52">
          {todosLosMeses.map((m) => {
            const valor = m.esPred ? m.unidades_pred : m.unidades;
            const h = (valor / maxU) * 100;
            return (
              <div key={m.mes} className="flex-1 flex flex-col items-center gap-1 min-w-0">
                <span className={`text-[10px] font-bold ${m.esPred ? 'text-indigo-500' : 'text-gray-700'}`}>{valor}</span>
                <div className="w-full h-40 flex items-end">
                  <div
                    className={`w-full rounded-t transition-all ${
                      m.esPred
                        ? 'bg-indigo-100 border-2 border-dashed border-indigo-400'
                        : 'bg-gradient-to-t from-purple-600 to-purple-400'
                    }`}
                    style={{ height: `${Math.max(h, 3)}%` }}
                    title={`${m.mes_label}: ${valor} uds${m.esPred ? ' (proyeccion)' : ''}`}
                  />
                </div>
                <span className="text-[9px] text-gray-500 capitalize text-center leading-tight">{m.mes_label}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Desglose por presentaciÃ³n si aplica */}
      {tiene_dos_precios && ventas_grande.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="bg-white/70 rounded-xl p-3 border border-purple-100">
            <p className="text-xs font-bold text-purple-700 mb-2">Presentacion Chica</p>
            <div className="flex items-end gap-1 h-20">
              {[...ventas_chico.map(x => ({ unidades: x.unidades, esPred: false })), ...mesesFuturo.map(m => ({ unidades: m.unidades_chico, esPred: true }))].map((v, i) => {
                const maxC = Math.max(...ventas_chico.map(x => x.unidades), ...mesesFuturo.map(m => m.unidades_chico), 1);
                const h = (v.unidades / maxC) * 100;
                return (
                  <div key={i} className="flex-1 flex items-end h-full">
                    <div className={`w-full rounded-t ${v.esPred ? 'bg-purple-200 border border-dashed border-purple-500' : 'bg-purple-500'}`}
                      style={{ height: `${Math.max(h, 3)}%` }} />
                  </div>
                );
              })}
            </div>
          </div>
          <div className="bg-white/70 rounded-xl p-3 border border-green-100">
            <p className="text-xs font-bold text-green-700 mb-2">Presentacion Grande</p>
            <div className="flex items-end gap-1 h-20">
              {[...ventas_grande.map(x => ({ unidades: x.unidades, esPred: false })), ...mesesFuturo.map(m => ({ unidades: m.unidades_grande, esPred: true }))].map((v, i) => {
                const maxG = Math.max(...ventas_grande.map(x => x.unidades), ...mesesFuturo.map(m => m.unidades_grande), 1);
                const h = (v.unidades / maxG) * 100;
                return (
                  <div key={i} className="flex-1 flex items-end h-full">
                    <div className={`w-full rounded-t ${v.esPred ? 'bg-green-200 border border-dashed border-green-500' : 'bg-green-500'}`}
                      style={{ height: `${Math.max(h, 3)}%` }} />
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      <p className="text-[10px] text-gray-500 italic">
        Esta prediccion se basa en la tendencia de los meses anteriores y es una estimacion. Los valores reales pueden variar segun factores externos (promociones, temporadas, etc).
      </p>
    </div>
  );
};

export default AnalisisVentas;
