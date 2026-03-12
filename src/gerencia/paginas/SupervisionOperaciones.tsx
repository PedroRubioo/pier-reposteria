import React, { useState, useMemo } from 'react';
import {
  Eye, Search, Clock, Package, CreditCard, RotateCcw, MessageSquareWarning,
  AlertTriangle
} from 'lucide-react';

type TabActiva = 'pedidos' | 'pagos' | 'reembolsos' | 'quejas';

interface ItemSupervision {
  id: number; tipo: TabActiva; referencia: string; cliente: string;
  detalle: string; monto: number; estado: string; urgente: boolean;
  fecha: string; tiempo_transcurrido: string;
}

const itemsMock: ItemSupervision[] = [
  // Pedidos
  { id: 1, tipo: 'pedidos', referencia: 'PIER-0058', cliente: 'María García', detalle: 'Tres Leches Durazno + 2 Americanos', monto: 460, estado: 'pendiente', urgente: false, fecha: '2026-02-28T14:30:00', tiempo_transcurrido: '2h' },
  { id: 2, tipo: 'pedidos', referencia: 'PIER-0057', cliente: 'Carlos Hernández', detalle: 'Cheesecake Oreo', monto: 430, estado: 'en_preparacion', urgente: false, fecha: '2026-02-28T12:00:00', tiempo_transcurrido: '4.5h' },
  { id: 3, tipo: 'pedidos', referencia: 'PIER-0056', cliente: 'Ana Martínez', detalle: 'Chocoflan + Capuccino', monto: 430, estado: 'listo', urgente: true, fecha: '2026-02-28T09:00:00', tiempo_transcurrido: '7.5h' },
  { id: 4, tipo: 'pedidos', referencia: 'PIER-0053', cliente: 'Sofía Méndez', detalle: 'Cheesecake Ferrero + Frappe Moka', monto: 560, estado: 'en_preparacion', urgente: true, fecha: '2026-02-28T07:00:00', tiempo_transcurrido: '9.5h' },
  { id: 5, tipo: 'pedidos', referencia: 'PIER-0052', cliente: 'Jorge Ramírez', detalle: 'Pastel Alemán + Zanahoria + 2 Frappes', monto: 795, estado: 'pendiente', urgente: true, fecha: '2026-02-27T20:00:00', tiempo_transcurrido: '20h' },
  // Pagos
  { id: 6, tipo: 'pagos', referencia: 'pi_3Pxyz123abc', cliente: 'María García', detalle: 'Visa ****4242 - PIER-0058', monto: 460, estado: 'pagado', urgente: false, fecha: '2026-02-28T14:32:00', tiempo_transcurrido: '2h' },
  { id: 7, tipo: 'pagos', referencia: 'pi_3Pxyz456def', cliente: 'Carlos Hernández', detalle: 'Mastercard ****8831 - PIER-0057', monto: 430, estado: 'pagado', urgente: false, fecha: '2026-02-28T12:05:00', tiempo_transcurrido: '4.5h' },
  { id: 8, tipo: 'pagos', referencia: 'pi_3Pxyz678pqr', cliente: 'Pedro Rubio', detalle: 'Visa ****9012 - PIER-0053', monto: 235, estado: 'fallido', urgente: true, fecha: '2026-02-26T15:00:00', tiempo_transcurrido: '2 días' },
  { id: 9, tipo: 'pagos', referencia: 'pi_3Pxyz456hij', cliente: 'Ricardo Vega', detalle: 'Visa ****6655 - PIER-0047', monto: 155, estado: 'pendiente', urgente: true, fecha: '2026-02-20T17:30:00', tiempo_transcurrido: '8 días' },
  // Reembolsos
  { id: 10, tipo: 'reembolsos', referencia: 'PIER-0051', cliente: 'Laura Pérez', detalle: 'Producto dañado - Tres Leches + Flan', monto: 400, estado: 'pendiente', urgente: true, fecha: '2026-02-27T16:45:00', tiempo_transcurrido: '1 día' },
  { id: 11, tipo: 'reembolsos', referencia: 'PIER-0048', cliente: 'Jorge Ramírez', detalle: 'Pedido incorrecto - Tres Leches fresa en vez de durazno', monto: 235, estado: 'pendiente', urgente: true, fecha: '2026-02-26T10:00:00', tiempo_transcurrido: '2 días' },
  { id: 12, tipo: 'reembolsos', referencia: 'PIER-0042', cliente: 'Miguel Cruz', detalle: 'Producto dañado - Pastel derretido', monto: 245, estado: 'aprobado', urgente: false, fecha: '2026-02-22T14:00:00', tiempo_transcurrido: '6 días' },
  // Quejas
  { id: 13, tipo: 'quejas', referencia: 'TK-001', cliente: 'María García', detalle: 'Pastel no tenía el sabor esperado', monto: 0, estado: 'pendiente', urgente: false, fecha: '2026-02-28T10:00:00', tiempo_transcurrido: '6h' },
  { id: 14, tipo: 'quejas', referencia: 'TK-005', cliente: 'Sofía Méndez', detalle: 'Decoración diferente a la solicitada', monto: 0, estado: 'pendiente', urgente: true, fecha: '2026-02-25T08:00:00', tiempo_transcurrido: '5 días' },
  { id: 15, tipo: 'quejas', referencia: 'TK-003', cliente: 'Ana Martínez', detalle: 'Tardanza en preparación del pedido', monto: 0, estado: 'en_proceso', urgente: false, fecha: '2026-02-26T18:00:00', tiempo_transcurrido: '2 días' },
];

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
  pagado: { label: 'Pagado', color: 'bg-green-50 text-green-700', dot: 'bg-green-500' },
  fallido: { label: 'Fallido', color: 'bg-red-50 text-red-600', dot: 'bg-red-500' },
  aprobado: { label: 'Aprobado', color: 'bg-green-50 text-green-700', dot: 'bg-green-500' },
  rechazado: { label: 'Rechazado', color: 'bg-red-50 text-red-600', dot: 'bg-red-500' },
  en_proceso: { label: 'En proceso', color: 'bg-blue-50 text-blue-700', dot: 'bg-blue-500' },
  resuelto: { label: 'Resuelto', color: 'bg-green-50 text-green-700', dot: 'bg-green-500' },
  reembolsado: { label: 'Reembolsado', color: 'bg-purple-50 text-purple-600', dot: 'bg-purple-500' },
};

