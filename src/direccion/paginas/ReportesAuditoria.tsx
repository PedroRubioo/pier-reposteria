import React, { useState, useCallback, useEffect } from 'react';
import {
  BarChart3, Download, DollarSign, Users, Star,
  ArrowUpRight, Target, Shield, Clock,
  Package, RotateCcw, Settings, Crown, Loader2
} from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import { useAutoRefresh } from '../../hooks/useAutoRefresh';
import { paletaGraficas } from '../../utils/paletaGraficas';

type VistaActiva = 'reportes' | 'auditoria';
type Periodo = 'trimestre' | 'semestre' | 'anual';

interface Pedido {
  total: number;
  estado: string;
  created_at: string;
  cliente_email: string;
}

interface Reembolso {
  monto: number;
  estado: string;
  created_at: string;
}

interface AuditoriaEntry {
  id: number;
  usuario_nombre: string;
  usuario_apellido: string;
  accion: string;
  tabla: string;
  registro_id: number;
  created_at: string;
}

interface KPIs {
  ingresosNetos: number;
  cambio: number;
  clientesTotal: number;
  cliCambio: number;
  tasaRetencion: number;
  retCambio: number;
  clv: number;
  clvCambio: number;
}

interface IngresoMensual {
  label: string;
  valor: number;
}

interface Rentabilidad {
  ingresosBrutos: number;
  reembolsos: number;
  comisiones: number;
  neto: number;
  margen: number;
}

interface ReporteData {
  kpis: KPIs;
  ingresosMensuales: IngresoMensual[];
  rentabilidad: Rentabilidad;
}

interface AuditoriaDisplay {
  id: number;
  usuario: string;
  accion: string;
  tipo: string;
  fecha: string;
  icono: React.FC<{ size?: number; className?: string }>;
}

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const getHeaders = (): Record<string, string> => ({
  'Authorization': `Bearer ${localStorage.getItem('pierreposteria_token')}`,
  'Content-Type': 'application/json',
});

const MESES_NOMBRES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

const TABLA_ICONO: Record<string, React.FC<{ size?: number; className?: string }>> = {
  tblpedidos: Package,
  tblusuarios: Users,
  tblreembolsos: RotateCcw,
  tblsorteos: Crown,
  tblconfiguracion_sistema: Settings,
};

const TABLA_TIPO: Record<string, string> = {
  tblpedidos: 'pedido',
  tblusuarios: 'usuario',
  tblreembolsos: 'reembolso',
  tblsorteos: 'sorteo',
  tblconfiguracion_sistema: 'configuracion',
};

const TIPO_COLORS: Record<string, string> = {
  configuracion: 'bg-purple-50 text-purple-700',
  usuario: 'bg-blue-50 text-blue-700',
  reembolso: 'bg-red-50 text-red-700',
  sorteo: 'bg-pink-50 text-pink-700',
  pedido: 'bg-yellow-50 text-yellow-700',
};

function getMesesEnPeriodo(periodo: Periodo): number {
  if (periodo === 'trimestre') return 3;
  if (periodo === 'semestre') return 6;
  return 12;
}

function filtrarPorPeriodo<T extends { created_at: string }>(items: T[], periodo: Periodo): T[] {
  const ahora = new Date();
  const meses = getMesesEnPeriodo(periodo);
  const inicio = new Date(ahora.getFullYear(), ahora.getMonth() - meses, 1);
  return items.filter(item => new Date(item.created_at) >= inicio);
}

function filtrarPeriodoAnterior<T extends { created_at: string }>(items: T[], periodo: Periodo): T[] {
  const ahora = new Date();
  const meses = getMesesEnPeriodo(periodo);
  const inicioActual = new Date(ahora.getFullYear(), ahora.getMonth() - meses, 1);
  const inicioAnterior = new Date(ahora.getFullYear(), ahora.getMonth() - meses * 2, 1);
  return items.filter(item => {
    const fecha = new Date(item.created_at);
    return fecha >= inicioAnterior && fecha < inicioActual;
  });
}

