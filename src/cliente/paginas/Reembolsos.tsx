import { useState, useEffect } from 'react';
import { RotateCcw, Clock, Check, X, AlertCircle, ChevronDown, ChevronUp, Package, MessageSquare, Info, RefreshCw, Send, Camera, Trash2, Loader2 } from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

type EstadoReembolso = 'pendiente' | 'en_revision' | 'aprobado' | 'rechazado' | 'procesado';

interface Reembolso {
  id: number;
  pedido_id: number;
  pedido_numero: string;
  monto: string;
  motivo: string;
  descripcion: string | null;
  estado: EstadoReembolso;
  fotos_evidencia: string[] | null;
  respuesta_admin: string | null;
  justificacion_rechazo: string | null;
  fecha_resolucion: string | null;
  created_at: string;
}

interface PedidoParaReembolso {
  id: number;
  numero: string;
  total: string;
  created_at: string;
  items: { nombre: string; cantidad: number; subtotal: number }[] | null;
}

const Reembolsos = () => {
  const [reembolsos, setReembolsos] = useState<Reembolso[]>([]);
  const [pedidos, setPedidos] = useState<PedidoParaReembolso[]>([]);
  const [cargando, setCargando] = useState(true);
  const [vistaActiva, setVistaActiva] = useState<'historial' | 'nueva'>('historial');
  const [reembolsoExpandido, setReembolsoExpandido] = useState<number | null>(null);
  const [filtroEstado, setFiltroEstado] = useState<string>('todos');
  const [visibleSections, setVisibleSections] = useState<Set<string>>(new Set());

  const [formData, setFormData] = useState({ pedido_id: '', motivo: '', descripcion: '' });
  const [formErrores, setFormErrores] = useState<Record<string, string>>({});
  const [enviando, setEnviando] = useState(false);
  const [enviado, setEnviado] = useState(false);
  const [fotosEvidencia, setFotosEvidencia] = useState<string[]>([]);
  const [subiendoFoto, setSubiendoFoto] = useState(false);

  const getToken = () => localStorage.getItem('pierreposteria_token');
  const authHeaders = () => ({ 'Authorization': `Bearer ${getToken()}`, 'Content-Type': 'application/json' });

  const subirFotoEvidencia = async (file: File) => {
    if (fotosEvidencia.length >= 3) return;
    setSubiendoFoto(true);
    try {
      const formDataUpload = new FormData();
      formDataUpload.append('imagen', file);
      formDataUpload.append('tipo', 'reembolso');
      const res = await fetch(`${API_URL}/api/upload/imagen`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${getToken()}` },
        body: formDataUpload
      });
      const data: { success: boolean; imagen: { url: string; public_id: string } } = await res.json();
      if (data.success) {
        setFotosEvidencia(prev => [...prev, data.imagen.url]);
      }
    } catch { /* silencio */ }
    finally { setSubiendoFoto(false); }
  };

  const eliminarFotoEvidencia = (index: number) => {
    setFotosEvidencia(prev => prev.filter((_, i) => i !== index));
  };

  useEffect(() => {
    const cargar = async () => {
      try {
        const [reembRes, pedidosRes] = await Promise.all([
          fetch(`${API_URL}/api/reembolsos/mis-reembolsos`, { headers: authHeaders() }),
          fetch(`${API_URL}/api/pedidos/mis-pedidos`, { headers: authHeaders() })
        ]);
        const reembData = await reembRes.json();
        const pedidosData = await pedidosRes.json();
        if (reembData.success) setReembolsos(reembData.reembolsos);
        if (pedidosData.success) {
          const reembolsosExistentes = reembData.success ? reembData.reembolsos : [];
          const pedidosConReembolso = new Set(reembolsosExistentes.map((r: { pedido_id: number }) => r.pedido_id));
          setPedidos(pedidosData.pedidos.filter((p: PedidoParaReembolso & { estado: string }) =>
            p.estado === 'completado' && !pedidosConReembolso.has(p.id)
          ));
        }
      } catch { /* silencio */ }
      finally { setCargando(false); }
    };
    cargar();
  }, []);

  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => { if (entry.isIntersecting) { const s = entry.target.getAttribute('data-section'); if (s) setVisibleSections(prev => new Set([...prev, s])); } });
    }, { threshold: 0.1 });
    document.querySelectorAll('[data-section]').forEach(s => observer.observe(s));
    return () => observer.disconnect();
  }, [reembolsos, vistaActiva]);

  const getEstadoConfig = (estado: EstadoReembolso) => {
    switch (estado) {
      case 'pendiente': return { label: 'Pendiente', color: 'bg-yellow-100 text-yellow-700 border-yellow-300', icon: <Clock size={16} /> };
      case 'en_revision': return { label: 'En revisión', color: 'bg-blue-100 text-blue-700 border-blue-300', icon: <Clock size={16} /> };
      case 'aprobado': return { label: 'Aprobado', color: 'bg-green-100 text-green-700 border-green-300', icon: <Check size={16} /> };
      case 'rechazado': return { label: 'Rechazado', color: 'bg-red-100 text-red-700 border-red-300', icon: <X size={16} /> };
      case 'procesado': return { label: 'Procesado', color: 'bg-gray-100 text-gray-600 border-gray-300', icon: <Check size={16} /> };
    }
  };

  const motivosReembolso = [
    { value: 'producto_danado', label: 'Producto dañado' },
    { value: 'no_satisfecho', label: 'No satisfecho con el producto' },
    { value: 'pedido_incorrecto', label: 'Pedido incorrecto' },
    { value: 'tardanza', label: 'Tardanza en preparación' },
    { value: 'cantidad_incorrecta', label: 'Cantidad incorrecta' },
    { value: 'otro', label: 'Otro motivo' }
  ];

  const validarFormulario = (): boolean => {
    const errores: Record<string, string> = {};
    if (!formData.pedido_id) errores.pedido_id = 'Selecciona un pedido';
    if (!formData.motivo) errores.motivo = 'Selecciona un motivo';
    if (!formData.descripcion.trim()) errores.descripcion = 'Describe el problema';
    else if (formData.descripcion.trim().length < 20) errores.descripcion = 'La descripción debe tener al menos 20 caracteres';
    setFormErrores(errores);
    return Object.keys(errores).length === 0;
  };

  const handleEnviar = async () => {
    if (!validarFormulario()) return;
    setEnviando(true);
    try {
      const pedidoSeleccionado = pedidos.find(p => p.id === Number(formData.pedido_id));
      const res = await fetch(`${API_URL}/api/reembolsos`, {
        method: 'POST', headers: authHeaders(),
        body: JSON.stringify({
          pedido_id: Number(formData.pedido_id),
          monto: pedidoSeleccionado ? parseFloat(pedidoSeleccionado.total) : 0,
          motivo: formData.motivo,
          descripcion: formData.descripcion,
          fotos_evidencia: fotosEvidencia.length > 0 ? fotosEvidencia : null
        })
      });
      const data = await res.json();
      if (data.success) {
        setEnviado(true);
        setFormData({ pedido_id: '', motivo: '', descripcion: '' });
        setFotosEvidencia([]);
        // Recargar reembolsos
        const reembRes = await fetch(`${API_URL}/api/reembolsos/mis-reembolsos`, { headers: authHeaders() });
        const reembData = await reembRes.json();
        if (reembData.success) setReembolsos(reembData.reembolsos);
      } else {
        setFormErrores({ general: data.message || 'Error al enviar solicitud' });
      }
    } catch {
      setFormErrores({ general: 'Error de conexión' });
    } finally { setEnviando(false); }
  };

  const reembolsosFiltrados = filtroEstado === 'todos' ? reembolsos : reembolsos.filter(r => r.estado === filtroEstado);

  if (cargando) {
    return (<div className="min-h-screen bg-gradient-to-b from-pier-arena/30 to-white pt-32 flex items-center justify-center"><RefreshCw size={32} className="animate-spin text-pier-verde" /></div>);
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-pier-arena/30 to-white pt-24">
      <section className="bg-gradient-to-br from-pier-verde-oscuro via-pier-verde to-pier-verde-oscuro text-white pt-12 pb-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-sm"><RotateCcw size={32} className="text-white" /></div>
            <div><h1 className="text-4xl font-heading font-bold">Reembolsos</h1><p className="text-pier-arena">Gestiona tus solicitudes de reembolso</p></div>
          </div>
        </div>
      </section>

      <section className="py-6 -mt-6 relative z-10">
        <div className="max-w-4xl mx-auto px-4">
          <div className="bg-white rounded-2xl shadow-xl p-4 mb-6">
            <div className="flex gap-2 justify-center">
              <button onClick={() => { setVistaActiva('historial'); setEnviado(false); }} className={`px-5 py-2 rounded-full font-semibold transition-all ${vistaActiva === 'historial' ? 'bg-pier-verde text-white shadow-lg' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>Historial ({reembolsos.length})</button>
              <button onClick={() => setVistaActiva('nueva')} className={`px-5 py-2 rounded-full font-semibold transition-all ${vistaActiva === 'nueva' ? 'bg-pier-verde text-white shadow-lg' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>Nueva Solicitud</button>
            </div>
          </div>

          {/* ── Historial ── */}
          {vistaActiva === 'historial' && (
            <>
              <div className="flex flex-wrap gap-2 mb-6 justify-center">
                {['todos', 'pendiente', 'en_revision', 'aprobado', 'rechazado', 'procesado'].map(estado => (
                  <button key={estado} onClick={() => setFiltroEstado(estado)}
                    className={`px-4 py-1.5 rounded-full text-sm font-medium transition-all capitalize ${filtroEstado === estado ? 'bg-pier-dorado text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
                    {estado === 'todos' ? 'Todos' : getEstadoConfig(estado as EstadoReembolso).label}
                  </button>
                ))}
              </div>

              {reembolsosFiltrados.length === 0 ? (
                <div className="text-center py-20 bg-white rounded-3xl shadow-xl">
                  <RotateCcw size={48} className="mx-auto text-gray-300 mb-4" />
                  <h2 className="text-2xl font-bold text-pier-verde-oscuro mb-2">Sin reembolsos</h2>
                  <p className="text-gray-500">No tienes solicitudes de reembolso.</p>
                </div>
              ) : (
                <div data-section="reembolsos" className="space-y-4">
                  {reembolsosFiltrados.map((reembolso, index) => {
                    const estadoConfig = getEstadoConfig(reembolso.estado);
                    const expandido = reembolsoExpandido === reembolso.id;
                    return (
                      <div key={reembolso.id}
                        className={`bg-white rounded-2xl shadow-lg overflow-hidden transition-all duration-300 ${visibleSections.has('reembolsos') ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}
                        style={{ transitionDelay: `${index * 80}ms` }}>
                        <div className="p-6 cursor-pointer hover:bg-gray-50 transition-colors" onClick={() => setReembolsoExpandido(expandido ? null : reembolso.id)}>
                          <div className="flex flex-wrap items-center justify-between gap-4">
                            <div className="flex items-center gap-4">
                              <div className="w-12 h-12 bg-pier-verde/10 rounded-xl flex items-center justify-center"><Package size={20} className="text-pier-verde" /></div>
                              <div>
                                <p className="font-bold text-pier-verde-oscuro">Pedido #{reembolso.pedido_numero}</p>
                                <p className="text-gray-500 text-sm">{new Date(reembolso.created_at).toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
                              </div>
                            </div>
                            <div className="flex items-center gap-3">
                              <span className={`px-3 py-1 rounded-full text-xs font-semibold border flex items-center gap-1 ${estadoConfig.color}`}>{estadoConfig.icon} {estadoConfig.label}</span>
                              <p className="font-bold text-lg text-pier-verde">${parseFloat(reembolso.monto).toLocaleString('es-MX')}</p>
                              {expandido ? <ChevronUp size={18} className="text-gray-400" /> : <ChevronDown size={18} className="text-gray-400" />}
                            </div>
                          </div>
                        </div>
                        <div className={`overflow-hidden transition-all duration-300 ${expandido ? 'max-h-96' : 'max-h-0'}`}>
                          <div className="px-6 pb-6 border-t border-gray-100 pt-4 space-y-3">
                            <div><p className="text-xs font-bold text-gray-500">Motivo</p><p className="text-sm text-gray-700">{motivosReembolso.find(m => m.value === reembolso.motivo)?.label || reembolso.motivo}</p></div>
                            {reembolso.descripcion && <div><p className="text-xs font-bold text-gray-500">Descripción</p><p className="text-sm text-gray-700">{reembolso.descripcion}</p></div>}
                            {reembolso.respuesta_admin && (
                              <div className="bg-pier-arena/30 rounded-xl p-4"><p className="text-xs font-bold text-pier-verde-oscuro mb-1"><MessageSquare size={12} className="inline mr-1" />Respuesta del negocio:</p><p className="text-sm text-gray-700">{reembolso.respuesta_admin}</p></div>
                            )}
                            {reembolso.justificacion_rechazo && (
                              <div className="bg-red-50 rounded-xl p-4"><p className="text-xs font-bold text-red-700 mb-1">Motivo de rechazo:</p><p className="text-sm text-red-600">{reembolso.justificacion_rechazo}</p></div>
                            )}
                            {reembolso.fecha_resolucion && <p className="text-xs text-gray-400">Resuelto el {new Date(reembolso.fecha_resolucion).toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' })}</p>}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {/* ── Nueva solicitud ── */}
          {vistaActiva === 'nueva' && (
            <div data-section="nueva" className={`bg-white rounded-3xl shadow-xl p-8 transition-all duration-700 ${visibleSections.has('nueva') ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}>
              {enviado ? (
                <div className="text-center py-12">
                  <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6"><Check size={40} className="text-green-500" /></div>
                  <h2 className="text-2xl font-bold text-pier-verde-oscuro mb-4">Solicitud Enviada</h2>
                  <p className="text-gray-600 mb-6">Tu solicitud de reembolso ha sido recibida. Te notificaremos cuando sea revisada.</p>
                  <button onClick={() => { setVistaActiva('historial'); setEnviado(false); }} className="bg-pier-verde text-white px-6 py-3 rounded-full font-semibold hover:bg-pier-verde-oscuro transition-all">Ver Historial</button>
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-12 h-12 bg-pier-verde/10 rounded-xl flex items-center justify-center"><RotateCcw className="text-pier-verde" size={24} /></div>
                    <div><h2 className="text-2xl font-bold text-pier-verde-oscuro">Nueva Solicitud de Reembolso</h2><p className="text-gray-500">Completa el formulario para solicitar un reembolso</p></div>
                  </div>

                  {formErrores.general && (
                    <div className="mb-6 flex items-center gap-3 bg-red-50 border border-red-200 text-red-800 px-5 py-3 rounded-xl"><AlertCircle size={18} /><p className="text-sm font-medium">{formErrores.general}</p></div>
                  )}

                  <div className="space-y-5">
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">Pedido *</label>
                      <select value={formData.pedido_id} onChange={(e) => { setFormData(prev => ({ ...prev, pedido_id: e.target.value })); setFormErrores(prev => ({ ...prev, pedido_id: '' })); }}
                        className={`w-full px-4 py-3 border-2 rounded-xl focus:outline-none transition-all ${formErrores.pedido_id ? 'border-red-400' : 'border-gray-200 focus:border-pier-verde'}`}>
                        <option value="">Selecciona un pedido completado</option>
                        {pedidos.map(p => <option key={p.id} value={p.id}>#{p.numero} — ${parseFloat(p.total).toLocaleString('es-MX')} ({new Date(p.created_at).toLocaleDateString('es-MX')})</option>)}
                      </select>
                      {formErrores.pedido_id && <p className="text-red-500 text-xs mt-1 flex items-center gap-1"><AlertCircle size={12} />{formErrores.pedido_id}</p>}
                      {pedidos.length === 0 && <p className="text-amber-600 text-xs mt-1 flex items-center gap-1"><Info size={12} /> No tienes pedidos completados para reembolsar</p>}
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">Motivo *</label>
                      <select value={formData.motivo} onChange={(e) => { setFormData(prev => ({ ...prev, motivo: e.target.value })); setFormErrores(prev => ({ ...prev, motivo: '' })); }}
                        className={`w-full px-4 py-3 border-2 rounded-xl focus:outline-none transition-all ${formErrores.motivo ? 'border-red-400' : 'border-gray-200 focus:border-pier-verde'}`}>
                        <option value="">Selecciona un motivo</option>
                        {motivosReembolso.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
                      </select>
                      {formErrores.motivo && <p className="text-red-500 text-xs mt-1 flex items-center gap-1"><AlertCircle size={12} />{formErrores.motivo}</p>}
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">Descripción detallada *</label>
                      <textarea value={formData.descripcion} onChange={(e) => { setFormData(prev => ({ ...prev, descripcion: e.target.value })); setFormErrores(prev => ({ ...prev, descripcion: '' })); }}
                        rows={4} maxLength={500} placeholder="Describe detalladamente el problema..."
                        className={`w-full px-4 py-3 border-2 rounded-xl focus:outline-none transition-all resize-none ${formErrores.descripcion ? 'border-red-400' : 'border-gray-200 focus:border-pier-verde'}`} />
                      <div className="flex justify-between mt-1">
                        {formErrores.descripcion ? <p className="text-red-500 text-xs flex items-center gap-1"><AlertCircle size={12} />{formErrores.descripcion}</p> : <span />}
                        <p className="text-xs text-gray-400">{formData.descripcion.length}/500</p>
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">Evidencia fotográfica <span className="text-gray-400 font-normal">(opcional, máx. 3)</span></label>
                      {fotosEvidencia.length > 0 && (
                        <div className="flex flex-wrap gap-3 mb-3">
                          {fotosEvidencia.map((foto, i) => (
                            <div key={i} className="relative group">
                              <img src={foto} alt={`Evidencia ${i + 1}`} className="w-20 h-20 rounded-xl object-cover border-2 border-gray-200" />
                              <button type="button" onClick={() => eliminarFotoEvidencia(i)}
                                className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-md">
                                <Trash2 size={12} />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                      {fotosEvidencia.length < 3 && (
                        <label className={`flex items-center gap-3 px-4 py-3 border-2 border-dashed rounded-xl cursor-pointer transition-all ${subiendoFoto ? 'border-pier-verde bg-pier-verde/5' : 'border-gray-200 hover:border-pier-verde hover:bg-gray-50'}`}>
                          {subiendoFoto ? <Loader2 size={20} className="text-pier-verde animate-spin" /> : <Camera size={20} className="text-gray-400" />}
                          <span className="text-sm text-gray-500">{subiendoFoto ? 'Subiendo foto...' : 'Agregar foto de evidencia'}</span>
                          <input type="file" accept="image/*" className="hidden" disabled={subiendoFoto}
                            onChange={(e) => { const file = e.target.files?.[0]; if (file) subirFotoEvidencia(file); e.target.value = ''; }} />
                        </label>
                      )}
                    </div>

                    <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3">
                      <Info className="text-amber-600 flex-shrink-0 mt-0.5" size={18} />
                      <div className="text-sm text-amber-800"><strong>Política de reembolsos:</strong> Las solicitudes se revisan en un plazo de 24-48 horas. El reembolso se procesa al método de pago original.</div>
                    </div>

                    <div className="flex gap-4">
                      <button onClick={() => setVistaActiva('historial')} className="flex-1 py-3 border-2 border-gray-200 rounded-xl font-semibold text-gray-600 hover:bg-gray-50 transition-all">Cancelar</button>
                      <button onClick={handleEnviar} disabled={enviando || pedidos.length === 0}
                        className="flex-1 py-3 bg-gradient-to-r from-pier-verde to-pier-verde-oscuro text-white rounded-xl font-semibold hover:shadow-lg transition-all disabled:opacity-50 flex items-center justify-center gap-2">
                        {enviando ? <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>Enviando...</> : <><Send size={18} /> Enviar Solicitud</>}
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

export default Reembolsos;