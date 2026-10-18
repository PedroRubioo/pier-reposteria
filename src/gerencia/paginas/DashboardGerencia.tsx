import { useState, useEffect, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useAutoRefresh } from '../../hooks/useAutoRefresh';
import VincularAlexa from '../../components/VincularAlexa';
import {
  DollarSign, ShoppingCart, Users,
  Clock, AlertTriangle, ArrowRight, ArrowUpRight, ArrowDownRight,
  BarChart3, Eye,
  Zap, Target, UserPlus
} from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import { paletaGraficas, conAlfa } from '../../utils/paletaGraficas';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const getHeaders = () => ({
  'Authorization': `Bearer ${localStorage.getItem('pierreposteria_token')}`,
  'Content-Type': 'application/json',
});

type Periodo = 'hoy' | 'semana' | 'mes';

interface Pedido {
  id: number;
  numero: string;
  total: string;
  estado: string;
  created_at: string;
  cliente_nombre: string;
  cliente_apellido: string;
  cliente_email: string;
  estado_pago: string;
}

interface Empleado {
  id: number;
  nombre: string;
  apellido: string;
  email: string;
  activo: boolean;
}

interface Alerta {
  tipo: 'urgente' | 'aviso' | 'info';
  mensaje: string;
  link: string;
}

interface PeriodRange { start: Date; end: Date; }

const getPeriodRange = (periodo: Periodo): { current: PeriodRange; previous: PeriodRange } => {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);

  if (periodo === 'hoy') {
    const yesterday = new Date(todayStart);
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayEnd = new Date(yesterday);
    yesterdayEnd.setHours(23, 59, 59);
    return { current: { start: todayStart, end: today }, previous: { start: yesterday, end: yesterdayEnd } };
  }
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
  // mes
  const startThis = new Date(now.getFullYear(), now.getMonth(), 1);
  const startPrev = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const endPrev = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59);
  return { current: { start: startThis, end: today }, previous: { start: startPrev, end: endPrev } };
};

const inRange = (dateStr: string, range: PeriodRange) => {
  const d = new Date(dateStr);
  return d >= range.start && d <= range.end;
};

const isToday = (dateStr: string) => new Date(dateStr).toDateString() === new Date().toDateString();

