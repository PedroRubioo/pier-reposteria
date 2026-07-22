import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { Search, Check, AlertTriangle, ClipboardList, Clock, User, CreditCard, ChevronDown, ChevronUp, XCircle, AlertCircle, Bike, Store, MapPin, Loader2 } from 'lucide-react';
import { useAutoRefresh } from '../../hooks/useAutoRefresh';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const getToken = () => localStorage.getItem('pierreposteria_token');
const authHeaders = () => ({ 'Authorization': `Bearer ${getToken()}`, 'Content-Type': 'application/json' });

interface PedidoProducto { nombre: string; cantidad: number; tamano: string; precio_unitario: number; subtotal: number; }
type EstadoPedido = 'pendiente' | 'en_preparacion' | 'listo' | 'completado' | 'cancelado' | 'asignado' | 'en_camino' | 'entregado' | 'entrega_fallida';

interface DireccionEntrega {
  alias: string; calle_numero: string; colonia: string;
  referencias: string | null; telefono: string | null; zona: string;
}

interface Pedido {
  id: number; numero: string; cliente_nombre: string; cliente_apellido: string; cliente_email: string;
  total: string; estado: EstadoPedido; notas: string | null; nota_cancelacion: string | null;
  horario_recogida: string | null; metodo_pago: string | null; created_at: string; updated_at: string;
  estado_pago: string | null;
  tipo_entrega: 'pickup' | 'domicilio'; costo_envio: string;
  direccion_entrega: DireccionEntrega | null; horario_entrega: string | null;
  repartidor_nombre: string | null; repartidor_apellido: string | null;
  por_confirmar: boolean;
  items?: PedidoProducto[];
}

interface Repartidor {
  id: number; nombre: string; apellido: string; telefono: string | null;
  disponible: boolean; entregas_activas: string;
}

// Riesgo de cancelación calculado por el backend con datos reales del pedido
interface RiesgoPedido { probabilidad: number; nivel: 'bajo' | 'medio' | 'alto'; factores: string[]; }

const ESTILO_RIESGO: Record<RiesgoPedido['nivel'], { chip: string; dot: string; caja: string }> = {
  bajo: { chip: 'bg-pier-verde/10 text-pier-verde-oscuro', dot: 'bg-pier-verde', caja: 'bg-pier-verde/10 text-pier-verde-oscuro' },
  medio: { chip: 'bg-pier-dorado/15 text-pier-dorado-oscuro', dot: 'bg-pier-dorado', caja: 'bg-pier-dorado-claro/30 text-pier-dorado-oscuro' },
  alto: { chip: 'bg-red-50 text-red-600', dot: 'bg-red-500', caja: 'bg-red-50 text-red-700' },
};

const ESTADOS = [
  { value: 'pendiente', label: 'Pendiente', color: 'bg-yellow-50 text-yellow-700', dot: 'bg-yellow-500' },
  { value: 'en_preparacion', label: 'En preparación', color: 'bg-blue-50 text-blue-700', dot: 'bg-blue-500' },
  { value: 'listo', label: 'Listo', color: 'bg-green-50 text-green-700', dot: 'bg-green-500' },
  { value: 'asignado', label: 'Asignado a repartidor', color: 'bg-indigo-50 text-indigo-700', dot: 'bg-indigo-500' },
  { value: 'en_camino', label: 'En camino', color: 'bg-amber-50 text-amber-700', dot: 'bg-amber-500' },
  { value: 'entregado', label: 'Entregado', color: 'bg-emerald-50 text-emerald-700', dot: 'bg-emerald-500' },
  { value: 'entrega_fallida', label: 'Entrega fallida', color: 'bg-orange-50 text-orange-700', dot: 'bg-orange-500' },
  { value: 'completado', label: 'Completado', color: 'bg-gray-100 text-gray-600', dot: 'bg-gray-500' },
  { value: 'cancelado', label: 'Cancelado', color: 'bg-red-50 text-red-600', dot: 'bg-red-500' },
];

// Los productos ya están hechos (repostería lista), así que no existe
// "en preparación": un pedido pagado nace "listo" y el flujo del empleado
// es pendiente → listo → completado (pickup) o el pool de repartidores
// (domicilio). Los históricos en_preparacion se siguen mostrando bien.
const SIGUIENTE_ESTADO: Record<string, string> = {
  pendiente: 'listo', en_preparacion: 'listo', listo: 'completado',
};
const SIGUIENTE_ESTADO_DOMICILIO: Record<string, string> = {
  pendiente: 'listo', en_preparacion: 'listo', entrega_fallida: 'listo',
};

