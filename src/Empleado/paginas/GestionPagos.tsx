import { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Search, X, CreditCard, Check, AlertTriangle, Clock, DollarSign,
  ArrowDownRight, ChevronDown, ChevronUp, ChevronLeft, ChevronRight,
  ExternalLink, Receipt,Copy, Package
} from 'lucide-react';

// ============================================
// TIPOS
// ============================================
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

interface ProductoPago {
  nombre: string;
  cantidad: number;
  precio_unitario: number;
  subtotal: number;
}

interface Pago {
  id: number;
  pedido_numero: string;
  cliente_nombre: string;
  cliente_email: string;
  stripe_payment_id: string;
  metodo_pago: string;         // "Visa ****4242", "Mastercard ****8831"
  monto_subtotal: number;
  descuento: number;
  monto_total: number;
  estado: 'pagado' | 'pendiente' | 'fallido' | 'reembolsado';
  productos: ProductoPago[] | null;
  codigo_descuento: string | null;
  created_at: string;
  reembolsado_at: string | null;
}

// ============================================
// DATOS MOCK
// ============================================

const ESTADOS_PAGO = [
  { value: 'pagado', label: 'Pagado', color: 'bg-green-50 text-green-700', dot: 'bg-green-500' },
  { value: 'pendiente', label: 'Pendiente', color: 'bg-yellow-50 text-yellow-700', dot: 'bg-yellow-500' },
  { value: 'fallido', label: 'Fallido', color: 'bg-red-50 text-red-600', dot: 'bg-red-500' },
  { value: 'reembolsado', label: 'Reembolsado', color: 'bg-purple-50 text-purple-600', dot: 'bg-purple-500' },
];

const PAGOS_POR_PAGINA = 8;