const DashboardGerencia: React.FC = () => {
  const { user } = useAuth();
  const [periodo, setPeriodo] = useState<Periodo>('semana');
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [empleados, setEmpleados] = useState<Empleado[]>([]);
  const [alertas, setAlertas] = useState<Alerta[]>([]);
  const [loading, setLoading] = useState(true);

  const cargarDatos = useCallback(async (silencioso = false) => {
    try {
      if (!silencioso) setLoading(true);
      const h = getHeaders();
      const [pedidosR, reembolsosR, quejasR, empleadosR] = await Promise.all([
        fetch(`${API_URL}/api/pedidos`, { headers: h }).then(r => r.json()),
        fetch(`${API_URL}/api/reembolsos`, { headers: h }).then(r => r.json()),
        fetch(`${API_URL}/api/quejas`, { headers: h }).then(r => r.json()),
        fetch(`${API_URL}/api/usuarios?rol=empleado`, { headers: h }).then(r => r.json()),
      ]);

      setPedidos(pedidosR.pedidos || []);
      setEmpleados((empleadosR.usuarios || []).filter((u: Empleado) => u.activo));

      // Build alerts from real data
      const newAlertas: Alerta[] = [];
      const reembolsosPend = (reembolsosR.reembolsos || []).filter((r: { estado: string }) => r.estado === 'pendiente');
      const quejasPend = (quejasR.quejas || []).filter((q: { estado: string }) => q.estado === 'pendiente');
      if (reembolsosPend.length > 0) newAlertas.push({ tipo: 'urgente', mensaje: `${reembolsosPend.length} reembolso${reembolsosPend.length > 1 ? 's' : ''} pendiente${reembolsosPend.length > 1 ? 's' : ''} de aprobación`, link: '/gerencia/supervision' });
      if (quejasPend.length > 0) newAlertas.push({ tipo: 'urgente', mensaje: `${quejasPend.length} queja${quejasPend.length > 1 ? 's' : ''} sin responder`, link: '/gerencia/supervision' });
      const pedidosLentos = (pedidosR.pedidos || []).filter((p: Pedido) => p.estado === 'en_preparacion');
      if (pedidosLentos.length > 0) newAlertas.push({ tipo: 'aviso', mensaje: `${pedidosLentos.length} pedido${pedidosLentos.length > 1 ? 's' : ''} en preparación`, link: '/gerencia/supervision' });
      setAlertas(newAlertas);
    } catch (error) {
      console.error('Error cargando dashboard:', error);
    } finally {
      if (!silencioso) setLoading(false);
    }
  }, []);

  useEffect(() => { cargarDatos(); }, [cargarDatos]);

  // Datos al momento: se refrescan solos sin recargar la página
  useAutoRefresh(() => cargarDatos(true), 30000);

  const datos = useMemo(() => {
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

    // Chart data
    const groups: Record<string, { actual: number; pedidos: number }> = {};
    curr.forEach(p => {
      const d = new Date(p.created_at);
      let label: string;
      if (periodo === 'hoy') label = `${d.getHours()}:00`;
      else if (periodo === 'semana') label = d.toLocaleDateString('es-MX', { weekday: 'short' });
      else label = `Sem ${Math.ceil(d.getDate() / 7)}`;
      if (!groups[label]) groups[label] = { actual: 0, pedidos: 0 };
      groups[label].actual += parseFloat(p.total);
      groups[label].pedidos += 1;
    });
    const ventasGrafica = Object.entries(groups).map(([label, data]) => ({ label, ...data }));

    // Operaciones
    const enPrep = pedidos.filter(p => p.estado === 'en_preparacion').length;
    const listos = pedidos.filter(p => p.estado === 'listo').length;
    const completadosHoy = pedidos.filter(p => p.estado === 'completado' && isToday(p.created_at)).length;
    const canceladosHoy = pedidos.filter(p => p.estado === 'cancelado' && isToday(p.created_at)).length;

    // Meta (estimated)
    const metaObjetivo = periodo === 'hoy' ? 6000 : periodo === 'semana' ? 25000 : 90000;

    return {
      kpis: { ventas: ventasC, ventasCambio: cambio(ventasC, ventasP), pedidos: curr.length, pedidosCambio: cambio(curr.length, prev.length), ticket: ticketC, ticketCambio: cambio(ticketC, ticketP), clientesNuevos: clientesC, clientesCambio: cambio(clientesC, clientesP) },
      ventasGrafica,
      operaciones: { enPreparacion: enPrep, listos, completadosHoy, canceladosHoy },
      meta: { actual: ventasC, objetivo: metaObjetivo },
    };
  }, [pedidos, periodo]);

  const metaPorcentaje = datos.meta.objetivo > 0 ? Math.round((datos.meta.actual / datos.meta.objetivo) * 100) : 0;

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-24 esqueleto" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 lista-escalonada">
          <div className="h-32 esqueleto" /><div className="h-32 esqueleto" /><div className="h-32 esqueleto" /><div className="h-32 esqueleto" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="h-80 esqueleto lg:col-span-2" /><div className="h-80 esqueleto" />
        </div>
      </div>
    );
  }

  const paleta = paletaGraficas();

  return (
    <div className="space-y-6">
      {/* Bienvenida */}
      <div className="bg-gradient-to-r from-[#1a2744] to-[#2a4060] rounded-2xl p-6 text-white anim-aparicion">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h1 className="text-2xl font-bold mb-1">Buen día, {user?.nombre?.split(' ')[0] || 'Gerente'}</h1>
            <p className="text-white/70 text-sm">Resumen ejecutivo · {periodo === 'hoy' ? 'Hoy' : periodo === 'semana' ? 'Esta semana' : 'Este mes'}</p>
          </div>
          <div className="flex items-center gap-1 bg-white/10 rounded-xl p-1">
            {(['hoy', 'semana', 'mes'] as const).map(p => (
              <button key={p} onClick={() => setPeriodo(p)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all presionable ${periodo === p ? 'bg-white text-[#1a2744]' : 'text-white/70 hover:text-white'}`}>
                {p === 'hoy' ? 'Hoy' : p === 'semana' ? 'Semana' : 'Mes'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Vincular con Alexa: mismo inicio de sesión que cliente y empleado */}
      <VincularAlexa />

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 lista-escalonada">
        {[
          { icon: DollarSign, label: 'Ventas', valor: `$${datos.kpis.ventas.toLocaleString('es-MX', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`, cambio: datos.kpis.ventasCambio, bg: 'bg-green-50', color: 'text-green-600' },
          { icon: ShoppingCart, label: 'Pedidos', valor: datos.kpis.pedidos, cambio: datos.kpis.pedidosCambio, bg: 'bg-blue-50', color: 'text-blue-600' },
          { icon: Target, label: 'Ticket promedio', valor: `$${datos.kpis.ticket}`, cambio: datos.kpis.ticketCambio, bg: 'bg-purple-50', color: 'text-purple-600' },
          { icon: UserPlus, label: 'Clientes', valor: datos.kpis.clientesNuevos, cambio: datos.kpis.clientesCambio, bg: 'bg-pier-dorado/10', color: 'text-pier-dorado' },
        ].map((kpi, i) => (
          <div key={i} className="tarjeta-admin tarjeta-admin-hover p-5">
            <div className="flex items-center justify-between mb-3">
              <div className={`w-10 h-10 ${kpi.bg} rounded-lg flex items-center justify-center`}><kpi.icon size={20} className={kpi.color} /></div>
              <div className={`flex items-center gap-1 text-xs font-semibold ${kpi.cambio >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                {kpi.cambio >= 0 ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}{Math.abs(kpi.cambio)}%
              </div>
            </div>
            <p className="text-2xl font-bold text-gray-800">{kpi.valor}</p>
            <p className="text-xs text-gray-500 mt-1">{kpi.label}</p>
          </div>
        ))}
      </div>

      {/* Alertas */}
      {alertas.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 lista-escalonada">
          {alertas.map((a, i) => (
            <Link key={i} to={a.link}
              className={`flex items-center gap-3 p-3 rounded-xl border transition-colors ${
                a.tipo === 'urgente' ? 'bg-red-50 border-red-100 hover:bg-red-100' : a.tipo === 'aviso' ? 'bg-yellow-50 border-yellow-100 hover:bg-yellow-100' : 'bg-blue-50 border-blue-100 hover:bg-blue-100'
              }`}>
              {a.tipo === 'urgente' ? <AlertTriangle size={16} className="text-red-600 flex-shrink-0" /> : a.tipo === 'aviso' ? <Clock size={16} className="text-yellow-600 flex-shrink-0" /> : <Zap size={16} className="text-blue-600 flex-shrink-0" />}
              <p className={`text-xs font-medium ${a.tipo === 'urgente' ? 'text-red-800' : a.tipo === 'aviso' ? 'text-yellow-800' : 'text-blue-800'}`}>{a.mensaje}</p>
            </Link>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Gráfica de ventas */}
        <div className="lg:col-span-2 bg-white rounded-xl p-6 border border-gray-100 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold text-gray-800">Ventas del período</h3>
          </div>
          {datos.ventasGrafica.length === 0 ? (
            <div className="h-48 flex items-center justify-center"><p className="text-sm text-gray-400">Sin datos para este período</p></div>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={datos.ventasGrafica} margin={{ top: 4, right: 8, left: -8, bottom: 0 }}>
                <defs>
                  <linearGradient id="relleno-ventas" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={conAlfa(paleta.verde, 0.35)} />
                    <stop offset="100%" stopColor={conAlfa(paleta.verde, 0.02)} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={paleta.rejilla} vertical={false} />
                <XAxis dataKey="label" tick={{ fill: paleta.textoSuave, fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: paleta.textoSuave, fontSize: 12 }} axisLine={false} tickLine={false}
                  tickFormatter={(v: number) => (v >= 1000 ? `$${Math.round(v / 1000)}k` : `$${v}`)} />
                <Tooltip
                  formatter={(v) => [`$${Math.round(Number(v ?? 0)).toLocaleString('es-MX')}`, 'Ventas']}
                  contentStyle={{ borderRadius: 12, border: '1px solid #f3f4f6', fontSize: 13 }}
                />
                <Area type="monotone" dataKey="actual" stroke={paleta.verde} strokeWidth={2}
                  fill="url(#relleno-ventas)" dot={{ r: 3, fill: paleta.verde, strokeWidth: 0 }} activeDot={{ r: 5 }} />
              </AreaChart>
            </ResponsiveContainer>
          )}
          {/* Meta */}
          <div className="mt-4 pt-4 border-t border-gray-100">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm font-medium text-gray-700">Meta {periodo === 'hoy' ? 'del día' : periodo === 'semana' ? 'semanal' : 'mensual'}</p>
              <p className="text-sm font-bold text-gray-800">${datos.meta.actual.toLocaleString('es-MX', { maximumFractionDigits: 0 })} / ${datos.meta.objetivo.toLocaleString('es-MX')}</p>
            </div>
            <div className="w-full bg-gray-100 rounded-full h-3">
              <div className={`h-3 rounded-full transition-all duration-700 ${metaPorcentaje >= 100 ? 'bg-green-500' : metaPorcentaje >= 80 ? 'bg-blue-500' : 'bg-yellow-500'}`}
                style={{ width: `${Math.min(metaPorcentaje, 100)}%` }} />
            </div>
            <p className="text-xs text-gray-400 mt-1">{metaPorcentaje}% completado</p>
          </div>
        </div>

        {/* Operaciones */}
        <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-gray-800">Operaciones</h3>
            <Link to="/gerencia/supervision" className="text-xs text-blue-600 font-medium flex items-center gap-1">Ver <ArrowRight size={12} /></Link>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {[
              { val: datos.operaciones.enPreparacion, label: 'En preparación', color: 'bg-blue-50 text-blue-600' },
              { val: datos.operaciones.listos, label: 'Listos', color: 'bg-green-50 text-green-600' },
              { val: datos.operaciones.completadosHoy, label: 'Completados hoy', color: 'bg-gray-100 text-gray-600' },
              { val: datos.operaciones.canceladosHoy, label: 'Cancelados hoy', color: 'bg-red-50 text-red-600' },
            ].map((o, i) => (
              <div key={i} className={`p-3 rounded-xl text-center ${o.color}`}>
                <p className="text-xl font-bold">{o.val}</p>
                <p className="text-[10px] font-medium">{o.label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Empleados */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm">
          <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
            <h3 className="font-bold text-gray-800">Empleados activos</h3>
            <Link to="/gerencia/usuarios" className="text-xs text-blue-600 font-medium flex items-center gap-1">Gestionar <ArrowRight size={12} /></Link>
          </div>
          {empleados.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-6">Sin empleados registrados</p>
          ) : (
            <div className="divide-y divide-gray-50">
              {empleados.slice(0, 5).map(emp => (
                <div key={emp.id} className="flex items-center justify-between px-5 py-3">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-gradient-to-br from-[#1a2744] to-[#2a4060] rounded-lg flex items-center justify-center text-white text-[10px] font-bold">
                      {emp.nombre.charAt(0)}{emp.apellido?.charAt(0) || ''}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-800">{emp.nombre} {emp.apellido}</p>
                      <p className="text-xs text-gray-400">{emp.email}</p>
                    </div>
                  </div>
                  <span className="text-xs font-bold px-2 py-1 rounded-lg bg-green-50 text-green-700">Activo</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Finanzas del período */}
        <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-sm">
          <h3 className="font-bold text-gray-800 mb-4">Resumen financiero</h3>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-500">Ingresos del período</span>
              <span className="text-sm font-bold text-gray-800">${datos.kpis.ventas.toLocaleString('es-MX', { maximumFractionDigits: 0 })}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-500">Pedidos totales</span>
              <span className="text-sm font-medium text-gray-600">{datos.kpis.pedidos}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-500">Ticket promedio</span>
              <span className="text-sm font-medium text-gray-600">${datos.kpis.ticket}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-500">Clientes únicos</span>
              <span className="text-sm font-medium text-gray-600">{datos.kpis.clientesNuevos}</span>
            </div>
            <div className="border-t border-gray-100 pt-3">
              <div className="p-3 bg-green-50 rounded-xl text-center">
                <p className="text-xs text-green-700">Cambio vs período anterior: <span className={`font-bold ${datos.kpis.ventasCambio >= 0 ? 'text-green-700' : 'text-red-600'}`}>{datos.kpis.ventasCambio >= 0 ? '+' : ''}{datos.kpis.ventasCambio}%</span></p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Accesos rápidos */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
        <h3 className="font-bold text-gray-800 mb-4">Accesos rápidos</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 lista-escalonada">
          {[
            { to: '/gerencia/usuarios', icon: Users, label: 'Usuarios', color: 'bg-blue-50 text-blue-600' },
            { to: '/gerencia/supervision', icon: Eye, label: 'Supervisión', color: 'bg-purple-50 text-purple-600' },
            { to: '/gerencia/reportes', icon: BarChart3, label: 'Reportes', color: 'bg-green-50 text-green-600' },
            { to: '/gerencia/supervision', icon: AlertTriangle, label: 'Alertas', color: 'bg-red-50 text-red-600' },
          ].map((item, i) => (
            <Link key={i} to={item.to}
              className="flex flex-col items-center gap-2 p-4 rounded-xl border border-gray-100 hover:border-blue-200 hover:shadow-md hover:-translate-y-0.5 transition-all group presionable">
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${item.color.split(' ')[0]}`}><item.icon size={20} className={item.color.split(' ')[1]} /></div>
              <p className="text-xs font-medium text-gray-600 group-hover:text-blue-600">{item.label}</p>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
};

export default DashboardGerencia;
