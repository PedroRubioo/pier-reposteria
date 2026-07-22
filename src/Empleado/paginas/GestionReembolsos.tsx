import { AlertTriangle, Camera, Check, Clock, DollarSign, ExternalLink, Eye, RotateCcw, Search, ThumbsDown, ThumbsUp, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAutoRefresh } from '../../hooks/useAutoRefresh';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

interface Reembolso {
  id: number; pedido_numero: string; cliente_nombre: string; cliente_email: string;
  monto: number; motivo: 'producto_danado' | 'no_satisfecho' | 'pedido_incorrecto' | 'tardanza';
  descripcion: string; fotos_evidencia: string[];
  estado: 'pendiente' | 'en_revision' | 'aprobado' | 'rechazado' | 'procesado';
  justificacion_rechazo: string; created_at: string; updated_at: string;
  dias_desde_compra: number; cumple_politica: boolean;
}

const MOTIVOS: Record<string, string> = {
  producto_danado: 'Producto dañado', no_satisfecho: 'No satisfecho',
  pedido_incorrecto: 'Pedido incorrecto', tardanza: 'Tardanza en preparación',
};


const GestionReembolsos = () => {
  const [reembolsos, setReembolsos] = useState<Reembolso[]>([]);
  
  const getToken = () => localStorage.getItem('pierreposteria_token');
  const authHeaders = () => ({ 'Authorization': `Bearer ${getToken()}`, 'Content-Type': 'application/json' });

  const cargarReembolsos = async () => {
    try {
      const res = await fetch(`${API_URL}/api/reembolsos`, { headers: authHeaders() });
      const data = await res.json();
      if (data.success) setReembolsos(data.reembolsos);
    } catch { console.error('Error cargando reembolsos'); }
    
  };
  useEffect(() => { cargarReembolsos(); }, []);

  // Datos al momento: se refrescan solos sin recargar la página
  useAutoRefresh(cargarReembolsos, 30000);

  const [busqueda, setBusqueda] = useState('');
  const [filtroEstado, setFiltroEstado] = useState('todos');
  const [modalDetalle, setModalDetalle] = useState<Reembolso | null>(null);
  const [modalAccion, setModalAccion] = useState<{ reembolso: Reembolso; accion: 'aprobar' | 'rechazar' } | null>(null);
  const [justificacion, setJustificacion] = useState('');
  const [toast, setToast] = useState<{ mensaje: string; tipo: 'exito' | 'error' } | null>(null);
  const [fotoAmpliada, setFotoAmpliada] = useState<string | null>(null);

  const mostrarToast = useCallback((mensaje: string, tipo: 'exito' | 'error') => {
    setToast({ mensaje, tipo });
    setTimeout(() => setToast(null), 3000);
  }, []);

  const reembolsosFiltrados = useMemo(() => {
    return reembolsos.filter(r => {
      const matchBusqueda = r.pedido_numero.toLowerCase().includes(busqueda.toLowerCase()) ||
                            r.cliente_nombre.toLowerCase().includes(busqueda.toLowerCase());
      const matchEstado = filtroEstado === 'todos' || r.estado === filtroEstado;
      return matchBusqueda && matchEstado;
    }).sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }, [reembolsos, busqueda, filtroEstado]);

  const procesarAccion = () => {
    if (!modalAccion) return;
    const { reembolso, accion } = modalAccion;
    if (accion === 'rechazar' && justificacion.length < 20) {
      mostrarToast('La justificación debe tener al menos 20 caracteres', 'error');
      return;
    }
    fetch(`${API_URL}/api/reembolsos/${reembolso.id}`, { method: 'PUT', headers: authHeaders(), body: JSON.stringify({ estado: accion === 'aprobar' ? 'aprobado' : 'rechazado', respuesta_admin: accion === 'aprobar' ? justificacion || 'Reembolso aprobado' : undefined, justificacion_rechazo: accion === 'rechazar' ? justificacion : undefined }) }).catch(() => {});
    setReembolsos(prev => prev.map(r => r.id === reembolso.id ? {
      ...r, estado: accion === 'aprobar' ? 'aprobado' : 'rechazado',
      justificacion_rechazo: accion === 'rechazar' ? justificacion : '',
      updated_at: new Date().toISOString(),
    } : r));
    mostrarToast(`Reembolso ${reembolso.pedido_numero} ${accion === 'aprobar' ? 'aprobado' : 'rechazado'}`, 'exito');
    setModalAccion(null);
    setModalDetalle(null);
    setJustificacion('');
  };

  const stats = useMemo(() => ({
    pendientes: reembolsos.filter(r => r.estado === 'pendiente').length,
    aprobados: reembolsos.filter(r => r.estado === 'aprobado').length,
    rechazados: reembolsos.filter(r => r.estado === 'rechazado').length,
    totalReembolsado: reembolsos.filter(r => r.estado === 'aprobado').reduce((s, r) => s + Number(r.monto), 0),
  }), [reembolsos]);

  const getEstadoStyle = (estado: string) => {
    switch (estado) {
      case 'pendiente': return { color: 'bg-yellow-50 text-yellow-700', dot: 'bg-yellow-500', label: 'Pendiente' };
      case 'en_revision': return { color: 'bg-blue-50 text-blue-700', dot: 'bg-blue-500', label: 'En revisión' };
      case 'aprobado': return { color: 'bg-green-50 text-green-700', dot: 'bg-green-500', label: 'Aprobado' };
      case 'rechazado': return { color: 'bg-red-50 text-red-600', dot: 'bg-red-500', label: 'Rechazado' };
      case 'procesado': return { color: 'bg-purple-50 text-purple-700', dot: 'bg-purple-500', label: 'Procesado' };
      default: return { color: 'bg-gray-100 text-gray-500', dot: 'bg-gray-400', label: estado };
    }
  };

  const formatearFecha = (f: string) => new Date(f).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' });

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-gray-800">Gestión de Reembolsos</h2>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 lista-escalonada">
        {[
          { icon: Clock, bg: 'bg-yellow-50', color: 'text-yellow-600', val: stats.pendientes, label: 'Pendientes' },
          { icon: ThumbsUp, bg: 'bg-green-50', color: 'text-green-600', val: stats.aprobados, label: 'Aprobados' },
          { icon: ThumbsDown, bg: 'bg-red-50', color: 'text-red-500', val: stats.rechazados, label: 'Rechazados' },
          { icon: DollarSign, bg: 'bg-pier-verde/10', color: 'text-pier-verde', val: `$${stats.totalReembolsado.toLocaleString('es-MX')}`, label: 'Reembolsado' },
        ].map((s, i) => (
          <div key={i} className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm">
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 ${s.bg} rounded-lg flex items-center justify-center`}><s.icon size={20} className={s.color} /></div>
              <div><p className="text-2xl font-bold text-gray-800">{s.val}</p><p className="text-xs text-gray-500">{s.label}</p></div>
            </div>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
          <input type="text" placeholder="Buscar por pedido o cliente..." value={busqueda} onChange={(e) => setBusqueda(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-pier-verde focus:ring-1 focus:ring-pier-verde" />
        </div>
        <select value={filtroEstado} onChange={(e) => setFiltroEstado(e.target.value)}
          className="px-4 py-2.5 border border-gray-200 rounded-xl text-sm bg-white focus:outline-none focus:border-pier-verde cursor-pointer">
          <option value="todos">Todos</option>
          <option value="pendiente">Pendientes</option>
          <option value="en_revision">En revisión</option>
          <option value="aprobado">Aprobados</option>
          <option value="rechazado">Rechazados</option>
          <option value="procesado">Procesados</option>
        </select>
      </div>

      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        {reembolsosFiltrados.length === 0 ? (
          <div className="py-16 text-center"><RotateCcw size={48} className="mx-auto text-gray-300 mb-4" /><h3 className="text-lg font-semibold text-gray-500">No hay solicitudes</h3></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-100">
                  <th className="text-left px-6 py-3.5 text-xs font-semibold text-gray-500 uppercase">Pedido</th>
                  <th className="text-left px-6 py-3.5 text-xs font-semibold text-gray-500 uppercase hidden md:table-cell">Cliente</th>
                  <th className="text-left px-6 py-3.5 text-xs font-semibold text-gray-500 uppercase hidden lg:table-cell">Motivo</th>
                  <th className="text-right px-6 py-3.5 text-xs font-semibold text-gray-500 uppercase">Monto</th>
                  <th className="text-center px-6 py-3.5 text-xs font-semibold text-gray-500 uppercase hidden md:table-cell">Política</th>
                  <th className="text-center px-6 py-3.5 text-xs font-semibold text-gray-500 uppercase">Estado</th>
                  <th className="text-right px-6 py-3.5 text-xs font-semibold text-gray-500 uppercase">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {reembolsosFiltrados.map(r => {
                  const est = getEstadoStyle(r.estado);
                  return (
                    <tr key={r.id} className="hover:bg-pier-arena/20 transition-colors">
                      <td className="px-6 py-4">
                        <Link to="/empleado/pedidos" className="font-semibold text-pier-verde hover:text-pier-verde-oscuro flex items-center gap-1">
                          {r.pedido_numero} <ExternalLink size={11} />
                        </Link>
                        <p className="text-xs text-gray-400">{formatearFecha(r.created_at)}</p>
                      </td>
                      <td className="px-6 py-4 hidden md:table-cell"><p className="text-sm text-gray-700">{r.cliente_nombre}</p></td>
                      <td className="px-6 py-4 hidden lg:table-cell"><span className="text-xs bg-gray-100 px-2 py-1 rounded-lg">{MOTIVOS[r.motivo]}</span></td>
                      <td className="px-6 py-4 text-right"><p className="font-bold text-gray-800">${r.monto.toLocaleString('es-MX')}</p></td>
                      <td className="px-6 py-4 text-center hidden md:table-cell">
                        {r.cumple_politica
                          ? <span className="text-xs bg-green-50 text-green-700 px-2 py-1 rounded-lg">Cumple</span>
                          : <span className="text-xs bg-red-50 text-red-600 px-2 py-1 rounded-lg">No cumple</span>}
                      </td>
                      <td className="px-6 py-4 text-center">
                        <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold ${est.color}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${est.dot}`} />
                          {r.estado.charAt(0).toUpperCase() + r.estado.slice(1)}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button onClick={() => setModalDetalle(r)} className="p-2 text-gray-400 hover:text-pier-verde hover:bg-pier-verde/10 rounded-lg transition-all" title="Ver detalle"><Eye size={16} /></button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Detalle */}
      {modalDetalle && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm anim-velo" onClick={() => setModalDetalle(null)} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto anim-pop">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 sticky top-0 bg-white z-10">
              <div>
                <h3 className="text-lg font-bold text-gray-800">Solicitud {modalDetalle.pedido_numero}</h3>
                <Link to="/empleado/pedidos" className="text-xs text-pier-verde hover:text-pier-verde-oscuro font-medium flex items-center gap-1 mt-0.5">
                  <ExternalLink size={11} /> Ver pedido original
                </Link>
              </div>
              <button onClick={() => setModalDetalle(null)} className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg"><X size={18} /></button>
            </div>
            <div className="px-6 py-5 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div><p className="text-xs text-gray-500">Cliente</p><p className="text-sm font-medium">{modalDetalle.cliente_nombre}</p><p className="text-xs text-gray-400">{modalDetalle.cliente_email}</p></div>
                <div><p className="text-xs text-gray-500">Monto</p><p className="text-lg font-bold text-gray-800">${modalDetalle.monto.toLocaleString('es-MX')}</p></div>
              </div>
              <div><p className="text-xs text-gray-500 mb-1">Motivo</p><span className="text-sm bg-gray-100 px-3 py-1.5 rounded-lg inline-block">{MOTIVOS[modalDetalle.motivo]}</span></div>
              <div><p className="text-xs text-gray-500 mb-1">Descripción del cliente</p><p className="text-sm text-gray-700 bg-gray-50 p-3 rounded-xl">{modalDetalle.descripcion}</p></div>
              <div className={`p-3 rounded-xl border ${modalDetalle.cumple_politica ? 'bg-green-50 border-green-100' : 'bg-red-50 border-red-100'}`}>
                <p className={`text-sm font-semibold ${modalDetalle.cumple_politica ? 'text-green-700' : 'text-red-600'}`}>
                  {modalDetalle.cumple_politica ? 'Cumple con la política de reembolso' : 'No cumple con la política de reembolso'}
                </p>
                <p className="text-xs text-gray-500 mt-1">Días desde compra: {modalDetalle.dias_desde_compra} | Máximo permitido: mismo día</p>
              </div>
              {(modalDetalle.fotos_evidencia || []).length > 0 && (
                <div>
                  <p className="text-xs text-gray-500 mb-2 flex items-center gap-1"><Camera size={12} /> Evidencia fotográfica ({(modalDetalle.fotos_evidencia || []).length})</p>
                  <div className="flex gap-2">
                    {(modalDetalle.fotos_evidencia || []).map((foto, i) => (
                      <button key={i} type="button" onClick={() => setFotoAmpliada(foto)} className="block">
                        <img src={foto} alt={`Evidencia ${i + 1}`} className="w-20 h-20 rounded-xl object-cover border-2 border-gray-200 hover:border-pier-verde transition-colors cursor-pointer" />
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {modalDetalle.estado === 'rechazado' && modalDetalle.justificacion_rechazo && (
                <div className="p-3 bg-red-50 rounded-xl border border-red-100">
                  <p className="text-xs font-semibold text-red-600 mb-1">Justificación del rechazo</p>
                  <p className="text-sm text-gray-700">{modalDetalle.justificacion_rechazo}</p>
                </div>
              )}
            </div>
            {modalDetalle.estado === 'pendiente' && (
              <div className="flex gap-3 px-6 py-4 border-t border-gray-100 bg-gray-50/50 sticky bottom-0">
                <button onClick={() => { setModalAccion({ reembolso: modalDetalle, accion: 'rechazar' }); setJustificacion(''); }}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-red-600 bg-white border border-red-200 rounded-xl hover:bg-red-50">
                  <ThumbsDown size={16} /> Rechazar
                </button>
                <button onClick={() => setModalAccion({ reembolso: modalDetalle, accion: 'aprobar' })}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-pier-verde rounded-xl hover:bg-pier-verde-oscuro">
                  <ThumbsUp size={16} /> Aprobar
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal Confirmar Acción */}
      {modalAccion && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm anim-velo" onClick={() => setModalAccion(null)} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 anim-pop">
            <h3 className="text-lg font-bold text-gray-800 mb-2">
              {modalAccion.accion === 'aprobar' ? 'Aprobar reembolso' : 'Rechazar reembolso'}
            </h3>
            <p className="text-sm text-gray-500 mb-4">
              Pedido <span className="font-bold">{modalAccion.reembolso.pedido_numero}</span> — ${modalAccion.reembolso.monto}
            </p>
            {modalAccion.accion === 'rechazar' && (
              <div className="mb-4">
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Justificación del rechazo <span className="text-red-500">*</span></label>
                <textarea value={justificacion} onChange={(e) => setJustificacion(e.target.value)}
                  rows={3} placeholder="Explica el motivo del rechazo (mín. 20 caracteres)..."
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-pier-verde focus:ring-1 focus:ring-pier-verde resize-none" />
                <p className="text-xs text-gray-400 mt-1">{justificacion.length}/20 caracteres mínimo</p>
              </div>
            )}
            {modalAccion.accion === 'aprobar' && (
              <p className="text-sm text-gray-600 mb-4 p-3 bg-green-50 rounded-xl">Se procesará el reembolso de <span className="font-bold">${modalAccion.reembolso.monto}</span> mediante Stripe al método de pago original.</p>
            )}
            <div className="flex gap-3">
              <button onClick={() => setModalAccion(null)} className="flex-1 px-4 py-2.5 text-sm font-medium text-gray-700 bg-gray-100 rounded-xl hover:bg-gray-200">Cancelar</button>
              <button onClick={procesarAccion}
                className={`flex-1 px-4 py-2.5 text-sm font-medium rounded-xl ${
                  modalAccion.accion === 'aprobar' ? 'bg-pier-verde text-white hover:bg-pier-verde-oscuro' : 'bg-red-500 text-white hover:bg-red-600'
                }`}>
                {modalAccion.accion === 'aprobar' ? 'Aprobar' : 'Rechazar'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal foto ampliada */}
      {fotoAmpliada && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4" onClick={() => setFotoAmpliada(null)}>
          <div className="absolute inset-0 bg-black/80" />
          <div className="relative max-w-3xl max-h-[85vh]">
            <button onClick={() => setFotoAmpliada(null)} className="absolute -top-3 -right-3 w-8 h-8 bg-white rounded-full flex items-center justify-center shadow-lg hover:bg-gray-100 z-10">
              <X size={16} />
            </button>
            <img src={fotoAmpliada} alt="Evidencia ampliada" className="max-w-full max-h-[85vh] rounded-xl object-contain shadow-2xl" onClick={(e) => e.stopPropagation()} />
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-6 right-6 z-50 animate-fade-in-up">
          <div className={`flex items-center gap-3 px-5 py-3 rounded-xl shadow-lg border ${toast.tipo === 'exito' ? 'bg-green-50 border-green-200 text-green-800' : 'bg-red-50 border-red-200 text-red-800'}`}>
            {toast.tipo === 'exito' ? <Check size={18} className="text-green-600" /> : <AlertTriangle size={18} className="text-red-600" />}
            <p className="text-sm font-medium">{toast.mensaje}</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default GestionReembolsos;