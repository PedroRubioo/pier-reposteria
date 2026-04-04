import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  DollarSign, ShoppingCart, Users, Star, Download, Target,
  ArrowUpRight, ArrowDownRight, Package, Percent, Award, Timer, Loader2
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
  total: string;
  estado: string;
  created_at: string;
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

const COLORES_CAT: Record<string, string> = { Pasteles: 'bg-[#1a2744]', Cheesecakes: 'bg-pier-dorado', Cafetería: 'bg-blue-500', Postres: 'bg-purple-500', Pays: 'bg-orange-500' };

const ReportesGerenciales: React.FC = () => {
  const [periodo, setPeriodo] = useState<Periodo>('mes');
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);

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

  const d = useMemo(() => {
    const ranges = getPeriodRange(periodo);
    const curr = pedidos.filter(p => inRange(p.created_at, ranges.current) && p.estado !== 'cancelado');
    const prev = pedidos.filter(p => inRange(p.created_at, ranges.previous) && p.estado !== 'cancelado');
    const ventasC = curr.reduce((s, p) => s + parseFloat(p.total), 0);
    const ventasP = prev.reduce((s, p) => s + parseFloat(p.total), 0);
    const ticketC = curr.length > 0 ? Math.round(ventasC / curr.length) : 0;
    const ticketP = prev.length > 0 ? Math.round(ventasP / prev.length) : 0;
    const clientesC = new Set(curr.map(p => p.cliente_email)).size;
    const clientesP = new Set(prev.map(p => p.cliente_email)).size;
    const cambio = (c: number, p: number) => p > 0 ? Math.round(((c - p) / p) * 1000) / 10 : c > 0 ? 100 : 0;

    // Chart
    const groups: Record<string, { ventas: number; pedidos: number }> = {};
    curr.forEach(p => {
      const date = new Date(p.created_at);
      let label: string;
      if (periodo === 'semana') label = date.toLocaleDateString('es-MX', { weekday: 'short', day: 'numeric' });
      else if (periodo === 'mes') label = `Sem ${Math.ceil(date.getDate() / 7)}`;
      else label = date.toLocaleDateString('es-MX', { month: 'short' });
      if (!groups[label]) groups[label] = { ventas: 0, pedidos: 0 };
      groups[label].ventas += parseFloat(p.total);
      groups[label].pedidos += 1;
    });
    const grafica = Object.entries(groups).map(([label, data]) => ({ label, ...data }));

    // Operaciones
    const completados = curr.filter(p => p.estado === 'completado').length;
    const completadosPct = curr.length > 0 ? Math.round((completados / curr.length) * 100) : 0;
    const cancelados = pedidos.filter(p => inRange(p.created_at, ranges.current) && p.estado === 'cancelado').length;

    // Clientes
    const retencion = clientesP > 0 ? Math.round((clientesC / clientesP) * 100) : 0;

    return {
      kpis: { ventas: ventasC, cambio: cambio(ventasC, ventasP), pedidos: curr.length, pedCambio: cambio(curr.length, prev.length), ticket: ticketC, tickCambio: cambio(ticketC, ticketP), clientes: clientesC, cliCambio: cambio(clientesC, clientesP) },
      grafica,
      clientes: { nuevos: clientesC, activos: clientesC, retencion },
      ops: { completados: completadosPct, cancelados },
    };
  }, [pedidos, periodo]);

  const maxV = d.grafica.length > 0 ? Math.max(...d.grafica.map(g => g.ventas)) : 1;

  const exportarCSV = useCallback(() => {
    const filas = [
      ['Reporte Gerencial - Pier Repostería'], [`Período: ${periodo}`], [''],
      ['Ventas', `$${d.kpis.ventas.toFixed(2)}`], ['Pedidos', `${d.kpis.pedidos}`], ['Ticket promedio', `$${d.kpis.ticket}`], [''],
      ['Período', 'Ventas', 'Pedidos'], ...d.grafica.map(g => [g.label, `$${g.ventas.toFixed(2)}`, `${g.pedidos}`]),
    ];
    const csv = filas.map(f => f.join(',')).join('\n');
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `reporte-gerencial-${periodo}-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
    setToast('Reporte exportado');
    setTimeout(() => setToast(null), 3000);
  }, [periodo, d]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 animate-spin text-[#1a2744] mx-auto" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Reportes Gerenciales</h2>
          <p className="text-sm text-gray-500 mt-1">Análisis detallado del negocio</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 bg-white border border-gray-200 rounded-xl p-1">
            {(['semana', 'mes', 'trimestre'] as const).map(p => (
              <button key={p} onClick={() => setPeriodo(p)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${periodo === p ? 'bg-[#1a2744] text-white' : 'text-gray-600 hover:bg-gray-100'}`}>
                {p === 'semana' ? 'Semana' : p === 'mes' ? 'Mes' : 'Trimestre'}
              </button>
            ))}
          </div>
          <button onClick={exportarCSV} className="flex items-center gap-2 px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-50">
            <Download size={16} /> CSV
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { icon: DollarSign, label: 'Ventas', val: `$${d.kpis.ventas.toLocaleString('es-MX', { maximumFractionDigits: 0 })}`, cambio: d.kpis.cambio, bg: 'bg-green-50', color: 'text-green-600' },
          { icon: ShoppingCart, label: 'Pedidos', val: d.kpis.pedidos, cambio: d.kpis.pedCambio, bg: 'bg-blue-50', color: 'text-blue-600' },
          { icon: Target, label: 'Ticket promedio', val: `$${d.kpis.ticket}`, cambio: d.kpis.tickCambio, bg: 'bg-purple-50', color: 'text-purple-600' },
          { icon: Users, label: 'Clientes', val: d.kpis.clientes, cambio: d.kpis.cliCambio, bg: 'bg-pier-dorado/10', color: 'text-pier-dorado' },
        ].map((k, i) => (
          <div key={i} className="bg-white rounded-xl p-5 border border-gray-100 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <div className={`w-10 h-10 ${k.bg} rounded-lg flex items-center justify-center`}><k.icon size={20} className={k.color} /></div>
              <span className={`flex items-center gap-1 text-xs font-semibold ${k.cambio >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                {k.cambio >= 0 ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}{Math.abs(k.cambio)}%
              </span>
            </div>
            <p className="text-2xl font-bold text-gray-800">{k.val}</p>
            <p className="text-xs text-gray-500 mt-1">{k.label}</p>
          </div>
        ))}
      </div>

      {/* Gráfica */}
      <div className="bg-white rounded-xl p-6 border border-gray-100 shadow-sm">
        <h3 className="text-lg font-bold text-gray-800 mb-4">Ventas por {periodo === 'semana' ? 'día' : periodo === 'mes' ? 'semana' : 'mes'}</h3>
        {d.grafica.length === 0 ? (
          <div className="h-48 flex items-center justify-center"><p className="text-sm text-gray-400">Sin datos para este período</p></div>
        ) : (
          <div className="flex items-end gap-3 h-48">
            {d.grafica.map((g, i) => (
              <div key={i} className="flex-1 flex flex-col items-center gap-2">
                <p className="text-xs font-bold text-gray-800">{g.ventas >= 1000 ? `$${(g.ventas / 1000).toFixed(1)}k` : `$${Math.round(g.ventas)}`}</p>
                <div className="w-full bg-gray-100 rounded-t-lg relative" style={{ height: '140px' }}>
                  <div className="absolute bottom-0 w-full bg-gradient-to-t from-[#1a2744] to-[#2a4060] rounded-t-lg transition-all duration-700" style={{ height: `${(g.ventas / maxV) * 100}%` }} />
                </div>
                <p className="text-xs text-gray-500 font-medium">{g.label}</p>
                <p className="text-[10px] text-gray-400">{g.pedidos} ped.</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Clientes + Operaciones */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-sm">
          <h3 className="font-bold text-gray-800 mb-4">Clientes</h3>
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: 'Únicos', val: d.clientes.nuevos, color: 'bg-blue-50 text-blue-700' },
              { label: 'Activos', val: d.clientes.activos, color: 'bg-green-50 text-green-700' },
              { label: 'Retención', val: `${d.clientes.retencion}%`, color: 'bg-purple-50 text-purple-700' },
              { label: 'Ticket prom.', val: `$${d.kpis.ticket}`, color: 'bg-pier-dorado/10 text-pier-dorado' },
            ].map((s, i) => (
              <div key={i} className={`p-3 rounded-xl text-center ${s.color}`}><p className="text-xl font-bold">{s.val}</p><p className="text-[10px] font-medium">{s.label}</p></div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-sm">
          <h3 className="font-bold text-gray-800 mb-4">Operaciones</h3>
          <div className="space-y-3">
            {[
              { icon: Package, label: 'Completados', val: `${d.ops.completados}%`, color: 'text-green-600' },
              { icon: Timer, label: 'Pedidos período', val: `${d.kpis.pedidos}`, color: 'text-blue-600' },
              { icon: Award, label: 'Cancelados', val: `${d.ops.cancelados}`, color: 'text-orange-600' },
            ].map((o, i) => (
              <div key={i} className="flex items-center justify-between">
                <span className="text-sm text-gray-500 flex items-center gap-2"><o.icon size={14} className={o.color} />{o.label}</span>
                <span className={`text-sm font-bold ${o.color}`}>{o.val}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {toast && (
        <div className="fixed bottom-6 right-6 z-50">
          <div className="flex items-center gap-3 px-5 py-3 rounded-xl shadow-lg border bg-green-50 border-green-200 text-green-800">
            <Download size={18} className="text-green-600" /><p className="text-sm font-medium">{toast}</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default ReportesGerenciales;
