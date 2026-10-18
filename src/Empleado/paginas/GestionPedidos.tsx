import { useState, useEffect, useMemo, useCallback, useRef, useId } from 'react';
import { Search, Check, ClipboardList, Clock, ChevronDown, Bike, Store, LoaderCircle } from 'lucide-react';
import { useAutoRefresh } from '../../hooks/useAutoRefresh';
import EncabezadoPagina from '../../components/admin/EncabezadoPagina';
import FranjaKpi from '../../components/admin/FranjaKpi';
import Insignia, { type TonoInsignia } from '../../components/admin/Insignia';
import Boton from '../../components/admin/Boton';
import Aviso, { type TonoAviso } from '../../components/admin/Aviso';
import Dialogo from '../../components/admin/Dialogo';
import EstadoVacio from '../../components/admin/EstadoVacio';
import { clasesTabla } from '../../components/admin/clasesTabla';

// Pedidos en línea (compartida por dirección, gerencia y empleado). Toma el
// acento del panel que la muestra (contrato Diseno_Panel_Direccion.md §1).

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

const TONO_RIESGO: Record<RiesgoPedido['nivel'], { insignia: TonoInsignia; aviso: TonoAviso }> = {
  bajo: { insignia: 'positivo', aviso: 'info' },
  medio: { insignia: 'aviso', aviso: 'aviso' },
  alto: { insignia: 'peligro', aviso: 'error' },
};

