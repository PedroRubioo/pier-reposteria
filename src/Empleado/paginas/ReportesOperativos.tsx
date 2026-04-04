import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  BarChart3, TrendingUp, Package, ShoppingCart, DollarSign, Users,
  ArrowUpRight, ArrowDownRight, Download, Clock,
  Star, Percent, Award, Coffee, Cake, Loader2
} from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL ||
  (window.location.hostname === 'localhost'
    ? 'http://localhost:5000/api'
    : 'https://pier-reposteria-backend.onrender.com/api');

const getHeaders = () => ({
  'Authorization': `Bearer ${localStorage.getItem('pierreposteria_token')}`,
  'Content-Type': 'application/json',
});

type Periodo = 'semana' | 'mes' | 'trimestre';

interface Pedido {
  id: number;
  numero: string;
  total: string;
  estado: string;
  created_at: string;
  cliente_nombre: string;
  cliente_apellido: string;
  cliente_email: string;
}

interface PeriodRange { start: Date; end: Date; }

const getPeriodRange = (periodo: Periodo): { current: PeriodRange; previous: PeriodRange } => {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);

  if (periodo === 'semana') {
    const dayOfWeek = (now.getDay() + 6) % 7;
    const mondayThis = new Date(today);
    mondayThis.setDate(today.getDate() - dayOfWeek);
    mondayThis.setHours(0, 0, 0, 0);
    const mondayPrev = new Date(mondayThis);
    mondayPrev.setDate(mondayPrev.getDate() - 7);
    const sundayPrev = new Date(mondayThis);
    sundayPrev.setDate(sundayPrev.getDate() - 1);
    sundayPrev.setHours(23, 59, 59);
    return { current: { start: mondayThis, end: today }, previous: { start: mondayPrev, end: sundayPrev } };
  }
  if (periodo === 'mes') {
    const startThis = new Date(now.getFullYear(), now.getMonth(), 1);
    const startPrev = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const endPrev = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59);
    return { current: { start: startThis, end: today }, previous: { start: startPrev, end: endPrev } };
  }
  // trimestre
  const q = Math.floor(now.getMonth() / 3);
  const startThis = new Date(now.getFullYear(), q * 3, 1);
  const startPrev = new Date(now.getFullYear(), (q - 1) * 3, 1);
  const endPrev = new Date(startThis);
  endPrev.setDate(endPrev.getDate() - 1);
  endPrev.setHours(23, 59, 59);
  return { current: { start: startThis, end: today }, previous: { start: startPrev, end: endPrev } };
};

const inRange = (dateStr: string, range: PeriodRange) => {
  const d = new Date(dateStr);
  return d >= range.start && d <= range.end;
};

const PERIODO_LABELS: Record<Periodo, string> = { semana: 'Esta semana', mes: 'Este mes', trimestre: 'Este trimestre' };

