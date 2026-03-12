import React, { useState, useMemo, useCallback } from 'react';
import { Search, Check, AlertTriangle, ClipboardList, Clock, Package, User, CreditCard, ChevronDown, ChevronUp, XCircle } from 'lucide-react';

interface PedidoProducto { nombre: string; cantidad: number; tamano: string; precio_unitario: number; subtotal: number; }
interface Pedido {
  id: number; numero: string; cliente_nombre: string; cliente_email: string; productos: PedidoProducto[];
  total: number; estado: 'pendiente' | 'en_preparacion' | 'listo' | 'completado' | 'cancelado';
  notas: string; nota_cancelacion: string; horario_recogida: string; metodo_pago: string; created_at: string; updated_at: string;
}

const pedidosMock: Pedido[] = [
  { id: 1, numero: 'PIER-0058', cliente_nombre: 'María García López', cliente_email: 'maria@email.com', productos: [
    { nombre: 'Pastel Tres Leches con Durazno', cantidad: 1, tamano: 'Grande', precio_unitario: 400, subtotal: 400 },
    { nombre: 'Americano', cantidad: 2, tamano: 'Único', precio_unitario: 30, subtotal: 60 }
  ], total: 460, estado: 'pendiente', notas: 'Sin nuez por favor', nota_cancelacion: '', horario_recogida: '2026-03-01T17:00:00', metodo_pago: 'Stripe', created_at: '2026-02-28T14:30:00', updated_at: '2026-02-28T14:30:00' },
  { id: 2, numero: 'PIER-0057', cliente_nombre: 'Carlos Hernández', cliente_email: 'carlos@email.com', productos: [
    { nombre: 'Cheesecake Oreo', cantidad: 1, tamano: 'Único', precio_unitario: 430, subtotal: 430 }
  ], total: 430, estado: 'en_preparacion', notas: '', nota_cancelacion: '', horario_recogida: '2026-03-01T15:00:00', metodo_pago: 'Stripe', created_at: '2026-02-28T12:00:00', updated_at: '2026-02-28T12:30:00' },
  { id: 3, numero: 'PIER-0056', cliente_nombre: 'Ana Martínez', cliente_email: 'ana@email.com', productos: [
    { nombre: 'Chocoflan', cantidad: 1, tamano: 'Grande', precio_unitario: 380, subtotal: 380 },
    { nombre: 'Capuccino Tradicional', cantidad: 1, tamano: 'Único', precio_unitario: 50, subtotal: 50 }
  ], total: 430, estado: 'listo', notas: 'Dedicatoria: Feliz cumple mamá', nota_cancelacion: '', horario_recogida: '2026-02-28T18:00:00', metodo_pago: 'Stripe', created_at: '2026-02-28T09:00:00', updated_at: '2026-02-28T15:00:00' },
  { id: 4, numero: 'PIER-0055', cliente_nombre: 'Roberto Sánchez', cliente_email: 'roberto@email.com', productos: [
    { nombre: 'Pastel Doble Chocolate', cantidad: 1, tamano: 'Chico', precio_unitario: 245, subtotal: 245 }
  ], total: 245, estado: 'pendiente', notas: '', nota_cancelacion: '', horario_recogida: '2026-03-01T12:00:00', metodo_pago: 'Stripe', created_at: '2026-02-28T08:00:00', updated_at: '2026-02-28T08:00:00' },
  { id: 5, numero: 'PIER-0054', cliente_nombre: 'Laura Pérez', cliente_email: 'laura@email.com', productos: [
    { nombre: 'Pay de Queso con Manzana', cantidad: 1, tamano: 'Único', precio_unitario: 400, subtotal: 400 }
  ], total: 400, estado: 'cancelado', notas: '', nota_cancelacion: 'El cliente nos solicitó amablemente la cancelación de su pedido por cambio de planes. Agradecemos su preferencia y esperamos atenderle pronto.', horario_recogida: '2026-02-27T14:00:00', metodo_pago: 'Stripe', created_at: '2026-02-26T18:00:00', updated_at: '2026-02-27T08:00:00' },
  { id: 6, numero: 'PIER-0053', cliente_nombre: 'Sofía Méndez', cliente_email: 'sofia@email.com', productos: [
    { nombre: 'Cheesecake Ferrero-Nutella', cantidad: 1, tamano: 'Único', precio_unitario: 490, subtotal: 490 },
    { nombre: 'Frappe Moka', cantidad: 1, tamano: 'Único', precio_unitario: 70, subtotal: 70 }
  ], total: 560, estado: 'en_preparacion', notas: 'Es para cumpleaños, si pueden poner velitas', nota_cancelacion: '', horario_recogida: '2026-03-01T14:00:00', metodo_pago: 'Stripe', created_at: '2026-02-28T07:00:00', updated_at: '2026-02-28T07:30:00' },
  { id: 7, numero: 'PIER-0052', cliente_nombre: 'Jorge Ramírez', cliente_email: 'jorge@email.com', productos: [
    { nombre: 'Pastel Alemán', cantidad: 1, tamano: 'Grande', precio_unitario: 430, subtotal: 430 },
    { nombre: 'Pastel de Zanahoria', cantidad: 1, tamano: 'Chico', precio_unitario: 225, subtotal: 225 },
    { nombre: 'Frappe Oreo', cantidad: 2, tamano: 'Único', precio_unitario: 70, subtotal: 140 }
  ], total: 795, estado: 'pendiente', notas: 'Zanahoria sin glaseado extra', nota_cancelacion: '', horario_recogida: '2026-03-01T18:00:00', metodo_pago: 'Stripe', created_at: '2026-02-27T20:00:00', updated_at: '2026-02-27T20:00:00' },
  { id: 8, numero: 'PIER-0051', cliente_nombre: 'Diana Torres', cliente_email: 'diana@email.com', productos: [
    { nombre: 'Mostachón Fresa y Durazno', cantidad: 1, tamano: 'Único', precio_unitario: 430, subtotal: 430 }
  ], total: 430, estado: 'listo', notas: '', nota_cancelacion: '', horario_recogida: '2026-02-28T16:00:00', metodo_pago: 'Stripe', created_at: '2026-02-27T11:00:00', updated_at: '2026-02-28T13:00:00' },
  { id: 9, numero: 'PIER-0050', cliente_nombre: 'Miguel Cruz', cliente_email: 'miguel@email.com', productos: [
    { nombre: 'Flan Napolitano', cantidad: 2, tamano: 'Único', precio_unitario: 225, subtotal: 450 }
  ], total: 450, estado: 'completado', notas: '', nota_cancelacion: '', horario_recogida: '2026-02-27T16:00:00', metodo_pago: 'Stripe', created_at: '2026-02-27T10:00:00', updated_at: '2026-02-27T16:15:00' },
  { id: 10, numero: 'PIER-0049', cliente_nombre: 'Fernanda López', cliente_email: 'fernanda@email.com', productos: [
    { nombre: 'Cheesecake Tortuga', cantidad: 1, tamano: 'Único', precio_unitario: 430, subtotal: 430 },
    { nombre: 'Latte Vainilla', cantidad: 1, tamano: 'Único', precio_unitario: 60, subtotal: 60 }
  ], total: 490, estado: 'completado', notas: '', nota_cancelacion: '', horario_recogida: '2026-02-26T17:00:00', metodo_pago: 'Stripe', created_at: '2026-02-26T09:00:00', updated_at: '2026-02-26T17:10:00' },
  { id: 11, numero: 'PIER-0048', cliente_nombre: 'Ricardo Vega', cliente_email: 'ricardo@email.com', productos: [
    { nombre: 'Pastel Red Velvet', cantidad: 1, tamano: 'Grande', precio_unitario: 430, subtotal: 430 }
  ], total: 430, estado: 'completado', notas: 'Dedicatoria: Para mi esposa con amor', nota_cancelacion: '', horario_recogida: '2026-02-26T14:00:00', metodo_pago: 'Stripe', created_at: '2026-02-25T16:00:00', updated_at: '2026-02-26T14:05:00' },
  { id: 12, numero: 'PIER-0047', cliente_nombre: 'Alejandra Ruiz', cliente_email: 'ale@email.com', productos: [
    { nombre: 'Pay de Limón', cantidad: 1, tamano: 'Único', precio_unitario: 400, subtotal: 400 },
    { nombre: 'Americano', cantidad: 3, tamano: 'Único', precio_unitario: 30, subtotal: 90 }
  ], total: 490, estado: 'cancelado', notas: '', nota_cancelacion: 'Algunos ingredientes necesarios no están disponibles temporalmente. Pedimos una disculpa y esperamos poder atenderle muy pronto.', horario_recogida: '2026-02-26T11:00:00', metodo_pago: 'Stripe', created_at: '2026-02-25T10:00:00', updated_at: '2026-02-25T11:00:00' },
];