// Color solo para el estado (contrato §1): ámbar lo que espera, oliva lo
// listo, rojo lo cancelado o fallido; lo demás en neutro
const ESTADOS: { value: EstadoPedido; label: string; tono: TonoInsignia }[] = [
  { value: 'pendiente', label: 'Pendiente', tono: 'aviso' },
  { value: 'en_preparacion', label: 'En preparación', tono: 'neutro' },
  { value: 'listo', label: 'Listo', tono: 'positivo' },
  { value: 'asignado', label: 'Asignado a repartidor', tono: 'neutro' },
  { value: 'en_camino', label: 'En camino', tono: 'neutro' },
  { value: 'entregado', label: 'Entregado', tono: 'neutro' },
  { value: 'entrega_fallida', label: 'Entrega fallida', tono: 'peligro' },
  { value: 'completado', label: 'Completado', tono: 'neutro' },
  { value: 'cancelado', label: 'Cancelado', tono: 'peligro' },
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

const PESOS = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' });
const pesos = (n: number) => PESOS.format(Number.isFinite(n) ? n : 0);

const SUBTITULO = 'Pedidos en línea para recoger y a domicilio.';
const CAMPO = 'h-9 w-full min-w-0 rounded-lg border border-stone-300 bg-white px-3 text-sm text-stone-900 placeholder:text-stone-400 focus:border-acento focus:outline-none focus:ring-1 focus:ring-acento';
const AREA = 'w-full resize-none rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 focus:border-acento focus:outline-none focus:ring-1 focus:ring-acento';
const ETIQUETA = 'mb-1.5 block text-sm font-medium text-stone-700';
const DT = 'text-xs text-stone-500';
const DD = 'mt-0.5 text-stone-900';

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
  const idNotaCancelacion = useId();
  const idMotivoRechazo = useId();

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

  const cerrarCancelar = () => { setModalCancelar(null); setNotaCancelacion(''); };
  const cerrarRechazar = () => { setModalRechazar(null); setMotivoRechazo(''); };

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

  const estadoDe = (valor: string) => ESTADOS.find(e => e.value === valor);

  if (cargando) {
    return (
      <div className="space-y-6">
        <EncabezadoPagina titulo="Pedidos" subtitulo={SUBTITULO} />
        <FranjaKpi cifras={[]} cargando celdasCargando={5} etiqueta="Pedidos por estado" />
        <div className="tarjeta-admin divide-y divide-stone-100" aria-hidden="true">
          {[0, 1, 2, 3].map(i => (
            <div key={i} className="flex items-center justify-between gap-4 px-5 py-4">
              <div className="space-y-2">
                <div className="h-4 w-28 rounded bg-stone-100" />
                <div className="h-3 w-40 rounded bg-stone-100" />
              </div>
              <div className="h-5 w-20 rounded bg-stone-100" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  const estadoFiltrado = filtroEstado !== 'todos' ? estadoDe(filtroEstado)?.label : undefined;

  return (
    <div className="space-y-6">
      <EncabezadoPagina titulo="Pedidos" subtitulo={SUBTITULO} />

      <FranjaKpi
        etiqueta="Pedidos por estado"
        cifras={[
          { etiqueta: 'Pendientes', valor: String(stats.pendientes) },
          { etiqueta: 'Por confirmar', valor: String(stats.por_confirmar) },
          { etiqueta: 'Listos', valor: String(stats.listos) },
          { etiqueta: 'En reparto', valor: String(stats.en_reparto) },
          { etiqueta: 'Completados', valor: String(stats.completados) },
        ]}
      />

      {/* Búsqueda y filtros */}
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative min-w-0 flex-1">
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" aria-hidden="true" />
          <input
            type="search"
            aria-label="Buscar por número o cliente"
            placeholder="Buscar por número o cliente"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            className={`${CAMPO} pl-9`}
          />
        </div>
        <select
          aria-label="Filtrar por estado"
          value={filtroEstado}
          onChange={(e) => setFiltroEstado(e.target.value)}
          className={`${CAMPO} cursor-pointer sm:w-56`}
        >
          <option value="todos">Todos los estados</option>
          {ESTADOS.map(e => <option key={e.value} value={e.value}>{e.label}</option>)}
        </select>
      </div>

      {/* Lista de pedidos */}
      <div className="tarjeta-admin overflow-hidden">
        {pedidosFiltrados.length === 0 ? (
          <EstadoVacio
            icono={ClipboardList}
            titulo={`No hay pedidos${estadoFiltrado ? ` con estado «${estadoFiltrado}»` : ''}`}
            descripcion={busqueda ? 'Revisa el número o el nombre que buscaste.' : undefined}
          />
        ) : (
          <ul className="divide-y divide-stone-100">
            {pedidosFiltrados.map((pedido) => {
              const estadoConfig = estadoDe(pedido.estado);
              const expandido = pedidoExpandido === pedido.id;
              const esDomicilio = pedido.tipo_entrega === 'domicilio';
              const siguiente = esDomicilio ? SIGUIENTE_ESTADO_DOMICILIO[pedido.estado] : SIGUIENTE_ESTADO[pedido.estado];
              const items = pedido.items || [];
              const totalNum = parseFloat(pedido.total);
              const riesgo = riesgos[pedido.id];
              const horario = esDomicilio ? pedido.horario_entrega : pedido.horario_recogida;
              const hr = horario ? formatearHoraRecogida(horario) : null;
              const idDetalle = `pedido-detalle-${pedido.id}`;

              return (
                <li key={pedido.id}>
                  {/* Encabezado: abre y cierra el detalle */}
                  <button
                    type="button"
                    onClick={() => setPedidoExpandido(expandido ? null : pedido.id)}
                    aria-expanded={expandido}
                    aria-controls={idDetalle}
                    className="flex w-full flex-col gap-2.5 px-4 py-3 text-left transition-colors hover:bg-stone-50 sm:flex-row sm:items-center sm:gap-4 sm:px-5"
                  >
                    <span className="block min-w-0 sm:w-44 sm:flex-shrink-0">
                      <span className="block text-sm font-semibold text-stone-900">{pedido.numero}</span>
                      <span className="block truncate text-xs text-stone-500">{pedido.cliente_nombre} {pedido.cliente_apellido || ''}</span>
                    </span>
                    <span className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
                      <Insignia tono={estadoConfig?.tono}>{estadoConfig?.label ?? pedido.estado}</Insignia>
                      <Insignia>
                        {esDomicilio
                          ? <><Bike size={12} aria-hidden="true" /> Domicilio</>
                          : <><Store size={12} aria-hidden="true" /> Recoger</>}
                      </Insignia>
                      {hr && (
                        <Insignia tono={hr.urgente ? 'aviso' : 'neutro'}>
                          <Clock size={12} aria-hidden="true" /> {hr.texto}
                        </Insignia>
                      )}
                      {pedido.por_confirmar && <Insignia tono="aviso">Por confirmar</Insignia>}
                      {riesgo && (
                        <Insignia tono={TONO_RIESGO[riesgo.nivel].insignia}>Riesgo {riesgo.probabilidad}%</Insignia>
                      )}
                    </span>
                    <span className="flex items-center justify-between gap-3 sm:justify-end">
                      <span className="text-sm font-semibold tabular-nums text-stone-900">{pesos(totalNum)}</span>
                      <ChevronDown size={18} className={`text-stone-400 ${expandido ? 'rotate-180' : ''}`} aria-hidden="true" />
                    </span>
                  </button>

                  {/* Detalle */}
                  {expandido && (
                    <div id={idDetalle} className="space-y-4 border-t border-stone-100 bg-stone-50/60 px-4 py-4 sm:px-5">
                      <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
                        <div className="min-w-0">
                          <dt className={DT}>Cliente</dt>
                          <dd className={`${DD} break-words`}>{pedido.cliente_nombre} {pedido.cliente_apellido || ''} · {pedido.cliente_email}</dd>
                        </div>
                        <div className="min-w-0">
                          <dt className={DT}>Pago</dt>
                          <dd className={DD}>{pedido.metodo_pago || 'Sin definir'} · {pedido.estado_pago || 'pendiente'}</dd>
                        </div>
                        <div className="min-w-0">
                          <dt className={DT}>Creado</dt>
                          <dd className={DD}>{formatearFecha(pedido.created_at)}</dd>
                        </div>
                        {esDomicilio && pedido.direccion_entrega && (
                          <div className="min-w-0 sm:col-span-2">
                            <dt className={DT}>Entrega a domicilio</dt>
                            <dd className={DD}>
                              {pedido.direccion_entrega.calle_numero}, {pedido.direccion_entrega.colonia} ({pedido.direccion_entrega.zona})
                              {pedido.direccion_entrega.referencias && (
                                <span className="block text-stone-600">{pedido.direccion_entrega.referencias}</span>
                              )}
                              <span className="block text-stone-600">Envío cobrado: {pesos(parseFloat(pedido.costo_envio))}</span>
                            </dd>
                          </div>
                        )}
                        {esDomicilio && pedido.repartidor_nombre && (pedido.estado === 'asignado' || pedido.estado === 'en_camino') && (
                          <div className="min-w-0">
                            <dt className={DT}>Repartidor</dt>
                            <dd className={DD}>{pedido.repartidor_nombre} {pedido.repartidor_apellido || ''}</dd>
                          </div>
                        )}
                      </dl>

                      {riesgo && (
                        <Aviso tono={TONO_RIESGO[riesgo.nivel].aviso} titulo={`Riesgo de cancelación: ${riesgo.probabilidad}%`}>
                          {riesgo.factores.length > 0 && <span className="block">{riesgo.factores.join(' · ')}</span>}
                          {riesgo.nivel === 'alto' && (
                            <span className="block font-medium">Sugerencia: confirmar por teléfono antes de preparar.</span>
                          )}
                        </Aviso>
                      )}
                      {esDomicilio && pedido.estado === 'listo' && (() => {
                        const min = minutosEsperando(pedido);
                        const tardado = min >= 10;
                        return (
                          <Aviso tono={tardado ? 'error' : 'aviso'} titulo="Esperando repartidor">
                            Hace {min} min{tardado ? ': ningún repartidor lo ha aceptado.' : ' (los repartidores lo ven en su panel).'}
                          </Aviso>
                        );
                      })()}
                      {pedido.por_confirmar && (
                        <Aviso tono="aviso" titulo="Pedido programado por confirmar">
                          Incluye productos sin stock hoy
                          {pedido.horario_recogida ? `, para recoger el ${formatearHoraRecogida(pedido.horario_recogida).texto}` : ''}.
                          Aprueba si podrán producirse para esa fecha, o rechaza para cancelarlo con reembolso automático.
                        </Aviso>
                      )}
                      {pedido.notas && <Aviso tono="aviso" titulo="Notas">{pedido.notas}</Aviso>}
                      {pedido.nota_cancelacion && <Aviso tono="error" titulo="Motivo de cancelación">{pedido.nota_cancelacion}</Aviso>}

                      {/* Productos */}
                      <div className={clasesTabla.contenedor}>
                        <table className={clasesTabla.tabla}>
                          <thead className={clasesTabla.cabecera}>
                            <tr>
                              <th scope="col" className={clasesTabla.th}>Producto</th>
                              <th scope="col" className={clasesTabla.thNumero}>Cantidad</th>
                              <th scope="col" className={clasesTabla.thNumero}>Subtotal</th>
                            </tr>
                          </thead>
                          <tbody className={clasesTabla.cuerpo}>
                            {items.map((item, idx) => (
                              <tr key={idx}>
                                <td className={clasesTabla.td}>
                                  {item.nombre} <span className="text-stone-500">({item.tamano})</span>
                                </td>
                                <td className={clasesTabla.tdNumero}>{item.cantidad}</td>
                                <td className={clasesTabla.tdNumero}>{pesos(item.subtotal)}</td>
                              </tr>
                            ))}
                          </tbody>
                          <tfoot className="border-t border-stone-200">
                            <tr>
                              <th scope="row" colSpan={2} className="px-4 py-2.5 text-left text-sm font-semibold text-stone-900">Total</th>
                              <td className="whitespace-nowrap px-4 py-2.5 text-right text-sm font-semibold tabular-nums text-stone-900">{pesos(totalNum)}</td>
                            </tr>
                          </tfoot>
                        </table>
                      </div>

                      {/* Acciones */}
                      <div className="flex flex-wrap gap-2">
                        {pedido.por_confirmar && (
                          <>
                            <Boton icono={Check} onClick={() => aprobarPedido(pedido)}>Aprobar disponibilidad</Boton>
                            <Boton variante="secundario" onClick={() => setModalRechazar(pedido)}>Rechazar (con reembolso)</Boton>
                          </>
                        )}
                        {siguiente && !pedido.por_confirmar && (
                          <Boton onClick={() => setModalCambioEstado({ pedido, nuevoEstado: siguiente })}>
                            {pedido.estado === 'entrega_fallida' ? 'Reintentar entrega (volver a Listo)' : `Pasar a: ${estadoDe(siguiente)?.label}`}
                          </Boton>
                        )}
                        {esDomicilio && pedido.estado === 'listo' && (
                          <>
                            <Boton icono={Bike} onClick={() => abrirModalAsignar(pedido)}>Asignar repartidor</Boton>
                            <Boton variante="secundario" onClick={() => avisarDemora(pedido)}>Avisar demora al cliente</Boton>
                          </>
                        )}
                        {puedeCancelarse(pedido.estado) && (
                          <Boton variante="secundario" onClick={() => setModalCancelar(pedido)}>Cancelar pedido</Boton>
                        )}
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Cambiar estado */}
      <Dialogo
        abierto={modalCambioEstado !== null}
        alCerrar={() => setModalCambioEstado(null)}
        titulo="Cambiar estado del pedido"
        descripcion={modalCambioEstado ? `Pedido ${modalCambioEstado.pedido.numero}` : undefined}
        tamano="sm"
        pie={
          <>
            <Boton variante="secundario" onClick={() => setModalCambioEstado(null)}>Cancelar</Boton>
            <Boton onClick={cambiarEstado}>Confirmar</Boton>
          </>
        }
      >
        {modalCambioEstado && (
          <p className="flex flex-wrap items-center gap-2">
            <Insignia tono={estadoDe(modalCambioEstado.pedido.estado)?.tono}>{estadoDe(modalCambioEstado.pedido.estado)?.label}</Insignia>
            <span aria-hidden="true">→</span>
            <span className="sr-only">pasa a</span>
            <Insignia tono={estadoDe(modalCambioEstado.nuevoEstado)?.tono}>{estadoDe(modalCambioEstado.nuevoEstado)?.label}</Insignia>
          </p>
        )}
      </Dialogo>

      {/* Cancelar */}
      <Dialogo
        abierto={modalCancelar !== null}
        alCerrar={cerrarCancelar}
        titulo={`Cancelar pedido ${modalCancelar?.numero ?? ''}`}
        pie={
          <>
            <Boton variante="secundario" onClick={cerrarCancelar}>Volver</Boton>
            <Boton variante="peligro" onClick={cancelarPedido}>Cancelar pedido</Boton>
          </>
        }
      >
        <label htmlFor={idNotaCancelacion} className={ETIQUETA}>Motivo de cancelación</label>
        <textarea
          id={idNotaCancelacion}
          value={notaCancelacion}
          onChange={e => setNotaCancelacion(e.target.value)}
          rows={3}
          placeholder="Explica el motivo de la cancelación…"
          className={AREA}
        />
        <p className="mt-1 text-xs text-stone-500">Mínimo 5 caracteres.</p>
        <p className="mt-4 text-sm font-medium text-stone-700">Notas rápidas</p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {NOTAS_RAPIDAS_CANCELACION.map((nota, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setNotaCancelacion(nota)}
              title={nota}
              className="rounded-md border border-stone-200 bg-white px-2 py-1 text-left text-xs text-stone-600 transition-colors hover:bg-stone-50 hover:text-stone-900"
            >
              {nota.substring(0, 40)}…
            </button>
          ))}
        </div>
      </Dialogo>

      {/* Rechazar pedido por confirmar */}
      <Dialogo
        abierto={modalRechazar !== null}
        alCerrar={cerrarRechazar}
        titulo={`Rechazar pedido ${modalRechazar?.numero ?? ''}`}
        descripcion={modalRechazar
          ? `El pedido se cancelará y se generará automáticamente la solicitud de reembolso por ${pesos(parseFloat(modalRechazar.total))}. El cliente recibirá notificación y correo.`
          : undefined}
        pie={
          <>
            <Boton variante="secundario" onClick={cerrarRechazar}>Volver</Boton>
            <Boton variante="peligro" onClick={rechazarPedido}>Rechazar y reembolsar</Boton>
          </>
        }
      >
        <label htmlFor={idMotivoRechazo} className={ETIQUETA}>Motivo del rechazo</label>
        <textarea
          id={idMotivoRechazo}
          value={motivoRechazo}
          onChange={e => setMotivoRechazo(e.target.value)}
          rows={3}
          placeholder="Ej. No tendremos ese producto disponible para la fecha solicitada…"
          className={AREA}
        />
        <p className="mt-1 text-xs text-stone-500">Mínimo 5 caracteres.</p>
      </Dialogo>

      {/* Asignar repartidor */}
      <Dialogo
        abierto={modalAsignar !== null}
        alCerrar={() => setModalAsignar(null)}
        bloqueado={asignando}
        titulo="Asignar repartidor"
        descripcion={modalAsignar
          ? `Pedido ${modalAsignar.numero}${modalAsignar.direccion_entrega?.colonia ? ` · ${modalAsignar.direccion_entrega.colonia}` : ''}`
          : undefined}
        pie={
          <>
            <Boton variante="secundario" onClick={() => setModalAsignar(null)} disabled={asignando}>Cancelar</Boton>
            <Boton onClick={asignarRepartidor} disabled={!repartidorId} cargando={asignando}>
              {asignando ? 'Asignando…' : 'Asignar'}
            </Boton>
          </>
        }
      >
        {cargandoRepartidores ? (
          <div className="flex justify-center py-10" role="status">
            <LoaderCircle size={24} className="animate-spin text-stone-400" aria-hidden="true" />
            <span className="sr-only">Cargando repartidores…</span>
          </div>
        ) : repartidores.length === 0 ? (
          <EstadoVacio
            titulo="No hay repartidores registrados"
            descripcion="Dirección General puede asignar el rol desde Usuarios y roles."
          />
        ) : (
          <ul className="space-y-2">
            {repartidores.map(r => {
              const activas = parseInt(r.entregas_activas);
              const seleccionado = repartidorId === r.id;
              return (
                <li key={r.id}>
                  <button
                    type="button"
                    onClick={() => { if (r.disponible) setRepartidorId(r.id); }}
                    disabled={!r.disponible}
                    aria-pressed={seleccionado}
                    className={`flex w-full items-center justify-between gap-3 rounded-lg border px-3 py-2.5 text-left transition-colors ${
                      seleccionado
                        ? 'border-acento bg-acento/5'
                        : r.disponible
                          ? 'border-stone-200 hover:bg-stone-50'
                          : 'cursor-not-allowed border-stone-200 bg-stone-50 opacity-60'
                    }`}
                  >
                    <span className="min-w-0">
                      <span className="block text-sm font-medium text-stone-900">{r.nombre} {r.apellido}</span>
                      <span className="block text-xs text-stone-500">
                        {activas} entrega{activas !== 1 ? 's' : ''} activa{activas !== 1 ? 's' : ''}{r.telefono ? ` · ${r.telefono}` : ''}
                      </span>
                    </span>
                    {r.disponible
                      ? (seleccionado
                        ? <Check size={16} className="flex-shrink-0 text-acento" aria-hidden="true" />
                        : <Insignia tono="positivo">Disponible</Insignia>)
                      : <Insignia>No disponible</Insignia>}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </Dialogo>

      {/* Toast */}
      {toast && (
        <Aviso flotante tono={toast.tipo === 'exito' ? 'exito' : 'error'} alCerrar={() => setToast(null)}>
          {toast.mensaje}
        </Aviso>
      )}
    </div>
  );
};

export default GestionPedidos;
