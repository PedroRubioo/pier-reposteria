import { AlertCircle, Bike, Calendar, Check, ChefHat, Clock, Eye, MapPin, Package, RefreshCw, RotateCcw, ShoppingBag, XCircle } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAutoRefresh } from '../../hooks/useAutoRefresh';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const getToken = () => localStorage.getItem('pierreposteria_token');
const authHeaders = () => ({ 'Authorization': `Bearer ${getToken()}`, 'Content-Type': 'application/json' });

type EstadoPedido = 'pendiente' | 'en_preparacion' | 'listo' | 'completado' | 'cancelado' | 'asignado' | 'en_camino' | 'entregado' | 'entrega_fallida';

interface PedidoItem {
  nombre: string;
  cantidad: number;
  tamano: string | null;
  precio_unitario: string;
  subtotal: string;
}

interface DireccionEntrega {
  calle_numero: string;
  colonia: string;
}

interface Pedido {
  id: number;
  numero: string;
  total: string;
  estado: EstadoPedido;
  por_confirmar: boolean;
  notas: string | null;
  horario_recogida: string | null;
  tipo_entrega: 'pickup' | 'domicilio';
  horario_entrega: string | null;
  direccion_entrega: DireccionEntrega | null;
  created_at: string;
  items: PedidoItem[] | null;
  estado_pago: string | null;
}

