import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  DollarSign, ShoppingCart, Users, Star, ArrowUpRight, ArrowDownRight,
  ArrowRight, Crown, Shield, Settings, Plug, BarChart3, Gift, Palette,
   AlertTriangle, Clock
} from 'lucide-react';

type Periodo = 'mes' | 'trimestre' | 'anual';

const DATOS: Record<Periodo, {
  kpis: { ingresos: number; cambio: number; pedidos: number; pedCambio: number; clientesTotal: number; cliCambio: number; rating: number; ratCambio: number };
  grafica: { label: string; ingresos: number }[];
  proyeccion: { actual: number; proyectado: number; objetivo: number };
}> = {
  mes: {
    kpis: { ingresos: 79775, cambio: 9.2, pedidos: 266, pedCambio: 6.1, clientesTotal: 252, cliCambio: 10.5, rating: 4.8, ratCambio: 0.1 },
    grafica: [{ label: 'Sem 1', ingresos: 17500 }, { label: 'Sem 2', ingresos: 20100 }, { label: 'Sem 3', ingresos: 18800 }, { label: 'Sem 4', ingresos: 23375 }],
    proyeccion: { actual: 79775, proyectado: 85000, objetivo: 90000 },
  },
  trimestre: {
    kpis: { ingresos: 237000, cambio: 18.7, pedidos: 781, pedCambio: 14.2, clientesTotal: 401, cliCambio: 22.1, rating: 4.8, ratCambio: 0.2 },
    grafica: [{ label: 'Dic', ingresos: 90000 }, { label: 'Ene', ingresos: 68000 }, { label: 'Feb', ingresos: 79000 }],
    proyeccion: { actual: 237000, proyectado: 260000, objetivo: 270000 },
  },
  anual: {
    kpis: { ingresos: 845000, cambio: 0, pedidos: 2780, pedCambio: 0, clientesTotal: 420, cliCambio: 0, rating: 4.8, ratCambio: 0 },
    grafica: [{ label: 'Sep', ingresos: 42000 }, { label: 'Oct', ingresos: 58000 }, { label: 'Nov', ingresos: 74000 }, { label: 'Dic', ingresos: 90000 }, { label: 'Ene', ingresos: 68000 }, { label: 'Feb', ingresos: 79000 }],
    proyeccion: { actual: 845000, proyectado: 1200000, objetivo: 1000000 },
  },
};

const salud = { stripe: 'activo', brevo: 'activo', googleOAuth: 'activo', uptime: '99.8%' };

const alertas = [
  { tipo: 'urgente', msg: '3 intentos fallidos de login desde IP sospechosa', link: '/direccion/configuracion' },
  { tipo: 'aviso', msg: 'Certificado SSL vence en 30 días', link: '/direccion/integraciones' },
  { tipo: 'info', msg: 'Sorteo "Mes del Amor" pendiente de ejecutar', link: '/direccion/sorteos' },
];

const rolesResumen = [
  { rol: 'Clientes', total: 420, activos: 312, color: 'bg-green-50 text-green-700' },
  { rol: 'Empleados', total: 4, activos: 3, color: 'bg-blue-50 text-blue-700' },
  { rol: 'Gerencia', total: 1, activos: 1, color: 'bg-indigo-50 text-indigo-700' },
  { rol: 'Dirección', total: 1, activos: 1, color: 'bg-purple-50 text-purple-700' },
];

