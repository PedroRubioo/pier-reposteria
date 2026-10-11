import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useAutoRefresh } from '../../hooks/useAutoRefresh';
import VincularAlexa from '../../components/VincularAlexa';
import {
  DollarSign, ShoppingCart, Users, Star, ArrowUpRight, ArrowDownRight,
  ArrowRight, Crown, Shield, Settings, Plug, BarChart3, Gift, Database, Lock,
  AlertTriangle, Clock
} from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import { paletaGraficas } from '../../utils/paletaGraficas';
import type { UserRole } from '../../types/user';

type Periodo = 'mes' | 'trimestre' | 'anual';

interface Pedido {
  id: number;
  numero: string;
  total: string;
  estado: string;
  created_at: string;
  cliente_email: string;
  estado_pago: string;
}

interface Usuario {
  id: number;
  nombre: string;
  apellido: string;
  rol: string;
  activo: boolean;
}

interface Reembolso {
  estado: string;
  monto: number;
}

interface Queja {
  estado: string;
}

interface Resena {
  calificacion: number;
}

interface DateRange {
  start: Date;
  end: Date;
}

interface PeriodRange {
  current: DateRange;
  previous: DateRange | null;
}

interface RolResumen {
  rol: string;
  total: number;
  activos: number;
  color: string;
}

// "Usuarios por rol": todos los roles del sistema, en el orden de Usuarios y Roles
const ROLES_RESUMEN: { rol: UserRole; etiqueta: string; color: string }[] = [
  { rol: 'cliente', etiqueta: 'Clientes', color: 'bg-green-50 text-green-700' },
  { rol: 'empleado', etiqueta: 'Empleados', color: 'bg-blue-50 text-blue-700' },
  { rol: 'repartidor', etiqueta: 'Repartidores', color: 'bg-amber-50 text-amber-700' },
  { rol: 'hornos', etiqueta: 'Hornos', color: 'bg-orange-50 text-orange-700' },
  { rol: 'decoracion', etiqueta: 'Decoración', color: 'bg-pink-50 text-pink-700' },
  { rol: 'gerencia', etiqueta: 'Gerencia', color: 'bg-indigo-50 text-indigo-700' },
  { rol: 'direccion_general', etiqueta: 'Dirección', color: 'bg-purple-50 text-purple-700' },
];

interface Alerta {
  tipo: 'urgente' | 'aviso' | 'info';
  msg: string;
  link: string;
}

interface GraficaItem {
  label: string;
  ingresos: number;
}

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const getHeaders = (): Record<string, string> => ({
  'Authorization': `Bearer ${localStorage.getItem('pierreposteria_token')}`,
  'Content-Type': 'application/json',
});

const salud = { stripe: 'activo', brevo: 'activo', googleOAuth: 'activo', uptime: '99.8%' };

const getPeriodRange = (periodo: Periodo): PeriodRange => {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);

  if (periodo === 'mes') {
    const startThis = new Date(now.getFullYear(), now.getMonth(), 1);
    const startPrev = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const endPrev = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59);
    return {
      current: { start: startThis, end: today },
      previous: { start: startPrev, end: endPrev },
    };
  }

  if (periodo === 'trimestre') {
    const currentQuarter = Math.floor(now.getMonth() / 3);
    const startThis = new Date(now.getFullYear(), currentQuarter * 3, 1);
    const prevQuarterStart = new Date(now.getFullYear(), (currentQuarter - 1) * 3, 1);
    const prevQuarterEnd = new Date(now.getFullYear(), currentQuarter * 3, 0, 23, 59, 59);
    return {
      current: { start: startThis, end: today },
      previous: { start: prevQuarterStart, end: prevQuarterEnd },
    };
  }

  // anual
  const startYear = new Date(now.getFullYear(), 0, 1);
  return {
    current: { start: startYear, end: today },
    previous: null,
  };
};

const filterPedidosByRange = (pedidos: Pedido[], range: DateRange): Pedido[] => {
  return pedidos.filter(p => {
    const d = new Date(p.created_at);
    return d >= range.start && d <= range.end;
  });
};

const computeIngresos = (pedidos: Pedido[]): number => {
  return pedidos.reduce((sum, p) => sum + parseFloat(p.total || '0'), 0);
};

const computePercentChange = (current: number, previous: number): number => {
  if (previous === 0) return current > 0 ? 100 : 0;
  return Math.round(((current - previous) / previous) * 1000) / 10;
};