const ReportesOperativos: React.FC = () => {
  const [periodo, setPeriodo] = useState<Periodo>('semana');
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ mensaje: string; tipo: 'exito' | 'error' } | null>(null);

  const cargarDatos = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch(`${API_URL}/pedidos?limite=500`, { headers: getHeaders() });
      const data = await res.json();
      setPedidos(data.pedidos || []);
    } catch (error) {
      console.error('Error cargando reportes:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { cargarDatos(); }, [cargarDatos]);

  const datos = useMemo(() => {
    const ranges = getPeriodRange(periodo);
    const currentPedidos = pedidos.filter(p => inRange(p.created_at, ranges.current) && p.estado !== 'cancelado');
    const prevPedidos = pedidos.filter(p => inRange(p.created_at, ranges.previous) && p.estado !== 'cancelado');

    const ventasCurrent = currentPedidos.reduce((s, p) => s + parseFloat(p.total), 0);
    const ventasPrev = prevPedidos.reduce((s, p) => s + parseFloat(p.total), 0);
    const pedidosCurrent = currentPedidos.length;
    const pedidosPrev = prevPedidos.length;
    const ticketCurrent = pedidosCurrent > 0 ? Math.round(ventasCurrent / pedidosCurrent) : 0;
    const ticketPrev = pedidosPrev > 0 ? Math.round(ventasPrev / pedidosPrev) : 0;

    const cambio = (curr: number, prev: number) => prev > 0 ? Math.round(((curr - prev) / prev) * 1000) / 10 : curr > 0 ? 100 : 0;

    // Unique clients
    const clientesCurrent = new Set(currentPedidos.map(p => p.cliente_email)).size;
    const clientesPrev = new Set(prevPedidos.map(p => p.cliente_email)).size;

    // Group by day/week/month for chart
    const groupByLabel = (pedidosList: Pedido[]) => {
      const groups: Record<string, { ventas: number; pedidos: number }> = {};
      pedidosList.forEach(p => {
        const d = new Date(p.created_at);
        let label: string;
        if (periodo === 'semana') {
          label = d.toLocaleDateString('es-MX', { weekday: 'short', day: 'numeric' });
        } else if (periodo === 'mes') {
          const weekNum = Math.ceil(d.getDate() / 7);
          label = `Sem ${weekNum}`;
        } else {
          label = d.toLocaleDateString('es-MX', { month: 'short' });
        }
        if (!groups[label]) groups[label] = { ventas: 0, pedidos: 0 };
        groups[label].ventas += parseFloat(p.total);
        groups[label].pedidos += 1;
      });
      return Object.entries(groups).map(([dia, data]) => ({ dia, ...data }));
    };

    const ventasPorDia = groupByLabel(currentPedidos);

    // Resumen operativo
    const completados = currentPedidos.filter(p => p.estado === 'completado').length;
    const totalPeriodo = currentPedidos.length;
    const completadosPct = totalPeriodo > 0 ? Math.round((completados / totalPeriodo) * 100) : 0;
    const reembolsos = currentPedidos.filter(p => p.estado === 'cancelado').length;
    const ticketMax = currentPedidos.length > 0 ? Math.max(...currentPedidos.map(p => parseFloat(p.total))) : 0;

    return {
      kpis: {
        ventasTotales: ventasCurrent, ventasCambio: cambio(ventasCurrent, ventasPrev),
        pedidosTotales: pedidosCurrent, pedidosCambio: cambio(pedidosCurrent, pedidosPrev),
        ticketPromedio: ticketCurrent, ticketCambio: cambio(ticketCurrent, ticketPrev),
        clientesNuevos: clientesCurrent, clientesCambio: cambio(clientesCurrent, clientesPrev),
      },
      ventasPorDia,
      resumen: { completados: completadosPct, reembolsos, ticketMax },
    };
  }, [pedidos, periodo]);

  const maxVentaDia = datos.ventasPorDia.length > 0 ? Math.max(...datos.ventasPorDia.map(d => d.ventas)) : 1;

  const exportarCSV = () => {
    const filas = [
      ['Reporte Operativo - Pier Repostería', '', '', ''],
      ['Periodo:', PERIODO_LABELS[periodo], '', ''],
      [''],
      ['--- KPIs ---'],
      ['Ventas totales', `$${datos.kpis.ventasTotales.toFixed(2)}`],
      ['Pedidos totales', `${datos.kpis.pedidosTotales}`],
      ['Ticket promedio', `$${datos.kpis.ticketPromedio}`],
      ['Clientes', `${datos.kpis.clientesNuevos}`],
      [''],
      ['--- Ventas por período ---'],
      ['Período', 'Ventas', 'Pedidos'],
      ...datos.ventasPorDia.map(d => [d.dia, `$${d.ventas.toFixed(2)}`, `${d.pedidos}`]),
    ];
    const csv = filas.map(f => (Array.isArray(f) ? f : [f]).join(',')).join('\n');
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `reporte-pier-${periodo}-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
    setToast({ mensaje: 'Reporte exportado como CSV', tipo: 'exito' });
    setTimeout(() => setToast(null), 3000);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 animate-spin text-pier-verde mx-auto" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Reportes Operativos</h2>
          <p className="text-sm text-gray-500 mt-1">Estadísticas y análisis de {PERIODO_LABELS[periodo].toLowerCase()}</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 bg-white border border-gray-200 rounded-xl p-1">
            {(['semana', 'mes', 'trimestre'] as const).map(p => (
              <button key={p} onClick={() => setPeriodo(p)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${periodo === p ? 'bg-pier-verde text-white shadow-sm' : 'text-gray-600 hover:bg-gray-100'}`}>
                {p === 'semana' ? 'Semana' : p === 'mes' ? 'Mes' : 'Trimestre'}
              </button>
            ))}
          </div>
          <button onClick={exportarCSV}
            className="flex items-center gap-2 px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors">
            <Download size={16} /> Exportar
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { icon: DollarSign, label: 'Ventas totales', valor: `$${datos.kpis.ventasTotales.toLocaleString('es-MX', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`, cambio: datos.kpis.ventasCambio, bg: 'bg-pier-verde/10', color: 'text-pier-verde' },
          { icon: ShoppingCart, label: 'Pedidos', valor: datos.kpis.pedidosTotales, cambio: datos.kpis.pedidosCambio, bg: 'bg-blue-50', color: 'text-blue-600' },
          { icon: TrendingUp, label: 'Ticket promedio', valor: `$${datos.kpis.ticketPromedio}`, cambio: datos.kpis.ticketCambio, bg: 'bg-pier-dorado/10', color: 'text-pier-dorado' },
          { icon: Users, label: 'Clientes', valor: datos.kpis.clientesNuevos, cambio: datos.kpis.clientesCambio, bg: 'bg-purple-50', color: 'text-purple-600' },
        ].map((kpi, i) => (
          <div key={i} className="bg-white rounded-xl p-5 border border-gray-100 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <div className={`w-10 h-10 ${kpi.bg} rounded-lg flex items-center justify-center`}><kpi.icon size={20} className={kpi.color} /></div>
              <div className={`flex items-center gap-1 text-xs font-medium ${kpi.cambio >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                {kpi.cambio >= 0 ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}{Math.abs(kpi.cambio)}%
              </div>
            </div>
            <p className="text-2xl font-bold text-gray-800">{kpi.valor}</p>
            <p className="text-xs text-gray-500 mt-1">{kpi.label}</p>
          </div>
        ))}
      </div>

      {/* Gráfica de ventas */}
      <div className="bg-white rounded-xl p-6 border border-gray-100 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-gray-800">Ventas por {periodo === 'semana' ? 'día' : periodo === 'mes' ? 'semana' : 'mes'}</h3>
          <p className="text-xs text-gray-400">{PERIODO_LABELS[periodo]}</p>
        </div>
        {datos.ventasPorDia.length === 0 ? (
          <div className="h-48 flex items-center justify-center">
            <p className="text-sm text-gray-400">Sin datos para este período</p>
          </div>
        ) : (
          <div className="flex items-end gap-3 h-48">
            {datos.ventasPorDia.map((dia, i) => (
              <div key={i} className="flex-1 flex flex-col items-center gap-2">
                <p className="text-xs font-bold text-gray-800">
                  {dia.ventas >= 1000 ? `$${(dia.ventas / 1000).toFixed(1)}k` : `$${Math.round(dia.ventas)}`}
                </p>
                <div className="w-full bg-gray-100 rounded-t-lg relative" style={{ height: '100%' }}>
                  <div className="absolute bottom-0 w-full bg-gradient-to-t from-pier-verde to-pier-verde/70 rounded-t-lg transition-all duration-700"
                    style={{ height: `${(dia.ventas / maxVentaDia) * 100}%` }} />
                </div>
                <p className="text-xs text-gray-500 font-medium">{dia.dia}</p>
                <p className="text-[10px] text-gray-400">{dia.pedidos} ped.</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Resumen operativo */}
      <div className="bg-white rounded-xl p-6 border border-gray-100 shadow-sm">
        <h3 className="text-lg font-bold text-gray-800 mb-4">Resumen operativo</h3>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {[
            { icon: Package, label: 'Pedidos completados', valor: `${datos.resumen.completados}%`, bg: 'bg-green-50', color: 'text-green-700' },
            { icon: Award, label: 'Ticket más alto', valor: `$${datos.resumen.ticketMax.toLocaleString('es-MX', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`, bg: 'bg-purple-50', color: 'text-purple-600' },
            { icon: ArrowDownRight, label: 'Cancelados', valor: `${datos.resumen.reembolsos}`, bg: 'bg-red-50', color: 'text-red-600' },
          ].map((item, i) => (
            <div key={i} className={`p-4 ${item.bg} rounded-xl text-center`}>
              <item.icon size={20} className={`${item.color} mx-auto mb-2`} />
              <p className={`text-xl font-bold ${item.color}`}>{item.valor}</p>
              <p className="text-[10px] text-gray-600 mt-1">{item.label}</p>
            </div>
          ))}
        </div>
      </div>

      {toast && (
        <div className="fixed bottom-6 right-6 z-50">
          <div className="flex items-center gap-3 px-5 py-3 rounded-xl shadow-lg border bg-green-50 border-green-200 text-green-800">
            <Download size={18} className="text-green-600" />
            <p className="text-sm font-medium">{toast.mensaje}</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default ReportesOperativos;