const MisPedidos = () => {
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [cargando, setCargando] = useState(true);
  const [filtroEstado, setFiltroEstado] = useState<string>('todos');
  const [pedidoExpandido, setPedidoExpandido] = useState<number | null>(null);
  const [visibleSections, setVisibleSections] = useState<Set<string>>(new Set(['pedidos']));
  const [modalCancelar, setModalCancelar] = useState<Pedido | null>(null);
  const [cancelando, setCancelando] = useState(false);
  const [toast, setToast] = useState<{ msg: string; tipo: 'exito' | 'error' } | null>(null);

  const mostrarToast = (msg: string, tipo: 'exito' | 'error') => {
    setToast({ msg, tipo });
    setTimeout(() => setToast(null), 3500);
  };

  const cargar = useCallback(async () => {
    try {
      const res = await fetch(`${API_URL}/api/pedidos/mis-pedidos`, { headers: authHeaders() });
      const data = await res.json();
      if (data.success) setPedidos(data.pedidos);
    } catch (error) { console.error('Error cargando pedidos:', error); }
    finally { setCargando(false); }
  }, []);

  useEffect(() => { cargar(); }, [cargar]);

  // Datos al momento: el estado del pedido avanza solo (en camino, entregado...)
  useAutoRefresh(cargar, 15000);

  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => { if (entry.isIntersecting) { const s = entry.target.getAttribute('data-section'); if (s) setVisibleSections(prev => new Set([...prev, s])); } });
    }, { threshold: 0.1 });
    document.querySelectorAll('[data-section]').forEach(s => observer.observe(s));
    return () => observer.disconnect();
  }, [pedidos]);

  // Cancelable mientras ningún repartidor lo haya aceptado (al aceptar
  // pasa a 'asignado'); el backend valida lo mismo contra la BD
  const puedeCancelar = (pedido: Pedido) => ['pendiente', 'listo'].includes(pedido.estado);

  const cancelarPedido = async () => {
    if (!modalCancelar) return;
    setCancelando(true);
    try {
      const res = await fetch(`${API_URL}/api/pedidos/${modalCancelar.id}/cancelar`, { method: 'PUT', headers: authHeaders() });
      const data = await res.json();
      mostrarToast(data.message || (data.success ? 'Pedido cancelado' : 'No se pudo cancelar'), data.success ? 'exito' : 'error');
      setModalCancelar(null);
      await cargar(); // refresca también si un repartidor lo tomó justo antes
    } catch { mostrarToast('Error de conexión', 'error'); }
    finally { setCancelando(false); }
  };

  const getEstadoConfig = (estado: EstadoPedido, tipoEntrega?: 'pickup' | 'domicilio') => {
    switch (estado) {
      case 'pendiente': return { icon: <Clock size={18} />, label: 'Pendiente', color: 'bg-yellow-100 text-yellow-700 border-yellow-300', iconBg: 'bg-yellow-500' };
      case 'en_preparacion': return { icon: <ChefHat size={18} />, label: 'En preparación', color: 'bg-blue-100 text-blue-700 border-blue-300', iconBg: 'bg-blue-500' };
      case 'listo': return { icon: <Package size={18} />, label: tipoEntrega === 'domicilio' ? 'Listo · buscando repartidor' : 'Listo para recoger', color: 'bg-green-100 text-green-700 border-green-300', iconBg: 'bg-green-500' };
      case 'asignado': return { icon: <Bike size={18} />, label: 'Repartidor asignado', color: 'bg-indigo-100 text-indigo-700 border-indigo-300', iconBg: 'bg-indigo-500' };
      case 'en_camino': return { icon: <Bike size={18} />, label: 'En camino', color: 'bg-amber-100 text-amber-700 border-amber-300', iconBg: 'bg-amber-500' };
      case 'entregado': return { icon: <Check size={18} />, label: 'Entregado', color: 'bg-emerald-100 text-emerald-700 border-emerald-300', iconBg: 'bg-emerald-500' };
      case 'entrega_fallida': return { icon: <AlertCircle size={18} />, label: 'Entrega fallida', color: 'bg-orange-100 text-orange-700 border-orange-300', iconBg: 'bg-orange-500' };
      case 'completado': return { icon: <Check size={18} />, label: 'Completado', color: 'bg-gray-100 text-gray-600 border-gray-300', iconBg: 'bg-gray-500' };
      case 'cancelado': return { icon: <Clock size={18} />, label: 'Cancelado', color: 'bg-red-100 text-red-600 border-red-300', iconBg: 'bg-red-500' };
      // Fallback: cualquier estado futuro se muestra sin romper la página
      default: return { icon: <Package size={18} />, label: estado, color: 'bg-gray-100 text-gray-600 border-gray-300', iconBg: 'bg-gray-500' };
    }
  };

  const formatearFecha = (fechaStr: string) => {
    return new Date(fechaStr).toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' });
  };

  const pedidosFiltrados = filtroEstado === 'todos' ? pedidos : pedidos.filter(p => p.estado === filtroEstado);
  const estadosUnicos = ['todos', 'pendiente', 'listo', 'asignado', 'en_camino', 'entregado', 'entrega_fallida', 'completado', 'cancelado'];

  if (cargando) {
    return (<div className="min-h-screen bg-gradient-to-b from-pier-arena/30 to-white pt-32 flex items-center justify-center"><RefreshCw size={32} className="animate-spin text-pier-verde" /></div>);
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-pier-arena/30 to-white pt-24">
      <section className="bg-gradient-to-br from-pier-verde-oscuro via-pier-verde to-pier-verde-oscuro text-white pt-12 pb-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-sm"><Package size={32} className="text-white" /></div>
            <div><h1 className="text-4xl font-heading font-bold">Mis Pedidos</h1><p className="text-pier-arena">Revisa el estado de tus pedidos</p></div>
          </div>
        </div>
      </section>

      <section className="py-6 -mt-6 relative z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-white rounded-2xl shadow-xl p-4">
            <div className="flex flex-wrap gap-2 justify-center">
              {estadosUnicos.map(estado => (
                <button key={estado} onClick={() => setFiltroEstado(estado)}
                  className={`px-5 py-2 rounded-full font-semibold capitalize transition-all ${filtroEstado === estado ? 'bg-pier-verde text-white shadow-lg' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
                  {estado === 'todos' ? 'Todos' : getEstadoConfig(estado as EstadoPedido).label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="py-8 pb-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          {pedidosFiltrados.length === 0 ? (
            <div className="text-center py-20 bg-white rounded-3xl shadow-xl">
              <div className="w-24 h-24 bg-pier-verde/10 rounded-full flex items-center justify-center mx-auto mb-6"><ShoppingBag size={48} className="text-pier-verde" /></div>
              <h2 className="text-2xl font-bold text-pier-verde-oscuro mb-4">No tienes pedidos {filtroEstado !== 'todos' && `con estado "${filtroEstado}"`}</h2>
              <p className="text-gray-600 mb-8">¡Explora nuestros productos y haz tu primer pedido!</p>
              <Link to="/cliente/productos" className="inline-flex items-center gap-2 bg-gradient-to-r from-pier-verde to-pier-verde-oscuro text-white px-8 py-4 rounded-full font-bold hover:shadow-xl transition-all">Ver Productos</Link>
            </div>
          ) : (
            <div data-section="pedidos" className="space-y-4 lista-escalonada">
              {pedidosFiltrados.map((pedido, index) => {
                // Pedido programado en revisión: etiqueta especial mientras
                // el personal confirma que podrá prepararse para la fecha
                const estadoConfig = pedido.por_confirmar && pedido.estado === 'pendiente'
                  ? { icon: <Clock size={18} />, label: 'Por confirmar disponibilidad', color: 'bg-purple-100 text-purple-700 border-purple-300', iconBg: 'bg-purple-500' }
                  : getEstadoConfig(pedido.estado, pedido.tipo_entrega);
                const expandido = pedidoExpandido === pedido.id;
                const items = pedido.items || [];
                const totalNum = parseFloat(pedido.total);

                return (
                  <div key={pedido.id}
                    className={`bg-white rounded-2xl shadow-lg overflow-hidden transition-all duration-500 hover:shadow-xl ${visibleSections.has('pedidos') ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}
                    style={{ transitionDelay: `${index * 100}ms` }}>
                    <div className="p-6 cursor-pointer hover:bg-gray-50 transition-colors" onClick={() => setPedidoExpandido(expandido ? null : pedido.id)}>
                      <div className="flex flex-wrap items-center justify-between gap-4">
                        <div className="flex items-center gap-4">
                          <div className={`w-12 h-12 ${estadoConfig.iconBg} rounded-xl flex items-center justify-center text-white`}>{estadoConfig.icon}</div>
                          <div>
                            <p className="font-bold text-pier-verde-oscuro text-lg">Pedido #{pedido.numero}</p>
                            <p className="text-gray-500 text-sm flex items-center gap-2"><Calendar size={14} /> {formatearFecha(pedido.created_at)}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-4">
                          <span className={`px-4 py-2 rounded-full text-sm font-semibold border ${estadoConfig.color}`}>{estadoConfig.label}</span>
                          <p className="font-bold text-xl text-pier-verde">${totalNum.toLocaleString('es-MX')}</p>
                          <Eye size={20} className={`text-gray-400 transition-transform ${expandido ? 'rotate-180' : ''}`} />
                        </div>
                      </div>
                    </div>

                    <div className={`overflow-hidden transition-all duration-300 ${expandido ? 'max-h-[900px]' : 'max-h-0'}`}>
                      <div className="px-6 pb-6 border-t border-gray-100">
                        {pedido.tipo_entrega !== 'domicilio' && (pedido.estado === 'listo' || pedido.estado === 'en_preparacion') && (
                          <div className="bg-pier-arena/50 rounded-xl p-4 mt-4 mb-4">
                            <div className="flex items-center gap-2 text-pier-verde-oscuro"><MapPin size={18} /><span className="font-semibold">Recoger en:</span><span>Pier Repostería - Sucursal Principal</span></div>
                            {pedido.horario_recogida && <div className="flex items-center gap-2 text-gray-600 mt-2"><Clock size={18} /><span>Hora programada: {new Date(pedido.horario_recogida).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })} hrs</span></div>}
                          </div>
                        )}
                        {pedido.tipo_entrega === 'domicilio' && ['listo', 'asignado', 'en_camino'].includes(pedido.estado) && (
                          <div className="bg-pier-arena/50 rounded-xl p-4 mt-4 mb-4">
                            {pedido.direccion_entrega && (
                              <div className="flex items-center gap-2 text-pier-verde-oscuro"><MapPin size={18} /><span className="font-semibold">Entrega en:</span><span>{pedido.direccion_entrega.calle_numero}, {pedido.direccion_entrega.colonia}</span></div>
                            )}
                            <div className="flex items-center gap-2 text-gray-600 mt-2">
                              <Bike size={18} />
                              <span>{pedido.estado === 'en_camino' ? '¡Tu pedido va en camino! Ten a la mano tu número de pedido.' : pedido.estado === 'asignado' ? 'Un repartidor tomó tu pedido y saldrá pronto.' : 'Tu pedido está listo, esperando repartidor.'}</span>
                            </div>
                          </div>
                        )}

                        <h4 className="font-bold text-pier-verde-oscuro mt-4 mb-3">Productos:</h4>
                        <div className="space-y-2">
                          {items.map((item, idx) => (
                            <div key={idx} className="flex justify-between text-sm py-2 border-b border-gray-100 last:border-0">
                              <span className="text-gray-600">{item.nombre} {item.tamano ? `(${item.tamano})` : ''} × {item.cantidad}</span>
                              <span className="font-semibold">${parseFloat(item.subtotal).toLocaleString('es-MX')}</span>
                            </div>
                          ))}
                        </div>

                        <div className="flex justify-between items-center mt-4 pt-4 border-t border-gray-200">
                          <span className="font-bold text-pier-verde-oscuro">Total del pedido</span>
                          <span className="text-2xl font-bold text-pier-verde">${totalNum.toLocaleString('es-MX')}</span>
                        </div>

                        {(pedido.estado === 'completado' || pedido.estado === 'listo' || pedido.estado === 'entregado' || puedeCancelar(pedido)) && (
                          <div className="flex flex-wrap gap-3 mt-4 pt-4 border-t border-gray-100">
                            {(pedido.estado === 'completado' || pedido.estado === 'listo' || pedido.estado === 'entregado') && (
                              <Link to="/cliente/reembolsos" className="inline-flex items-center gap-2 px-5 py-2.5 border border-gray-200 text-gray-600 rounded-xl font-semibold hover:bg-gray-50 transition-all text-sm"><RotateCcw size={16} /> Solicitar Reembolso</Link>
                            )}
                            {puedeCancelar(pedido) && (
                              <button onClick={() => setModalCancelar(pedido)}
                                className="inline-flex items-center gap-2 px-5 py-2.5 border border-red-200 text-red-600 rounded-xl font-semibold hover:bg-red-50 transition-all text-sm">
                                <XCircle size={16} /> Cancelar pedido
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Modal confirmar cancelación */}
      {modalCancelar && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 anim-velo" onClick={() => { if (!cancelando) setModalCancelar(null); }}>
          <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-2xl anim-pop" onClick={e => e.stopPropagation()}>
            <h3 className="text-lg font-bold text-red-600 mb-2 flex items-center gap-2"><XCircle size={20} /> Cancelar pedido #{modalCancelar.numero}</h3>
            <p className="text-sm text-gray-600 mb-1">¿Seguro que quieres cancelar este pedido?</p>
            <p className="text-sm text-gray-500 mb-5">
              Tu pago de <b>${parseFloat(modalCancelar.total).toLocaleString('es-MX')}</b> se reembolsará automáticamente y te llegará la confirmación por correo.
            </p>
            <div className="flex gap-3">
              <button onClick={() => setModalCancelar(null)} disabled={cancelando}
                className="flex-1 py-2.5 border border-gray-200 rounded-xl font-semibold text-gray-600 hover:bg-gray-50 disabled:opacity-50">Volver</button>
              <button onClick={cancelarPedido} disabled={cancelando}
                className="flex-1 py-2.5 bg-red-600 text-white rounded-xl font-semibold hover:bg-red-700 disabled:opacity-50">
                {cancelando ? 'Cancelando…' : 'Sí, cancelar'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 animate-fade-in-up">
          <div className={`flex items-center gap-3 px-5 py-3 rounded-xl shadow-lg border ${toast.tipo === 'exito' ? 'bg-green-50 border-green-200 text-green-800' : 'bg-red-50 border-red-200 text-red-800'}`}>
            {toast.tipo === 'exito' ? <Check size={18} className="text-green-600" /> : <AlertCircle size={18} className="text-red-600" />}
            <p className="text-sm font-medium">{toast.msg}</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default MisPedidos;