const buildGraficaData = (pedidos: Pedido[], periodo: Periodo): GraficaItem[] => {
  if (periodo === 'mes') {
    const weeks: GraficaItem[] = [];
    const range = getPeriodRange('mes');
    const start = range.current.start;
    for (let w = 0; w < 4; w++) {
      const wStart = new Date(start.getFullYear(), start.getMonth(), 1 + w * 7);
      const wEnd = w < 3
        ? new Date(start.getFullYear(), start.getMonth(), 1 + (w + 1) * 7 - 1, 23, 59, 59)
        : new Date(start.getFullYear(), start.getMonth() + 1, 0, 23, 59, 59);
      const weekPedidos = filterPedidosByRange(pedidos, { start: wStart, end: wEnd });
      weeks.push({ label: `Sem ${w + 1}`, ingresos: computeIngresos(weekPedidos) });
    }
    return weeks;
  }

  if (periodo === 'trimestre') {
    const range = getPeriodRange('trimestre');
    const startMonth = range.current.start.getMonth();
    const year = range.current.start.getFullYear();
    const months: GraficaItem[] = [];
    const monthNames = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
    for (let m = 0; m < 3; m++) {
      const mStart = new Date(year, startMonth + m, 1);
      const mEnd = new Date(year, startMonth + m + 1, 0, 23, 59, 59);
      const mPedidos = filterPedidosByRange(pedidos, { start: mStart, end: mEnd });
      months.push({ label: monthNames[mStart.getMonth()], ingresos: computeIngresos(mPedidos) });
    }
    return months;
  }

  // anual - by month from Jan to current
  const now = new Date();
  const monthNames = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
  const months: GraficaItem[] = [];
  for (let m = 0; m <= now.getMonth(); m++) {
    const mStart = new Date(now.getFullYear(), m, 1);
    const mEnd = new Date(now.getFullYear(), m + 1, 0, 23, 59, 59);
    const mPedidos = filterPedidosByRange(pedidos, { start: mStart, end: mEnd });
    months.push({ label: monthNames[m], ingresos: computeIngresos(mPedidos) });
  }
  return months;
};