const ESTADOS = [
  { value: 'pendiente', label: 'Pendiente', color: 'bg-yellow-50 text-yellow-700', dot: 'bg-yellow-500' },
  { value: 'en_preparacion', label: 'En preparación', color: 'bg-blue-50 text-blue-700', dot: 'bg-blue-500' },
  { value: 'listo', label: 'Listo para recoger', color: 'bg-green-50 text-green-700', dot: 'bg-green-500' },
  { value: 'completado', label: 'Completado', color: 'bg-gray-100 text-gray-600', dot: 'bg-gray-500' },
  { value: 'cancelado', label: 'Cancelado', color: 'bg-red-50 text-red-600', dot: 'bg-red-500' },
];

const SIGUIENTE_ESTADO: Record<string, string> = {
  pendiente: 'en_preparacion', en_preparacion: 'listo', listo: 'completado',
};

const NOTAS_RAPIDAS_CANCELACION = [
  'El cliente nos solicitó amablemente la cancelación de su pedido. Agradecemos su preferencia y esperamos atenderle pronto.',
  'Lamentamos informar que el producto solicitado no se encuentra disponible por el momento. Ofrecemos una sincera disculpa.',
  'El pedido no fue recogido dentro del horario establecido. Quedamos a sus órdenes para un nuevo pedido cuando guste.',
  'Hubo un inconveniente con los detalles del pedido. Nos disculpamos por las molestias y quedamos a su disposición.',
  'Se presentó un problema al procesar el pago. Le invitamos a intentarlo nuevamente, estamos para ayudarle.',
  'Algunos ingredientes necesarios no están disponibles temporalmente. Pedimos una disculpa y esperamos poder atenderle muy pronto.',
];