function calcularCambio(actual: number, anterior: number): number {
  if (anterior === 0) return 0;
  return Math.round(((actual - anterior) / anterior) * 1000) / 10;
}

function computarReporteData(
  pedidos: Pedido[],
  reembolsos: Reembolso[],
  clientesTotales: number,
  periodo: Periodo
): ReporteData {
  const pedidosPeriodo = filtrarPorPeriodo(pedidos, periodo);
  const reembolsosPeriodo = filtrarPorPeriodo(reembolsos, periodo);

  const pedidosValidos = pedidosPeriodo.filter(p => p.estado !== 'cancelado');
  const ingresosBrutos = pedidosValidos.reduce((sum, p) => sum + (p.total || 0), 0);

  const reembolsosAprobados = reembolsosPeriodo
    .filter(r => r.estado === 'aprobado')
    .reduce((sum, r) => sum + (r.monto || 0), 0);

  const comisiones = Math.round(ingresosBrutos * 0.036);
  const neto = ingresosBrutos - reembolsosAprobados - comisiones;
  const margen = ingresosBrutos > 0 ? Math.round((neto / ingresosBrutos) * 1000) / 10 : 0;

  const emailsUnicos = new Set(pedidosPeriodo.map(p => p.cliente_email).filter(Boolean));
  const clientesPeriodo = emailsUnicos.size;

  const clv = clientesPeriodo > 0 ? Math.round(neto / clientesPeriodo) : 0;

  let cambioIngresos = 0;
  let cambioCli = 0;
  let cambioRet = 0;
  let cambioClv = 0;
  const tasaRetencion = clientesTotales > 0 ? Math.min(100, Math.round((clientesPeriodo / clientesTotales) * 100)) : 0;

  if (periodo !== 'anual') {
    const pedidosAnteriores = filtrarPeriodoAnterior(pedidos, periodo);
    const pedidosValidosAnt = pedidosAnteriores.filter(p => p.estado !== 'cancelado');
    const ingresosAnt = pedidosValidosAnt.reduce((sum, p) => sum + (p.total || 0), 0);
    const emailsAnt = new Set(pedidosAnteriores.map(p => p.cliente_email).filter(Boolean));
    const clientesAnt = emailsAnt.size;
    const netoAnt = ingresosAnt - (ingresosAnt * 0.036);
    const clvAnt = clientesAnt > 0 ? Math.round(netoAnt / clientesAnt) : 0;
    const retAnt = clientesTotales > 0 ? Math.min(100, Math.round((clientesAnt / clientesTotales) * 100)) : 0;

    cambioIngresos = calcularCambio(neto, netoAnt);
    cambioCli = calcularCambio(clientesPeriodo, clientesAnt);
    cambioRet = calcularCambio(tasaRetencion, retAnt);
    cambioClv = calcularCambio(clv, clvAnt);
  }

  const mesesCount = getMesesEnPeriodo(periodo);
  const ahora = new Date();
  const ingresosMensuales: IngresoMensual[] = [];

  for (let i = mesesCount - 1; i >= 0; i--) {
    const mesDate = new Date(ahora.getFullYear(), ahora.getMonth() - i, 1);
    const mes = mesDate.getMonth();
    const anio = mesDate.getFullYear();
    const valorMes = pedidosValidos
      .filter(p => {
        const d = new Date(p.created_at);
        return d.getMonth() === mes && d.getFullYear() === anio;
      })
      .reduce((sum, p) => sum + (p.total || 0), 0);
    ingresosMensuales.push({ label: MESES_NOMBRES[mes], valor: valorMes });
  }

  return {
    kpis: {
      ingresosNetos: Math.round(neto),
      cambio: cambioIngresos,
      clientesTotal: clientesPeriodo,
      cliCambio: cambioCli,
      tasaRetencion,
      retCambio: cambioRet,
      clv,
      clvCambio: cambioClv,
    },
    ingresosMensuales,
    rentabilidad: {
      ingresosBrutos: Math.round(ingresosBrutos),
      reembolsos: Math.round(reembolsosAprobados),
      comisiones: Math.round(comisiones),
      neto: Math.round(neto),
      margen,
    },
  };
}