const NOTAS_RAPIDAS_CANCELACION = [
  'El cliente nos solicitó amablemente la cancelación de su pedido. Agradecemos su preferencia.',
  'Lamentamos informar que el producto solicitado no se encuentra disponible por el momento.',
  'El pedido no fue recogido dentro del horario establecido.',
  'Hubo un inconveniente con los detalles del pedido. Nos disculpamos por las molestias.',
  'Se presentó un problema al procesar el pago. Le invitamos a intentarlo nuevamente.',
  'Algunos ingredientes necesarios no están disponibles temporalmente.',
];

const GestionPedidos = () => {
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [riesgos, setRiesgos] = useState<Record<number, RiesgoPedido>>({});
  const [cargando, setCargando] = useState(true);
  const [busqueda, setBusqueda] = useState('');
  const [filtroEstado, setFiltroEstado] = useState('todos');
  const [pedidoExpandido, setPedidoExpandido] = useState<number | null>(null);
  const [toast, setToast] = useState<{ mensaje: string; tipo: 'exito' | 'error' } | null>(null);
  const [modalCambioEstado, setModalCambioEstado] = useState<{ pedido: Pedido; nuevoEstado: string } | null>(null);
  const [modalCancelar, setModalCancelar] = useState<Pedido | null>(null);
  const [notaCancelacion, setNotaCancelacion] = useState('');
  const [modalRechazar, setModalRechazar] = useState<Pedido | null>(null);
  const [motivoRechazo, setMotivoRechazo] = useState('');
  const [modalAsignar, setModalAsignar] = useState<Pedido | null>(null);
  const [repartidores, setRepartidores] = useState<Repartidor[]>([]);
  const [repartidorId, setRepartidorId] = useState<number | null>(null);
  const [cargandoRepartidores, setCargandoRepartidores] = useState(false);
  const [asignando, setAsignando] = useState(false);

  const mostrarToast = useCallback((mensaje: string, tipo: 'exito' | 'error') => {
    setToast({ mensaje, tipo });
    setTimeout(() => setToast(null), 3000);
  }, []);

  // Los items de un pedido no cambian: se cachean para que el refresco
  // automático haga UNA petición (la lista) y no una por pedido
  const itemsCacheRef = useRef<Record<number, PedidoProducto[]>>({});

  const cargarPedidos = useCallback(async (silencioso = false) => {
    if (!silencioso) setCargando(true);
    // Riesgo de cancelación en paralelo; si falla, la pantalla funciona igual
    fetch(`${API_URL}/api/pedidos/riesgos`, { headers: authHeaders() })
      .then(r => r.json())
      .then(d => { if (d.success) setRiesgos(d.riesgos); })
      .catch(() => {});
    try {
      const res = await fetch(`${API_URL}/api/pedidos`, { headers: authHeaders() });
      const data = await res.json();
      if (data.success) {
        const cache = itemsCacheRef.current;
        const sinItems = (data.pedidos as Pedido[]).filter(p => !cache[p.id]);
        await Promise.all(sinItems.map(async (p) => {
          try {
            const detRes = await fetch(`${API_URL}/api/pedidos/${p.id}`, { headers: authHeaders() });
            const detData = await detRes.json();
            if (detData.success) {
              cache[p.id] = detData.items.map((i: { nombre_producto: string; cantidad: number; tamano: string; precio_unitario: string; subtotal: string }) => ({
                nombre: i.nombre_producto, cantidad: i.cantidad, tamano: i.tamano || 'chico',
                precio_unitario: parseFloat(i.precio_unitario), subtotal: parseFloat(i.subtotal)
              }));
            }
          } catch { /* silencio */ }
        }));
        setPedidos((data.pedidos as Pedido[]).map(p => ({ ...p, items: cache[p.id] || [] })));
      }
    } catch { if (!silencioso) mostrarToast('Error al cargar pedidos', 'error'); }
    finally { setCargando(false); }
  }, [mostrarToast]);

  useEffect(() => { cargarPedidos(); }, [cargarPedidos]);

  // Datos al momento: pedidos nuevos y cambios de estado aparecen solos
  useAutoRefresh(() => cargarPedidos(true), 15000);

  const cambiarEstado = async () => {
    if (!modalCambioEstado) return;
    const { pedido, nuevoEstado } = modalCambioEstado;
    try {
      const res = await fetch(`${API_URL}/api/pedidos/${pedido.id}/estado`, {
        method: 'PUT', headers: authHeaders(),
        body: JSON.stringify({ estado: nuevoEstado })
      });
      const data = await res.json();
      if (data.success) {
        setPedidos(prev => prev.map(p => p.id === pedido.id ? { ...p, estado: nuevoEstado as EstadoPedido, updated_at: new Date().toISOString() } : p));
        const estadoLabel = ESTADOS.find(e => e.value === nuevoEstado)?.label || nuevoEstado;
        mostrarToast(`Pedido ${pedido.numero} → ${estadoLabel}`, 'exito');
      } else { mostrarToast(data.message, 'error'); }
    } catch { mostrarToast('Error al cambiar estado', 'error'); }
    setModalCambioEstado(null);
  };

  const avisarDemora = async (pedido: Pedido) => {
    try {
      const res = await fetch(`${API_URL}/api/entregas/avisar-demora`, {
        method: 'POST', headers: authHeaders(),
        body: JSON.stringify({ pedido_id: pedido.id })
      });
      const data = await res.json();
      mostrarToast(data.message || (data.success ? 'Aviso enviado' : 'Error al enviar aviso'), data.success ? 'exito' : 'error');
    } catch { mostrarToast('Error al enviar aviso', 'error'); }
  };

  const minutosEsperando = (pedido: Pedido) => Math.floor((Date.now() - new Date(pedido.updated_at).getTime()) / 60000);

  const abrirModalAsignar = async (pedido: Pedido) => {
    setModalAsignar(pedido);
    setRepartidorId(null);
    setCargandoRepartidores(true);
    try {
      const res = await fetch(`${API_URL}/api/entregas/repartidores`, { headers: authHeaders() });
      const data = await res.json();
      if (data.success) setRepartidores(data.repartidores);
      else mostrarToast(data.message || 'Error al cargar repartidores', 'error');
    } catch { mostrarToast('Error al cargar repartidores', 'error'); }
    finally { setCargandoRepartidores(false); }
  };

  const asignarRepartidor = async () => {
    if (!modalAsignar || !repartidorId) return;
    setAsignando(true);
    try {
      const res = await fetch(`${API_URL}/api/entregas`, {
        method: 'POST', headers: authHeaders(),
        body: JSON.stringify({ pedido_id: modalAsignar.id, repartidor_id: repartidorId })
      });
      const data = await res.json();
      if (data.success) {
        setPedidos(prev => prev.map(p => p.id === modalAsignar.id ? { ...p, estado: 'asignado', updated_at: new Date().toISOString() } : p));
        mostrarToast(data.message, 'exito');
        setModalAsignar(null);
      } else { mostrarToast(data.message, 'error'); }
    } catch { mostrarToast('Error al asignar repartidor', 'error'); }
    finally { setAsignando(false); }
  };

  // Pedidos programados "por confirmar": aprobar o rechazar (con reembolso)
  const aprobarPedido = async (pedido: Pedido) => {
    try {
      const res = await fetch(`${API_URL}/api/pedidos/${pedido.id}/aprobar`, {
        method: 'PUT', headers: authHeaders(),
      });
      const data = await res.json();
      if (data.success) {
        setPedidos(prev => prev.map(p => p.id === pedido.id ? { ...p, por_confirmar: false, updated_at: new Date().toISOString() } : p));
        mostrarToast(data.message, 'exito');
      } else { mostrarToast(data.message, 'error'); }
    } catch { mostrarToast('Error al aprobar el pedido', 'error'); }
  };

  const rechazarPedido = async () => {
    if (!modalRechazar) return;
    if (motivoRechazo.trim().length < 5) { mostrarToast('Escribe un motivo de rechazo (mín. 5 caracteres)', 'error'); return; }
    try {
      const res = await fetch(`${API_URL}/api/pedidos/${modalRechazar.id}/rechazar`, {
        method: 'PUT', headers: authHeaders(),
        body: JSON.stringify({ motivo: motivoRechazo.trim() })
      });
      const data = await res.json();
      if (data.success) {
        setPedidos(prev => prev.map(p => p.id === modalRechazar.id ? { ...p, estado: 'cancelado', por_confirmar: false, nota_cancelacion: motivoRechazo.trim(), updated_at: new Date().toISOString() } : p));
        mostrarToast(data.message, 'exito');
      } else { mostrarToast(data.message, 'error'); }
    } catch { mostrarToast('Error al rechazar el pedido', 'error'); }
    setModalRechazar(null);
    setMotivoRechazo('');
  };

  const cancelarPedido = async () => {
    if (!modalCancelar) return;
    if (notaCancelacion.trim().length < 5) { mostrarToast('Escribe un motivo de cancelación (mín. 5 caracteres)', 'error'); return; }
    try {
      const res = await fetch(`${API_URL}/api/pedidos/${modalCancelar.id}/estado`, {
        method: 'PUT', headers: authHeaders(),
        body: JSON.stringify({ estado: 'cancelado', nota_cancelacion: notaCancelacion.trim() })
      });
      const data = await res.json();
      if (data.success) {
        setPedidos(prev => prev.map(p => p.id === modalCancelar.id ? { ...p, estado: 'cancelado', nota_cancelacion: notaCancelacion.trim(), updated_at: new Date().toISOString() } : p));
        mostrarToast(`Pedido ${modalCancelar.numero} cancelado`, 'exito');
      } else { mostrarToast(data.message, 'error'); }
    } catch { mostrarToast('Error al cancelar pedido', 'error'); }
    setModalCancelar(null);
    setNotaCancelacion('');
  };

  const pedidosFiltrados = useMemo(() => {
    return pedidos.filter(p => {
      const nombre = `${p.cliente_nombre} ${p.cliente_apellido || ''}`;
      const matchBusqueda = p.numero.toLowerCase().includes(busqueda.toLowerCase()) || nombre.toLowerCase().includes(busqueda.toLowerCase());
      const matchEstado = filtroEstado === 'todos' || p.estado === filtroEstado;
      return matchBusqueda && matchEstado;
    }).sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }, [pedidos, busqueda, filtroEstado]);

  const stats = useMemo(() => ({
    pendientes: pedidos.filter(p => p.estado === 'pendiente').length,
    por_confirmar: pedidos.filter(p => p.por_confirmar).length,
    listos: pedidos.filter(p => p.estado === 'listo').length,
    en_reparto: pedidos.filter(p => p.estado === 'asignado' || p.estado === 'en_camino').length,
    completados: pedidos.filter(p => p.estado === 'completado' || p.estado === 'entregado').length,
  }), [pedidos]);

  const formatearFecha = (f: string) => new Date(f).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });

  const formatearHoraRecogida = (f: string) => {
    const fecha = new Date(f);
    const hoy = new Date();
    const manana = new Date(); manana.setDate(hoy.getDate() + 1);
    const hora = fecha.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' });
    if (fecha.toDateString() === hoy.toDateString()) return { texto: `Hoy ${hora}`, urgente: true };
    if (fecha.toDateString() === manana.toDateString()) return { texto: `Mañana ${hora}`, urgente: false };
    return { texto: `${fecha.toLocaleDateString('es-MX', { day: '2-digit', month: 'short' })} ${hora}`, urgente: false };
  };

  const puedeCancelarse = (estado: string) => !['completado', 'cancelado', 'entregado', 'en_camino'].includes(estado);

  if (cargando) {
    return (
      <div className="space-y-6">
        <div className="h-10 esqueleto w-64" />
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 lista-escalonada">
          <div className="h-20 esqueleto" /><div className="h-20 esqueleto" /><div className="h-20 esqueleto" /><div className="h-20 esqueleto" /><div className="h-20 esqueleto" />
        </div>
        <div className="h-16 esqueleto" />
        <div className="space-y-3">
          <div className="h-20 esqueleto" /><div className="h-20 esqueleto" /><div className="h-20 esqueleto" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-gray-800">Gestión de Pedidos</h2>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4 lista-escalonada">
        {[
          { val: stats.pendientes, label: 'Pendientes', color: 'bg-yellow-50 text-yellow-600', icon: Clock },
          { val: stats.por_confirmar, label: 'Por confirmar', color: 'bg-purple-50 text-purple-600', icon: AlertCircle },
          { val: stats.listos, label: 'Listos', color: 'bg-green-50 text-green-600', icon: Check },
          { val: stats.en_reparto, label: 'En reparto', color: 'bg-amber-50 text-amber-600', icon: Bike },
          { val: stats.completados, label: 'Completados', color: 'bg-gray-100 text-gray-600', icon: ClipboardList },
        ].map((s, i) => (
          <div key={i} className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm">
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${s.color.split(' ')[0]}`}><s.icon size={20} className={s.color.split(' ')[1]} /></div>
              <div><p className="text-2xl font-bold text-gray-800">{s.val}</p><p className="text-xs text-gray-500">{s.label}</p></div>
            </div>
          </div>
        ))}
      </div>

      {/* Búsqueda y filtros */}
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

      {/* Lista de pedidos */}
      <div className="space-y-3 lista-escalonada">
        {pedidosFiltrados.length === 0 ? (
          <div className="bg-white rounded-xl p-12 text-center border border-gray-100"><ClipboardList size={48} className="mx-auto text-gray-300 mb-3" /><p className="text-gray-500">No hay pedidos{filtroEstado !== 'todos' ? ` con estado "${ESTADOS.find(e => e.value === filtroEstado)?.label}"` : ''}</p></div>
        ) : pedidosFiltrados.map((pedido) => {
          const estadoConfig = ESTADOS.find(e => e.value === pedido.estado);
          const expandido = pedidoExpandido === pedido.id;
          const esDomicilio = pedido.tipo_entrega === 'domicilio';
          const siguiente = esDomicilio ? SIGUIENTE_ESTADO_DOMICILIO[pedido.estado] : SIGUIENTE_ESTADO[pedido.estado];
          const items = pedido.items || [];
          const totalNum = parseFloat(pedido.total);

          return (
            <div key={pedido.id} className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
              {/* Header */}
              <div className="p-4 cursor-pointer hover:bg-gray-50 transition-colors" onClick={() => setPedidoExpandido(expandido ? null : pedido.id)}>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className={`w-3 h-3 rounded-full ${estadoConfig?.dot}`}></div>
                    <div>
                      <p className="font-bold text-gray-800">{pedido.numero}</p>
                      <p className="text-xs text-gray-500">{pedido.cliente_nombre} {pedido.cliente_apellido || ''}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`text-xs px-2 py-1 rounded-full font-semibold flex items-center gap-1 ${esDomicilio ? 'bg-amber-50 text-amber-700' : 'bg-gray-100 text-gray-600'}`}>
                      {esDomicilio ? <><Bike size={12} /> Domicilio</> : <><Store size={12} /> Sucursal</>}
                    </span>
                    {(pedido.horario_recogida || pedido.horario_entrega) && (() => {
                      const hr = formatearHoraRecogida((esDomicilio ? pedido.horario_entrega : pedido.horario_recogida) as string);
                      return <span className={`text-xs px-2 py-1 rounded-full ${hr.urgente ? 'bg-red-50 text-red-600 font-semibold' : 'bg-gray-100 text-gray-600'}`}><Clock size={12} className="inline mr-1" />{hr.texto}</span>;
                    })()}
                    {pedido.por_confirmar && (
                      <span className="px-3 py-1 rounded-full text-xs font-bold bg-purple-100 text-purple-700 border border-purple-200">Por confirmar</span>
                    )}
                    {riesgos[pedido.id] && (
                      <span title={`Riesgo de cancelación: ${riesgos[pedido.id].probabilidad}%`}
                        className={`text-xs px-2 py-1 rounded-full font-semibold flex items-center gap-1.5 ${ESTILO_RIESGO[riesgos[pedido.id].nivel].chip}`}>
                        <span className={`w-2 h-2 rounded-full ${ESTILO_RIESGO[riesgos[pedido.id].nivel].dot}`}></span>
                        {riesgos[pedido.id].probabilidad}%
                      </span>
                    )}
                    <span className={`px-3 py-1 rounded-full text-xs font-semibold ${estadoConfig?.color}`}>{estadoConfig?.label}</span>
                    <span className="font-bold text-pier-verde">${totalNum.toLocaleString('es-MX')}</span>
                    {expandido ? <ChevronUp size={18} className="text-gray-400" /> : <ChevronDown size={18} className="text-gray-400" />}
                  </div>
                </div>
              </div>

              {/* Detalle expandido */}
              <div className={`overflow-hidden transition-all duration-300 ${expandido ? 'max-h-[600px]' : 'max-h-0'}`}>
                <div className="px-4 pb-4 border-t border-gray-100 pt-3 space-y-3">
                  <div className="flex items-center gap-2 text-sm text-gray-600"><User size={14} /> {pedido.cliente_nombre} {pedido.cliente_apellido || ''} · {pedido.cliente_email}</div>
                  <div className="flex items-center gap-2 text-sm text-gray-600"><CreditCard size={14} /> {pedido.metodo_pago || 'Sin definir'} · Pago: {pedido.estado_pago || 'pendiente'}</div>
                  <div className="text-xs text-gray-400">Creado: {formatearFecha(pedido.created_at)}</div>

                  {riesgos[pedido.id] && (
                    <div className={`rounded-lg p-3 text-sm ${ESTILO_RIESGO[riesgos[pedido.id].nivel].caja}`}>
                      <strong>Riesgo de cancelación: {riesgos[pedido.id].probabilidad}%</strong>
                      {riesgos[pedido.id].factores.length > 0 && (
                        <span className="block text-xs mt-1">{riesgos[pedido.id].factores.join(' · ')}</span>
                      )}
                      {riesgos[pedido.id].nivel === 'alto' && (
                        <span className="block text-xs mt-1 font-semibold">Sugerencia: confirmar por teléfono antes de preparar.</span>
                      )}
                    </div>
                  )}

                  {esDomicilio && pedido.direccion_entrega && (
                    <div className="bg-blue-50 rounded-lg p-3 text-sm text-blue-800">
                      <MapPin size={14} className="inline mr-1" /> <strong>Entrega a domicilio:</strong> {pedido.direccion_entrega.calle_numero}, {pedido.direccion_entrega.colonia} ({pedido.direccion_entrega.zona})
                      {pedido.direccion_entrega.referencias && <span className="block text-xs mt-1 ml-5">{pedido.direccion_entrega.referencias}</span>}
                      <span className="block text-xs mt-1 ml-5">Envío cobrado: ${parseFloat(pedido.costo_envio).toLocaleString('es-MX')}</span>
                    </div>
                  )}
                  {esDomicilio && pedido.estado === 'listo' && (() => {
                    const min = minutosEsperando(pedido);
                    const tardado = min >= 10;
                    return (
                      <div className={`rounded-lg p-3 text-sm ${tardado ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-800'}`}>
                        <Bike size={14} className="inline mr-1" />
                        <strong>Esperando repartidor</strong> · hace {min} min{tardado ? ' — ningún repartidor lo ha aceptado' : ' (los repartidores lo ven en su panel)'}
                      </div>
                    );
                  })()}
                  {esDomicilio && pedido.repartidor_nombre && (pedido.estado === 'asignado' || pedido.estado === 'en_camino') && (
                    <div className="bg-indigo-50 rounded-lg p-3 text-sm text-indigo-800">
                      <Bike size={14} className="inline mr-1" /> <strong>Repartidor:</strong> {pedido.repartidor_nombre} {pedido.repartidor_apellido || ''}
                    </div>
                  )}
                  {pedido.por_confirmar && (
                    <div className="bg-purple-50 border border-purple-200 rounded-lg p-3 text-sm text-purple-800">
                      <AlertCircle size={14} className="inline mr-1" /> <strong>Pedido programado por confirmar:</strong> incluye productos sin stock hoy
                      {pedido.horario_recogida ? `, para recoger el ${formatearHoraRecogida(pedido.horario_recogida).texto}` : ''}.
                      Aprueba si podrán producirse para esa fecha, o rechaza para cancelarlo con reembolso automático.
                    </div>
                  )}
                  {pedido.notas && <div className="bg-amber-50 rounded-lg p-3 text-sm text-amber-800"><AlertTriangle size={14} className="inline mr-1" /> <strong>Notas:</strong> {pedido.notas}</div>}
                  {pedido.nota_cancelacion && <div className="bg-red-50 rounded-lg p-3 text-sm text-red-700"><XCircle size={14} className="inline mr-1" /> <strong>Cancelación:</strong> {pedido.nota_cancelacion}</div>}

                  {/* Items */}
                  <div className="bg-gray-50 rounded-lg p-3">
                    <p className="text-xs font-bold text-gray-500 mb-2">Productos:</p>
                    {items.map((item, idx) => (
                      <div key={idx} className="flex justify-between text-sm py-1 border-b border-gray-100 last:border-0">
                        <span className="text-gray-700">{item.nombre} ({item.tamano}) × {item.cantidad}</span>
                        <span className="font-semibold">${item.subtotal.toLocaleString('es-MX')}</span>
                      </div>
                    ))}
                    <div className="flex justify-between text-sm font-bold mt-2 pt-2 border-t border-gray-200">
                      <span>Total</span><span className="text-pier-verde">${totalNum.toLocaleString('es-MX')}</span>
                    </div>
                  </div>

                  {/* Acciones */}
                  <div className="flex flex-wrap gap-2 pt-2">
                    {pedido.por_confirmar && (
                      <>
                        <button onClick={() => aprobarPedido(pedido)}
                          className="bg-purple-600 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-purple-700 transition-colors flex items-center gap-1.5">
                          <Check size={14} /> Aprobar disponibilidad
                        </button>
                        <button onClick={() => setModalRechazar(pedido)}
                          className="border border-purple-300 text-purple-700 px-4 py-2 rounded-lg text-sm font-semibold hover:bg-purple-50 transition-colors">
                          Rechazar (con reembolso)
                        </button>
                      </>
                    )}
                    {siguiente && !pedido.por_confirmar && (
                      <button onClick={() => setModalCambioEstado({ pedido, nuevoEstado: siguiente })}
                        className="bg-pier-verde text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-pier-verde-oscuro transition-colors">
                        {pedido.estado === 'entrega_fallida' ? 'Reintentar entrega (volver a Listo)' : `Pasar a: ${ESTADOS.find(e => e.value === siguiente)?.label}`}
                      </button>
                    )}
                    {esDomicilio && pedido.estado === 'listo' && (
                      <>
                        <button onClick={() => abrirModalAsignar(pedido)}
                          className="bg-[#1a2744] text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-[#24355c] transition-colors flex items-center gap-1.5">
                          <Bike size={14} /> Asignar repartidor
                        </button>
                        <button onClick={() => avisarDemora(pedido)}
                          className="border border-amber-300 text-amber-700 px-4 py-2 rounded-lg text-sm font-semibold hover:bg-amber-50 transition-colors">
                          Avisar demora al cliente
                        </button>
                      </>
                    )}
                    {puedeCancelarse(pedido.estado) && (
                      <button onClick={() => setModalCancelar(pedido)}
                        className="border border-red-200 text-red-600 px-4 py-2 rounded-lg text-sm font-semibold hover:bg-red-50 transition-colors">
                        Cancelar pedido
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal cambiar estado */}
      {modalCambioEstado && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 anim-velo" onClick={() => setModalCambioEstado(null)}>
          <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-2xl anim-pop" onClick={e => e.stopPropagation()}>
            <h3 className="text-lg font-bold text-gray-800 mb-4">Cambiar estado del pedido</h3>
            <p className="text-gray-600 mb-2">Pedido <strong>{modalCambioEstado.pedido.numero}</strong></p>
            <p className="text-gray-600 mb-6">
              <span className={`px-2 py-1 rounded-full text-xs font-semibold ${ESTADOS.find(e => e.value === modalCambioEstado.pedido.estado)?.color}`}>{ESTADOS.find(e => e.value === modalCambioEstado.pedido.estado)?.label}</span>
              <span className="mx-2">→</span>
              <span className={`px-2 py-1 rounded-full text-xs font-semibold ${ESTADOS.find(e => e.value === modalCambioEstado.nuevoEstado)?.color}`}>{ESTADOS.find(e => e.value === modalCambioEstado.nuevoEstado)?.label}</span>
            </p>
            <div className="flex gap-3">
              <button onClick={() => setModalCambioEstado(null)} className="flex-1 py-2.5 border border-gray-200 rounded-xl font-semibold text-gray-600 hover:bg-gray-50">Cancelar</button>
              <button onClick={cambiarEstado} className="flex-1 py-2.5 bg-pier-verde text-white rounded-xl font-semibold hover:bg-pier-verde-oscuro">Confirmar</button>
            </div>
          </div>
        </div>
      )}

      {/* Modal cancelar */}
      {modalCancelar && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 anim-velo" onClick={() => { setModalCancelar(null); setNotaCancelacion(''); }}>
          <div className="bg-white rounded-2xl p-6 w-full max-w-lg shadow-2xl anim-pop" onClick={e => e.stopPropagation()}>
            <h3 className="text-lg font-bold text-red-600 mb-4 flex items-center gap-2"><XCircle size={20} /> Cancelar pedido {modalCancelar.numero}</h3>
            <div className="mb-4">
              <label className="block text-sm font-semibold text-gray-700 mb-2">Motivo de cancelación *</label>
              <textarea value={notaCancelacion} onChange={e => setNotaCancelacion(e.target.value)} rows={3} placeholder="Explica el motivo de la cancelación..."
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl text-sm focus:outline-none focus:border-red-400 resize-none" />
            </div>
            <div className="mb-4">
              <p className="text-xs font-semibold text-gray-500 mb-2">Notas rápidas:</p>
              <div className="flex flex-wrap gap-1">
                {NOTAS_RAPIDAS_CANCELACION.map((nota, i) => (
                  <button key={i} onClick={() => setNotaCancelacion(nota)} className="text-xs bg-gray-100 hover:bg-gray-200 text-gray-600 px-2 py-1 rounded-full transition-colors">{nota.substring(0, 40)}...</button>
                ))}
              </div>
            </div>
            <div className="flex gap-3">
              <button onClick={() => { setModalCancelar(null); setNotaCancelacion(''); }} className="flex-1 py-2.5 border border-gray-200 rounded-xl font-semibold text-gray-600 hover:bg-gray-50">Volver</button>
              <button onClick={cancelarPedido} className="flex-1 py-2.5 bg-red-600 text-white rounded-xl font-semibold hover:bg-red-700">Cancelar pedido</button>
            </div>
          </div>
        </div>
      )}

      {/* Modal rechazar pedido por confirmar */}
      {modalRechazar && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 anim-velo" onClick={() => { setModalRechazar(null); setMotivoRechazo(''); }}>
          <div className="bg-white rounded-2xl p-6 w-full max-w-lg shadow-2xl anim-pop" onClick={e => e.stopPropagation()}>
            <h3 className="text-lg font-bold text-purple-700 mb-1 flex items-center gap-2"><AlertCircle size={20} /> Rechazar pedido {modalRechazar.numero}</h3>
            <p className="text-sm text-gray-500 mb-4">El pedido se cancelará y se generará automáticamente la solicitud de reembolso por ${parseFloat(modalRechazar.total).toLocaleString('es-MX')}. El cliente recibirá notificación y correo.</p>
            <div className="mb-4">
              <label className="block text-sm font-semibold text-gray-700 mb-2">Motivo del rechazo *</label>
              <textarea value={motivoRechazo} onChange={e => setMotivoRechazo(e.target.value)} rows={3}
                placeholder="Ej. No tendremos ese producto disponible para la fecha solicitada..."
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl text-sm focus:outline-none focus:border-purple-400 resize-none" />
            </div>
            <div className="flex gap-3">
              <button onClick={() => { setModalRechazar(null); setMotivoRechazo(''); }} className="flex-1 py-2.5 border border-gray-200 rounded-xl font-semibold text-gray-600 hover:bg-gray-50">Volver</button>
              <button onClick={rechazarPedido} className="flex-1 py-2.5 bg-purple-600 text-white rounded-xl font-semibold hover:bg-purple-700">Rechazar y reembolsar</button>
            </div>
          </div>
        </div>
      )}

      {/* Modal asignar repartidor */}
      {modalAsignar && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 anim-velo" onClick={() => { if (!asignando) setModalAsignar(null); }}>
          <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-2xl anim-pop" onClick={e => e.stopPropagation()}>
            <h3 className="text-lg font-bold text-gray-800 mb-1 flex items-center gap-2"><Bike size={20} className="text-[#1a2744]" /> Asignar repartidor</h3>
            <p className="text-sm text-gray-500 mb-4">Pedido <strong>{modalAsignar.numero}</strong> · {modalAsignar.direccion_entrega?.colonia}</p>
            {cargandoRepartidores ? (
              <div className="flex items-center justify-center py-10"><Loader2 size={24} className="animate-spin text-[#1a2744]" /></div>
            ) : repartidores.length === 0 ? (
              <div className="py-8 text-center text-sm text-gray-400">
                No hay repartidores registrados.<br />Dirección General puede asignar el rol desde Usuarios y Roles.
              </div>
            ) : (
              <div className="space-y-2 mb-5 max-h-64 overflow-y-auto">
                {repartidores.map(r => {
                  const activas = parseInt(r.entregas_activas);
                  const seleccionado = repartidorId === r.id;
                  return (
                    <button key={r.id} onClick={() => { if (r.disponible) setRepartidorId(r.id); }} disabled={!r.disponible}
                      className={`w-full flex items-center justify-between p-3 rounded-xl border-2 text-left transition-all ${seleccionado ? 'border-[#1a2744] bg-[#1a2744]/5' : r.disponible ? 'border-gray-200 hover:border-gray-300' : 'border-gray-100 bg-gray-50 opacity-60 cursor-not-allowed'}`}>
                      <div>
                        <p className="text-sm font-bold text-gray-800">{r.nombre} {r.apellido}</p>
                        <p className="text-[11px] text-gray-500">{activas} entrega{activas !== 1 ? 's' : ''} activa{activas !== 1 ? 's' : ''}{r.telefono ? ` · ${r.telefono}` : ''}</p>
                      </div>
                      {r.disponible
                        ? (seleccionado ? <Check size={16} className="text-[#1a2744]" /> : <span className="text-[10px] bg-green-50 text-green-700 px-2 py-0.5 rounded-full font-semibold">Disponible</span>)
                        : <span className="text-[10px] bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full font-semibold">No disponible</span>}
                    </button>
                  );
                })}
              </div>
            )}
            <div className="flex gap-3">
              <button onClick={() => setModalAsignar(null)} disabled={asignando}
                className="flex-1 py-2.5 border border-gray-200 rounded-xl font-semibold text-gray-600 hover:bg-gray-50 disabled:opacity-50">Cancelar</button>
              <button onClick={asignarRepartidor} disabled={asignando || !repartidorId}
                className="flex-1 py-2.5 bg-[#1a2744] text-white rounded-xl font-semibold hover:bg-[#24355c] disabled:opacity-50 flex items-center justify-center gap-2">
                {asignando ? <><Loader2 size={14} className="animate-spin" /> Asignando...</> : 'Asignar'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 animate-fade-in-up">
          <div className={`flex items-center gap-3 px-5 py-3 rounded-xl shadow-lg border ${toast.tipo === 'exito' ? 'bg-green-50 border-green-200 text-green-800' : 'bg-red-50 border-red-200 text-red-800'}`}>
            {toast.tipo === 'exito' ? <Check size={18} /> : <AlertCircle size={18} />}
            <p className="text-sm font-medium">{toast.mensaje}</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default GestionPedidos;