const GestionPedidos: React.FC = () => {
  const [pedidos, setPedidos] = useState<Pedido[]>(pedidosMock);
  const [busqueda, setBusqueda] = useState('');
  const [filtroEstado, setFiltroEstado] = useState('todos');
  const [pedidoExpandido, setPedidoExpandido] = useState<number | null>(null);
  const [toast, setToast] = useState<{ mensaje: string; tipo: 'exito' | 'error' } | null>(null);
  const [modalCambioEstado, setModalCambioEstado] = useState<{ pedido: Pedido; nuevoEstado: string } | null>(null);
  const [modalCancelar, setModalCancelar] = useState<Pedido | null>(null);
  const [notaCancelacion, setNotaCancelacion] = useState('');

  const mostrarToast = useCallback((mensaje: string, tipo: 'exito' | 'error') => {
    setToast({ mensaje, tipo });
    setTimeout(() => setToast(null), 3000);
  }, []);

  const pedidosFiltrados = useMemo(() => {
    return pedidos.filter(p => {
      const matchBusqueda = p.numero.toLowerCase().includes(busqueda.toLowerCase()) ||
                            p.cliente_nombre.toLowerCase().includes(busqueda.toLowerCase());
      const matchEstado = filtroEstado === 'todos' || p.estado === filtroEstado;
      return matchBusqueda && matchEstado;
    }).sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }, [pedidos, busqueda, filtroEstado]);

  const cambiarEstado = () => {
    if (!modalCambioEstado) return;
    const { pedido, nuevoEstado } = modalCambioEstado;
    setPedidos(prev => prev.map(p => p.id === pedido.id ? { ...p, estado: nuevoEstado as any, updated_at: new Date().toISOString() } : p));
    const estadoLabel = ESTADOS.find(e => e.value === nuevoEstado)?.label || nuevoEstado;
    mostrarToast(`Pedido ${pedido.numero} → ${estadoLabel}`, 'exito');
    setModalCambioEstado(null);
  };

  const cancelarPedido = () => {
    if (!modalCancelar) return;
    if (notaCancelacion.trim().length < 5) {
      mostrarToast('Escribe un motivo de cancelación (mín. 5 caracteres)', 'error');
      return;
    }
    setPedidos(prev => prev.map(p => p.id === modalCancelar.id ? {
      ...p,
      estado: 'cancelado' as const,
      nota_cancelacion: notaCancelacion.trim(),
      updated_at: new Date().toISOString(),
    } : p));
    mostrarToast(`Pedido ${modalCancelar.numero} cancelado`, 'exito');
    setModalCancelar(null);
    setNotaCancelacion('');
  };

  const stats = useMemo(() => ({
    pendientes: pedidos.filter(p => p.estado === 'pendiente').length,
    en_preparacion: pedidos.filter(p => p.estado === 'en_preparacion').length,
    listos: pedidos.filter(p => p.estado === 'listo').length,
    completados: pedidos.filter(p => p.estado === 'completado').length,
  }), [pedidos]);

  const formatearFecha = (f: string) => new Date(f).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });

  const formatearHoraRecogida = (f: string) => {
    const fecha = new Date(f);
    const hoy = new Date();
    const manana = new Date();
    manana.setDate(hoy.getDate() + 1);
    const hora = fecha.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' });
    if (fecha.toDateString() === hoy.toDateString()) return { texto: `Hoy ${hora}`, urgente: true };
    if (fecha.toDateString() === manana.toDateString()) return { texto: `Mañana ${hora}`, urgente: false };
    return { texto: `${fecha.toLocaleDateString('es-MX', { day: '2-digit', month: 'short' })} ${hora}`, urgente: false };
  };

  const puedeCancelarse = (estado: string) => estado !== 'completado' && estado !== 'cancelado';

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-gray-800">Gestión de Pedidos</h2>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { val: stats.pendientes, label: 'Pendientes', color: 'bg-yellow-50 text-yellow-600', icon: Clock },
          { val: stats.en_preparacion, label: 'En preparación', color: 'bg-blue-50 text-blue-600', icon: Package },
          { val: stats.listos, label: 'Listos', color: 'bg-green-50 text-green-600', icon: Check },
          { val: stats.completados, label: 'Completados', color: 'bg-gray-100 text-gray-600', icon: ClipboardList },
        ].map((s, i) => (
          <div key={i} className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm">
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${s.color.split(' ')[0]}`}>
                <s.icon size={20} className={s.color.split(' ')[1]} />
              </div>
              <div><p className="text-2xl font-bold text-gray-800">{s.val}</p><p className="text-xs text-gray-500">{s.label}</p></div>
            </div>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
          <input type="text" placeholder="Buscar por número o cliente..." value={busqueda} onChange={(e) => setBusqueda(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-pier-verde focus:ring-1 focus:ring-pier-verde" />
        </div>
        <select value={filtroEstado} onChange={(e) => setFiltroEstado(e.target.value)}
          className="px-4 py-2.5 border border-gray-200 rounded-xl text-sm bg-white focus:outline-none focus:border-pier-verde cursor-pointer">
          <option value="todos">Todos los estados</option>
          {ESTADOS.map(e => <option key={e.value} value={e.value}>{e.label}</option>)}
        </select>
      </div>

      <div className="space-y-3">
        {pedidosFiltrados.length === 0 ? (
          <div className="bg-white rounded-xl py-16 text-center border border-gray-100">
            <ClipboardList size={48} className="mx-auto text-gray-300 mb-4" />
            <h3 className="text-lg font-semibold text-gray-500">No hay pedidos</h3>
          </div>
        ) : pedidosFiltrados.map(pedido => {
          const estadoInfo = ESTADOS.find(e => e.value === pedido.estado)!;
          const siguiente = SIGUIENTE_ESTADO[pedido.estado];
          const isExpanded = pedidoExpandido === pedido.id;
          return (
            <div key={pedido.id} className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
              <div className="flex items-center justify-between p-4 cursor-pointer hover:bg-gray-50" onClick={() => setPedidoExpandido(isExpanded ? null : pedido.id)}>
                <div className="flex items-center gap-4">
                  <div>
                    <p className="font-bold text-gray-800">{pedido.numero}</p>
                    <p className="text-xs text-gray-400">{formatearFecha(pedido.created_at)}</p>
                  </div>
                  <div className="hidden sm:block">
                    <p className="text-sm text-gray-700">{pedido.cliente_nombre}</p>
                    <p className="text-xs text-gray-400">{pedido.productos.length} producto{pedido.productos.length > 1 ? 's' : ''}</p>
                  </div>
                  {pedido.estado !== 'completado' && pedido.estado !== 'cancelado' && (() => {
                    const recogida = formatearHoraRecogida(pedido.horario_recogida);
                    return (
                      <div className={`hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium ${
                        recogida.urgente ? 'bg-red-50 text-red-600' : 'bg-gray-50 text-gray-500'
                      }`}>
                        <Clock size={12} />
                        {recogida.texto}
                      </div>
                    );
                  })()}
                </div>
                <div className="flex items-center gap-3">
                  {pedido.notas && (
                    <span className="hidden lg:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-pier-dorado/10 text-pier-dorado">
                      Nota
                    </span>
                  )}
                  <p className="font-bold text-gray-800">${pedido.total.toLocaleString('es-MX')}</p>
                  <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold ${estadoInfo.color}`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${estadoInfo.dot}`} />{estadoInfo.label}
                  </span>
                  {isExpanded ? <ChevronUp size={16} className="text-gray-400" /> : <ChevronDown size={16} className="text-gray-400" />}
                </div>
              </div>
              {isExpanded && (
                <div className="border-t border-gray-100 p-4 bg-gray-50/50 space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="flex items-start gap-2"><User size={16} className="text-gray-400 mt-0.5" /><div><p className="text-xs text-gray-500">Cliente</p><p className="text-sm font-medium">{pedido.cliente_nombre}</p><p className="text-xs text-gray-400">{pedido.cliente_email}</p></div></div>
                    <div className="flex items-start gap-2"><Clock size={16} className="text-gray-400 mt-0.5" /><div><p className="text-xs text-gray-500">Recogida</p><p className="text-sm font-medium">{formatearFecha(pedido.horario_recogida)}</p></div></div>
                    <div className="flex items-start gap-2"><CreditCard size={16} className="text-gray-400 mt-0.5" /><div><p className="text-xs text-gray-500">Pago</p><p className="text-sm font-medium">{pedido.metodo_pago} - ${pedido.total}</p></div></div>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-gray-500 mb-2">PRODUCTOS</p>
                    <div className="space-y-2">
                      {pedido.productos.map((prod, i) => (
                        <div key={i} className="flex justify-between items-center bg-white p-3 rounded-lg border border-gray-100">
                          <div><p className="text-sm font-medium text-gray-800">{prod.nombre}</p><p className="text-xs text-gray-400">{prod.tamano} × {prod.cantidad}</p></div>
                          <p className="text-sm font-bold text-gray-800">${prod.subtotal}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                  {pedido.notas && (
                    <div className="p-3 bg-pier-dorado/5 rounded-lg border border-pier-dorado/10">
                      <p className="text-xs font-semibold text-pier-dorado mb-1">NOTAS DEL CLIENTE</p>
                      <p className="text-sm text-gray-700">{pedido.notas}</p>
                    </div>
                  )}
                  {pedido.estado === 'cancelado' && pedido.nota_cancelacion && (
                    <div className="p-3 bg-red-50 rounded-lg border border-red-100">
                      <p className="text-xs font-semibold text-red-600 mb-1">MOTIVO DE CANCELACIÓN</p>
                      <p className="text-sm text-gray-700">{pedido.nota_cancelacion}</p>
                    </div>
                  )}
                  {(siguiente || puedeCancelarse(pedido.estado)) && (
                    <div className="flex items-center justify-between pt-1">
                      {puedeCancelarse(pedido.estado) ? (
                        <button
                          onClick={(e) => { e.stopPropagation(); setModalCancelar(pedido); setNotaCancelacion(''); }}
                          className="flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-red-600 bg-white border border-red-200 rounded-xl hover:bg-red-50 transition-colors"
                        >
                          <XCircle size={16} /> Cancelar pedido
                        </button>
                      ) : <div />}
                      {siguiente && (
                        <button
                          onClick={(e) => { e.stopPropagation(); setModalCambioEstado({ pedido, nuevoEstado: siguiente }); }}
                          className="flex items-center gap-2 bg-pier-verde text-white px-5 py-2.5 rounded-xl text-sm font-medium hover:bg-pier-verde-oscuro transition-colors"
                        >
                          <Check size={16} /> Marcar como {ESTADOS.find(e => e.value === siguiente)?.label}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Modal Cambio de Estado */}
      {modalCambioEstado && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setModalCambioEstado(null)} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 text-center">
            <h3 className="text-lg font-bold text-gray-800 mb-2">Cambiar estado</h3>
            <p className="text-sm text-gray-500">
              ¿Cambiar pedido <span className="font-bold">{modalCambioEstado.pedido.numero}</span> a{' '}
              <span className="font-bold">{ESTADOS.find(e => e.value === modalCambioEstado.nuevoEstado)?.label}</span>?
            </p>
            <div className="flex gap-3 mt-6">
              <button onClick={() => setModalCambioEstado(null)} className="flex-1 px-4 py-2.5 text-sm font-medium text-gray-700 bg-gray-100 rounded-xl hover:bg-gray-200">Cancelar</button>
              <button onClick={cambiarEstado} className="flex-1 px-4 py-2.5 text-sm font-medium bg-pier-verde text-white rounded-xl hover:bg-pier-verde-oscuro">Confirmar</button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Cancelar Pedido */}
      {modalCancelar && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setModalCancelar(null)} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md max-h-[90vh] flex flex-col">
            <div className="p-6 overflow-y-auto flex-1">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-red-50 rounded-lg flex items-center justify-center">
                <XCircle size={20} className="text-red-500" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-800">Cancelar pedido</h3>
                <p className="text-sm text-gray-500">{modalCancelar.numero} — {modalCancelar.cliente_nombre}</p>
              </div>
            </div>

            <div className="p-3 bg-gray-50 rounded-xl mb-4 space-y-1">
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Total</span>
                <span className="font-bold text-gray-800">${modalCancelar.total.toLocaleString('es-MX')}</span>
              </div>
              <div className="text-xs text-gray-400">
                {modalCancelar.productos.map(p => p.nombre).join(', ')}
              </div>
            </div>

            <div className="mb-3">
              <p className="text-xs font-semibold text-gray-700 mb-2">Motivo rápido:</p>
              <div className="flex flex-wrap gap-2">
                {NOTAS_RAPIDAS_CANCELACION.map((nota, i) => (
                  <button
                    key={i}
                    onClick={() => setNotaCancelacion(nota)}
                    className={`px-3 py-1.5 text-xs rounded-lg border transition-all ${
                      notaCancelacion === nota
                        ? 'bg-red-50 border-red-300 text-red-700 font-semibold'
                        : 'bg-white border-gray-200 text-gray-600 hover:border-gray-300 hover:bg-gray-50'
                    }`}
                  >
                    {nota}
                  </button>
                ))}
              </div>
            </div>

            <div className="mb-4">
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                Motivo de cancelación <span className="text-red-500">*</span>
              </label>
              <textarea
                value={notaCancelacion}
                onChange={(e) => setNotaCancelacion(e.target.value)}
                rows={3}
                placeholder="Escribe o selecciona un motivo arriba..."
                className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-red-300 focus:ring-1 focus:ring-red-300 resize-none"
              />
              <p className="text-xs text-gray-400 mt-1">
                {notaCancelacion.length < 5
                  ? `Mínimo 5 caracteres (${notaCancelacion.length}/5)`
                  : 'El cliente será notificado de la cancelación'}
              </p>
            </div>

            <div className="p-3 bg-red-50 rounded-xl border border-red-100 mb-2">
              <p className="text-xs text-red-700">Esta acción no se puede deshacer. El pago del cliente será procesado para reembolso automáticamente.</p>
            </div>
            </div>

            <div className="flex gap-3 px-6 pb-6 pt-4 border-t border-gray-100">
              <button onClick={() => setModalCancelar(null)}
                className="flex-1 px-4 py-2.5 text-sm font-medium text-gray-700 bg-gray-100 rounded-xl hover:bg-gray-200">Volver</button>
              <button onClick={cancelarPedido}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-red-500 rounded-xl hover:bg-red-600 transition-colors">
                <XCircle size={16} /> Cancelar pedido
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-6 right-6 z-50">
          <div className={`flex items-center gap-3 px-5 py-3 rounded-xl shadow-lg border ${toast.tipo === 'exito' ? 'bg-green-50 border-green-200 text-green-800' : 'bg-red-50 border-red-200 text-red-800'}`}>
            {toast.tipo === 'exito' ? <Check size={18} className="text-green-600" /> : <AlertTriangle size={18} className="text-red-600" />}
            <p className="text-sm font-medium">{toast.mensaje}</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default GestionPedidos;