import { useState, useEffect, useCallback } from 'react';
import {
  TrendingUp, TrendingDown, Minus, Search, ChefHat, BarChart3,
  Package, AlertTriangle, Check, X, RefreshCw, ArrowRight, Calendar,
  Target, Activity
} from 'lucide-react';
import AnalisisVentas from '../componentes/AnalisisVentas';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
const getToken = () => localStorage.getItem('pierreposteria_token');
const authHeaders = () => ({ 'Authorization': `Bearer ${getToken()}`, 'Content-Type': 'application/json' });

interface ProductoRanking {
  id: number;
  nombre: string;
  precio_chico: string;
  precio_grande: string | null;
  imagen_url: string | null;
  categoria_id: number;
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

interface PrediccionTamano {
  unidades: number;
  ingresos_estimados: number;
  K: number;
  promedio: number;
  moda: number;
  T0: number;
  Tf: number;
}

interface Prediccion {
  total: {
    unidades: number;
    ingresos_estimados: number;
  };
  chico: PrediccionTamano | null;
  grande: PrediccionTamano | null;
  tendencia: 'subiendo' | 'bajando' | 'estable';
  tendencia_valor: number;
  K_total: number;
}

interface ResumenTamano {
  unidades: number;
  ingresos: number;
}

interface Resumen {
  total_unidades: number;
  total_ingresos: number;
  promedio_mensual: number;
  moda_mensual: number;
  chico: ResumenTamano | null;
  grande: ResumenTamano | null;
}

interface VentasResponse {
  success: boolean;
  tiene_dos_precios: boolean;
  ventas_chico: VentaMensual[];
  ventas_grande: VentaMensual[] | null;
  ventas_total: VentaMensual[];
  prediccion: Prediccion;
  resumen: Resumen;
}

const fallbackImg = 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=100';

const SimuladorProduccion = () => {
  const [productos, setProductos] = useState<ProductoRanking[]>([]);
  const [productoSeleccionado, setProductoSeleccionado] = useState<number | null>(null);
  const [tieneDosPrecios, setTieneDosPrecios] = useState(false);
  const [ventasTotal, setVentasTotal] = useState<VentaMensual[]>([]);
  const [ventasChico, setVentasChico] = useState<VentaMensual[]>([]);
  const [ventasGrande, setVentasGrande] = useState<VentaMensual[]>([]);
  const [prediccion, setPrediccion] = useState<Prediccion | null>(null);
  const [resumen, setResumen] = useState<Resumen | null>(null);
  const [cargandoProductos, setCargandoProductos] = useState(true);
  const [cargandoVentas, setCargandoVentas] = useState(false);
  const [tab, setTab] = useState<'prediccion' | 'analisis'>('prediccion');
  const [busqueda, setBusqueda] = useState('');
  const [categoriaFiltro, setCategoriaFiltro] = useState<string>('todas');
  const [mesInicioIdx, setMesInicioIdx] = useState<number>(0);
  const [mesFinIdx, setMesFinIdx] = useState<number>(5);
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
        const data: { success: boolean; productos: ProductoRanking[] } = await res.json();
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
        const data: VentasResponse = await res.json();
        if (data.success) {
          setTieneDosPrecios(data.tiene_dos_precios);
          setVentasTotal(data.ventas_total);
          setVentasChico(data.ventas_chico);
          setVentasGrande(data.ventas_grande || []);
          setPrediccion(data.prediccion);
          setResumen(data.resumen);
          setMesInicioIdx(0);
          setMesFinIdx(data.ventas_total.length - 1);
        }
      } catch { mostrarToast('Error cargando ventas', 'error'); }
      finally { setCargandoVentas(false); }
    };
    cargar();
  }, [productoSeleccionado]);

  const productoActual = productos.find(p => p.id === productoSeleccionado);

  const categoriasDisponibles = Array.from(new Set(productos.map(p => p.categoria))).sort();

  const productosFiltrados = productos.filter(p =>
    p.nombre.toLowerCase().includes(busqueda.toLowerCase()) &&
    (categoriaFiltro === 'todas' || p.categoria === categoriaFiltro)
  );

  // Calculo client-side con la MISMA formula del backend:
  // K = ln(Tf / T0) / n ; prediccion = Tf * e^K
  // Usa los 2 puntos que el usuario selecciono (mesInicioIdx, mesFinIdx).
  const calcPredRango = (ventas: VentaMensual[], iniIdx: number, finIdx: number) => {
    if (ventas.length === 0 || iniIdx >= finIdx) return null;
    const T0 = ventas[iniIdx]?.unidades || 0;
    const Tf = ventas[finIdx]?.unidades || 0;
    const periodos = finIdx - iniIdx;
    const K = (T0 > 0 && Tf > 0) ? Math.log(Tf / T0) / periodos : 0;
    const unidades = Math.max(0, Math.round(Tf * Math.exp(K)));
    return { T0, Tf, periodos, K, unidades };
  };

  const predRango = calcPredRango(ventasTotal, mesInicioIdx, mesFinIdx);
  const predRangoChico = tieneDosPrecios ? calcPredRango(ventasChico, mesInicioIdx, mesFinIdx) : null;
  const predRangoGrande = tieneDosPrecios ? calcPredRango(ventasGrande, mesInicioIdx, mesFinIdx) : null;

  const ventasTotalFiltradas = ventasTotal.slice(mesInicioIdx, mesFinIdx + 1);
  const ventasChicoFiltradas = ventasChico.slice(mesInicioIdx, mesFinIdx + 1);
  const ventasGrandeFiltradas = ventasGrande.slice(mesInicioIdx, mesFinIdx + 1);

  const tendencia = prediccion?.tendencia ?? 'estable';
  const TendenciaIcon = tendencia === 'subiendo' ? TrendingUp : tendencia === 'bajando' ? TrendingDown : Minus;
  const tendenciaColor = tendencia === 'subiendo' ? 'text-green-600' : tendencia === 'bajando' ? 'text-red-500' : 'text-gray-500';
  const tendenciaBg = tendencia === 'subiendo' ? 'bg-green-50' : tendencia === 'bajando' ? 'bg-red-50' : 'bg-gray-50';

  // Componente de grafica de barras reutilizable
  const BarChart = ({ datos, predUnidades, color, titulo, label }: {
    datos: VentaMensual[];
    predUnidades: number;
    color: 'purple' | 'green';
    titulo: string;
    label: string;
  }) => {
    const maxU = Math.max(...datos.map(v => v.unidades), predUnidades, 1);
    const barFrom = color === 'purple' ? 'from-purple-600 to-purple-400' : 'from-green-600 to-green-400';
    const barSolid = color === 'purple' ? 'bg-purple-400' : 'bg-green-400';
    const predBorder = color === 'purple' ? 'border-purple-400' : 'border-green-400';
    const predBg = color === 'purple' ? 'bg-purple-200' : 'bg-green-200';
    const predText = color === 'purple' ? 'text-purple-500' : 'text-green-500';
    const iconColor = color === 'purple' ? 'text-purple-500' : 'text-green-500';

    return (
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 flex-1">
        <div className="flex items-center justify-between mb-6">
          <h4 className="font-bold text-gray-800 flex items-center gap-2">
            <Calendar size={16} className={iconColor} /> {titulo}
          </h4>
          <span className="text-xs text-gray-400">{label}</span>
        </div>
        <div className="flex items-end gap-3 h-48">
          {datos.map((v, i) => {
            const height = maxU > 0 ? (v.unidades / maxU) * 100 : 0;
            const esPred = i === datos.length - 1;
            return (
              <div key={v.mes} className="flex-1 flex flex-col items-center gap-2">
                <span className="text-xs font-bold text-gray-700">{v.unidades}</span>
                <div className="w-full relative" style={{ height: '160px' }}>
                  <div
                    className={`absolute bottom-0 w-full rounded-t-lg transition-all duration-500 ${
                      esPred ? barSolid : `bg-gradient-to-t ${barFrom}`
                    }`}
                    style={{ height: `${Math.max(height, 4)}%` }}
                  />
                </div>
                <span className="text-[10px] text-gray-500 text-center leading-tight">{v.mes_label}</span>
              </div>
            );
          })}
          {predUnidades > 0 && (
            <div className="flex-1 flex flex-col items-center gap-2">
              <span className={`text-xs font-bold ${predText}`}>{predUnidades}</span>
              <div className="w-full relative" style={{ height: '160px' }}>
                <div
                  className={`absolute bottom-0 w-full rounded-t-lg ${predBg} border-2 border-dashed ${predBorder} transition-all duration-500`}
                  style={{ height: `${Math.max((predUnidades / maxU) * 100, 4)}%` }}
                />
              </div>
              <span className={`text-[10px] ${predText} font-semibold text-center leading-tight`}>Prediccion</span>
            </div>
          )}
        </div>
      </div>
    );
  };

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
          {tab === 'prediccion'
            ? 'Analisis de ventas y prediccion de demanda por producto'
            : 'Reportes y metricas operativas por periodo'}
        </p>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-1.5 inline-flex gap-1">
        <button
          onClick={() => setTab('prediccion')}
          className={`px-5 py-2 rounded-lg text-sm font-semibold flex items-center gap-2 transition-all ${
            tab === 'prediccion' ? 'bg-purple-600 text-white shadow-md' : 'text-gray-600 hover:bg-gray-50'
          }`}
        >
          <Target size={16} />
          Prediccion
        </button>
        <button
          onClick={() => setTab('analisis')}
          className={`px-5 py-2 rounded-lg text-sm font-semibold flex items-center gap-2 transition-all ${
            tab === 'analisis' ? 'bg-purple-600 text-white shadow-md' : 'text-gray-600 hover:bg-gray-50'
          }`}
        >
          <Activity size={16} />
          Analisis de Ventas
        </button>
      </div>

      {tab === 'analisis' ? (
        <AnalisisVentas productos={productos} />
      ) : (
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* COLUMNA IZQUIERDA: RANKING DE PRODUCTOS */}
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-gray-100 space-y-3">
              <h3 className="text-sm font-bold text-gray-800">Productos por Ventas</h3>
              <select
                value={categoriaFiltro}
                onChange={e => setCategoriaFiltro(e.target.value)}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-purple-400 bg-white"
              >
                <option value="todas">Todas las categorias</option>
                {categoriasDisponibles.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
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

        {/* COLUMNA DERECHA: ANALISIS */}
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
                    <p className="text-sm text-gray-500">
                      {productoActual.categoria} — ${parseFloat(productoActual.precio_chico).toLocaleString('es-MX')} MXN
                      {productoActual.precio_grande && (
                        <span> / ${parseFloat(productoActual.precio_grande).toLocaleString('es-MX')} MXN</span>
                      )}
                    </p>
                  </div>
                  {prediccion && (
                    <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-semibold ${tendenciaBg} ${tendenciaColor}`}>
                      <TendenciaIcon size={16} />
                      {tendencia === 'subiendo' ? 'En alza' : tendencia === 'bajando' ? 'En baja' : 'Estable'}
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
                  {/* Datos de entrada al modelo */}
                  {ventasTotal.length > 0 && (
                    <div className="bg-gradient-to-br from-purple-50 to-white rounded-2xl border border-purple-100 shadow-sm p-6">
                      <div className="flex items-center gap-2 mb-4">
                        <Calendar size={18} className="text-purple-500" />
                        <h4 className="font-bold text-gray-800">Datos de entrada al modelo</h4>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-5">
                        <div>
                          <label className="text-xs font-semibold text-gray-600 uppercase tracking-wide">Fecha inicial (T₀)</label>
                          <select
                            value={mesInicioIdx}
                            onChange={e => {
                              const v = parseInt(e.target.value);
                              setMesInicioIdx(v);
                              if (v >= mesFinIdx) setMesFinIdx(Math.min(v + 1, ventasTotal.length - 1));
                            }}
                            className="mt-1 w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-purple-400 bg-white capitalize"
                          >
                            {ventasTotal.map((v, i) => (
                              <option key={v.mes} value={i} disabled={i >= mesFinIdx}>{v.mes_label}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="text-xs font-semibold text-gray-600 uppercase tracking-wide">Fecha final (T_f)</label>
                          <select
                            value={mesFinIdx}
                            onChange={e => setMesFinIdx(parseInt(e.target.value))}
                            className="mt-1 w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-purple-400 bg-white capitalize"
                          >
                            {ventasTotal.map((v, i) => (
                              <option key={v.mes} value={i} disabled={i <= mesInicioIdx}>{v.mes_label}</option>
                            ))}
                          </select>
                        </div>
                      </div>

                      {predRango && (
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                          <div className="bg-white rounded-lg p-3 border border-gray-100">
                            <p className="text-[10px] text-gray-500 uppercase tracking-wide">T₀</p>
                            <p className="text-xl font-bold text-gray-800">{predRango.T0} <span className="text-xs font-normal text-gray-400">uds</span></p>
                            <p className="text-[10px] text-gray-400 capitalize">{ventasTotal[mesInicioIdx]?.mes_label}</p>
                          </div>
                          <div className="bg-white rounded-lg p-3 border border-gray-100">
                            <p className="text-[10px] text-gray-500 uppercase tracking-wide">T_f</p>
                            <p className="text-xl font-bold text-gray-800">{predRango.Tf} <span className="text-xs font-normal text-gray-400">uds</span></p>
                            <p className="text-[10px] text-gray-400 capitalize">{ventasTotal[mesFinIdx]?.mes_label}</p>
                          </div>
                          <div className="bg-white rounded-lg p-3 border border-gray-100">
                            <p className="text-[10px] text-gray-500 uppercase tracking-wide">n (meses)</p>
                            <p className="text-xl font-bold text-gray-800">{predRango.periodos}</p>
                            <p className="text-[10px] text-gray-400">Intervalo</p>
                          </div>
                          <div className="bg-purple-600 rounded-lg p-3 text-white shadow-md">
                            <p className="text-[10px] text-purple-100 uppercase tracking-wide">Prediccion</p>
                            <p className="text-xl font-bold">{predRango.unidades} <span className="text-xs font-normal text-purple-200">uds</span></p>
                            <p className="text-[10px] text-purple-200">Proximo mes</p>
                          </div>
                        </div>
                      )}
                      {tieneDosPrecios && predRangoChico && predRangoGrande && (
                        <p className="text-[11px] text-gray-500 mt-3">
                          Desglose prediccion: <span className="font-semibold text-purple-600">Chico {predRangoChico.unidades} uds</span> · <span className="font-semibold text-green-600">Grande {predRangoGrande.unidades} uds</span>
                        </p>
                      )}
                    </div>
                  )}

                  {/* 4 stat cards */}
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                    <div className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm">
                      <div className="flex items-center gap-2 mb-2">
                        <div className="w-8 h-8 bg-purple-50 rounded-lg flex items-center justify-center"><Package size={16} className="text-purple-500" /></div>
                      </div>
                      <p className="text-2xl font-bold text-gray-800">{resumen?.total_unidades || 0}</p>
                      <p className="text-xs text-gray-500">Vendidos (6 meses)</p>
                      {tieneDosPrecios && resumen?.chico && resumen?.grande && (
                        <p className="text-[10px] text-gray-400 mt-1">Chico: {resumen.chico.unidades} | Grande: {resumen.grande.unidades}</p>
                      )}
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
                      <p className={`text-2xl font-bold ${tendenciaColor}`}>{prediccion?.total.unidades || 0}</p>
                      <p className="text-xs text-gray-500">Prediccion prox. mes</p>
                      {tieneDosPrecios && prediccion?.chico && prediccion?.grande && (
                        <p className="text-[10px] text-gray-400 mt-1">Chico: {prediccion.chico.unidades} | Grande: {prediccion.grande.unidades}</p>
                      )}
                    </div>
                  </div>

                  {/* Graficas de barras (rango seleccionado) */}
                  {tieneDosPrecios ? (
                    <>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <BarChart
                          datos={ventasChicoFiltradas}
                          predUnidades={predRangoChico?.unidades ?? 0}
                          color="purple"
                          titulo="Ventas Chico"
                          label="Rango seleccionado"
                        />
                        <BarChart
                          datos={ventasGrandeFiltradas}
                          predUnidades={predRangoGrande?.unidades ?? 0}
                          color="green"
                          titulo="Ventas Grande"
                          label="Rango seleccionado"
                        />
                      </div>
                      <BarChart
                        datos={ventasTotalFiltradas}
                        predUnidades={predRango?.unidades ?? 0}
                        color="purple"
                        titulo="Ventas Totales"
                        label="Chico + Grande combinados"
                      />
                    </>
                  ) : (
                    <BarChart
                      datos={ventasTotalFiltradas}
                      predUnidades={predRango?.unidades ?? 0}
                      color="purple"
                      titulo="Ventas Mensuales"
                      label="Rango seleccionado"
                    />
                  )}

                  {/* Prediccion detallada */}
                  {prediccion && (
                    <div className={`rounded-2xl border shadow-sm p-6 ${tendenciaBg} border-gray-100`}>
                      <h4 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
                        <TendenciaIcon size={18} className={tendenciaColor} /> Prediccion para el Proximo Mes
                      </h4>
                      <div className={`grid gap-4 ${tieneDosPrecios ? 'md:grid-cols-1' : 'md:grid-cols-2'}`}>
                        <div className="bg-white/60 backdrop-blur-sm rounded-xl p-4">
                          <p className="text-xs text-gray-500 mb-1">Unidades estimadas (total)</p>
                          <p className="text-3xl font-bold text-gray-800">{prediccion.total.unidades}</p>
                          {tieneDosPrecios && prediccion.chico && prediccion.grande && (
                            <p className="text-xs text-gray-400 mt-1">Chico: {prediccion.chico.unidades} | Grande: {prediccion.grande.unidades}</p>
                          )}
                        </div>
                        {!tieneDosPrecios && (
                          <div className="bg-white/60 backdrop-blur-sm rounded-xl p-4">
                            <p className="text-xs text-gray-500 mb-1">Tendencia</p>
                            <p className={`text-xl font-bold ${tendenciaColor} flex items-center gap-2`}>
                              <TendenciaIcon size={20} />
                              {tendencia === 'subiendo' ? 'En alza' : tendencia === 'bajando' ? 'En baja' : 'Estable'}
                            </p>
                          </div>
                        )}
                      </div>
                      {tieneDosPrecios && prediccion.chico && prediccion.grande && (
                        <div className="grid md:grid-cols-2 gap-4 mt-4">
                          <div className="bg-white/60 backdrop-blur-sm rounded-xl p-4">
                            <p className="text-xs text-gray-500 mb-1">Tendencia Chico</p>
                            <p className={`text-lg font-bold flex items-center gap-2 ${
                              prediccion.chico.K > 0 ? 'text-green-600' : prediccion.chico.K < 0 ? 'text-red-500' : 'text-gray-500'
                            }`}>
                              {prediccion.chico.K > 0 ? <TrendingUp size={18} /> : prediccion.chico.K < 0 ? <TrendingDown size={18} /> : <Minus size={18} />}
                              {prediccion.chico.K > 0 ? 'En alza' : prediccion.chico.K < 0 ? 'En baja' : 'Estable'}
                            </p>
                          </div>
                          <div className="bg-white/60 backdrop-blur-sm rounded-xl p-4">
                            <p className="text-xs text-gray-500 mb-1">Tendencia Grande</p>
                            <p className={`text-lg font-bold flex items-center gap-2 ${
                              prediccion.grande.K > 0 ? 'text-green-600' : prediccion.grande.K < 0 ? 'text-red-500' : 'text-gray-500'
                            }`}>
                              {prediccion.grande.K > 0 ? <TrendingUp size={18} /> : prediccion.grande.K < 0 ? <TrendingDown size={18} /> : <Minus size={18} />}
                              {prediccion.grande.K > 0 ? 'En alza' : prediccion.grande.K < 0 ? 'En baja' : 'Estable'}
                            </p>
                          </div>
                        </div>
                      )}
                      <p className="text-xs text-gray-400 mt-4">
                        Basado en el modelo de crecimiento/decrecimiento exponencial. La prediccion es una estimacion y puede variar.
                      </p>
                    </div>
                  )}

                  {/* Tabla de ingresos por mes */}
                  <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                    <div className="px-6 py-4 border-b border-gray-100">
                      <h4 className="font-bold text-gray-800">Detalle por Mes</h4>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead>
                          <tr className="bg-gray-50 border-b border-gray-100">
                            <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 uppercase">Mes</th>
                            {tieneDosPrecios ? (
                              <>
                                <th className="text-right px-4 py-3 text-xs font-semibold text-purple-500 uppercase">Uds. Chico</th>
                                <th className="text-right px-4 py-3 text-xs font-semibold text-green-500 uppercase">Uds. Grande</th>
                                <th className="text-right px-6 py-3 text-xs font-semibold text-gray-500 uppercase">Total Uds.</th>
                              </>
                            ) : (
                              <>
                                <th className="text-right px-6 py-3 text-xs font-semibold text-gray-500 uppercase">Unidades</th>
                              </>
                            )}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50">
                          {ventasTotal.map((v, idx) => {
                            const vc = ventasChico[idx];
                            const vg = ventasGrande[idx];
                            return (
                              <tr key={v.mes} className="hover:bg-gray-50/50">
                                <td className="px-6 py-3 text-sm font-medium text-gray-700 capitalize">{v.mes_label}</td>
                                {tieneDosPrecios ? (
                                  <>
                                    <td className="px-4 py-3 text-sm text-right font-semibold text-purple-600">{vc?.unidades ?? 0}</td>
                                    <td className="px-4 py-3 text-sm text-right font-semibold text-green-600">{vg?.unidades ?? 0}</td>
                                    <td className="px-6 py-3 text-sm text-right font-bold text-gray-800">{v.unidades}</td>
                                  </>
                                ) : (
                                  <>
                                    <td className="px-6 py-3 text-sm text-right font-semibold text-gray-800">{v.unidades}</td>
                                  </>
                                )}
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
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
      )}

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
