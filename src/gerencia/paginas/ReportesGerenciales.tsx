import React, { useState, useCallback } from 'react';
import {
DollarSign, ShoppingCart, Users, Star, Download, Target,
  ArrowUpRight, ArrowDownRight, Package, Percent, Award, Timer
} from 'lucide-react';

type Periodo = 'semana' | 'mes' | 'trimestre';

interface DatosPeriodo {
  kpis: { ventas: number; cambio: number; pedidos: number; pedCambio: number; ticket: number; tickCambio: number; clientes: number; cliCambio: number };
  grafica: { label: string; ventas: number; pedidos: number }[];
  categorias: { nombre: string; monto: number; porcentaje: number }[];
  topProductos: { nombre: string; vendidos: number; ingresos: number; cambio: number }[];
  clientes: { nuevos: number; activos: number; retencion: number; clv: number };
  ops: { completados: number; tiempoPrep: number; rating: number; reembolsos: number; cancelados: number };
}

const DATOS: Record<Periodo, DatosPeriodo> = {
  semana: {
    kpis: { ventas: 23840, cambio: 12.5, pedidos: 79, pedCambio: 8.3, ticket: 302, tickCambio: 3.7, clientes: 11, cliCambio: 15.2 },
    grafica: [
      { label: 'Lun', ventas: 2450, pedidos: 8 }, { label: 'Mar', ventas: 1890, pedidos: 6 },
      { label: 'Mié', ventas: 3200, pedidos: 11 }, { label: 'Jue', ventas: 2100, pedidos: 7 },
      { label: 'Vie', ventas: 4500, pedidos: 15 }, { label: 'Sáb', ventas: 5800, pedidos: 19 },
      { label: 'Dom', ventas: 3900, pedidos: 13 },
    ],
    categorias: [{ nombre: 'Pasteles', monto: 7629, porcentaje: 32 }, { nombre: 'Cheesecakes', monto: 7152, porcentaje: 30 }, { nombre: 'Cafetería', monto: 4768, porcentaje: 20 }, { nombre: 'Postres', monto: 2861, porcentaje: 12 }, { nombre: 'Pays', monto: 1430, porcentaje: 6 }],
    topProductos: [{ nombre: 'Cheesecake Oreo', vendidos: 12, ingresos: 5160, cambio: 20 }, { nombre: 'Tres Leches Durazno', vendidos: 10, ingresos: 4000, cambio: 5 }, { nombre: 'Chocoflan', vendidos: 9, ingresos: 3420, cambio: -3 }, { nombre: 'Cheesecake Ferrero', vendidos: 8, ingresos: 3920, cambio: 15 }, { nombre: 'Frappe Moka', vendidos: 18, ingresos: 1260, cambio: 8 }],
    clientes: { nuevos: 11, activos: 58, retencion: 72, clv: 1250 },
    ops: { completados: 95, tiempoPrep: 42, rating: 4.9, reembolsos: 1, cancelados: 2 },
  },
  mes: {
    kpis: { ventas: 83340, cambio: 9.2, pedidos: 266, pedCambio: 6.1, ticket: 313, tickCambio: 2.8, clientes: 42, cliCambio: 10.5 },
    grafica: [{ label: 'Sem 1', ventas: 18500, pedidos: 58 }, { label: 'Sem 2', ventas: 21200, pedidos: 67 }, { label: 'Sem 3', ventas: 19800, pedidos: 62 }, { label: 'Sem 4', ventas: 23840, pedidos: 79 }],
    categorias: [{ nombre: 'Pasteles', monto: 29170, porcentaje: 35 }, { nombre: 'Cheesecakes', monto: 23335, porcentaje: 28 }, { nombre: 'Cafetería', monto: 15001, porcentaje: 18 }, { nombre: 'Postres', monto: 10001, porcentaje: 12 }, { nombre: 'Pays', monto: 5834, porcentaje: 7 }],
    topProductos: [{ nombre: 'Cheesecake Oreo', vendidos: 45, ingresos: 19350, cambio: 18 }, { nombre: 'Tres Leches Durazno', vendidos: 42, ingresos: 16800, cambio: 7 }, { nombre: 'Chocoflan', vendidos: 38, ingresos: 14440, cambio: -5 }, { nombre: 'Cheesecake Ferrero', vendidos: 35, ingresos: 17150, cambio: 22 }, { nombre: 'Doble Chocolate', vendidos: 31, ingresos: 7595, cambio: 10 }],
    clientes: { nuevos: 42, activos: 185, retencion: 73, clv: 1320 },
    ops: { completados: 93, tiempoPrep: 45, rating: 4.8, reembolsos: 3, cancelados: 5 },
  },
  trimestre: {
    kpis: { ventas: 250340, cambio: 18.7, pedidos: 781, pedCambio: 14.2, ticket: 320, tickCambio: 3.9, clientes: 128, cliCambio: 22.1 },
    grafica: [{ label: 'Dic', ventas: 95000, pedidos: 285 }, { label: 'Ene', ventas: 72000, pedidos: 230 }, { label: 'Feb', ventas: 83340, pedidos: 266 }],
    categorias: [{ nombre: 'Pasteles', monto: 82612, porcentaje: 33 }, { nombre: 'Cheesecakes', monto: 72599, porcentaje: 29 }, { nombre: 'Cafetería', monto: 47565, porcentaje: 19 }, { nombre: 'Postres', monto: 32544, porcentaje: 13 }, { nombre: 'Pays', monto: 15020, porcentaje: 6 }],
    topProductos: [{ nombre: 'Cheesecake Oreo', vendidos: 134, ingresos: 57620, cambio: 25 }, { nombre: 'Chocoflan', vendidos: 118, ingresos: 44840, cambio: 12 }, { nombre: 'Tres Leches Durazno', vendidos: 112, ingresos: 44800, cambio: 8 }, { nombre: 'Cheesecake Ferrero', vendidos: 98, ingresos: 48020, cambio: 30 }, { nombre: 'Frappe Moka', vendidos: 215, ingresos: 15050, cambio: 15 }],
    clientes: { nuevos: 128, activos: 312, retencion: 78, clv: 1480 },
    ops: { completados: 94, tiempoPrep: 44, rating: 4.8, reembolsos: 8, cancelados: 12 },
  },
};