const DashboardDireccion: React.FC = () => {
  const { user } = useAuth();
  const [periodo, setPeriodo] = useState<Periodo>('trimestre');
  const d = DATOS[periodo];
  const maxIng = Math.max(...d.grafica.map(g => g.ingresos));
  const proyPct = Math.round((d.proyeccion.actual / d.proyeccion.objetivo) * 100);

  return (
    <div className="space-y-6">
      {/* Bienvenida */}
      <div className="bg-gradient-to-r from-[#2d1b4e] to-[#5a3d7a] rounded-2xl p-6 text-white">
        <div className="flex items-center justify-between">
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
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${periodo === p ? 'bg-white text-[#2d1b4e]' : 'text-white/70 hover:text-white'}`}>
                {p === 'mes' ? 'Mes' : p === 'trimestre' ? 'Trim' : 'Año'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { icon: DollarSign, label: 'Ingresos netos', val: `$${d.kpis.ingresos.toLocaleString('es-MX')}`, cambio: d.kpis.cambio, bg: 'bg-green-50', color: 'text-green-600' },
          { icon: ShoppingCart, label: 'Pedidos totales', val: d.kpis.pedidos, cambio: d.kpis.pedCambio, bg: 'bg-blue-50', color: 'text-blue-600' },
          { icon: Users, label: 'Clientes totales', val: d.kpis.clientesTotal, cambio: d.kpis.cliCambio, bg: 'bg-purple-50', color: 'text-purple-600' },
          { icon: Star, label: 'Rating global', val: d.kpis.rating, cambio: d.kpis.ratCambio, bg: 'bg-pier-dorado/10', color: 'text-pier-dorado' },
        ].map((k, i) => (
          <div key={i} className="bg-white rounded-xl p-5 border border-gray-100 shadow-sm">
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
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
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
        {/* Gráfica ingresos */}
        <div className="lg:col-span-2 bg-white rounded-xl p-6 border border-gray-100 shadow-sm">
          <h3 className="text-lg font-bold text-gray-800 mb-4">Ingresos netos</h3>
          <div className="flex items-end gap-3" style={{ height: '200px' }}>
            {d.grafica.map((g, i) => (
              <div key={i} className="flex-1 flex flex-col items-center gap-2">
                <p className="text-xs font-bold text-gray-800">{g.ingresos >= 1000 ? `$${(g.ingresos / 1000).toFixed(0)}k` : `$${g.ingresos}`}</p>
                <div className="w-full rounded-t-lg relative" style={{ height: '160px' }}>
                  <div className="absolute bottom-0 w-full bg-gradient-to-t from-[#2d1b4e] to-[#7c5caa] rounded-t-lg transition-all duration-700" style={{ height: `${(g.ingresos / maxIng) * 160}px` }} />
                </div>
                <p className="text-xs text-gray-500 font-medium">{g.label}</p>
              </div>
            ))}
          </div>
          {/* Proyección */}
          <div className="mt-4 pt-4 border-t border-gray-100">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm font-medium text-gray-700">Proyección vs objetivo</p>
              <p className="text-sm font-bold text-gray-800">${d.proyeccion.proyectado.toLocaleString('es-MX')} / ${d.proyeccion.objetivo.toLocaleString('es-MX')}</p>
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
              {rolesResumen.map((r, i) => (
                <div key={i} className="flex items-center justify-between">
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

      {/* Accesos rápidos */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
        <h3 className="font-bold text-gray-800 mb-4">Accesos rápidos</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          {[
            { to: '/direccion/usuarios', icon: Users, label: 'Usuarios', color: 'bg-blue-50 text-blue-600' },
            { to: '/direccion/configuracion', icon: Settings, label: 'Config', color: 'bg-gray-100 text-gray-600' },
            { to: '/direccion/integraciones', icon: Plug, label: 'APIs', color: 'bg-green-50 text-green-600' },
            { to: '/direccion/reportes', icon: BarChart3, label: 'Reportes', color: 'bg-indigo-50 text-indigo-600' },
            { to: '/direccion/sorteos', icon: Gift, label: 'Sorteos', color: 'bg-pink-50 text-pink-600' },
            { to: '/direccion/personalizacion', icon: Palette, label: 'Diseño', color: 'bg-purple-50 text-purple-600' },
            { to: '/direccion/reportes', icon: Shield, label: 'Auditoría', color: 'bg-red-50 text-red-600' },
          ].map((item, i) => (
            <Link key={i} to={item.to}
              className="flex flex-col items-center gap-2 p-4 rounded-xl border border-gray-100 hover:border-purple-200 hover:shadow-md transition-all group">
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