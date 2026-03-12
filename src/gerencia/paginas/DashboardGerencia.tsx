import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  DollarSign, ShoppingCart, Users,
  Clock,AlertTriangle, ArrowRight, ArrowUpRight, ArrowDownRight,
  BarChart3, Eye, FileText,
  Zap, Target, UserPlus,Timer
} from 'lucide-react';

type Periodo = 'hoy' | 'semana' | 'mes';

const DATOS: Record<Periodo, {
  kpis: { ventas: number; ventasCambio: number; pedidos: number; pedidosCambio: number; ticket: number; ticketCambio: number; clientesNuevos: number; clientesCambio: number };
  ventasGrafica: { label: string; actual: number; anterior: number }[];
  meta: { actual: number; objetivo: number };
}> = {
  hoy: {
    kpis: { ventas: 4850, ventasCambio: 18.3, pedidos: 15, pedidosCambio: 12.5, ticket: 323, ticketCambio: 5.2, clientesNuevos: 3, clientesCambio: 50 },
    ventasGrafica: [
      { label: '8am', actual: 0, anterior: 200 }, { label: '9am', actual: 430, anterior: 0 },
      { label: '10am', actual: 460, anterior: 530 }, { label: '11am', actual: 245, anterior: 400 },
      { label: '12pm', actual: 890, anterior: 680 }, { label: '1pm', actual: 560, anterior: 490 },
      { label: '2pm', actual: 730, anterior: 380 }, { label: '3pm', actual: 490, anterior: 720 },
      { label: '4pm', actual: 400, anterior: 550 }, { label: '5pm', actual: 645, anterior: 430 },
    ],
    meta: { actual: 4850, objetivo: 6000 },
  },
  semana: {
    kpis: { ventas: 23840, ventasCambio: 12.5, pedidos: 79, pedidosCambio: 8.3, ticket: 302, ticketCambio: 3.7, clientesNuevos: 11, clientesCambio: 15.2 },
    ventasGrafica: [
      { label: 'Lun', actual: 2450, anterior: 2100 }, { label: 'Mar', actual: 1890, anterior: 2300 },
      { label: 'Mié', actual: 3200, anterior: 2800 }, { label: 'Jue', actual: 2100, anterior: 2500 },
      { label: 'Vie', actual: 4500, anterior: 3900 }, { label: 'Sáb', actual: 5800, anterior: 4200 },
      { label: 'Dom', actual: 3900, anterior: 3400 },
    ],
    meta: { actual: 23840, objetivo: 25000 },
  },
  mes: {
    kpis: { ventas: 83340, ventasCambio: 9.2, pedidos: 266, pedidosCambio: 6.1, ticket: 313, ticketCambio: 2.8, clientesNuevos: 42, clientesCambio: 10.5 },
    ventasGrafica: [
      { label: 'Sem 1', actual: 18500, anterior: 16200 }, { label: 'Sem 2', actual: 21200, anterior: 19500 },
      { label: 'Sem 3', actual: 19800, anterior: 18900 }, { label: 'Sem 4', actual: 23840, anterior: 21300 },
    ],
    meta: { actual: 83340, objetivo: 90000 },
  },
};

const operaciones = {
  pedidosActivos: 10, enPreparacion: 3, listos: 2, completadosHoy: 12,
  tiempoPromPrep: 42, canceladosHoy: 1, reembolsosPendientes: 2,
};

const topProductos = [
  { nombre: 'Cheesecake Oreo', vendidos: 12, ingresos: 5160 },
  { nombre: 'Tres Leches Durazno', vendidos: 10, ingresos: 4000 },
  { nombre: 'Chocoflan', vendidos: 9, ingresos: 3420 },
  { nombre: 'Cheesecake Ferrero', vendidos: 8, ingresos: 3920 },
  { nombre: 'Frappe Moka', vendidos: 18, ingresos: 1260 },
];

const satisfaccion = {
  rating: 4.8, totalResenas: 156, positivas: 89, neutras: 8, negativas: 3,
  quejasPendientes: 2, tiempoRespuesta: 8, nps: 72,
};

const finanzas = {
  ingresosBrutos: 83340, reembolsos: 1065, comisionesStripe: 2500, ingresosNetos: 79775,
};