// ============================================
// COMPONENTE
// ============================================
const GestionPagos = () => {
  const [pagos, setPagos] = useState<Pago[]>([]);
  const [cargando, setCargando] = useState(true);

  const getToken = () => localStorage.getItem('pierreposteria_token');
  const authHeaders = () => ({ 'Authorization': `Bearer ${getToken()}`, 'Content-Type': 'application/json' });

  useEffect(() => {
    const cargar = async () => {
      try {
        const res = await fetch(`${API_URL}/api/pedidos`, { headers: authHeaders() });
        const data = await res.json();
        if (data.success) {
          // Map pedidos to pagos format
          setPagos(data.pedidos.map((p: Record<string, string | number | null>) => ({
            id: p.id, pedido_numero: p.numero || '', cliente_nombre: `${p.cliente_nombre || ''} ${p.cliente_apellido || ''}`.trim(),
            cliente_email: p.cliente_email || '', monto_subtotal: parseFloat(String(p.total || 0)),
            monto_total: Number(p.monto_pago || p.total) || 0, estado: p.estado_pago || 'pendiente',
            metodo_pago: String(p.metodo_pago || 'tarjeta'), stripe_payment_id: p.stripe_payment_id || null,
            created_at: String(p.created_at || ''), updated_at: String(p.updated_at || ''), productos: null,
          })));
        }
      } catch { console.error('Error cargando pagos'); }
      finally { setCargando(false); }
    };
    cargar();
  }, []);

  const cargarProductosPago = async (pedidoId: number) => {
    try {
      const res = await fetch(`${API_URL}/api/pedidos/${pedidoId}`, { headers: authHeaders() });
      const data = await res.json();
      if (data.success && data.items) {
        setPagos(prev => prev.map(p => p.id === pedidoId ? { ...p, productos: data.items.map((item: Record<string, string | number>) => ({
          nombre: item.nombre_producto || '', cantidad: Number(item.cantidad) || 1, subtotal: Number(item.subtotal) || 0,
        })) } : p));
      }
    } catch { /* silenciar */ }
  };

  const [busqueda, setBusqueda] = useState('');
  const [filtroEstado, setFiltroEstado] = useState('todos');
  const [expandido, setExpandido] = useState<number | null>(null);
  const [paginaActual, setPaginaActual] = useState(1);
  const [toast, setToast] = useState<{ mensaje: string; tipo: 'exito' | 'error' } | null>(null);

  const mostrarToast = useCallback((mensaje: string, tipo: 'exito' | 'error') => {
    setToast({ mensaje, tipo }); setTimeout(() => setToast(null), 2500);
  }, []);

  const copiarStripe = (id: string) => {
    navigator.clipboard.writeText(id).catch(() => {});
    mostrarToast('Referencia Stripe copiada', 'exito');
  };

  const pagosFiltrados = useMemo(() => {
    return pagos.filter(p => {
      const q = busqueda.toLowerCase();
      const matchBusqueda = !q || (p.pedido_numero || '').toLowerCase().includes(q) ||
                            (p.cliente_nombre || '').toLowerCase().includes(q) ||
                            (p.stripe_payment_id || '').toLowerCase().includes(q) ||
                            (p.metodo_pago || '').toLowerCase().includes(q);
      const matchEstado = filtroEstado === 'todos' || p.estado === filtroEstado;
      return matchBusqueda && matchEstado;
    }).sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }, [pagos, busqueda, filtroEstado]);

  const totalPaginas = Math.ceil(pagosFiltrados.length / PAGOS_POR_PAGINA);
  const pagosPaginados = useMemo(() => {
    const inicio = (paginaActual - 1) * PAGOS_POR_PAGINA;
    return pagosFiltrados.slice(inicio, inicio + PAGOS_POR_PAGINA);
  }, [pagosFiltrados, paginaActual]);

  const stats = useMemo(() => ({
    totalIngresos: pagos.filter(p => p.estado === 'pagado').reduce((s, p) => s + Number(p.monto_total), 0),
    pagados: pagos.filter(p => p.estado === 'pagado').length,
    pendientes: pagos.filter(p => p.estado === 'pendiente').length,
    reembolsados: pagos.filter(p => p.estado === 'reembolsado').length,
    fallidos: pagos.filter(p => p.estado === 'fallido').length,
    totalDescuentos: pagos.reduce((s, p) => s + (p.descuento || 0), 0),
  }), [pagos]);

  const formatFecha = (f: string) => new Date(f).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' });
  const formatFechaHora = (f: string) => new Date(f).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-800">Gestión de Pagos</h2>
        <p className="text-sm text-gray-500 mt-1">Historial de transacciones y pagos de Stripe</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        {[
          { icon: DollarSign, bg: 'bg-pier-verde/10', color: 'text-pier-verde', val: `$${stats.totalIngresos.toLocaleString('es-MX')}`, label: 'Ingresos' },
          { icon: Check, bg: 'bg-green-50', color: 'text-green-600', val: stats.pagados, label: 'Pagados' },
          { icon: Clock, bg: 'bg-yellow-50', color: 'text-yellow-600', val: stats.pendientes, label: 'Pendientes' },
          { icon: ArrowDownRight, bg: 'bg-purple-50', color: 'text-purple-600', val: stats.reembolsados, label: 'Reembolsados' },
          { icon: AlertTriangle, bg: 'bg-red-50', color: 'text-red-500', val: stats.fallidos, label: 'Fallidos' },
        ].map((s, i) => (
          <div key={i} className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm">
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 ${s.bg} rounded-lg flex items-center justify-center`}><s.icon size={20} className={s.color} /></div>
              <div><p className="text-xl font-bold text-gray-800">{s.val}</p><p className="text-[10px] text-gray-500">{s.label}</p></div>
            </div>
          </div>
        ))}
      </div>

      {/* Filtros */}
      <div className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
          <input type="text" placeholder="Buscar por pedido, cliente, Stripe o tarjeta..." value={busqueda}
            onChange={(e) => { setBusqueda(e.target.value); setPaginaActual(1); }}
            className="w-full pl-9 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-pier-verde focus:ring-1 focus:ring-pier-verde" />
          {busqueda && <button onClick={() => { setBusqueda(''); setPaginaActual(1); }} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"><X size={14} /></button>}
        </div>
        <select value={filtroEstado} onChange={(e) => { setFiltroEstado(e.target.value); setPaginaActual(1); }}
          className="px-4 py-2.5 border border-gray-200 rounded-xl text-sm bg-white focus:outline-none focus:border-pier-verde cursor-pointer">
          <option value="todos">Todos los estados</option>
          {ESTADOS_PAGO.map(e => <option key={e.value} value={e.value}>{e.label}</option>)}
        </select>
      </div>

      {/* Lista */}
      <div className="space-y-2">
        {pagosFiltrados.length === 0 ? (
          <div className="bg-white rounded-xl py-16 text-center border border-gray-100">
            <Receipt size={48} className="mx-auto text-gray-300 mb-4" />
            <h3 className="text-lg font-semibold text-gray-500">No se encontraron pagos</h3>
          </div>
        ) : pagosPaginados.map(pago => {
          const estadoInfo = ESTADOS_PAGO.find(e => e.value === pago.estado)!;
          const isExp = expandido === pago.id;
          return (
            <div key={pago.id} className={`bg-white rounded-xl border shadow-sm overflow-hidden ${
              pago.estado === 'fallido' ? 'border-red-100' : pago.estado === 'reembolsado' ? 'border-purple-100' : 'border-gray-100'
            }`}>
              <div className="flex items-center justify-between p-4 cursor-pointer hover:bg-gray-50" onClick={() => { setExpandido(isExp ? null : pago.id); if (!isExp && !pago.productos) cargarProductosPago(pago.id); }}>
                <div className="flex items-center gap-4">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                    pago.estado === 'pagado' ? 'bg-green-50' : pago.estado === 'pendiente' ? 'bg-yellow-50' : pago.estado === 'reembolsado' ? 'bg-purple-50' : 'bg-red-50'
                  }`}>
                    <CreditCard size={18} className={
                      pago.estado === 'pagado' ? 'text-green-600' : pago.estado === 'pendiente' ? 'text-yellow-600' : pago.estado === 'reembolsado' ? 'text-purple-600' : 'text-red-500'
                    } />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="font-semibold text-gray-800">{pago.pedido_numero}</p>
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${estadoInfo.color}`}>
                        <span className={`w-1 h-1 rounded-full ${estadoInfo.dot}`} />{estadoInfo.label}
                      </span>
                      {pago.codigo_descuento && (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-pier-dorado/10 text-pier-dorado font-semibold">{pago.codigo_descuento}</span>
                      )}
                    </div>
                    <p className="text-xs text-gray-400">{pago.cliente_nombre} · {pago.metodo_pago} · {formatFechaHora(pago.created_at)}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <p className={`font-bold ${pago.estado === 'reembolsado' ? 'text-purple-600 line-through' : 'text-gray-800'}`}>
                      ${pago.monto_total.toLocaleString('es-MX')}
                    </p>
                    {pago.descuento > 0 && <p className="text-[10px] text-green-600">-${pago.descuento} desc.</p>}
                  </div>
                  {isExp ? <ChevronUp size={16} className="text-gray-400" /> : <ChevronDown size={16} className="text-gray-400" />}
                </div>
              </div>

              {isExp && (
                <div className="border-t border-gray-100 p-4 bg-gray-50/50 space-y-4">
                  {/* Info del pago */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    <div><p className="text-xs text-gray-500">Cliente</p><p className="text-sm font-medium">{pago.cliente_nombre}</p><p className="text-xs text-gray-400">{pago.cliente_email}</p></div>
                    <div><p className="text-xs text-gray-500">Método de pago</p><p className="text-sm font-medium flex items-center gap-1.5"><CreditCard size={13} className="text-gray-400" />{pago.metodo_pago}</p></div>
                    <div><p className="text-xs text-gray-500">Fecha</p><p className="text-sm font-medium">{formatFechaHora(pago.created_at)}</p></div>
                    <div>
                      <p className="text-xs text-gray-500">Ref. Stripe</p>
                      <button onClick={(e) => { e.stopPropagation(); copiarStripe(pago.stripe_payment_id); }}
                        className="flex items-center gap-1.5 text-sm font-mono text-gray-600 hover:text-pier-verde transition-colors" title="Copiar referencia">
                        {(pago.stripe_payment_id || '').slice(0, 16)}... <Copy size={12} />
                      </button>
                    </div>
                  </div>

                  {/* Productos del pedido */}
                  <div>
                    <p className="text-xs font-semibold text-gray-500 mb-2 flex items-center gap-1.5"><Package size={13} /> Productos del pedido</p>
                    <div className="bg-white rounded-lg border border-gray-100 overflow-hidden">
                      {!pago.productos ? (
                        <div className="px-4 py-3 text-sm text-gray-400">Cargando productos...</div>
                      ) : pago.productos.length === 0 ? (
                        <div className="px-4 py-3 text-sm text-gray-400">Sin productos registrados</div>
                      ) : pago.productos.map((prod, i) => (
                        <div key={i} className={`flex items-center justify-between px-4 py-2.5 ${i > 0 ? 'border-t border-gray-50' : ''}`}>
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-gray-400">{prod.cantidad}x</span>
                            <p className="text-sm text-gray-700">{prod.nombre}</p>
                          </div>
                          <p className="text-sm font-medium text-gray-800">${prod.subtotal.toLocaleString('es-MX')}</p>
                        </div>
                      ))}
                      <div className="border-t border-gray-100 px-4 py-2.5 bg-gray-50/50">
                        {pago.descuento > 0 && (
                          <div className="flex items-center justify-between mb-1">
                            <p className="text-xs text-gray-500">Subtotal</p>
                            <p className="text-sm text-gray-500">${pago.monto_subtotal.toLocaleString('es-MX')}</p>
                          </div>
                        )}
                        {pago.descuento > 0 && (
                          <div className="flex items-center justify-between mb-1">
                            <p className="text-xs text-green-600">Descuento ({pago.codigo_descuento})</p>
                            <p className="text-sm text-green-600 font-medium">-${pago.descuento.toLocaleString('es-MX')}</p>
                          </div>
                        )}
                        <div className="flex items-center justify-between">
                          <p className="text-sm font-semibold text-gray-800">Total</p>
                          <p className="text-sm font-bold text-gray-800">${pago.monto_total.toLocaleString('es-MX')}</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Reembolso info */}
                  {pago.estado === 'reembolsado' && pago.reembolsado_at && (
                    <div className="p-3 bg-purple-50 rounded-xl border border-purple-100">
                      <p className="text-xs text-purple-700">Reembolsado el {formatFechaHora(pago.reembolsado_at)} al método de pago original ({pago.metodo_pago})</p>
                    </div>
                  )}

                  {pago.estado === 'fallido' && (
                    <div className="p-3 bg-red-50 rounded-xl border border-red-100">
                      <p className="text-xs text-red-700">El pago fue rechazado por el banco emisor. El cliente puede intentar nuevamente con otro método de pago.</p>
                    </div>
                  )}

                  {/* Acciones */}
                  <div className="flex items-center justify-between pt-2 border-t border-gray-100">
                    <p className="text-xs text-gray-400">ID: {pago.stripe_payment_id}</p>
                    <a href={`/empleado/pedidos`} target="_blank" rel="noopener noreferrer"
                      className="flex items-center gap-1.5 text-xs font-medium text-pier-verde hover:text-pier-verde-oscuro transition-colors">
                      <ExternalLink size={13} /> Ver pedido {pago.pedido_numero}
                    </a>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Paginación */}
      {totalPaginas > 1 && (
        <div className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm flex items-center justify-between">
          <p className="text-xs text-gray-500">Página {paginaActual} de {totalPaginas} · {pagosFiltrados.length} pagos</p>
          <div className="flex items-center gap-1">
            <button onClick={() => setPaginaActual(p => Math.max(1, p - 1))} disabled={paginaActual === 1}
              className="p-2 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed"><ChevronLeft size={16} /></button>
            {Array.from({ length: totalPaginas }, (_, i) => i + 1).map(p => (
              <button key={p} onClick={() => setPaginaActual(p)}
                className={`w-8 h-8 rounded-lg text-xs font-medium ${p === paginaActual ? 'bg-pier-verde text-white' : 'text-gray-600 hover:bg-gray-100'}`}>{p}</button>
            ))}
            <button onClick={() => setPaginaActual(p => Math.min(totalPaginas, p + 1))} disabled={paginaActual === totalPaginas}
              className="p-2 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed"><ChevronRight size={16} /></button>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50">
          <div className={`flex items-center gap-3 px-5 py-3 rounded-xl shadow-lg border ${
            toast.tipo === 'exito' ? 'bg-green-50 border-green-200 text-green-800' : 'bg-red-50 border-red-200 text-red-800'
          }`}>
            {toast.tipo === 'exito' ? <Check size={18} className="text-green-600" /> : <AlertTriangle size={18} className="text-red-600" />}
            <p className="text-sm font-medium">{toast.mensaje}</p>
            <button onClick={() => setToast(null)} className="ml-2 text-gray-400 hover:text-gray-600"><X size={14} /></button>
          </div>
        </div>
      )}
    </div>
  );
};

export default GestionPagos;