const ReportesAuditoria: React.FC = () => {
  const [vista, setVista] = useState<VistaActiva>('reportes');
  const [periodo, setPeriodo] = useState<Periodo>('trimestre');
  const [filtroAudit, setFiltroAudit] = useState('todos');
  const [toast, setToast] = useState<string | null>(null);

  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [reembolsos, setReembolsos] = useState<Reembolso[]>([]);
  const [clientesTotales, setClientesTotales] = useState(0);
  const [auditoria, setAuditoria] = useState<AuditoriaDisplay[]>([]);
  const [cargandoReportes, setCargandoReportes] = useState(true);
  const [cargandoAuditoria, setCargandoAuditoria] = useState(true);
  const [errorReportes, setErrorReportes] = useState<string | null>(null);
  const [errorAuditoria, setErrorAuditoria] = useState<string | null>(null);

  const cargarDatosReportes = useCallback(async (silencioso = false) => {
    if (!silencioso) {
      setCargandoReportes(true);
      setErrorReportes(null);
    }
    try {
      const [resPedidos, resReembolsos, resUsuarios] = await Promise.all([
        fetch(`${API_URL}/api/pedidos`, { headers: getHeaders() }),
        fetch(`${API_URL}/api/reembolsos`, { headers: getHeaders() }),
        fetch(`${API_URL}/api/usuarios`, { headers: getHeaders() }),
      ]);

      if (!resPedidos.ok) throw new Error('Error al cargar pedidos');
      if (!resReembolsos.ok) throw new Error('Error al cargar reembolsos');
      if (!resUsuarios.ok) throw new Error('Error al cargar usuarios');

      const dataPedidos = await resPedidos.json();
      const dataReembolsos = await resReembolsos.json();
      const dataUsuarios = await resUsuarios.json();

      const listaPedidos: Pedido[] = Array.isArray(dataPedidos) ? dataPedidos : (dataPedidos.pedidos || []);
      const listaReembolsos: Reembolso[] = Array.isArray(dataReembolsos) ? dataReembolsos : (dataReembolsos.reembolsos || []);
      const listaUsuarios: { rol?: string }[] = Array.isArray(dataUsuarios) ? dataUsuarios : (dataUsuarios.usuarios || []);

      const clientesCount = listaUsuarios.filter(u => u.rol === 'cliente' || u.rol === 'Cliente').length || listaUsuarios.length;

      setPedidos(listaPedidos);
      setReembolsos(listaReembolsos);
      setClientesTotales(clientesCount);
    } catch (err) {
      if (!silencioso) {
        const mensaje = err instanceof Error ? err.message : 'Error desconocido';
        setErrorReportes(mensaje);
      }
    } finally {
      if (!silencioso) setCargandoReportes(false);
    }
  }, []);

  const cargarAuditoria = useCallback(async (silencioso = false) => {
    if (!silencioso) {
      setCargandoAuditoria(true);
      setErrorAuditoria(null);
    }
    try {
      const res = await fetch(`${API_URL}/api/reportes/auditoria`, { headers: getHeaders() });
      if (!res.ok) throw new Error('Error al cargar auditoria');
      const data = await res.json();
      const lista: AuditoriaEntry[] = data.auditoria || [];

      const mapped: AuditoriaDisplay[] = lista.map(entry => {
        const tipo = TABLA_TIPO[entry.tabla] || 'sistema';
        const Icono = TABLA_ICONO[entry.tabla] || Shield;
        return {
          id: entry.id,
          usuario: `${entry.usuario_nombre || ''} ${entry.usuario_apellido || ''}`.trim(),
          accion: entry.accion,
          tipo,
          fecha: entry.created_at,
          icono: Icono,
        };
      });

      setAuditoria(mapped);
    } catch (err) {
      if (!silencioso) {
        const mensaje = err instanceof Error ? err.message : 'Error desconocido';
        setErrorAuditoria(mensaje);
      }
    } finally {
      if (!silencioso) setCargandoAuditoria(false);
    }
  }, []);

  useEffect(() => {
    cargarDatosReportes();
  }, [cargarDatosReportes]);

  useEffect(() => {
    cargarAuditoria();
  }, [cargarAuditoria]);

  // Datos al momento: se refrescan solos sin recargar la página
  useAutoRefresh(() => {
    cargarDatosReportes(true);
    cargarAuditoria(true);
  }, 60000);

  const d: ReporteData = cargandoReportes
    ? {
        kpis: { ingresosNetos: 0, cambio: 0, clientesTotal: 0, cliCambio: 0, tasaRetencion: 0, retCambio: 0, clv: 0, clvCambio: 0 },
        ingresosMensuales: [],
        rentabilidad: { ingresosBrutos: 0, reembolsos: 0, comisiones: 0, neto: 0, margen: 0 },
      }
    : computarReporteData(pedidos, reembolsos, clientesTotales, periodo);

  const paleta = paletaGraficas();

  const auditFiltrada = filtroAudit === 'todos' ? auditoria : auditoria.filter(a => a.tipo === filtroAudit);

  const tiposDisponibles = ['todos', ...Array.from(new Set(auditoria.map(a => a.tipo)))];

  const exportarCSV = useCallback(() => {
    const filas = vista === 'reportes' ? [
      ['Reporte Ejecutivo - Pier Reposteria'], [`Periodo: ${periodo}`], [''],
      ['Ingresos netos', `$${d.kpis.ingresosNetos}`], ['Clientes', `${d.kpis.clientesTotal}`], ['Retencion', `${d.kpis.tasaRetencion}%`], ['CLV', `$${d.kpis.clv}`], [''],
      ['Mes', 'Ingresos'], ...d.ingresosMensuales.map(m => [m.label, `$${m.valor}`]), [''],
      ['Rentabilidad'], ['Brutos', `$${d.rentabilidad.ingresosBrutos}`], ['Reembolsos', `-$${d.rentabilidad.reembolsos}`], ['Comisiones', `-$${d.rentabilidad.comisiones}`], ['Neto', `$${d.rentabilidad.neto}`],
    ] : [
      ['Auditoria - Pier Reposteria'], [''],
      ['Fecha', 'Usuario', 'Accion', 'Tipo'],
      ...auditoria.map(a => [new Date(a.fecha).toLocaleDateString('es-MX'), a.usuario, a.accion, a.tipo]),
    ];
    const csv = filas.map(f => f.join(',')).join('\n');
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `${vista}-${periodo || 'completo'}-${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    setToast('Exportado');
    setTimeout(() => setToast(null), 3000);
  }, [vista, periodo, d, auditoria]);

  const formatFechaHora = (f: string) => new Date(f).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div><h2 className="text-2xl font-bold text-gray-800">Reportes y Auditoria</h2><p className="text-sm text-gray-500 mt-1">Analisis estrategico y trazabilidad de acciones</p></div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 bg-white border border-gray-200 rounded-xl p-1">
            <button onClick={() => setVista('reportes')} className={`px-4 py-2 rounded-lg text-sm font-medium transition-all presionable ${vista === 'reportes' ? 'bg-[#2d1b4e] text-white' : 'text-gray-600 hover:bg-gray-100'}`}><BarChart3 size={14} className="inline mr-1" />Reportes</button>
            <button onClick={() => setVista('auditoria')} className={`px-4 py-2 rounded-lg text-sm font-medium transition-all presionable ${vista === 'auditoria' ? 'bg-[#2d1b4e] text-white' : 'text-gray-600 hover:bg-gray-100'}`}><Shield size={14} className="inline mr-1" />Auditoria</button>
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

        {cargandoReportes ? (
          <div className="space-y-6">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 lista-escalonada">
              <div className="h-32 esqueleto" /><div className="h-32 esqueleto" /><div className="h-32 esqueleto" /><div className="h-32 esqueleto" />
            </div>
            <div className="h-72 esqueleto" />
          </div>
        ) : errorReportes ? (
          <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-center">
            <p className="text-red-600 font-medium">{errorReportes}</p>
          </div>
        ) : (<>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 lista-escalonada">
            {[
              { icon: DollarSign, label: 'Ingresos netos', val: `$${d.kpis.ingresosNetos.toLocaleString('es-MX')}`, cambio: d.kpis.cambio, bg: 'bg-green-50', color: 'text-green-600' },
              { icon: Users, label: 'Clientes totales', val: d.kpis.clientesTotal, cambio: d.kpis.cliCambio, bg: 'bg-purple-50', color: 'text-purple-600' },
              { icon: Target, label: 'Retencion', val: `${d.kpis.tasaRetencion}%`, cambio: d.kpis.retCambio, bg: 'bg-blue-50', color: 'text-blue-600' },
              { icon: Star, label: 'CLV promedio', val: `$${d.kpis.clv.toLocaleString('es-MX')}`, cambio: d.kpis.clvCambio, bg: 'bg-pier-dorado/10', color: 'text-pier-dorado' },
            ].map((k, i) => (
              <div key={i} className="tarjeta-admin tarjeta-admin-hover p-5">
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
              <h3 className="text-lg font-bold text-gray-800">Ingresos mensuales</h3>
              <p className="text-xs text-gray-500 mb-4">Ingresos del período por mes</p>
              {d.ingresosMensuales.length > 0 ? (
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={d.ingresosMensuales} margin={{ top: 4, right: 8, left: -8, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={paleta.rejilla} vertical={false} />
                    <XAxis dataKey="label" tick={{ fill: paleta.textoSuave, fontSize: 12 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: paleta.textoSuave, fontSize: 12 }} axisLine={false} tickLine={false}
                      tickFormatter={(v: number) => (v >= 1000 ? `$${Math.round(v / 1000)}k` : `$${v}`)} />
                    <Tooltip
                      formatter={(v) => [`$${Number(v ?? 0).toLocaleString('es-MX')}`, 'Ingresos']}
                      contentStyle={{ borderRadius: 12, border: '1px solid #f3f4f6', fontSize: 13 }}
                      cursor={{ fill: paleta.arena }}
                    />
                    <Bar dataKey="valor" fill={paleta.verde} radius={[4, 4, 0, 0]} maxBarSize={42} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <p className="text-gray-400 text-center py-10">Sin datos para este periodo</p>
              )}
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
      </>)}

      {vista === 'auditoria' && (<>
        {cargandoAuditoria ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 size={32} className="animate-spin text-[#2d1b4e]" />
            <span className="ml-3 text-gray-500">Cargando auditoria...</span>
          </div>
        ) : errorAuditoria ? (
          <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-center">
            <p className="text-red-600 font-medium">{errorAuditoria}</p>
          </div>
        ) : (<>
          <div className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm flex items-center gap-3 flex-wrap">
            <span className="text-sm font-medium text-gray-700">Filtrar:</span>
            {tiposDisponibles.map(f => (
              <button key={f} onClick={() => setFiltroAudit(f)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${filtroAudit === f ? 'bg-[#2d1b4e] text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
                {f === 'todos' ? 'Todos' : f.charAt(0).toUpperCase() + f.slice(1)}
              </button>
            ))}
          </div>

          <div className="space-y-2">
            {auditFiltrada.length === 0 ? (
              <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-8 text-center">
                <p className="text-gray-400">No hay registros de auditoria</p>
              </div>
            ) : auditFiltrada.map(a => {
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
                      <span className="text-[10px] text-gray-400 flex items-center gap-1"><Clock size={10} />{formatFechaHora(a.fecha)}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>)}
      </>)}

      {toast && (
        <div className="fixed bottom-6 right-6 z-50 animate-fade-in-up">
          <div className="flex items-center gap-3 px-5 py-3 rounded-xl shadow-lg border bg-green-50 border-green-200 text-green-800">
            <Download size={18} className="text-green-600" /><p className="text-sm font-medium">{toast}</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default ReportesAuditoria;
