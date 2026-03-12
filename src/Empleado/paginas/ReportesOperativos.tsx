import React, { useState, useMemo, useCallback } from 'react';
import {
  BarChart3, TrendingUp, Package, ShoppingCart, DollarSign, Users,
  ArrowUpRight, ArrowDownRight, Calendar, Star, Download, Clock,
  Award, Percent, Coffee, Cake, ChevronDown
} from 'lucide-react';

// ============================================
// DATOS MOCK POR PERIODO
// ============================================
type Periodo = 'semana' | 'mes' | 'trimestre';

const DATOS_POR_PERIODO: Record<Periodo, {
  ventasPorDia: { dia: string; ventas: number; pedidos: number }[];
  kpis: { ventasTotales: number; ventasCambio: number; pedidosTotales: number; pedidosCambio: number; ticketPromedio: number; ticketCambio: number; clientesNuevos: number; clientesCambio: number };
  topProductos: { nombre: string; categoria: string; vendidos: number; ingresos: number }[];
  ventasPorCategoria: { categoria: string; porcentaje: number; monto: number }[];
  resumen: { completados: number; tiempoPrep: number; rating: number; reembolsos: number; promoUsadas: number; ticketMax: number };
  horaPico: string;
  mejorDia: string;
}> = {
  semana: {
    ventasPorDia: [
      { dia: 'Lun 24', ventas: 2450, pedidos: 8 }, { dia: 'Mar 25', ventas: 1890, pedidos: 6 },
      { dia: 'Mié 26', ventas: 3200, pedidos: 11 }, { dia: 'Jue 27', ventas: 2100, pedidos: 7 },
      { dia: 'Vie 28', ventas: 4500, pedidos: 15 }, { dia: 'Sáb 1', ventas: 5800, pedidos: 19 },
      { dia: 'Dom 2', ventas: 3900, pedidos: 13 },
    ],
    kpis: { ventasTotales: 23840, ventasCambio: 12.5, pedidosTotales: 79, pedidosCambio: 8.3, ticketPromedio: 302, ticketCambio: 3.7, clientesNuevos: 11, clientesCambio: 15.2 },
    topProductos: [
      { nombre: 'Cheesecake Oreo', categoria: 'Cheesecakes', vendidos: 12, ingresos: 5160 },
      { nombre: 'Tres Leches con Durazno', categoria: 'Pasteles', vendidos: 10, ingresos: 4000 },
      { nombre: 'Chocoflan', categoria: 'Postres', vendidos: 9, ingresos: 3420 },
      { nombre: 'Cheesecake Ferrero', categoria: 'Cheesecakes', vendidos: 8, ingresos: 3920 },
      { nombre: 'Frappe Moka', categoria: 'Cafetería', vendidos: 18, ingresos: 1260 },
    ],
    ventasPorCategoria: [
      { categoria: 'Pasteles', porcentaje: 32, monto: 7629 }, { categoria: 'Cheesecakes', porcentaje: 30, monto: 7152 },
      { categoria: 'Cafetería', porcentaje: 20, monto: 4768 }, { categoria: 'Postres', porcentaje: 12, monto: 2861 },
      { categoria: 'Pays', porcentaje: 6, monto: 1430 },
    ],
    resumen: { completados: 95, tiempoPrep: 42, rating: 4.9, reembolsos: 1, promoUsadas: 5, ticketMax: 710 },
    horaPico: '2:00 PM - 5:00 PM',
    mejorDia: 'Sábado',
  },
  mes: {
    ventasPorDia: [
      { dia: 'Sem 1', ventas: 18500, pedidos: 58 }, { dia: 'Sem 2', ventas: 21200, pedidos: 67 },
      { dia: 'Sem 3', ventas: 19800, pedidos: 62 }, { dia: 'Sem 4', ventas: 23840, pedidos: 79 },
    ],
    kpis: { ventasTotales: 83340, ventasCambio: 9.2, pedidosTotales: 266, pedidosCambio: 6.1, ticketPromedio: 313, ticketCambio: 2.8, clientesNuevos: 42, clientesCambio: 10.5 },
    topProductos: [
      { nombre: 'Cheesecake Oreo', categoria: 'Cheesecakes', vendidos: 45, ingresos: 19350 },
      { nombre: 'Tres Leches con Durazno', categoria: 'Pasteles', vendidos: 42, ingresos: 16800 },
      { nombre: 'Chocoflan', categoria: 'Postres', vendidos: 38, ingresos: 14440 },
      { nombre: 'Cheesecake Ferrero', categoria: 'Cheesecakes', vendidos: 35, ingresos: 17150 },
      { nombre: 'Pastel Doble Chocolate', categoria: 'Pasteles', vendidos: 31, ingresos: 7595 },
    ],
    ventasPorCategoria: [
      { categoria: 'Pasteles', porcentaje: 35, monto: 29170 }, { categoria: 'Cheesecakes', porcentaje: 28, monto: 23335 },
      { categoria: 'Cafetería', porcentaje: 18, monto: 15001 }, { categoria: 'Postres', porcentaje: 12, monto: 10001 },
      { categoria: 'Pays', porcentaje: 7, monto: 5834 },
    ],
    resumen: { completados: 93, tiempoPrep: 45, rating: 4.8, reembolsos: 3, promoUsadas: 18, ticketMax: 890 },
    horaPico: '3:00 PM - 6:00 PM',
    mejorDia: 'Sábados',
  },
  trimestre: {
    ventasPorDia: [
      { dia: 'Dic', ventas: 95000, pedidos: 285 }, { dia: 'Ene', ventas: 72000, pedidos: 230 },
      { dia: 'Feb', ventas: 83340, pedidos: 266 },
    ],
    kpis: { ventasTotales: 250340, ventasCambio: 18.7, pedidosTotales: 781, pedidosCambio: 14.2, ticketPromedio: 320, ticketCambio: 3.9, clientesNuevos: 128, clientesCambio: 22.1 },
    topProductos: [
      { nombre: 'Cheesecake Oreo', categoria: 'Cheesecakes', vendidos: 134, ingresos: 57620 },
      { nombre: 'Chocoflan', categoria: 'Postres', vendidos: 118, ingresos: 44840 },
      { nombre: 'Tres Leches con Durazno', categoria: 'Pasteles', vendidos: 112, ingresos: 44800 },
      { nombre: 'Cheesecake Ferrero', categoria: 'Cheesecakes', vendidos: 98, ingresos: 48020 },
      { nombre: 'Frappe Moka', categoria: 'Cafetería', vendidos: 215, ingresos: 15050 },
    ],
    ventasPorCategoria: [
      { categoria: 'Pasteles', porcentaje: 33, monto: 82612 }, { categoria: 'Cheesecakes', porcentaje: 29, monto: 72599 },
      { categoria: 'Cafetería', porcentaje: 19, monto: 47565 }, { categoria: 'Postres', porcentaje: 13, monto: 32544 },
      { categoria: 'Pays', porcentaje: 6, monto: 15020 },
    ],
    resumen: { completados: 94, tiempoPrep: 44, rating: 4.8, reembolsos: 8, promoUsadas: 47, ticketMax: 1250 },
    horaPico: '2:00 PM - 6:00 PM',
    mejorDia: 'Sábados y Domingos',
  },
};