const DashboardDireccion: React.FC = () => {
  const { user } = useAuth();
  const [periodo, setPeriodo] = useState<Periodo>('trimestre');
  const [loading, setLoading] = useState(true);

  const [allPedidos, setAllPedidos] = useState<Pedido[]>([]);
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [reembolsos, setReembolsos] = useState<Reembolso[]>([]);
  const [quejas, setQuejas] = useState<Queja[]>([]);
  const [resenas, setResenas] = useState<Resena[]>([]);

  const fetchData = useCallback(async (silencioso = false) => {
    if (!silencioso) setLoading(true);
    try {
      const [pedidosRes, usuariosRes, reembolsosRes, quejasRes, resenasRes] = await Promise.all([
        fetch(`${API_URL}/api/pedidos`, { headers: getHeaders() }),
        fetch(`${API_URL}/api/usuarios`, { headers: getHeaders() }),
        fetch(`${API_URL}/api/reembolsos`, { headers: getHeaders() }),
        fetch(`${API_URL}/api/quejas`, { headers: getHeaders() }),
        fetch(`${API_URL}/api/resenas`, { headers: getHeaders() }),
      ]);

      const pedidosData = await pedidosRes.json();
      const usuariosData = await usuariosRes.json();
      const reembolsosData = await reembolsosRes.json();
      const quejasData = await quejasRes.json();
      const resenasData = await resenasRes.json();

      if (pedidosData.success) setAllPedidos(pedidosData.pedidos || []);
      if (usuariosData.success) setUsuarios(usuariosData.usuarios || []);
      if (reembolsosData.success) setReembolsos(reembolsosData.reembolsos || []);
      if (quejasData.success) setQuejas(quejasData.quejas || []);
      if (resenasData.success) setResenas(resenasData.resenas || []);
    } catch (err) {
      console.error('Error fetching dashboard data:', err);
    } finally {
      if (!silencioso) setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Datos al momento: se refrescan solos sin recargar la página
  useAutoRefresh(() => fetchData(true), 30000);

  // --- Compute KPIs based on period ---
  const range = getPeriodRange(periodo);
  const currentPedidos = filterPedidosByRange(allPedidos, range.current);
  const previousPedidos = range.previous ? filterPedidosByRange(allPedidos, range.previous) : [];

  const ingresosCurrent = computeIngresos(currentPedidos);
  const ingresosPrev = computeIngresos(previousPedidos);
  const ingresosChange = range.previous ? computePercentChange(ingresosCurrent, ingresosPrev) : 0;

  const pedidosCurrent = currentPedidos.length;
  const pedidosPrev = previousPedidos.length;
  const pedidosChange = range.previous ? computePercentChange(pedidosCurrent, pedidosPrev) : 0;

  // Clientes totales from usuarios
  const clientesTotal = usuarios.filter(u => u.rol === 'cliente').length;
  // For change, we use unique emails in pedidos current vs previous
  const uniqueEmailsCurrent = new Set(currentPedidos.map(p => p.cliente_email)).size;
  const uniqueEmailsPrev = range.previous ? new Set(previousPedidos.map(p => p.cliente_email)).size : 0;
  const clientesChange = range.previous ? computePercentChange(uniqueEmailsCurrent, uniqueEmailsPrev) : 0;

  // Rating
  const avgRating = resenas.length > 0
    ? Math.round((resenas.reduce((sum, r) => sum + (r.calificacion || 0), 0) / resenas.length) * 10) / 10
    : 0;

  const kpis = {
    ingresos: ingresosCurrent,
    cambio: ingresosChange,
    pedidos: pedidosCurrent,
    pedCambio: pedidosChange,
    clientesTotal,
    cliCambio: clientesChange,
    rating: avgRating,
    ratCambio: 0,
  };

  // --- Grafica ---
  const grafica = buildGraficaData(allPedidos, periodo).map(g => ({ ...g, ingresos: Math.round(g.ingresos) }));

  // --- Proyeccion ---
  const dayOfYear = Math.floor((new Date().getTime() - new Date(new Date().getFullYear(), 0, 1).getTime()) / 86400000) + 1;
  const totalDaysInYear = 365;
  const proyectado = periodo === 'anual'
    ? Math.round((ingresosCurrent / dayOfYear) * totalDaysInYear)
    : periodo === 'trimestre'
      ? Math.round((ingresosCurrent / Math.max(1, Math.floor((new Date().getTime() - range.current.start.getTime()) / 86400000) + 1)) * 90)
      : Math.round((ingresosCurrent / Math.max(1, new Date().getDate())) * new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate());
  const objetivo = Math.round(proyectado * 1.1);
  const proyPct = objetivo > 0 ? Math.round((ingresosCurrent / objetivo) * 100) : 0;

  // --- Roles resumen (mismos colores que Usuarios y Roles) ---
  const rolesResumen: RolResumen[] = ROLES_RESUMEN.map(({ rol, etiqueta, color }) => ({
    rol: etiqueta,
    total: usuarios.filter(u => u.rol === rol).length,
    activos: usuarios.filter(u => u.rol === rol && u.activo).length,
    color,
  }));

  // --- Alertas from real data ---
  const alertas: Alerta[] = [];
  const pendingReembolsos = reembolsos.filter(r => r.estado === 'pendiente').length;
  if (pendingReembolsos > 0) {
    alertas.push({
      tipo: 'urgente',
      msg: `${pendingReembolsos} reembolso${pendingReembolsos > 1 ? 's' : ''} pendiente${pendingReembolsos > 1 ? 's' : ''} de procesar`,
      link: '/direccion/reportes',
    });
  }
  const pendingQuejas = quejas.filter(q => q.estado === 'pendiente').length;
  if (pendingQuejas > 0) {
    alertas.push({
      tipo: 'aviso',
      msg: `${pendingQuejas} queja${pendingQuejas > 1 ? 's' : ''} pendiente${pendingQuejas > 1 ? 's' : ''} de atender`,
      link: '/direccion/reportes',
    });
  }

  // --- Loading state ---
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
      <div className="bg-gradient-to-r from-[#2d1b4e] to-[#5a3d7a] rounded-2xl p-6 text-white anim-aparicion">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <Crown size={28} className="text-purple-300" />
            <div>
              <h2 className="text-2xl font-bold">Bienvenido, {user?.nombre?.split(' ')[0] || 'Director'}</h2>
              <p className="text-white/70 text-sm">Vista ejecutiva · {periodo === 'mes' ? 'Este mes' : periodo === 'trimestre' ? 'Este trimestre' : 'Año completo'}</p>
            </div>
          </div>
          <div className="flex items-center gap-1 bg-white/10 rounded-xl p-1">
            {(['mes', 'trimestre', 'anual'] as const).map(p => (
              <button key={p} onClick={() => setPeriodo(p)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all presionable ${periodo === p ? 'bg-white text-[#2d1b4e]' : 'text-white/70 hover:text-white'}`}>
                {p === 'mes' ? 'Mes' : p === 'trimestre' ? 'Trim' : 'Año'}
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
          { icon: DollarSign, label: 'Ingresos netos', val: `$${kpis.ingresos.toLocaleString('es-MX', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`, cambio: kpis.cambio, bg: 'bg-green-50', color: 'text-green-600' },
          { icon: ShoppingCart, label: 'Pedidos totales', val: String(kpis.pedidos), cambio: kpis.pedCambio, bg: 'bg-blue-50', color: 'text-blue-600' },
          { icon: Users, label: 'Clientes totales', val: String(kpis.clientesTotal), cambio: kpis.cliCambio, bg: 'bg-purple-50', color: 'text-purple-600' },
          { icon: Star, label: 'Rating global', val: String(kpis.rating), cambio: kpis.ratCambio, bg: 'bg-pier-dorado/10', color: 'text-pier-dorado' },
        ].map((k, i) => (
          <div key={i} className="tarjeta-admin tarjeta-admin-hover p-5">
            <div className="flex items-center justify-between mb-3">
              <div className={`w-10 h-10 ${k.bg} rounded-lg flex items-center justify-center`}><k.icon size={20} className={k.color} /></div>
              {k.cambio !== 0 ? (
                <span className={`flex items-center gap-1 text-xs font-semibold ${k.cambio > 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {k.cambio > 0 ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}{Math.abs(k.cambio)}%
                </span>
              ) : periodo === 'anual' ? (
                <span className="text-[10px] text-gray-400 bg-gray-50 px-2 py-0.5 rounded-full">Primer año</span>
              ) : null}
            </div>
            <p className="text-2xl font-bold text-gray-800">{k.val}</p>
            <p className="text-xs text-gray-500 mt-1">{k.label}</p>
          </div>
        ))}
      </div>

      {/* Alertas */}
      {alertas.length > 0 && (
        <div className={`grid grid-cols-1 ${alertas.length >= 3 ? 'sm:grid-cols-3' : alertas.length === 2 ? 'sm:grid-cols-2' : ''} gap-3`}>
          {alertas.map((a, i) => (
            <Link key={i} to={a.link}
              className={`flex items-center gap-3 p-3 rounded-xl border transition-colors ${a.tipo === 'urgente' ? 'bg-red-50 border-red-100 hover:bg-red-100' : a.tipo === 'aviso' ? 'bg-yellow-50 border-yellow-100 hover:bg-yellow-100' : 'bg-purple-50 border-purple-100 hover:bg-purple-100'}`}>
              {a.tipo === 'urgente' ? <AlertTriangle size={16} className="text-red-600 flex-shrink-0" /> : a.tipo === 'aviso' ? <Clock size={16} className="text-yellow-600 flex-shrink-0" /> : <Gift size={16} className="text-purple-600 flex-shrink-0" />}
              <p className={`text-xs font-medium ${a.tipo === 'urgente' ? 'text-red-800' : a.tipo === 'aviso' ? 'text-yellow-800' : 'text-purple-800'}`}>{a.msg}</p>
            </Link>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Grafica ingresos */}
        <div className="lg:col-span-2 bg-white rounded-xl p-6 border border-gray-100 shadow-sm">
          <h3 className="text-lg font-bold text-gray-800">Ingresos netos</h3>
          <p className="text-xs text-gray-500 mb-4">Ingresos del período agrupados {periodo === 'mes' ? 'por semana' : 'por mes'}</p>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={grafica} margin={{ top: 4, right: 8, left: -8, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={paleta.rejilla} vertical={false} />
              <XAxis dataKey="label" tick={{ fill: paleta.textoSuave, fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: paleta.textoSuave, fontSize: 12 }} axisLine={false} tickLine={false}
                tickFormatter={(v: number) => (v >= 1000 ? `$${Math.round(v / 1000)}k` : `$${v}`)} />
              <Tooltip
                formatter={(v) => [`$${Number(v ?? 0).toLocaleString('es-MX')}`, 'Ingresos']}
                contentStyle={{ borderRadius: 12, border: '1px solid #f3f4f6', fontSize: 13 }}
                cursor={{ fill: paleta.arena }}
              />
              <Bar dataKey="ingresos" fill={paleta.verde} radius={[4, 4, 0, 0]} maxBarSize={46} />
            </BarChart>
          </ResponsiveContainer>
          {/* Proyeccion */}
          <div className="mt-4 pt-4 border-t border-gray-100">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm font-medium text-gray-700">Proyección vs objetivo</p>
              <p className="text-sm font-bold text-gray-800">${proyectado.toLocaleString('es-MX')} / ${objetivo.toLocaleString('es-MX')}</p>
            </div>
            <div className="w-full bg-gray-100 rounded-full h-3">
              <div className={`h-3 rounded-full transition-all duration-700 ${proyPct >= 100 ? 'bg-green-500' : proyPct >= 80 ? 'bg-purple-500' : 'bg-yellow-500'}`} style={{ width: `${Math.min(proyPct, 100)}%` }} />
            </div>
            <p className="text-xs text-gray-400 mt-1">{proyPct}% del objetivo</p>
          </div>
        </div>

        {/* Panel derecho */}
        <div className="space-y-6">
          {/* Usuarios por rol */}
          <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-gray-800">Usuarios por rol</h3>
              <Link to="/direccion/usuarios" className="text-xs text-purple-600 font-medium flex items-center gap-1">Ver <ArrowRight size={12} /></Link>
            </div>
            <div className="space-y-3">
              {rolesResumen.map((r) => (
                <div key={r.rol} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${r.color}`}>{r.rol}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-sm font-bold text-gray-800">{r.activos}</span>
                    <span className="text-xs text-gray-400">/{r.total}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Salud del sistema */}
          <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-gray-800">Salud del sistema</h3>
              <Link to="/direccion/integraciones" className="text-xs text-purple-600 font-medium flex items-center gap-1">Ver <ArrowRight size={12} /></Link>
            </div>
            <div className="space-y-2.5">
              {[
                { label: 'Stripe', estado: salud.stripe },
                { label: 'Brevo Email', estado: salud.brevo },
                { label: 'Google OAuth', estado: salud.googleOAuth },
              ].map((s, i) => (
                <div key={i} className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">{s.label}</span>
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-green-600"><span className="w-2 h-2 bg-green-500 rounded-full" />{s.estado}</span>
                </div>
              ))}
              <div className="flex items-center justify-between pt-2 border-t border-gray-100">
                <span className="text-sm text-gray-600">Uptime</span>
                <span className="text-sm font-bold text-green-600">{salud.uptime}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Accesos rapidos */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
        <h3 className="font-bold text-gray-800 mb-4">Accesos rápidos</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3 lista-escalonada">
          {[
            { to: '/direccion/usuarios', icon: Users, label: 'Usuarios', color: 'bg-blue-50 text-blue-600' },
            { to: '/direccion/configuracion', icon: Settings, label: 'Config', color: 'bg-gray-100 text-gray-600' },
            { to: '/direccion/integraciones', icon: Plug, label: 'APIs', color: 'bg-green-50 text-green-600' },
            { to: '/direccion/reportes', icon: BarChart3, label: 'Reportes', color: 'bg-indigo-50 text-indigo-600' },
            { to: '/direccion/backups', icon: Database, label: 'Respaldos', color: 'bg-purple-50 text-purple-600' },
            { to: '/direccion/seguridad-bd', icon: Lock, label: 'Seguridad', color: 'bg-pink-50 text-pink-600' },
            { to: '/direccion/reportes', icon: Shield, label: 'Auditoría', color: 'bg-red-50 text-red-600' },
          ].map((item, i) => (
            <Link key={i} to={item.to}
              className="flex flex-col items-center gap-2 p-4 rounded-xl border border-gray-100 hover:border-purple-200 hover:shadow-md hover:-translate-y-0.5 transition-all group presionable">
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${item.color.split(' ')[0]}`}><item.icon size={20} className={item.color.split(' ')[1]} /></div>
              <p className="text-xs font-medium text-gray-600 group-hover:text-purple-600">{item.label}</p>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
};

export default DashboardDireccion;
