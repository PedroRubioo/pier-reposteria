import React, { useState, useCallback } from 'react';
import {
  BarChart3, Download, DollarSign, Users, Star,
  ArrowUpRight, Target, Shield, Clock,
  Package, RotateCcw, Settings, Crown, UserPlus
} from 'lucide-react';

type VistaActiva = 'reportes' | 'auditoria';
type Periodo = 'trimestre' | 'semestre' | 'anual';

const DATOS: Record<Periodo, {
  kpis: { ingresosNetos: number; cambio: number; clientesTotal: number; cliCambio: number; tasaRetencion: number; retCambio: number; clv: number; clvCambio: number };
  ingresosMensuales: { label: string; valor: number }[];
  rentabilidad: { ingresosBrutos: number; reembolsos: number; comisiones: number; neto: number; margen: number };
}> = {
  trimestre: {
    kpis: { ingresosNetos: 237000, cambio: 18.7, clientesTotal: 401, cliCambio: 22.1, tasaRetencion: 78, retCambio: 3.2, clv: 1480, clvCambio: 8.5 },
    ingresosMensuales: [{ label: 'Dic', valor: 90000 }, { label: 'Ene', valor: 68000 }, { label: 'Feb', valor: 79000 }],
    rentabilidad: { ingresosBrutos: 250340, reembolsos: 3200, comisiones: 10140, neto: 237000, margen: 94.7 },
  },
  semestre: {
    kpis: { ingresosNetos: 520000, cambio: 25.3, clientesTotal: 401, cliCambio: 35.0, tasaRetencion: 76, retCambio: 4.1, clv: 1380, clvCambio: 12.0 },
    ingresosMensuales: [{ label: 'Sep', valor: 42000 }, { label: 'Oct', valor: 58000 }, { label: 'Nov', valor: 74000 }, { label: 'Dic', valor: 90000 }, { label: 'Ene', valor: 68000 }, { label: 'Feb', valor: 79000 }],
    rentabilidad: { ingresosBrutos: 548000, reembolsos: 8500, comisiones: 19500, neto: 520000, margen: 94.9 },
  },
  anual: {
    kpis: { ingresosNetos: 845000, cambio: 0, clientesTotal: 420, cliCambio: 0, tasaRetencion: 74, retCambio: 0, clv: 2119, clvCambio: 0 },
    ingresosMensuales: [{ label: 'Sep', valor: 42000 }, { label: 'Oct', valor: 58000 }, { label: 'Nov', valor: 74000 }, { label: 'Dic', valor: 90000 }, { label: 'Ene', valor: 68000 }, { label: 'Feb', valor: 79000 }],
    rentabilidad: { ingresosBrutos: 890000, reembolsos: 11200, comisiones: 33800, neto: 845000, margen: 94.9 },
  },
};

const auditoriaMock = [
  { id: 1, usuario: 'Pedro Rubio', rol: 'Dirección', accion: 'Cambió política de reembolsos: plazo 24h → 48h', tipo: 'configuracion', fecha: '2026-02-28T16:00:00', icono: Settings },
  { id: 2, usuario: 'Itzel Gómez', rol: 'Gerencia', accion: 'Desactivó empleado Ana Sofía Ruiz', tipo: 'usuario', fecha: '2026-02-27T14:00:00', icono: Users },
  { id: 3, usuario: 'María López', rol: 'Empleado', accion: 'Aprobó reembolso $400 MXN - Pedido PIER-0051', tipo: 'reembolso', fecha: '2026-02-27T11:00:00', icono: RotateCcw },
  { id: 4, usuario: 'Pedro Rubio', rol: 'Dirección', accion: 'Ejecutó sorteo "Mes del Amor" - Ganador: Ana Martínez', tipo: 'sorteo', fecha: '2026-02-26T15:00:00', icono: Crown },
  { id: 5, usuario: 'Carlos Vega', rol: 'Empleado', accion: 'Canceló pedido PIER-0049 por solicitud del cliente', tipo: 'pedido', fecha: '2026-02-25T18:00:00', icono: Package },
  { id: 6, usuario: 'Pedro Rubio', rol: 'Dirección', accion: 'Activó tema visual "San Valentín" en el sitio', tipo: 'configuracion', fecha: '2026-02-14T08:00:00', icono: Settings },
  { id: 7, usuario: 'Itzel Gómez', rol: 'Gerencia', accion: 'Dio de alta empleado Alexander Hernández', tipo: 'usuario', fecha: '2025-11-20T09:00:00', icono: UserPlus },
  { id: 8, usuario: 'Pedro Rubio', rol: 'Dirección', accion: 'Cambió Stripe de modo test a producción', tipo: 'configuracion', fecha: '2025-09-15T10:00:00', icono: Settings },
];

