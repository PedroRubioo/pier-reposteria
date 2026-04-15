import { useState, useEffect, useCallback } from 'react';
import {
  TrendingUp, TrendingDown, Minus, Search, ChefHat, BarChart3, DollarSign,
  Package, AlertTriangle, Check, X, RefreshCw, ArrowRight, Calendar
} from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
const getToken = () => localStorage.getItem('pierreposteria_token');
const authHeaders = () => ({ 'Authorization': `Bearer ${getToken()}`, 'Content-Type': 'application/json' });

interface ProductoRanking {
  id: number;
  nombre: string;
  precio_chico: string;
  precio_grande: string | null;
  imagen_url: string | null;
  categoria: string;
  total_vendido: number;
  ingresos_totales: string;
}

interface VentaMensual {
  mes: string;
  mes_label: string;
  unidades: number;
  ingresos: number;
}

interface Prediccion {
  unidades: number;
  ingresos_estimados: number;
  tendencia: 'subiendo' | 'bajando' | 'estable';
  tendencia_valor: number;
}

interface Resumen {
  total_unidades: number;
  total_ingresos: number;
  promedio_mensual: number;
}

const fallbackImg = 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=100';

const SimuladorProduccion = () => {
  const [productos, setProductos] = useState<ProductoRanking[]>([]);
  const [productoSeleccionado, setProductoSeleccionado] = useState<number | null>(null);
  const [ventas, setVentas] = useState<VentaMensual[]>([]);
  const [prediccion, setPrediccion] = useState<Prediccion | null>(null);
  const [resumen, setResumen] = useState<Resumen | null>(null);
  const [cargandoProductos, setCargandoProductos] = useState(true);
  const [cargandoVentas, setCargandoVentas] = useState(false);
  const [busqueda, setBusqueda] = useState('');
  const [toast, setToast] = useState<{ msg: string; tipo: 'exito' | 'error' } | null>(null);

  const mostrarToast = useCallback((m: string, t: 'exito' | 'error') => {
    setToast({ msg: m, tipo: t });
    setTimeout(() => setToast(null), 3000);
  }, []);

  // Cargar ranking de productos
  useEffect(() => {
    const cargar = async () => {
      try {
        const res = await fetch(`${API_URL}/api/simulador/productos-ranking`, { headers: authHeaders() });
        const data = await res.json();
        if (data.success && data.productos.length > 0) {
          setProductos(data.productos);
          setProductoSeleccionado(data.productos[0].id);
        }
      } catch { mostrarToast('Error cargando productos', 'error'); }
      finally { setCargandoProductos(false); }
    };
    cargar();
  }, []);

  // Cargar ventas cuando cambia el producto seleccionado
  useEffect(() => {
    if (!productoSeleccionado) return;
    const cargar = async () => {
      setCargandoVentas(true);
      try {
        const res = await fetch(`${API_URL}/api/simulador/ventas-mensuales/${productoSeleccionado}?meses=6`, { headers: authHeaders() });
        const data = await res.json();
        if (data.success) {
          setVentas(data.ventas_mensuales);
          setPrediccion(data.prediccion);
          setResumen(data.resumen);
        }
      } catch { mostrarToast('Error cargando ventas', 'error'); }
      finally { setCargandoVentas(false); }
    };
    cargar();
  }, [productoSeleccionado]);

  const productoActual = productos.find(p => p.id === productoSeleccionado);
  const productosFiltrados = productos.filter(p => p.nombre.toLowerCase().includes(busqueda.toLowerCase()));
  const maxUnidades = Math.max(...ventas.map(v => v.unidades), 1);

  const fmt = (n: number) => `$${n.toLocaleString('es-MX', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;

  const TendenciaIcon = prediccion?.tendencia === 'subiendo' ? TrendingUp : prediccion?.tendencia === 'bajando' ? TrendingDown : Minus;
  const tendenciaColor = prediccion?.tendencia === 'subiendo' ? 'text-green-600' : prediccion?.tendencia === 'bajando' ? 'text-red-500' : 'text-gray-500';
  const tendenciaBg = prediccion?.tendencia === 'subiendo' ? 'bg-green-50' : prediccion?.tendencia === 'bajando' ? 'bg-red-50' : 'bg-gray-50';

  if (cargandoProductos) {
    return (
      <div className="flex items-center justify-center py-20">
        <RefreshCw size={32} className="animate-spin text-purple-500" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
          <ChefHat size={24} className="text-purple-500" />
          Simulador de Produccion
        </h2>
        <p className="text-sm text-gray-500 mt-1">
          Analisis de ventas y prediccion de demanda por producto
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* ═══ COLUMNA IZQUIERDA: RANKING DE PRODUCTOS ═══ */}
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-gray-100">
              <h3 className="text-sm font-bold text-gray-800 mb-3">Productos por Ventas</h3>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={14} />
                <input type="text" value={busqueda} onChange={e => setBusqueda(e.target.value)}
                  placeholder="Buscar producto..."
                  className="w-full pl-9 pr-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-purple-400" />
              </div>
            </div>
            <div className="max-h-[500px] overflow-y-auto">
              {productosFiltrados.map((p, i) => (
                <button key={p.id} onClick={() => setProductoSeleccionado(p.id)}
                  className={`w-full flex items-center gap-3 p-3 text-left transition-all hover:bg-purple-50/50 ${
                    productoSeleccionado === p.id ? 'bg-purple-50 border-l-4 border-purple-500' : 'border-l-4 border-transparent'
                  }`}>
                  <div className="relative flex-shrink-0">
                    <img src={p.imagen_url || fallbackImg} alt={p.nombre}
                      className="w-10 h-10 rounded-lg object-cover"
                      onError={(e) => { (e.target as HTMLImageElement).src = fallbackImg; }} />
                    <span className="absolute -top-1 -left-1 w-5 h-5 bg-purple-600 text-white text-[9px] font-bold rounded-full flex items-center justify-center">
                      {i + 1}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-gray-800 truncate">{p.nombre}</p>
                    <p className="text-[11px] text-gray-400">{p.categoria}</p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="text-sm font-bold text-purple-600">{p.total_vendido}</p>
                    <p className="text-[10px] text-gray-400">vendidos</p>
                  </div>
                </button>
              ))}
              {productosFiltrados.length === 0 && (
                <div className="p-6 text-center text-sm text-gray-400">Sin resultados</div>
              )}
            </div>
          </div>
        </div>

        {/* ═══ COLUMNA DERECHA: ANALISIS ═══ */}
        <div className="lg:col-span-2 space-y-6">
          {productoActual ? (
            <>
              {/* Info del producto seleccionado */}
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
                <div className="flex items-center gap-4">
                  <img src={productoActual.imagen_url || fallbackImg} alt={productoActual.nombre}
                    className="w-16 h-16 rounded-xl object-cover shadow-md"
                    onError={(e) => { (e.target as HTMLImageElement).src = fallbackImg; }} />
                  <div className="flex-1">
                    <h3 className="text-xl font-bold text-gray-800">{productoActual.nombre}</h3>
                    <p className="text-sm text-gray-500">{productoActual.categoria} — ${parseFloat(productoActual.precio_chico).toLocaleString('es-MX')} MXN</p>
                  </div>
                  {prediccion && (
                    <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-semibold ${tendenciaBg} ${tendenciaColor}`}>
                      <TendenciaIcon size={16} />
                      {prediccion.tendencia === 'subiendo' ? 'En alza' : prediccion.tendencia === 'bajando' ? 'En baja' : 'Estable'}
                    </div>
                  )}
                </div>
              </div>

              {/* Stats */}
              {cargandoVentas ? (
                <div className="flex items-center justify-center py-16">
                  <RefreshCw size={24} className="animate-spin text-purple-400" />
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm">
                      <div className="flex items-center gap-2 mb-2">
                        <div className="w-8 h-8 bg-purple-50 rounded-lg flex items-center justify-center"><Package size={16} className="text-purple-500" /></div>
                      </div>
                      <p className="text-2xl font-bold text-gray-800">{resumen?.total_unidades || 0}</p>
                      <p className="text-xs text-gray-500">Vendidos (6 meses)</p>
                    </div>
                    <div className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm">
                      <div className="flex items-center gap-2 mb-2">
                        <div className="w-8 h-8 bg-green-50 rounded-lg flex items-center justify-center"><DollarSign size={16} className="text-green-500" /></div>
                      </div>
                      <p className="text-2xl font-bold text-gray-800">{fmt(resumen?.total_ingresos || 0)}</p>
                      <p className="text-xs text-gray-500">Ingresos (6 meses)</p>
                    </div>
                    <div className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm">
                      <div className="flex items-center gap-2 mb-2">
                        <div className="w-8 h-8 bg-blue-50 rounded-lg flex items-center justify-center"><BarChart3 size={16} className="text-blue-500" /></div>
                      </div>
                      <p className="text-2xl font-bold text-gray-800">{resumen?.promedio_mensual || 0}</p>
                      <p className="text-xs text-gray-500">Promedio mensual</p>
                    </div>
                    <div className={`rounded-xl p-4 border shadow-sm ${tendenciaBg} border-gray-100`}>
                      <div className="flex items-center gap-2 mb-2">
                        <div className="w-8 h-8 bg-white/60 rounded-lg flex items-center justify-center"><ArrowRight size={16} className={tendenciaColor} /></div>
                      </div>
                      <p className={`text-2xl font-bold ${tendenciaColor}`}>{prediccion?.unidades || 0}</p>
                      <p className="text-xs text-gray-500">Prediccion prox. mes</p>
                    </div>
                  </div>

                  {/* Grafica de barras */}
                  <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
                    <div className="flex items-center justify-between mb-6">
                      <h4 className="font-bold text-gray-800 flex items-center gap-2">
                        <Calendar size={16} className="text-purple-500" /> Ventas Mensuales
                      </h4>
                      <span className="text-xs text-gray-400">Ultimos 6 meses</span>
                    </div>
                    <div className="flex items-end gap-3 h-48">
                      {ventas.map((v, i) => {
                        const height = maxUnidades > 0 ? (v.unidades / maxUnidades) * 100 : 0;
                        const esPred = i === ventas.length - 1;
                        return (
                          <div key={v.mes} className="flex-1 flex flex-col items-center gap-2">
                            <span className="text-xs font-bold text-gray-700">{v.unidades}</span>
                            <div className="w-full relative" style={{ height: '160px' }}>
                              <div
                                className={`absolute bottom-0 w-full rounded-t-lg transition-all duration-500 ${
                                  esPred ? 'bg-purple-400' : 'bg-gradient-to-t from-purple-600 to-purple-400'
                                }`}
                                style={{ height: `${Math.max(height, 4)}%` }}
                              />
                            </div>
                            <span className="text-[10px] text-gray-500 text-center leading-tight">{v.mes_label}</span>
                          </div>
                        );
                      })}
                      {/* Barra de prediccion */}
                      {prediccion && (
                        <div className="flex-1 flex flex-col items-center gap-2">
                          <span className="text-xs font-bold text-purple-500">{prediccion.unidades}</span>
                          <div className="w-full relative" style={{ height: '160px' }}>
                            <div
                              className="absolute bottom-0 w-full rounded-t-lg bg-purple-200 border-2 border-dashed border-purple-400 transition-all duration-500"
                              style={{ height: `${Math.max((prediccion.unidades / maxUnidades) * 100, 4)}%` }}
                            />
                          </div>
                          <span className="text-[10px] text-purple-500 font-semibold text-center leading-tight">Prediccion</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Prediccion detallada */}
                  {prediccion && (
                    <div className={`rounded-2xl border shadow-sm p-6 ${tendenciaBg} border-gray-100`}>
                      <h4 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
                        <TendenciaIcon size={18} className={tendenciaColor} /> Prediccion para el Proximo Mes
                      </h4>
                      <div className="grid md:grid-cols-3 gap-4">
                        <div className="bg-white/60 backdrop-blur-sm rounded-xl p-4">
                          <p className="text-xs text-gray-500 mb-1">Unidades estimadas</p>
                          <p className="text-3xl font-bold text-gray-800">{prediccion.unidades}</p>
                        </div>
                        <div className="bg-white/60 backdrop-blur-sm rounded-xl p-4">
                          <p className="text-xs text-gray-500 mb-1">Ingresos estimados</p>
                          <p className="text-3xl font-bold text-green-600">{fmt(prediccion.ingresos_estimados)}</p>
                        </div>
                        <div className="bg-white/60 backdrop-blur-sm rounded-xl p-4">
                          <p className="text-xs text-gray-500 mb-1">Tendencia</p>
                          <p className={`text-xl font-bold ${tendenciaColor} flex items-center gap-2`}>
                            <TendenciaIcon size={20} />
                            {prediccion.tendencia === 'subiendo' ? `+${prediccion.tendencia_valor} unidades` : prediccion.tendencia === 'bajando' ? `${prediccion.tendencia_valor} unidades` : 'Sin cambio'}
                          </p>
                        </div>
                      </div>
                      <p className="text-xs text-gray-400 mt-4">
                        Basado en el promedio y tendencia de los ultimos 3 meses. La prediccion es una estimacion y puede variar.
                      </p>
                    </div>
                  )}

                  {/* Tabla de ingresos por mes */}
                  <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                    <div className="px-6 py-4 border-b border-gray-100">
                      <h4 className="font-bold text-gray-800">Detalle por Mes</h4>
                    </div>
                    <table className="w-full">
                      <thead>
                        <tr className="bg-gray-50 border-b border-gray-100">
                          <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 uppercase">Mes</th>
                          <th className="text-right px-6 py-3 text-xs font-semibold text-gray-500 uppercase">Unidades</th>
                          <th className="text-right px-6 py-3 text-xs font-semibold text-gray-500 uppercase">Ingresos</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-50">
                        {ventas.map(v => (
                          <tr key={v.mes} className="hover:bg-gray-50/50">
                            <td className="px-6 py-3 text-sm font-medium text-gray-700 capitalize">{v.mes_label}</td>
                            <td className="px-6 py-3 text-sm text-right font-semibold text-gray-800">{v.unidades}</td>
                            <td className="px-6 py-3 text-sm text-right font-semibold text-green-600">{fmt(v.ingresos)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </>
          ) : (
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm flex items-center justify-center min-h-[400px]">
              <div className="text-center">
                <ChefHat size={48} className="mx-auto text-gray-300 mb-4" />
                <h3 className="text-lg font-bold text-gray-400">Selecciona un producto</h3>
                <p className="text-sm text-gray-400 mt-1">Elige un producto del ranking para ver su analisis</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50">
          <div className={`flex items-center gap-3 px-5 py-3 rounded-xl shadow-lg border ${
            toast.tipo === 'exito' ? 'bg-green-50 border-green-200 text-green-800' : 'bg-red-50 border-red-200 text-red-800'
          }`}>
            {toast.tipo === 'exito' ? <Check size={18} className="text-green-600" /> : <AlertTriangle size={18} className="text-red-600" />}
            <p className="text-sm font-medium">{toast.msg}</p>
            <button onClick={() => setToast(null)} className="ml-2 text-gray-400 hover:text-gray-600"><X size={14} /></button>
          </div>
        </div>
      )}
    </div>
  );
};

export default SimuladorProduccion;