const SupervisionOperaciones: React.FC = () => {
  const [tabActiva, setTabActiva] = useState<TabActiva>('pedidos');
  const [busqueda, setBusqueda] = useState('');
  const [soloUrgentes, setSoloUrgentes] = useState(false);

  const itemsFiltrados = useMemo(() => {
    return itemsMock.filter(item => {
      if (item.tipo !== tabActiva) return false;
      if (soloUrgentes && !item.urgente) return false;
      if (busqueda) {
        const q = busqueda.toLowerCase();
        return item.referencia.toLowerCase().includes(q) || item.cliente.toLowerCase().includes(q) || item.detalle.toLowerCase().includes(q);
      }
      return true;
    });
  }, [tabActiva, busqueda, soloUrgentes]);

  const conteos = useMemo(() => ({
    pedidos: itemsMock.filter(i => i.tipo === 'pedidos').length,
    pagos: itemsMock.filter(i => i.tipo === 'pagos').length,
    reembolsos: itemsMock.filter(i => i.tipo === 'reembolsos').length,
    quejas: itemsMock.filter(i => i.tipo === 'quejas').length,
    urgentesTotal: itemsMock.filter(i => i.urgente).length,
    urgentesPorTab: {
      pedidos: itemsMock.filter(i => i.tipo === 'pedidos' && i.urgente).length,
      pagos: itemsMock.filter(i => i.tipo === 'pagos' && i.urgente).length,
      reembolsos: itemsMock.filter(i => i.tipo === 'reembolsos' && i.urgente).length,
      quejas: itemsMock.filter(i => i.tipo === 'quejas' && i.urgente).length,
    },
  }), []);

  const formatFecha = (f: string) => new Date(f).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-800">Supervisión de Operaciones</h2>
        <p className="text-sm text-gray-500 mt-1">Monitoreo en tiempo real de todas las áreas · {conteos.urgentesTotal} alertas urgentes</p>
      </div>

      {/* Resumen urgente */}
      {conteos.urgentesTotal > 0 && (
        <div className="bg-gradient-to-r from-red-50 to-orange-50 rounded-xl p-4 border border-red-100 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <AlertTriangle size={20} className="text-red-600" />
            <div>
              <p className="text-sm font-bold text-red-800">{conteos.urgentesTotal} elementos requieren atención</p>
              <p className="text-xs text-red-600">{conteos.urgentesPorTab.pedidos > 0 ? `${conteos.urgentesPorTab.pedidos} pedidos, ` : ''}{conteos.urgentesPorTab.reembolsos > 0 ? `${conteos.urgentesPorTab.reembolsos} reembolsos, ` : ''}{conteos.urgentesPorTab.quejas > 0 ? `${conteos.urgentesPorTab.quejas} quejas, ` : ''}{conteos.urgentesPorTab.pagos > 0 ? `${conteos.urgentesPorTab.pagos} pagos` : ''}</p>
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
          return (
            <button key={tab.key} onClick={() => { setTabActiva(tab.key); setSoloUrgentes(false); }}
              className={`flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all ${
                tabActiva === tab.key ? 'bg-[#1a2744] text-white shadow-sm' : 'text-gray-600 hover:bg-gray-100'
              }`}>
              <Icon size={16} />{tab.label}
              <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${
                tabActiva === tab.key ? 'bg-white/20 text-white' : 'bg-gray-200 text-gray-600'
              }`}>{(conteos as any)[tab.key]}</span>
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
            value={busqueda} onChange={(e) => setBusqueda(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500" />
        </div>
      </div>

      {/* Leyenda */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 flex items-center gap-6">
        <p className="text-xs font-semibold text-gray-700">Indicadores:</p>
        <span className="flex items-center gap-2 bg-red-50 border border-red-200 rounded-lg px-3 py-1.5 text-xs font-medium text-red-700">
          <AlertTriangle size={14} className="text-red-500" /> Requiere atención — excede el tiempo esperado
        </span>
        <span className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-lg px-3 py-1.5 text-xs font-medium text-gray-600">
          <Clock size={14} className="text-gray-400" /> Tiempo transcurrido desde su creación
        </span>
      </div>

      {/* Lista */}
      <div className="space-y-2">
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
                  {item.urgente && <AlertTriangle size={16} className="text-red-500 flex-shrink-0" title="Requiere atención urgente" />}
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <code className="text-xs font-mono text-gray-500">{item.referencia}</code>
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${estadoInfo.color}`}>
                        <span className={`w-1 h-1 rounded-full ${estadoInfo.dot}`} />{estadoInfo.label}
                      </span>
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${item.urgente ? 'bg-red-100 text-red-600' : 'bg-gray-100 text-gray-400'}`}
                        title={item.urgente ? 'Este elemento excede el tiempo esperado de resolución' : 'Tiempo transcurrido desde la creación'}>
                        <Clock size={9} className="inline mr-0.5" />{item.tiempo_transcurrido}
                      </span>
                    </div>
                    <p className="text-sm font-medium text-gray-800 mt-0.5">{item.cliente}</p>
                    <p className="text-xs text-gray-400">{item.detalle}</p>
                  </div>
                </div>
                <div className="text-right flex-shrink-0">
                  {item.monto > 0 && <p className="text-sm font-bold text-gray-800">${item.monto.toLocaleString('es-MX')}</p>}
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