const alertas = [
  { tipo: 'urgente', mensaje: 'Queja TK-005 lleva 5 días sin respuesta', link: '/gerencia/supervision' },
  { tipo: 'urgente', mensaje: '2 reembolsos pendientes de aprobación', link: '/gerencia/supervision' },
  { tipo: 'aviso', mensaje: '3 pedidos exceden tiempo promedio de preparación', link: '/gerencia/supervision' },
  { tipo: 'info', mensaje: 'Promoción "Semana del Tres Leches" vence en 5 días', link: '/gerencia/supervision' },
];

const empleadosActivos = [
  { nombre: 'María López', pedidos: 28, eficiencia: 95 },
  { nombre: 'Carlos Vega', pedidos: 22, eficiencia: 88 },
  { nombre: 'Alexander Hernández', pedidos: 18, eficiencia: 92 },
];

const DashboardGerencia: React.FC = () => {
  const { user } = useAuth();
  const [periodo, setPeriodo] = useState<Periodo>('semana');
  const datos = DATOS[periodo];
  const maxVenta = Math.max(...datos.ventasGrafica.map(d => Math.max(d.actual, d.anterior)));
  const metaPorcentaje = Math.round((datos.meta.actual / datos.meta.objetivo) * 100);

  return (
    <div className="space-y-6">
      {/* Bienvenida */}
      <div className="bg-gradient-to-r from-[#1a2744] to-[#2a4060] rounded-2xl p-6 text-white">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold mb-1">Buen día, {user?.nombre?.split(' ')[0] || 'Gerente'}</h2>
            <p className="text-white/70 text-sm">Resumen ejecutivo · {periodo === 'hoy' ? 'Hoy' : periodo === 'semana' ? 'Esta semana' : 'Este mes'}</p>
          </div>
          <div className="flex items-center gap-1 bg-white/10 rounded-xl p-1">
            {(['hoy', 'semana', 'mes'] as const).map(p => (
              <button key={p} onClick={() => setPeriodo(p)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${periodo === p ? 'bg-white text-[#1a2744]' : 'text-white/70 hover:text-white'}`}>
                {p === 'hoy' ? 'Hoy' : p === 'semana' ? 'Semana' : 'Mes'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { icon: DollarSign, label: 'Ventas', valor: `$${datos.kpis.ventas.toLocaleString('es-MX')}`, cambio: datos.kpis.ventasCambio, bg: 'bg-green-50', color: 'text-green-600' },
          { icon: ShoppingCart, label: 'Pedidos', valor: datos.kpis.pedidos, cambio: datos.kpis.pedidosCambio, bg: 'bg-blue-50', color: 'text-blue-600' },
          { icon: Target, label: 'Ticket promedio', valor: `$${datos.kpis.ticket}`, cambio: datos.kpis.ticketCambio, bg: 'bg-purple-50', color: 'text-purple-600' },
          { icon: UserPlus, label: 'Clientes nuevos', valor: datos.kpis.clientesNuevos, cambio: datos.kpis.clientesCambio, bg: 'bg-pier-dorado/10', color: 'text-pier-dorado' },
        ].map((kpi, i) => (
          <div key={i} className="bg-white rounded-xl p-5 border border-gray-100 shadow-sm">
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
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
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
            <h3 className="text-lg font-bold text-gray-800">Ventas vs período anterior</h3>
            <div className="flex items-center gap-4 text-xs">
              <span className="flex items-center gap-1.5"><span className="w-3 h-1.5 rounded-full bg-blue-500" /> Actual</span>
              <span className="flex items-center gap-1.5"><span className="w-3 h-1.5 rounded-full bg-gray-300" /> Anterior</span>
            </div>
          </div>
          <div className="flex items-end gap-2 h-48">
            {datos.ventasGrafica.map((d, i) => (
              <div key={i} className="flex-1 flex flex-col items-center gap-1">
                <div className="w-full flex gap-0.5" style={{ height: '160px' }}>
                  <div className="flex-1 rounded-t relative" style={{ height: '100%' }}>
                    <div className="absolute bottom-0 w-full bg-gray-300/60 rounded-t transition-all duration-500" style={{ height: `${(d.anterior / maxVenta) * 160}px` }} />
                  </div>
                  <div className="flex-1 rounded-t relative" style={{ height: '100%' }}>
                    <div className="absolute bottom-0 w-full bg-gradient-to-t from-blue-600 to-blue-400 rounded-t transition-all duration-500" style={{ height: `${(d.actual / maxVenta) * 160}px` }} />
                  </div>
                </div>
                <p className="text-[10px] text-gray-500 font-medium">{d.label}</p>
              </div>
            ))}
          </div>
          {/* Meta */}
          <div className="mt-4 pt-4 border-t border-gray-100">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm font-medium text-gray-700">Meta {periodo === 'hoy' ? 'del día' : periodo === 'semana' ? 'semanal' : 'mensual'}</p>
              <p className="text-sm font-bold text-gray-800">${datos.meta.actual.toLocaleString('es-MX')} / ${datos.meta.objetivo.toLocaleString('es-MX')}</p>
            </div>
            <div className="w-full bg-gray-100 rounded-full h-3">
              <div className={`h-3 rounded-full transition-all duration-700 ${metaPorcentaje >= 100 ? 'bg-green-500' : metaPorcentaje >= 80 ? 'bg-blue-500' : 'bg-yellow-500'}`}
                style={{ width: `${Math.min(metaPorcentaje, 100)}%` }} />
            </div>
            <p className="text-xs text-gray-400 mt-1">{metaPorcentaje}% completado</p>
          </div>
        </div>

        {/* Panel derecho: Operaciones */}
        <div className="space-y-6">
          <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-gray-800">Operaciones</h3>
              <Link to="/gerencia/supervision" className="text-xs text-blue-600 font-medium flex items-center gap-1">Ver <ArrowRight size={12} /></Link>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {[
                { val: operaciones.enPreparacion, label: 'En preparación', color: 'bg-blue-50 text-blue-600' },
                { val: operaciones.listos, label: 'Listos', color: 'bg-green-50 text-green-600' },
                { val: operaciones.completadosHoy, label: 'Completados hoy', color: 'bg-gray-100 text-gray-600' },
                { val: operaciones.canceladosHoy, label: 'Cancelados hoy', color: 'bg-red-50 text-red-600' },
              ].map((o, i) => (
                <div key={i} className={`p-3 rounded-xl text-center ${o.color}`}>
                  <p className="text-xl font-bold">{o.val}</p>
                  <p className="text-[10px] font-medium">{o.label}</p>
                </div>
              ))}
            </div>
            <div className="mt-3 flex items-center justify-between p-3 bg-gray-50 rounded-xl">
              <span className="text-xs text-gray-500 flex items-center gap-1"><Timer size={12} /> Tiempo prom. prep.</span>
              <span className="text-sm font-bold text-gray-800">{operaciones.tiempoPromPrep} min</span>
            </div>
          </div>

          {/* Satisfacción rápida */}
          <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-sm">
            <h3 className="font-bold text-gray-800 mb-3">Satisfacción</h3>
            <div className="flex items-center gap-4 mb-3">
              <div className="text-center">
                <p className="text-3xl font-bold text-pier-dorado">{satisfaccion.rating}</p>
                <p className="text-[10px] text-gray-500">Rating</p>
              </div>
              <div className="flex-1 space-y-1.5">
                {[
                  { label: 'Positivas', val: satisfaccion.positivas, color: 'bg-green-500', total: 100 },
                  { label: 'Neutras', val: satisfaccion.neutras, color: 'bg-gray-400', total: 100 },
                  { label: 'Negativas', val: satisfaccion.negativas, color: 'bg-red-500', total: 100 },
                ].map((r, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <span className="text-[10px] text-gray-500 w-16">{r.label}</span>
                    <div className="flex-1 bg-gray-100 rounded-full h-1.5">
                      <div className={`h-1.5 rounded-full ${r.color}`} style={{ width: `${r.val}%` }} />
                    </div>
                    <span className="text-[10px] font-bold text-gray-600">{r.val}%</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-gray-500">NPS Score</span>
              <span className={`font-bold ${satisfaccion.nps >= 50 ? 'text-green-600' : 'text-yellow-600'}`}>{satisfaccion.nps}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Top productos */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm">
          <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
            <h3 className="font-bold text-gray-800">Top productos</h3>
            <Link to="/gerencia/reportes" className="text-xs text-blue-600 font-medium flex items-center gap-1">Reportes <ArrowRight size={12} /></Link>
          </div>
          <div className="divide-y divide-gray-50">
            {topProductos.map((p, i) => (
              <div key={i} className="flex items-center justify-between px-5 py-3">
                <div className="flex items-center gap-3">
                  <span className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold ${i === 0 ? 'bg-pier-dorado/20 text-pier-dorado' : 'bg-gray-100 text-gray-500'}`}>{i + 1}</span>
                  <p className="text-sm font-medium text-gray-800">{p.nombre}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold text-gray-800">{p.vendidos} uds.</p>
                  <p className="text-[10px] text-gray-400">${p.ingresos.toLocaleString('es-MX')}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Empleados */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm">
          <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
            <h3 className="font-bold text-gray-800">Empleados activos</h3>
            <Link to="/gerencia/usuarios" className="text-xs text-blue-600 font-medium flex items-center gap-1">Gestionar <ArrowRight size={12} /></Link>
          </div>
          <div className="divide-y divide-gray-50">
            {empleadosActivos.map((e, i) => (
              <div key={i} className="flex items-center justify-between px-5 py-3">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-gradient-to-br from-[#1a2744] to-[#2a4060] rounded-lg flex items-center justify-center text-white text-[10px] font-bold">
                    {e.nombre.split(' ').map(n => n[0]).join('')}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-800">{e.nombre}</p>
                    <p className="text-xs text-gray-400">{e.pedidos} pedidos procesados</p>
                  </div>
                </div>
                <span className={`text-xs font-bold px-2 py-1 rounded-lg ${e.eficiencia >= 90 ? 'bg-green-50 text-green-700' : 'bg-yellow-50 text-yellow-700'}`}>
                  {e.eficiencia}%
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Finanzas */}
        <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-sm">
          <h3 className="font-bold text-gray-800 mb-4">Finanzas del mes</h3>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-500">Ingresos brutos</span>
              <span className="text-sm font-bold text-gray-800">${finanzas.ingresosBrutos.toLocaleString('es-MX')}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-red-500">Reembolsos</span>
              <span className="text-sm font-medium text-red-600">-${finanzas.reembolsos.toLocaleString('es-MX')}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-500">Comisiones Stripe</span>
              <span className="text-sm font-medium text-gray-600">-${finanzas.comisionesStripe.toLocaleString('es-MX')}</span>
            </div>
            <div className="border-t border-gray-100 pt-3 flex items-center justify-between">
              <span className="text-sm font-bold text-gray-800">Ingresos netos</span>
              <span className="text-lg font-bold text-green-600">${finanzas.ingresosNetos.toLocaleString('es-MX')}</span>
            </div>
          </div>
          <div className="mt-4 p-3 bg-green-50 rounded-xl text-center">
            <p className="text-xs text-green-700">Margen neto: <span className="font-bold">{Math.round((finanzas.ingresosNetos / finanzas.ingresosBrutos) * 100)}%</span></p>
          </div>
        </div>
      </div>

      {/* Accesos rápidos */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
        <h3 className="font-bold text-gray-800 mb-4">Accesos rápidos</h3>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {[
            { to: '/gerencia/usuarios', icon: Users, label: 'Usuarios', color: 'bg-blue-50 text-blue-600' },
            { to: '/gerencia/supervision', icon: Eye, label: 'Supervisión', color: 'bg-purple-50 text-purple-600' },
            { to: '/gerencia/reportes', icon: BarChart3, label: 'Reportes', color: 'bg-green-50 text-green-600' },
            { to: '/gerencia/contenido', icon: FileText, label: 'Contenido', color: 'bg-pier-dorado/10 text-pier-dorado' },
            { to: '/gerencia/supervision', icon: AlertTriangle, label: 'Alertas', color: 'bg-red-50 text-red-600' },
          ].map((item, i) => (
            <Link key={i} to={item.to}
              className="flex flex-col items-center gap-2 p-4 rounded-xl border border-gray-100 hover:border-blue-200 hover:shadow-md transition-all group">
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