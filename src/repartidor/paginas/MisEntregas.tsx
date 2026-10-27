import { useState, useEffect, useCallback } from 'react';
import {
  Bike, MapPin, Phone, MessageCircle, Navigation, Clock, Check,
  AlertTriangle, Camera, Loader2, Package, X, RefreshCw, LocateFixed
} from 'lucide-react';
import { useAutoRefresh } from '../../hooks/useAutoRefresh';
import { geolocalizacionDisponible, pedirUbicacion, useUbicacionActual } from '../../hooks/useUbicacionActual';
import { distanciaKm, enlaceRuta, formatoDistancia } from '../../utils/geolocalizacion';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

interface DireccionEntrega {
  alias: string;
  calle_numero: string;
  colonia: string;
  referencias: string | null;
  telefono: string | null;
  zona: string;
  lat: string | null;
  lng: string | null;
}

interface Entrega {
  id: number;
  pedido_id: number;
  estado: 'asignada' | 'en_camino' | 'entregada' | 'fallida';
  asignado_at: string;
  salio_at: string | null;
  finalizado_at: string | null;
  evidencia_url: string | null;
  recibio_nombre: string | null;
  motivo_fallo: string | null;
  numero: string;
  total: string;
  costo_envio: string;
  metodo_pago: string | null;
  notas: string | null;
  direccion_entrega: DireccionEntrega | null;
  horario_entrega: string | null;
  cliente_nombre: string;
  cliente_apellido: string;
  cliente_telefono: string | null;
}

interface PedidoDisponible {
  pedido_id: number;
  numero: string;
  total: string;
  costo_envio: string;
  notas: string | null;
  direccion_entrega: DireccionEntrega | null;
  horario_entrega: string | null;
  updated_at: string;
  cliente_nombre: string;
  cliente_apellido: string;
}

interface RespuestaMisEntregas {
  success?: boolean;
  message?: string;
  entregas?: Entrega[];
}

interface RespuestaDisponibles {
  success?: boolean;
  message?: string;
  pedidos?: PedidoDisponible[];
}

const ESTADO_CHIP: Record<Entrega['estado'], { label: string; color: string }> = {
  asignada: { label: 'Asignada', color: 'bg-blue-50 text-blue-700' },
  en_camino: { label: 'En camino', color: 'bg-amber-50 text-amber-700' },
  entregada: { label: 'Entregada', color: 'bg-green-50 text-green-700' },
  fallida: { label: 'Fallida', color: 'bg-red-50 text-red-700' },
};

