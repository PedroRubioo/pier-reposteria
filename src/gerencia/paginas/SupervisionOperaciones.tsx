import { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Eye, Search, Clock, Package, CreditCard, RotateCcw, MessageSquareWarning,
  AlertTriangle
} from 'lucide-react';
import { useAutoRefresh } from '../../hooks/useAutoRefresh';
import EncabezadoPagina from '../../components/admin/EncabezadoPagina';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const getHeaders = () => ({
  'Authorization': `Bearer ${localStorage.getItem('pierreposteria_token')}`,
  'Content-Type': 'application/json',
});

type TabActiva = 'pedidos' | 'pagos' | 'reembolsos' | 'quejas';

interface ItemSupervision {
  id: number;
  tipo: TabActiva;
  referencia: string;
  cliente: string;
  detalle: string;
  monto: number;
  estado: string;
  urgente: boolean;
  fecha: string;
  tiempo_transcurrido: string;
}

const TABS: { key: TabActiva; label: string; icon: typeof Package }[] = [
  { key: 'pedidos', label: 'Pedidos', icon: Package },
  { key: 'pagos', label: 'Pagos', icon: CreditCard },
  { key: 'reembolsos', label: 'Reembolsos', icon: RotateCcw },
  { key: 'quejas', label: 'Quejas', icon: MessageSquareWarning },
];

const ESTADOS_COLORES: Record<string, { label: string; color: string; dot: string }> = {
  pendiente: { label: 'Pendiente', color: 'bg-yellow-50 text-yellow-700', dot: 'bg-yellow-500' },
  en_preparacion: { label: 'En preparación', color: 'bg-blue-50 text-blue-700', dot: 'bg-blue-500' },
  listo: { label: 'Listo', color: 'bg-green-50 text-green-700', dot: 'bg-green-500' },
  completado: { label: 'Completado', color: 'bg-gray-100 text-gray-600', dot: 'bg-gray-400' },
  cancelado: { label: 'Cancelado', color: 'bg-red-50 text-red-600', dot: 'bg-red-500' },
  pagado: { label: 'Pagado', color: 'bg-green-50 text-green-700', dot: 'bg-green-500' },
  fallido: { label: 'Fallido', color: 'bg-red-50 text-red-600', dot: 'bg-red-500' },
  aprobado: { label: 'Aprobado', color: 'bg-green-50 text-green-700', dot: 'bg-green-500' },
  rechazado: { label: 'Rechazado', color: 'bg-red-50 text-red-600', dot: 'bg-red-500' },
  en_revision: { label: 'En revisión', color: 'bg-blue-50 text-blue-700', dot: 'bg-blue-500' },
  en_proceso: { label: 'En proceso', color: 'bg-blue-50 text-blue-700', dot: 'bg-blue-500' },
  resuelto: { label: 'Resuelto', color: 'bg-green-50 text-green-700', dot: 'bg-green-500' },
  procesado: { label: 'Procesado', color: 'bg-purple-50 text-purple-600', dot: 'bg-purple-500' },
};

const calcTiempoTranscurrido = (fecha: string): { texto: string; urgente: boolean } => {
  const diff = Date.now() - new Date(fecha).getTime();
  const horas = Math.floor(diff / 3600000);
  const dias = Math.floor(horas / 24);

  if (dias > 0) return { texto: `${dias} día${dias > 1 ? 's' : ''}`, urgente: dias >= 2 };
  if (horas > 0) return { texto: `${horas}h`, urgente: horas >= 12 };
  const mins = Math.floor(diff / 60000);
  return { texto: `${mins}m`, urgente: false };
};