const COLORES_CAT: Record<string, string> = { Pasteles: 'bg-[#1a2744]', Cheesecakes: 'bg-pier-dorado', Cafetería: 'bg-blue-500', Postres: 'bg-purple-500', Pays: 'bg-orange-500' };

const ReportesGerenciales: React.FC = () => {
  const [periodo, setPeriodo] = useState<Periodo>('mes');
  const [toast, setToast] = useState<string | null>(null);
  const d = DATOS[periodo];
  const maxV = Math.max(...d.grafica.map(g => g.ventas));

  const exportarCSV = useCallback(() => {
    const filas = [
      ['Reporte Gerencial - Pier Repostería'], [`Período: ${periodo}`], [''],
      ['Ventas', `$${d.kpis.ventas}`], ['Pedidos', `${d.kpis.pedidos}`], ['Ticket promedio', `$${d.kpis.ticket}`], [''],
      ['Período', 'Ventas', 'Pedidos'], ...d.grafica.map(g => [g.label, `$${g.ventas}`, `${g.pedidos}`]), [''],
      ['Producto', 'Vendidos', 'Ingresos'], ...d.topProductos.map(p => [p.nombre, `${p.vendidos}`, `$${p.ingresos}`]),
    ];
    const csv = filas.map(f => f.join(',')).join('\n');
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
    a.download = `reporte-${periodo}-${new Date().toISOString().split('T')[0]}.csv`; a.click();
    setToast('Reporte exportado'); setTimeout(() => setToast(null), 3000);
  }, [periodo, d]);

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
          <button onClick={exportarCSV} className="flex items-center gap-2 px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors">
            <Download size={16} /> CSV
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { icon: DollarSign, label: 'Ventas', val: `$${d.kpis.ventas.toLocaleString('es-MX')}`, cambio: d.kpis.cambio, bg: 'bg-green-50', color: 'text-green-600' },
          { icon: ShoppingCart, label: 'Pedidos', val: d.kpis.pedidos, cambio: d.kpis.pedCambio, bg: 'bg-blue-50', color: 'text-blue-600' },
          { icon: Target, label: 'Ticket promedio', val: `$${d.kpis.ticket}`, cambio: d.kpis.tickCambio, bg: 'bg-purple-50', color: 'text-purple-600' },
          { icon: Users, label: 'Clientes nuevos', val: d.kpis.clientes, cambio: d.kpis.cliCambio, bg: 'bg-pier-dorado/10', color: 'text-pier-dorado' },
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

      {/* Gráfica + Categorías */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-xl p-6 border border-gray-100 shadow-sm">
          <h3 className="text-lg font-bold text-gray-800 mb-4">Ventas por {periodo === 'semana' ? 'día' : periodo === 'mes' ? 'semana' : 'mes'}</h3>
          <div className="flex items-end gap-3 h-48">
            {d.grafica.map((g, i) => (
              <div key={i} className="flex-1 flex flex-col items-center gap-2">
                <p className="text-xs font-bold text-gray-800">{g.ventas >= 1000 ? `$${(g.ventas / 1000).toFixed(1)}k` : `$${g.ventas}`}</p>
                <div className="w-full bg-gray-100 rounded-t-lg relative" style={{ height: '140px' }}>
                  <div className="absolute bottom-0 w-full bg-gradient-to-t from-[#1a2744] to-[#2a4060] rounded-t-lg transition-all duration-700" style={{ height: `${(g.ventas / maxV) * 100}%` }} />
                </div>
                <p className="text-xs text-gray-500 font-medium">{g.label}</p>
                <p className="text-[10px] text-gray-400">{g.pedidos} ped.</p>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-xl p-6 border border-gray-100 shadow-sm">
          <h3 className="text-lg font-bold text-gray-800 mb-4">Por categoría</h3>
          <div className="space-y-4">
            {d.categorias.map((c, i) => (
              <div key={i}>
                <div className="flex items-center justify-between mb-1.5">
                  <p className="text-sm font-medium text-gray-800">{c.nombre}</p>
                  <div className="flex items-center gap-2"><p className="text-sm font-bold">${c.monto.toLocaleString('es-MX')}</p><span className="text-xs text-gray-400">{c.porcentaje}%</span></div>
                </div>
                <div className="w-full bg-gray-100 rounded-full h-2.5">
                  <div className={`h-2.5 rounded-full transition-all duration-700 ${COLORES_CAT[c.nombre] || 'bg-gray-400'}`} style={{ width: `${c.porcentaje}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Top productos + Clientes + Operaciones */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm">
          <div className="px-5 py-4 border-b border-gray-100"><h3 className="font-bold text-gray-800">Top productos</h3></div>
          <div className="divide-y divide-gray-50">
            {d.topProductos.map((p, i) => (
              <div key={i} className="flex items-center justify-between px-5 py-3">
                <div className="flex items-center gap-3">
                  <span className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold ${i === 0 ? 'bg-pier-dorado/20 text-pier-dorado' : 'bg-gray-100 text-gray-500'}`}>{i + 1}</span>
                  <div><p className="text-sm font-medium text-gray-800">{p.nombre}</p><p className="text-xs text-gray-400">{p.vendidos} uds · ${p.ingresos.toLocaleString('es-MX')}</p></div>
                </div>
                {p.cambio !== 0 && <span className={`text-xs font-semibold ${p.cambio > 0 ? 'text-green-600' : 'text-red-600'}`}>{p.cambio > 0 ? '+' : ''}{p.cambio}%</span>}
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-sm">
          <h3 className="font-bold text-gray-800 mb-4">Clientes</h3>
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: 'Nuevos', val: d.clientes.nuevos, color: 'bg-blue-50 text-blue-700' },
              { label: 'Activos', val: d.clientes.activos, color: 'bg-green-50 text-green-700' },
              { label: 'Retención', val: `${d.clientes.retencion}%`, color: 'bg-purple-50 text-purple-700' },
              { label: 'CLV prom.', val: `$${d.clientes.clv.toLocaleString('es-MX')}`, color: 'bg-pier-dorado/10 text-pier-dorado' },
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
              { icon: Timer, label: 'Tiempo prep.', val: `${d.ops.tiempoPrep} min`, color: 'text-blue-600' },
              { icon: Star, label: 'Rating', val: `${d.ops.rating}/5`, color: 'text-pier-dorado' },
              { icon: Percent, label: 'Reembolsos', val: `${d.ops.reembolsos}`, color: 'text-red-600' },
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