const MisEntregas = () => {
  // null = todavía sin una carga buena: sin datos no se pintan contadores en 0
  // ni listas vacías que parezcan verdad (contrato Diseno_PWA.md §3.4)
  const [entregas, setEntregas] = useState<Entrega[] | null>(null);
  const [disponibles, setDisponibles] = useState<PedidoDisponible[] | null>(null);
  const [cargando, setCargando] = useState(true);
  const [procesando, setProcesando] = useState(false);
  /** Error de la última carga (con el mensaje del servidor o del service worker) */
  const [errorCarga, setErrorCarga] = useState('');
  /** Error de una acción (aceptar, cambiar estado, avisar llegada) */
  const [error, setError] = useState('');
  const [modalEntregar, setModalEntregar] = useState<Entrega | null>(null);
  const [modalFallo, setModalFallo] = useState<Entrega | null>(null);
  const [recibioNombre, setRecibioNombre] = useState('');
  const [motivoFallo, setMotivoFallo] = useState('');
  const [evidenciaFile, setEvidenciaFile] = useState<File | null>(null);
  const [llegueAvisado, setLlegueAvisado] = useState<number[]>([]);

  const authHeaders = useCallback(() => ({
    'Authorization': `Bearer ${localStorage.getItem('pierreposteria_token')}`,
    'Content-Type': 'application/json',
  }), []);

  // Una carga que falla conserva lo último que se vio y avisa por qué
  const cargarEntregas = useCallback(async () => {
    let fallo = '';
    try {
      const [misRes, dispRes] = await Promise.all([
        fetch(`${API_URL}/api/entregas/mis-entregas`, { headers: authHeaders() }),
        fetch(`${API_URL}/api/entregas/disponibles`, { headers: authHeaders() }),
      ]);
      const misData = (await misRes.json()) as RespuestaMisEntregas;
      const dispData = (await dispRes.json()) as RespuestaDisponibles;
      if (misData.success && Array.isArray(misData.entregas)) setEntregas(misData.entregas);
      else fallo = misData.message || 'Error al cargar entregas';
      if (dispData.success && Array.isArray(dispData.pedidos)) setDisponibles(dispData.pedidos);
      else fallo ||= dispData.message || 'No se pudieron cargar los pedidos disponibles';
    } catch { fallo = 'Error de conexión'; }
    finally { setCargando(false); }
    setErrorCarga(fallo);
  }, [authHeaders]);

  const reintentar = () => {
    setCargando(true);
    void cargarEntregas();
  };

  const aceptarPedido = async (pedido: PedidoDisponible) => {
    setProcesando(true);
    setError('');
    try {
      const res = await fetch(`${API_URL}/api/entregas/aceptar`, {
        method: 'POST', headers: authHeaders(),
        body: JSON.stringify({ pedido_id: pedido.pedido_id }),
      });
      const data = await res.json();
      if (!data.success) setError(data.message || 'No se pudo aceptar el pedido');
      await cargarEntregas();
    } catch { setError('Error de conexión'); }
    finally { setProcesando(false); }
  };

  useEffect(() => {
    cargarEntregas();
  }, [cargarEntregas]);

  // Datos al momento: el pool y las entregas se refrescan solos
  useAutoRefresh(cargarEntregas, 15000);

  const cambiarEstado = async (entrega: Entrega, estado: 'en_camino' | 'entregada' | 'fallida', extras: Record<string, string> = {}) => {
    setProcesando(true);
    setError('');
    try {
      const res = await fetch(`${API_URL}/api/entregas/${entrega.id}/estado`, {
        method: 'PUT', headers: authHeaders(),
        body: JSON.stringify({ estado, ...extras }),
      });
      const data = await res.json();
      if (data.success) {
        await cargarEntregas();
        setModalEntregar(null);
        setModalFallo(null);
        setRecibioNombre('');
        setMotivoFallo('');
        setEvidenciaFile(null);
      } else {
        setError(data.message || 'Error al actualizar');
      }
    } catch { setError('Error de conexión'); }
    finally { setProcesando(false); }
  };

  // "Llegué al domicilio": avisa al cliente (notificación + email) sin cambiar estado
  const avisarLlegada = async (entrega: Entrega) => {
    setProcesando(true);
    setError('');
    try {
      const res = await fetch(`${API_URL}/api/entregas/${entrega.id}/llegue`, {
        method: 'POST', headers: authHeaders(),
      });
      const data = await res.json();
      if (data.success) setLlegueAvisado(prev => [...prev, entrega.id]);
      else setError(data.message || 'No se pudo avisar al cliente');
    } catch { setError('Error de conexión'); }
    finally { setProcesando(false); }
  };

  const confirmarEntrega = async () => {
    if (!modalEntregar || !recibioNombre.trim()) return;
    setProcesando(true);
    setError('');
    let evidenciaUrl = '';
    try {
      if (evidenciaFile) {
        const formData = new FormData();
        formData.append('imagenes', evidenciaFile);
        formData.append('tipo', 'entregas');
        const upRes = await fetch(`${API_URL}/api/upload/imagenes`, {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${localStorage.getItem('pierreposteria_token')}` },
          body: formData,
        });
        const upData = await upRes.json();
        if (upData.success && upData.imagenes.length > 0) {
          evidenciaUrl = upData.imagenes[0].url;
        }
      }
    } catch {
      // La evidencia es deseable pero no debe bloquear la entrega
    }
    await cambiarEstado(modalEntregar, 'entregada', {
      recibio_nombre: recibioNombre.trim(),
      ...(evidenciaUrl ? { evidencia_url: evidenciaUrl } : {}),
    });
  };

  // Con coordenadas GPS el mapa abre en el punto exacto; sin ellas, busca por texto
  const mapsUrl = (d: DireccionEntrega) => d.lat && d.lng
    ? `https://www.google.com/maps/search/?api=1&query=${d.lat},${d.lng}`
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${d.calle_numero}, ${d.colonia}, Huejutla de Reyes, Hidalgo`)}`;

  // Ubicación del repartidor (sensor GPS): solo cuando toca «Usar mi ubicación».
  // Con ella cada entrega dice a cuántos km está y «Ruta» la traza desde ahí.
  const ubicacion = useUbicacionActual();
  const posicion = ubicacion.tipo === 'lista' ? ubicacion.posicion : null;
  const puntoDe = (d: DireccionEntrega) => {
    const lat = Number(d.lat);
    const lng = Number(d.lng);
    return d.lat && d.lng && Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : null;
  };
  const rutaUrl = (d: DireccionEntrega) => posicion
    ? enlaceRuta(posicion, puntoDe(d) ?? `${d.calle_numero}, ${d.colonia}, Huejutla de Reyes, Hidalgo`)
    : mapsUrl(d);

  const formatHora = (iso: string | null) => iso
    ? new Date(iso).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })
    : '—';

  const activas = (entregas ?? []).filter(e => e.estado === 'asignada' || e.estado === 'en_camino');
  const terminadas = (entregas ?? []).filter(e => e.estado === 'entregada' || e.estado === 'fallida');
  // Solo se cuenta lo que sí se cargó
  const resumen = [
    ...(disponibles ? [`${disponibles.length} disponible${disponibles.length !== 1 ? 's' : ''}`] : []),
    `${activas.length} activa${activas.length !== 1 ? 's' : ''}`,
    `${terminadas.length} terminada${terminadas.length !== 1 ? 's' : ''} hoy`,
  ].join(' · ');

  if (cargando) {
    return <div className="flex items-center justify-center py-20"><Loader2 size={32} className="animate-spin text-[#1a2744]" /></div>;
  }

  return (
    <div className="max-w-3xl space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-800">Mis Entregas</h1>
          {entregas && <p className="text-xs text-gray-500">{resumen}</p>}
        </div>
        <button onClick={reintentar} aria-label="Actualizar entregas" className="p-2.5 bg-white border border-gray-200 rounded-xl text-gray-500 hover:text-[#1a2744] transition-colors">
          <RefreshCw size={18} />
        </button>
      </div>

      {/* Sin ninguna carga buena: el motivo y Reintentar, sin listas vacías */}
      {!entregas && (
        <div role="alert" className="flex flex-col gap-3 bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-xl text-sm sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-semibold">No pudimos cargar tus entregas</p>
            <p className="mt-0.5 flex items-start gap-2"><AlertTriangle size={16} className="mt-0.5 flex-shrink-0" /> {errorCarga || 'Error de conexión'}</p>
          </div>
          <button onClick={reintentar}
            className="self-start sm:self-center flex-shrink-0 px-4 py-2 bg-white border border-red-200 rounded-xl font-semibold text-red-800 hover:bg-red-100 transition-colors">
            Reintentar
          </button>
        </div>
      )}

      {/* Con datos a la vista, un refresco fallido solo se avisa */}
      {entregas && errorCarga && (
        <div role="status" className="flex items-center gap-2 bg-amber-50 border border-amber-200 text-amber-800 px-4 py-3 rounded-xl text-sm">
          <AlertTriangle size={16} className="flex-shrink-0" /> {errorCarga}
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-xl text-sm">
          <AlertTriangle size={16} /> {error}
        </div>
      )}

      {/* Pool de pedidos listos sin repartidor: el primero que acepta se lo queda */}
      {disponibles && disponibles.length > 0 && (
        <div>
          <h2 className="text-sm font-bold text-amber-600 mb-2 flex items-center gap-1.5">
            <Package size={14} /> Pedidos disponibles
          </h2>
          <div className="space-y-2">
            {disponibles.map(p => (
              <div key={p.pedido_id} className="bg-white rounded-2xl border-2 border-amber-200 shadow-sm p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-gray-800">#{p.numero}</span>
                  <span className="text-xs text-gray-500 flex items-center gap-1"><Clock size={12} />Entrega: {formatHora(p.horario_entrega)}</span>
                </div>
                {p.direccion_entrega && (
                  <p className="text-sm text-gray-600 flex items-start gap-1.5">
                    <MapPin size={14} className="text-amber-500 mt-0.5 flex-shrink-0" />
                    {p.direccion_entrega.colonia} · {p.direccion_entrega.zona}
                  </p>
                )}
                <button onClick={() => aceptarPedido(p)} disabled={procesando}
                  className="w-full py-3 bg-amber-500 text-white rounded-xl font-bold text-sm hover:bg-amber-600 transition-colors disabled:opacity-50 flex items-center justify-center gap-2">
                  <Check size={15} /> Aceptar entrega
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {entregas && activas.length === 0 && (
        <div className="bg-white rounded-2xl border border-gray-100 py-14 text-center">
          <Bike size={44} className="mx-auto text-gray-300 mb-3" />
          <p className="font-semibold text-gray-500">Sin entregas activas</p>
          <p className="text-xs text-gray-400 mt-1">Cuando te asignen un pedido aparecerá aquí.</p>
        </div>
      )}

      {/* Rutas desde la ubicación actual del repartidor (GPS) */}
      {geolocalizacionDisponible && activas.length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm px-4 py-3">
          {posicion ? (
            <p role="status" className="text-sm text-gray-700 flex items-center gap-2">
              <LocateFixed size={16} className="text-[#1a2744] flex-shrink-0" />
              Rutas desde tu ubicación actual
              {ubicacion.tipo === 'lista' && <span className="text-xs text-gray-500">(±{ubicacion.precisionM} m)</span>}
            </p>
          ) : (
            <>
              <button onClick={pedirUbicacion} disabled={ubicacion.tipo === 'buscando'}
                className="w-full py-2.5 bg-[#1a2744] text-white rounded-xl font-semibold text-sm hover:bg-[#24365c] transition-colors disabled:opacity-60 flex items-center justify-center gap-2">
                {ubicacion.tipo === 'buscando' ? <Loader2 size={16} className="animate-spin" /> : <LocateFixed size={16} />}
                {ubicacion.tipo === 'buscando' ? 'Buscando tu ubicación…' : 'Usar mi ubicación para las rutas'}
              </button>
              {ubicacion.tipo === 'error' && <p role="alert" className="text-xs text-amber-700 mt-2">{ubicacion.mensaje}</p>}
            </>
          )}
        </div>
      )}

      {activas.map(e => {
        const chip = ESTADO_CHIP[e.estado];
        const d = e.direccion_entrega;
        const punto = d ? puntoDe(d) : null;
        const km = posicion && punto ? distanciaKm(posicion, punto) : null;
        return (
          <div key={e.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Package size={16} className="text-[#1a2744]" />
                  <span className="font-bold text-gray-800">#{e.numero}</span>
                </div>
                <span className={`text-[11px] px-2.5 py-1 rounded-full font-bold ${chip.color}`}>{chip.label}</span>
              </div>

              <div className="flex items-center gap-4 text-xs text-gray-500">
                <span className="flex items-center gap-1"><Clock size={12} />Entrega: {formatHora(e.horario_entrega)}</span>
                <span className="font-semibold text-green-700">Pagado en línea · ${parseFloat(e.total).toLocaleString('es-MX')}</span>
              </div>

              {d && (
                <div className="bg-gray-50 rounded-xl p-3">
                  <p className="text-sm font-semibold text-gray-800 flex items-start gap-1.5">
                    <MapPin size={14} className="text-[#1a2744] mt-0.5 flex-shrink-0" />
                    {d.calle_numero}, {d.colonia}
                  </p>
                  {d.referencias && <p className="text-xs text-gray-500 mt-1 ml-5">{d.referencias}</p>}
                  {km !== null && <p className="text-xs font-semibold text-[#1a2744] mt-1 ml-5">A {formatoDistancia(km)} de ti</p>}
                </div>
              )}

              <p className="text-xs text-gray-500">
                Cliente: <span className="font-semibold text-gray-700">{e.cliente_nombre} {e.cliente_apellido}</span>
              </p>
              {e.notas && <p className="text-xs text-amber-700 bg-amber-50 rounded-lg px-3 py-2">Nota: {e.notas}</p>}

              {/* Acciones de contacto y navegación */}
              <div className="grid grid-cols-3 gap-2">
                {d && (
                  <a href={rutaUrl(d)} target="_blank" rel="noopener noreferrer"
                    className="flex items-center justify-center gap-1.5 py-2.5 bg-gray-100 rounded-xl text-xs font-semibold text-gray-700 hover:bg-gray-200 transition-colors">
                    <Navigation size={14} /> {posicion ? 'Ruta' : 'Mapa'}
                  </a>
                )}
                {(d?.telefono || e.cliente_telefono) && (
                  <>
                    <a href={`tel:${d?.telefono || e.cliente_telefono}`}
                      className="flex items-center justify-center gap-1.5 py-2.5 bg-gray-100 rounded-xl text-xs font-semibold text-gray-700 hover:bg-gray-200 transition-colors">
                      <Phone size={14} /> Llamar
                    </a>
                    <a href={`https://wa.me/52${(d?.telefono || e.cliente_telefono || '').replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer"
                      className="flex items-center justify-center gap-1.5 py-2.5 bg-gray-100 rounded-xl text-xs font-semibold text-gray-700 hover:bg-gray-200 transition-colors">
                      <MessageCircle size={14} /> WhatsApp
                    </a>
                  </>
                )}
              </div>

              {/* Acción principal según estado */}
              {e.estado === 'asignada' && (
                <div className="grid grid-cols-2 gap-2">
                  <button onClick={() => cambiarEstado(e, 'en_camino')} disabled={procesando}
                    className="py-3.5 bg-[#1a2744] text-white rounded-xl font-bold text-sm hover:bg-[#24355c] transition-colors disabled:opacity-50 flex items-center justify-center gap-2">
                    <Bike size={16} /> Salir en camino
                  </button>
                  {/* Entrega directa: aceptó estando ya en la zona */}
                  <button onClick={() => { setError(''); setModalEntregar(e); }} disabled={procesando}
                    className="py-3.5 bg-green-50 text-green-700 border border-green-200 rounded-xl font-bold text-sm hover:bg-green-100 transition-colors disabled:opacity-50 flex items-center justify-center gap-2">
                    <Check size={16} /> Entregar ya
                  </button>
                </div>
              )}
              {e.estado === 'en_camino' && (
                <div className="space-y-2">
                  <button onClick={() => avisarLlegada(e)} disabled={procesando || llegueAvisado.includes(e.id)}
                    className="w-full py-2.5 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-xl font-bold text-xs hover:bg-indigo-100 transition-colors disabled:opacity-60 flex items-center justify-center gap-1.5">
                    <MapPin size={14} /> {llegueAvisado.includes(e.id) ? 'Cliente avisado de tu llegada ✓' : 'Llegué al domicilio · avisar al cliente'}
                  </button>
                  <div className="grid grid-cols-2 gap-2">
                    <button onClick={() => { setError(''); setModalEntregar(e); }} disabled={procesando}
                      className="py-3.5 bg-green-600 text-white rounded-xl font-bold text-sm hover:bg-green-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2">
                      <Check size={16} /> Entregado
                    </button>
                    <button onClick={() => { setError(''); setModalFallo(e); }} disabled={procesando}
                      className="py-3.5 bg-red-50 text-red-600 border border-red-200 rounded-xl font-bold text-sm hover:bg-red-100 transition-colors disabled:opacity-50 flex items-center justify-center gap-2">
                      <X size={16} /> No entregado
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        );
      })}

      {terminadas.length > 0 && (
        <div>
          <h2 className="text-sm font-bold text-gray-500 mb-2 mt-6">Terminadas hoy</h2>
          <div className="space-y-2">
            {terminadas.map(e => {
              const chip = ESTADO_CHIP[e.estado];
              return (
                <div key={e.id} className="bg-white rounded-xl border border-gray-100 p-3.5 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-bold text-gray-700">#{e.numero}</p>
                    <p className="text-[11px] text-gray-400">
                      {e.estado === 'entregada'
                        ? `Recibió: ${e.recibio_nombre || '—'} · ${formatHora(e.finalizado_at)}`
                        : `${e.motivo_fallo || 'Sin motivo'} · ${formatHora(e.finalizado_at)}`}
                    </p>
                  </div>
                  <span className={`text-[11px] px-2.5 py-1 rounded-full font-bold ${chip.color}`}>{chip.label}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Modal confirmar entrega */}
      {modalEntregar && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm anim-velo" onClick={() => { if (!procesando) setModalEntregar(null); }} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 anim-pop">
            <h3 className="text-lg font-bold text-gray-800 mb-1">Confirmar entrega</h3>
            <p className="text-xs text-gray-500 mb-4">Pedido #{modalEntregar.numero}</p>
            <label className="block text-xs font-semibold text-gray-600 mb-1">¿Quién recibió? *</label>
            <input type="text" value={recibioNombre} onChange={e => setRecibioNombre(e.target.value)}
              className="w-full px-3 py-2.5 border-2 border-gray-200 rounded-xl text-sm focus:outline-none focus:border-green-500 mb-4"
              placeholder="Nombre de quien recibe" maxLength={100} />
            <label className="block text-xs font-semibold text-gray-600 mb-1">Foto de evidencia (opcional)</label>
            <label className="flex items-center justify-center gap-2 w-full py-3 border-2 border-dashed border-gray-300 rounded-xl text-sm text-gray-500 cursor-pointer hover:border-green-400 transition-colors mb-4">
              <Camera size={16} />
              {evidenciaFile ? evidenciaFile.name : 'Tomar o elegir foto'}
              <input type="file" accept="image/*" capture="environment" className="hidden"
                onChange={e => setEvidenciaFile(e.target.files?.[0] || null)} />
            </label>
            {/* El motivo se ve aquí: el aviso de la página queda detrás del diálogo */}
            {error && <p role="alert" className="text-xs text-red-700 mb-3">{error}</p>}
            <div className="flex gap-2">
              <button onClick={() => setModalEntregar(null)} disabled={procesando}
                className="flex-1 py-3 text-sm font-semibold text-gray-700 bg-gray-100 rounded-xl hover:bg-gray-200 disabled:opacity-50">Cancelar</button>
              <button onClick={confirmarEntrega} disabled={procesando || !recibioNombre.trim()}
                className="flex-1 py-3 text-sm font-bold text-white bg-green-600 rounded-xl hover:bg-green-700 disabled:opacity-50 flex items-center justify-center gap-2">
                {procesando ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />} Confirmar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal entrega fallida */}
      {modalFallo && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm anim-velo" onClick={() => { if (!procesando) setModalFallo(null); }} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 anim-pop">
            <h3 className="text-lg font-bold text-gray-800 mb-1">Entrega fallida</h3>
            <p className="text-xs text-gray-500 mb-4">Pedido #{modalFallo.numero}</p>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Motivo del fallo *</label>
            <textarea value={motivoFallo} onChange={e => setMotivoFallo(e.target.value)} rows={3}
              className="w-full px-3 py-2.5 border-2 border-gray-200 rounded-xl text-sm focus:outline-none focus:border-red-400 resize-none mb-4"
              placeholder="Nadie recibió, dirección incorrecta..." maxLength={300} />
            {error && <p role="alert" className="text-xs text-red-700 mb-3">{error}</p>}
            <div className="flex gap-2">
              <button onClick={() => setModalFallo(null)} disabled={procesando}
                className="flex-1 py-3 text-sm font-semibold text-gray-700 bg-gray-100 rounded-xl hover:bg-gray-200 disabled:opacity-50">Cancelar</button>
              <button onClick={() => cambiarEstado(modalFallo, 'fallida', { motivo_fallo: motivoFallo.trim() })}
                disabled={procesando || !motivoFallo.trim()}
                className="flex-1 py-3 text-sm font-bold text-white bg-red-500 rounded-xl hover:bg-red-600 disabled:opacity-50 flex items-center justify-center gap-2">
                {procesando ? <Loader2 size={14} className="animate-spin" /> : <X size={14} />} Reportar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MisEntregas;