const COLORES_CATEGORIAS: Record<string, string> = {
  'Pasteles': 'bg-pier-verde', 'Cheesecakes': 'bg-pier-dorado', 'Cafetería': 'bg-blue-500', 'Postres': 'bg-purple-500', 'Pays': 'bg-orange-500',
};

const PERIODO_LABELS: Record<Periodo, string> = { semana: 'Esta semana', mes: 'Este mes', trimestre: 'Este trimestre' };

// ============================================
// COMPONENTE
// ============================================
const ReportesOperativos: React.FC = () => {
  const [periodo, setPeriodo] = useState<Periodo>('semana');
  const [toast, setToast] = useState<{ mensaje: string; tipo: 'exito' | 'error' } | null>(null);

  const datos = DATOS_POR_PERIODO[periodo];
  const maxVentaDia = Math.max(...datos.ventasPorDia.map(d => d.ventas));

  const mostrarToast = useCallback((mensaje: string, tipo: 'exito' | 'error') => {
    setToast({ mensaje, tipo }); setTimeout(() => setToast(null), 3000);
  }, []);

  const exportarCSV = () => {
    const filas = [
      ['Reporte Operativo - Pier Repostería', '', '', ''],
      ['Periodo:', PERIODO_LABELS[periodo], '', ''],
      ['', '', '', ''],
      ['--- KPIs ---', '', '', ''],
      ['Ventas totales', `$${datos.kpis.ventasTotales}`, '', ''],
      ['Pedidos totales', `${datos.kpis.pedidosTotales}`, '', ''],
      ['Ticket promedio', `$${datos.kpis.ticketPromedio}`, '', ''],
      ['Clientes nuevos', `${datos.kpis.clientesNuevos}`, '', ''],
      ['', '', '', ''],
      ['--- Ventas por período ---', '', '', ''],
      ['Período', 'Ventas', 'Pedidos', ''],
      ...datos.ventasPorDia.map(d => [d.dia, `$${d.ventas}`, `${d.pedidos}`, '']),
      ['', '', '', ''],
      ['--- Top Productos ---', '', '', ''],
      ['Producto', 'Categoría', 'Vendidos', 'Ingresos'],
      ...datos.topProductos.map(p => [p.nombre, p.categoria, `${p.vendidos}`, `$${p.ingresos}`]),
      ['', '', '', ''],
      ['--- Ventas por Categoría ---', '', '', ''],
      ['Categoría', 'Porcentaje', 'Monto', ''],
      ...datos.ventasPorCategoria.map(c => [c.categoria, `${c.porcentaje}%`, `$${c.monto}`, '']),
    ];
    const csv = filas.map(f => f.join(',')).join('\n');
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `reporte-pier-${periodo}-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    mostrarToast('Reporte exportado como CSV', 'exito');
  };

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
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                  periodo === p ? 'bg-pier-verde text-white shadow-sm' : 'text-gray-600 hover:bg-gray-100'
                }`}>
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
          { icon: DollarSign, label: 'Ventas totales', valor: `$${datos.kpis.ventasTotales.toLocaleString('es-MX')}`, cambio: datos.kpis.ventasCambio, bg: 'bg-pier-verde/10', color: 'text-pier-verde' },
          { icon: ShoppingCart, label: 'Pedidos', valor: datos.kpis.pedidosTotales, cambio: datos.kpis.pedidosCambio, bg: 'bg-blue-50', color: 'text-blue-600' },
          { icon: TrendingUp, label: 'Ticket promedio', valor: `$${datos.kpis.ticketPromedio}`, cambio: datos.kpis.ticketCambio, bg: 'bg-pier-dorado/10', color: 'text-pier-dorado' },
          { icon: Users, label: 'Clientes nuevos', valor: datos.kpis.clientesNuevos, cambio: datos.kpis.clientesCambio, bg: 'bg-purple-50', color: 'text-purple-600' },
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
        <div className="flex items-end gap-3 h-48">
          {datos.ventasPorDia.map((dia, i) => (
            <div key={i} className="flex-1 flex flex-col items-center gap-2">
              <p className="text-xs font-bold text-gray-800">
                {dia.ventas >= 1000 ? `$${(dia.ventas / 1000).toFixed(1)}k` : `$${dia.ventas}`}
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
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top productos */}
        <div className="bg-white rounded-xl p-6 border border-gray-100 shadow-sm">
          <h3 className="text-lg font-bold text-gray-800 mb-4">Productos más vendidos</h3>
          <div className="space-y-3">
            {datos.topProductos.map((prod, i) => (
              <div key={i} className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold ${
                    i === 0 ? 'bg-pier-dorado/20 text-pier-dorado' : i === 1 ? 'bg-gray-200 text-gray-600' : i === 2 ? 'bg-orange-100 text-orange-600' : 'bg-gray-100 text-gray-500'
                  }`}>{i + 1}</span>
                  <div>
                    <p className="text-sm font-medium text-gray-800">{prod.nombre}</p>
                    <p className="text-xs text-gray-400">{prod.categoria}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold text-gray-800">{prod.vendidos} uds.</p>
                  <p className="text-xs text-gray-400">${prod.ingresos.toLocaleString('es-MX')}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Ventas por categoría */}
        <div className="bg-white rounded-xl p-6 border border-gray-100 shadow-sm">
          <h3 className="text-lg font-bold text-gray-800 mb-4">Ventas por categoría</h3>
          <div className="space-y-4">
            {datos.ventasPorCategoria.map((cat, i) => (
              <div key={i}>
                <div className="flex items-center justify-between mb-1.5">
                  <p className="text-sm font-medium text-gray-800">{cat.categoria}</p>
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-bold text-gray-800">${cat.monto.toLocaleString('es-MX')}</p>
                    <span className="text-xs text-gray-400">{cat.porcentaje}%</span>
                  </div>
                </div>
                <div className="w-full bg-gray-100 rounded-full h-2.5">
                  <div className={`h-2.5 rounded-full transition-all duration-700 ${COLORES_CATEGORIAS[cat.categoria] || 'bg-gray-400'}`}
                    style={{ width: `${cat.porcentaje}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Resumen operativo */}
      <div className="bg-white rounded-xl p-6 border border-gray-100 shadow-sm">
        <h3 className="text-lg font-bold text-gray-800 mb-4">Resumen operativo</h3>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {[
            { icon: Package, label: 'Pedidos completados', valor: `${datos.resumen.completados}%`, bg: 'bg-green-50', color: 'text-green-700' },
            { icon: Clock, label: 'Tiempo promedio prep.', valor: `${datos.resumen.tiempoPrep} min`, bg: 'bg-yellow-50', color: 'text-yellow-700' },
            { icon: Star, label: 'Rating promedio', valor: `${datos.resumen.rating}`, bg: 'bg-pier-dorado/10', color: 'text-pier-dorado' },
            { icon: Percent, label: 'Promos utilizadas', valor: `${datos.resumen.promoUsadas}`, bg: 'bg-blue-50', color: 'text-blue-600' },
            { icon: Award, label: 'Ticket más alto', valor: `$${datos.resumen.ticketMax}`, bg: 'bg-purple-50', color: 'text-purple-600' },
            { icon: ArrowDownRight, label: 'Reembolsos', valor: `${datos.resumen.reembolsos}`, bg: 'bg-red-50', color: 'text-red-600' },
          ].map((item, i) => (
            <div key={i} className={`p-4 ${item.bg} rounded-xl text-center`}>
              <item.icon size={20} className={`${item.color} mx-auto mb-2`} />
              <p className={`text-xl font-bold ${item.color}`}>{item.valor}</p>
              <p className="text-[10px] text-gray-600 mt-1">{item.label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Insights */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-gradient-to-br from-pier-verde to-pier-verde-oscuro rounded-xl p-5 text-white">
          <Coffee size={24} className="text-white/60 mb-3" />
          <p className="text-sm text-white/70">Hora pico de ventas</p>
          <p className="text-xl font-bold">{datos.horaPico}</p>
          <p className="text-xs text-white/50 mt-1">{PERIODO_LABELS[periodo]}</p>
        </div>
        <div className="bg-gradient-to-br from-pier-dorado to-amber-600 rounded-xl p-5 text-white">
          <Cake size={24} className="text-white/60 mb-3" />
          <p className="text-sm text-white/70">Mejor día de ventas</p>
          <p className="text-xl font-bold">{datos.mejorDia}</p>
          <p className="text-xs text-white/50 mt-1">{PERIODO_LABELS[periodo]}</p>
        </div>
      </div>

      {/* Toast */}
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