const SupervisionOperaciones: React.FC = () => {
  const [items, setItems] = useState<ItemSupervision[]>([]);
  const [loading, setLoading] = useState(true);
  const [tabActiva, setTabActiva] = useState<TabActiva>('pedidos');
  const [busqueda, setBusqueda] = useState('');
  const [soloUrgentes, setSoloUrgentes] = useState(false);

  const cargarDatos = useCallback(async (silencioso = false) => {
    try {
      if (!silencioso) setLoading(true);
      const h = getHeaders();
      const [pedidosR, reembolsosR, quejasR] = await Promise.all([
        fetch(`${API_URL}/api/pedidos`, { headers: h }).then(r => r.json()),
        fetch(`${API_URL}/api/reembolsos`, { headers: h }).then(r => r.json()),
        fetch(`${API_URL}/api/quejas`, { headers: h }).then(r => r.json()),
      ]);

      const allItems: ItemSupervision[] = [];

      // Pedidos
      (pedidosR.pedidos || []).forEach((p: { id: number; numero: string; cliente_nombre: string; cliente_apellido: string; total: string; estado: string; created_at: string; estado_pago: string; notas: string | null }) => {
        const t = calcTiempoTranscurrido(p.created_at);
        allItems.push({
          id: p.id, tipo: 'pedidos', referencia: p.numero,
          cliente: `${p.cliente_nombre} ${p.cliente_apellido}`,
          detalle: p.notas || `Pedido por $${parseFloat(p.total).toFixed(0)}`,
          monto: parseFloat(p.total), estado: p.estado,
          urgente: t.urgente && ['pendiente', 'en_preparacion'].includes(p.estado),
          fecha: p.created_at, tiempo_transcurrido: t.texto,
        });

        // Pagos (derived from pedidos)
        if (p.estado_pago) {
          allItems.push({
            id: p.id + 10000, tipo: 'pagos', referencia: p.numero,
            cliente: `${p.cliente_nombre} ${p.cliente_apellido}`,
            detalle: `Pago del pedido ${p.numero}`,
            monto: parseFloat(p.total), estado: p.estado_pago,
            urgente: ['fallido', 'pendiente'].includes(p.estado_pago) && t.urgente,
            fecha: p.created_at, tiempo_transcurrido: t.texto,
          });
        }
      });

      // Reembolsos
      (reembolsosR.reembolsos || []).forEach((r: { id: number; pedido_numero: string; cliente_nombre: string; cliente_apellido: string; monto: string; motivo: string; estado: string; created_at: string }) => {
        const t = calcTiempoTranscurrido(r.created_at);
        allItems.push({
          id: r.id + 20000, tipo: 'reembolsos', referencia: r.pedido_numero,
          cliente: `${r.cliente_nombre} ${r.cliente_apellido}`,
          detalle: r.motivo || 'Solicitud de reembolso',
          monto: parseFloat(r.monto), estado: r.estado,
          urgente: t.urgente && r.estado === 'pendiente',
          fecha: r.created_at, tiempo_transcurrido: t.texto,
        });
      });

      // Quejas
      (quejasR.quejas || []).forEach((q: { id: number; ticket: string; cliente_nombre: string; cliente_apellido: string; asunto: string; estado: string; created_at: string }) => {
        const t = calcTiempoTranscurrido(q.created_at);
        allItems.push({
          id: q.id + 30000, tipo: 'quejas', referencia: q.ticket,
          cliente: `${q.cliente_nombre} ${q.cliente_apellido}`,
          detalle: q.asunto || 'Queja registrada',
          monto: 0, estado: q.estado,
          urgente: t.urgente && q.estado === 'pendiente',
          fecha: q.created_at, tiempo_transcurrido: t.texto,
        });
      });

      setItems(allItems);
    } catch (error) {
      console.error('Error cargando supervisión:', error);
    } finally {
      if (!silencioso) setLoading(false);
    }
  }, []);

  useEffect(() => { cargarDatos(); }, [cargarDatos]);

  // Datos al momento: se refrescan solos sin recargar la página
  useAutoRefresh(() => cargarDatos(true), 20000);

  const itemsFiltrados = useMemo(() => {
    return items.filter(item => {
      if (item.tipo !== tabActiva) return false;
      if (soloUrgentes && !item.urgente) return false;
      if (busqueda) {
        const q = busqueda.toLowerCase();
        return item.referencia.toLowerCase().includes(q) || item.cliente.toLowerCase().includes(q) || item.detalle.toLowerCase().includes(q);
      }
      return true;
    });
  }, [items, tabActiva, busqueda, soloUrgentes]);

  const conteos = useMemo(() => ({
    pedidos: items.filter(i => i.tipo === 'pedidos').length,
    pagos: items.filter(i => i.tipo === 'pagos').length,
    reembolsos: items.filter(i => i.tipo === 'reembolsos').length,
    quejas: items.filter(i => i.tipo === 'quejas').length,
    urgentesTotal: items.filter(i => i.urgente).length,
    urgentesPorTab: {
      pedidos: items.filter(i => i.tipo === 'pedidos' && i.urgente).length,
      pagos: items.filter(i => i.tipo === 'pagos' && i.urgente).length,
      reembolsos: items.filter(i => i.tipo === 'reembolsos' && i.urgente).length,
      quejas: items.filter(i => i.tipo === 'quejas' && i.urgente).length,
    },
  }), [items]);

  const formatFecha = (f: string) => new Date(f).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-16 esqueleto" />
        <div className="h-14 esqueleto" />
        <div className="space-y-2">
          <div className="h-20 esqueleto" /><div className="h-20 esqueleto" /><div className="h-20 esqueleto" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <EncabezadoPagina
        titulo="Supervisión de Operaciones"
        subtitulo={`Monitoreo en tiempo real de todas las áreas · ${conteos.urgentesTotal} alerta${conteos.urgentesTotal !== 1 ? 's' : ''} urgente${conteos.urgentesTotal !== 1 ? 's' : ''}`}
        icono={Eye}
        acento="bg-[#1a2744]/10 text-[#1a2744]"
      />

      {/* Resumen urgente */}
      {conteos.urgentesTotal > 0 && (
        <div className="bg-gradient-to-r from-red-50 to-orange-50 rounded-xl p-4 border border-red-100 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <AlertTriangle size={20} className="text-red-600" />
            <div>
              <p className="text-sm font-bold text-red-800">{conteos.urgentesTotal} elemento{conteos.urgentesTotal > 1 ? 's' : ''} requiere{conteos.urgentesTotal === 1 ? '' : 'n'} atención</p>
              <p className="text-xs text-red-600">
                {[
                  conteos.urgentesPorTab.pedidos > 0 ? `${conteos.urgentesPorTab.pedidos} pedidos` : '',
                  conteos.urgentesPorTab.reembolsos > 0 ? `${conteos.urgentesPorTab.reembolsos} reembolsos` : '',
                  conteos.urgentesPorTab.quejas > 0 ? `${conteos.urgentesPorTab.quejas} quejas` : '',
                  conteos.urgentesPorTab.pagos > 0 ? `${conteos.urgentesPorTab.pagos} pagos` : '',
                ].filter(Boolean).join(', ')}
              </p>
            </div>
          </div>
          <button onClick={() => setSoloUrgentes(!soloUrgentes)}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${soloUrgentes ? 'bg-red-600 text-white' : 'bg-white text-red-600 border border-red-200 hover:bg-red-50'}`}>
            {soloUrgentes ? 'Ver todos' : 'Solo urgentes'}
          </button>
        </div>
      )}

      {/* Tabs */}
      <div className="flex items-center gap-1 bg-white border border-gray-200 rounded-xl p-1 shadow-sm">
        {TABS.map(tab => {
          const Icon = tab.icon;
          const urgentes = conteos.urgentesPorTab[tab.key];
          const count = conteos[tab.key];
          return (
            <button key={tab.key} onClick={() => { setTabActiva(tab.key); setSoloUrgentes(false); }}
              className={`flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all presionable ${
                tabActiva === tab.key ? 'bg-[#1a2744] text-white shadow-sm' : 'text-gray-600 hover:bg-gray-100'
              }`}>
              <Icon size={16} />{tab.label}
              <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${
                tabActiva === tab.key ? 'bg-white/20 text-white' : 'bg-gray-200 text-gray-600'
              }`}>{count}</span>
              {urgentes > 0 && tabActiva !== tab.key && <span className="w-2 h-2 bg-red-500 rounded-full" />}
            </button>
          );
        })}
      </div>

      {/* Búsqueda */}
      <div className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
          <input type="text" placeholder={`Buscar en ${TABS.find(t => t.key === tabActiva)?.label.toLowerCase()}...`}
            value={busqueda} onChange={e => setBusqueda(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500" />
        </div>
      </div>

      {/* Leyenda */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 flex items-center gap-6 flex-wrap">
        <p className="text-xs font-semibold text-gray-700">Indicadores:</p>
        <span className="flex items-center gap-2 bg-red-50 border border-red-200 rounded-lg px-3 py-1.5 text-xs font-medium text-red-700">
          <AlertTriangle size={14} className="text-red-500" /> Requiere atención — excede el tiempo esperado
        </span>
        <span className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-lg px-3 py-1.5 text-xs font-medium text-gray-600">
          <Clock size={14} className="text-gray-400" /> Tiempo transcurrido desde su creación
        </span>
      </div>

      {/* Lista */}
      <div className="space-y-2 lista-escalonada">
        {itemsFiltrados.length === 0 ? (
          <div className="bg-white rounded-xl py-16 text-center border border-gray-100">
            <Eye size={48} className="mx-auto text-gray-300 mb-4" />
            <h3 className="text-lg font-semibold text-gray-500">{soloUrgentes ? 'Sin elementos urgentes' : 'Sin elementos'}</h3>
          </div>
        ) : itemsFiltrados.map(item => {
          const estadoInfo = ESTADOS_COLORES[item.estado] || ESTADOS_COLORES.pendiente;
          return (
            <div key={item.id} className={`bg-white rounded-xl border shadow-sm p-4 ${item.urgente ? 'border-red-200 bg-red-50/30' : 'border-gray-100'}`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  {item.urgente && <span title="Requiere atención urgente" className="flex-shrink-0"><AlertTriangle size={16} className="text-red-500" /></span>}
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <code className="text-xs font-mono text-gray-500">{item.referencia}</code>
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${estadoInfo.color}`}>
                        <span className={`w-1 h-1 rounded-full ${estadoInfo.dot}`} />{estadoInfo.label}
                      </span>
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${item.urgente ? 'bg-red-100 text-red-600' : 'bg-gray-100 text-gray-400'}`}>
                        <Clock size={9} className="inline mr-0.5" />{item.tiempo_transcurrido}
                      </span>
                    </div>
                    <p className="text-sm font-medium text-gray-800 mt-0.5">{item.cliente}</p>
                    <p className="text-xs text-gray-400">{item.detalle}</p>
                  </div>
                </div>
                <div className="text-right flex-shrink-0">
                  {item.monto > 0 && <p className="text-sm font-bold text-gray-800">${item.monto.toLocaleString('es-MX', { maximumFractionDigits: 0 })}</p>}
                  <p className="text-[10px] text-gray-400">{formatFecha(item.fecha)}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <p className="text-xs text-gray-400 text-center">Vista de solo lectura — las acciones se realizan desde el panel del empleado</p>
    </div>
  );
};

export default SupervisionOperaciones;
