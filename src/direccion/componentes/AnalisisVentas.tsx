import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  TrendingUp, TrendingDown, Calendar, DollarSign, ShoppingBag, Package,
  Target, Trophy, Clock, AlertCircle, RefreshCw, Check, X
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
  const [cargando, setCargando] = useState(false);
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
                <p className="text-xs text-gray-500">{data.dia_top.pedidos} pedidos · {fmt(data.dia_top.ingresos)}</p>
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

            {/* Hora del día */}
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
            {/* Distribución por categoría (donut) */}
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
                    {p.nombre} <span className="text-gray-400">· {p.categoria}</span>
                  </span>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50">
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

export default AnalisisVentas;