const TIPO_COLORS: Record<string, string> = { configuracion: 'bg-purple-50 text-purple-700', usuario: 'bg-blue-50 text-blue-700', reembolso: 'bg-red-50 text-red-700', sorteo: 'bg-pink-50 text-pink-700', pedido: 'bg-yellow-50 text-yellow-700' };

const ReportesAuditoria: React.FC = () => {
  const [vista, setVista] = useState<VistaActiva>('reportes');
  const [periodo, setPeriodo] = useState<Periodo>('trimestre');
  const [filtroAudit, setFiltroAudit] = useState('todos');
  const [toast, setToast] = useState<string | null>(null);
  const d = DATOS[periodo];
  const maxIng = Math.max(...d.ingresosMensuales.map(m => m.valor));

  const auditFiltrada = filtroAudit === 'todos' ? auditoriaMock : auditoriaMock.filter(a => a.tipo === filtroAudit);

  const exportarCSV = useCallback(() => {
    const filas = vista === 'reportes' ? [
      ['Reporte Ejecutivo - Pier Repostería'], [`Período: ${periodo}`], [''],
      ['Ingresos netos', `$${d.kpis.ingresosNetos}`], ['Clientes', `${d.kpis.clientesTotal}`], ['Retención', `${d.kpis.tasaRetencion}%`], ['CLV', `$${d.kpis.clv}`], [''],
      ['Mes', 'Ingresos'], ...d.ingresosMensuales.map(m => [m.label, `$${m.valor}`]), [''],
      ['Rentabilidad'], ['Brutos', `$${d.rentabilidad.ingresosBrutos}`], ['Reembolsos', `-$${d.rentabilidad.reembolsos}`], ['Comisiones', `-$${d.rentabilidad.comisiones}`], ['Neto', `$${d.rentabilidad.neto}`],
    ] : [
      ['Auditoría - Pier Repostería'], [''],
      ['Fecha', 'Usuario', 'Rol', 'Acción', 'Tipo'],
      ...auditoriaMock.map(a => [new Date(a.fecha).toLocaleDateString('es-MX'), a.usuario, a.rol, a.accion, a.tipo]),
    ];
    const csv = filas.map(f => f.join(',')).join('\n');
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
    a.download = `${vista}-${periodo || 'completo'}-${new Date().toISOString().split('T')[0]}.csv`; a.click();
    setToast('Exportado'); setTimeout(() => setToast(null), 3000);
  }, [vista, periodo, d]);

  const formatFechaHora = (f: string) => new Date(f).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div><h2 className="text-2xl font-bold text-gray-800">Reportes y Auditoría</h2><p className="text-sm text-gray-500 mt-1">Análisis estratégico y trazabilidad de acciones</p></div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 bg-white border border-gray-200 rounded-xl p-1">
            <button onClick={() => setVista('reportes')} className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${vista === 'reportes' ? 'bg-[#2d1b4e] text-white' : 'text-gray-600 hover:bg-gray-100'}`}><BarChart3 size={14} className="inline mr-1" />Reportes</button>
            <button onClick={() => setVista('auditoria')} className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${vista === 'auditoria' ? 'bg-[#2d1b4e] text-white' : 'text-gray-600 hover:bg-gray-100'}`}><Shield size={14} className="inline mr-1" />Auditoría</button>
          </div>
          <button onClick={exportarCSV} className="flex items-center gap-2 px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-50"><Download size={16} /> CSV</button>
        </div>
      </div>

      {vista === 'reportes' && (<>
        <div className="flex items-center gap-1 bg-white border border-gray-200 rounded-xl p-1 w-fit">
          {(['trimestre', 'semestre', 'anual'] as const).map(p => (
            <button key={p} onClick={() => setPeriodo(p)} className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${periodo === p ? 'bg-[#2d1b4e] text-white' : 'text-gray-600 hover:bg-gray-100'}`}>
              {p === 'trimestre' ? 'Trimestre' : p === 'semestre' ? 'Semestre' : 'Año'}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { icon: DollarSign, label: 'Ingresos netos', val: `$${d.kpis.ingresosNetos.toLocaleString('es-MX')}`, cambio: d.kpis.cambio, bg: 'bg-green-50', color: 'text-green-600' },
            { icon: Users, label: 'Clientes totales', val: d.kpis.clientesTotal, cambio: d.kpis.cliCambio, bg: 'bg-purple-50', color: 'text-purple-600' },
            { icon: Target, label: 'Retención', val: `${d.kpis.tasaRetencion}%`, cambio: d.kpis.retCambio, bg: 'bg-blue-50', color: 'text-blue-600' },
            { icon: Star, label: 'CLV promedio', val: `$${d.kpis.clv.toLocaleString('es-MX')}`, cambio: d.kpis.clvCambio, bg: 'bg-pier-dorado/10', color: 'text-pier-dorado' },
          ].map((k, i) => (
            <div key={i} className="bg-white rounded-xl p-5 border border-gray-100 shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <div className={`w-10 h-10 ${k.bg} rounded-lg flex items-center justify-center`}><k.icon size={20} className={k.color} /></div>
                {k.cambio > 0 && <span className="flex items-center gap-1 text-xs font-semibold text-green-600"><ArrowUpRight size={14} />{k.cambio}%</span>}
              </div>
              <p className="text-2xl font-bold text-gray-800">{k.val}</p><p className="text-xs text-gray-500 mt-1">{k.label}</p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white rounded-xl p-6 border border-gray-100 shadow-sm">
            <h3 className="text-lg font-bold text-gray-800 mb-4">Ingresos mensuales</h3>
            <div className="flex items-end gap-3" style={{ height: '200px' }}>
              {d.ingresosMensuales.map((m, i) => (
                <div key={i} className="flex-1 flex flex-col items-center gap-2">
                  <p className="text-xs font-bold text-gray-800">${(m.valor / 1000).toFixed(0)}k</p>
                  <div className="w-full rounded-t-lg relative" style={{ height: '160px' }}>
                    <div className="absolute bottom-0 w-full bg-gradient-to-t from-[#2d1b4e] to-[#7c5caa] rounded-t-lg transition-all duration-700" style={{ height: `${(m.valor / maxIng) * 160}px` }} />
                  </div>
                  <p className="text-xs text-gray-500">{m.label}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-sm">
            <h3 className="font-bold text-gray-800 mb-4">Rentabilidad</h3>
            <div className="space-y-3">
              <div className="flex justify-between"><span className="text-sm text-gray-500">Ingresos brutos</span><span className="text-sm font-bold text-gray-800">${d.rentabilidad.ingresosBrutos.toLocaleString('es-MX')}</span></div>
              <div className="flex justify-between"><span className="text-sm text-red-500">Reembolsos</span><span className="text-sm font-medium text-red-600">-${d.rentabilidad.reembolsos.toLocaleString('es-MX')}</span></div>
              <div className="flex justify-between"><span className="text-sm text-gray-500">Comisiones</span><span className="text-sm font-medium text-gray-600">-${d.rentabilidad.comisiones.toLocaleString('es-MX')}</span></div>
              <div className="border-t border-gray-100 pt-3 flex justify-between"><span className="text-sm font-bold text-gray-800">Neto</span><span className="text-lg font-bold text-green-600">${d.rentabilidad.neto.toLocaleString('es-MX')}</span></div>
              <div className="p-3 bg-green-50 rounded-xl text-center"><p className="text-xs text-green-700">Margen neto: <span className="font-bold">{d.rentabilidad.margen}%</span></p></div>
            </div>
          </div>
        </div>
      </>)}

      {vista === 'auditoria' && (<>
        <div className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm flex items-center gap-3">
          <span className="text-sm font-medium text-gray-700">Filtrar:</span>
          {['todos', 'configuracion', 'usuario', 'reembolso', 'sorteo', 'pedido'].map(f => (
            <button key={f} onClick={() => setFiltroAudit(f)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${filtroAudit === f ? 'bg-[#2d1b4e] text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
              {f === 'todos' ? 'Todos' : f.charAt(0).toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>

        <div className="space-y-2">
          {auditFiltrada.map(a => {
            const Icon = a.icono;
            return (
              <div key={a.id} className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 flex items-start gap-4">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${TIPO_COLORS[a.tipo]?.split(' ')[0] || 'bg-gray-100'}`}>
                  <Icon size={18} className={TIPO_COLORS[a.tipo]?.split(' ')[1] || 'text-gray-600'} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-gray-800">{a.accion}</p>
                  <div className="flex items-center gap-3 mt-1">
                    <span className="text-xs font-semibold text-gray-600">{a.usuario}</span>
                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${a.rol === 'Dirección' ? 'bg-purple-50 text-purple-700' : a.rol === 'Gerencia' ? 'bg-indigo-50 text-indigo-700' : 'bg-blue-50 text-blue-700'}`}>{a.rol}</span>
                    <span className="text-[10px] text-gray-400 flex items-center gap-1"><Clock size={10} />{formatFechaHora(a.fecha)}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </>)}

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

export default ReportesAuditoria;