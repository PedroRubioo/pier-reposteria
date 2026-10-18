import { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Bell, Send, Search, X, Check, AlertTriangle, Clock, Users, User, Plus,
  Calendar, Mail, Eye, Sparkles, Gift, RotateCcw, MessageSquare, Megaphone, Loader2
} from 'lucide-react';
import { useAutoRefresh } from '../../hooks/useAutoRefresh';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const getHeaders = () => ({
  'Authorization': `Bearer ${localStorage.getItem('pierreposteria_token')}`,
  'Content-Type': 'application/json',
});

interface NotificacionEnviada {
  id: number;
  titulo: string;
  mensaje: string;
  tipo: string;
  audiencia: string;
  total_enviados: number;
  estado: string;
  created_at: string;
  enviado_por_nombre: string | null;
}

interface Plantilla {
  id: number;
  nombre: string;
  tipo: 'promocion' | 'aviso' | 'recordatorio' | 'personalizada';
  titulo: string;
  mensaje: string;
  icono: typeof Bell;
}

const PLANTILLAS: Plantilla[] = [
  { id: 1, nombre: 'Pedido listo', tipo: 'personalizada', icono: Check, titulo: 'Tu pedido está listo para recoger', mensaje: 'Hola {nombre}, te informamos que tu pedido #{pedido} ya está listo para recoger en nuestra sucursal. Te esperamos con gusto. ¡Gracias por tu preferencia!' },
  { id: 2, nombre: 'Recordatorio de pedido', tipo: 'recordatorio', icono: Clock, titulo: 'Recuerda recoger tu pedido', mensaje: 'Hola {nombre}, te recordamos que tu pedido #{pedido} está listo desde ayer. Te esperamos en la sucursal principal de Pier Repostería. ¡Queremos que lo disfrutes fresco!' },
  { id: 3, nombre: 'Promoción general', tipo: 'promocion', icono: Gift, titulo: 'Tenemos una sorpresa para ti', mensaje: 'En Pier Repostería queremos consentirte. Este fin de semana disfruta un descuento especial en productos seleccionados. ¡Te esperamos!' },
  { id: 4, nombre: 'Producto nuevo', tipo: 'aviso', icono: Sparkles, titulo: 'Nuevo en nuestro catálogo', mensaje: '¡Tenemos algo nuevo para ti! Descubre nuestro más reciente producto en el catálogo de Pier Repostería. Pide el tuyo antes de que se agoten.' },
  { id: 5, nombre: 'Agradecimiento', tipo: 'personalizada', icono: MessageSquare, titulo: 'Gracias por tu compra', mensaje: 'Hola {nombre}, gracias por elegir Pier Repostería. Esperamos que hayas disfrutado tu pedido #{pedido}. Tu opinión es muy valiosa para nosotros, te invitamos a dejar una reseña.' },
  { id: 6, nombre: 'Día festivo', tipo: 'promocion', icono: Megaphone, titulo: 'Celebra con Pier Repostería', mensaje: 'Se acerca una fecha especial y en Pier Repostería tenemos los postres perfectos para celebrar. Haz tu pedido con anticipación y asegura tu favorito.' },
];

interface FormNotificacion {
  titulo: string;
  mensaje: string;
  tipo: 'promocion' | 'aviso' | 'recordatorio' | 'personalizada';
  audiencia: 'todos' | 'individual';
  destinatario_email: string;
}

const formVacio: FormNotificacion = {
  titulo: '', mensaje: '', tipo: 'aviso', audiencia: 'todos', destinatario_email: '',
};

const TIPOS_NOTIF: Record<string, { label: string; color: string; icon: typeof Bell }> = {
  promocion: { label: 'Promoción', color: 'bg-pier-dorado/10 text-pier-dorado', icon: Gift },
  aviso: { label: 'Aviso', color: 'bg-blue-50 text-blue-600', icon: Bell },
  recordatorio: { label: 'Recordatorio', color: 'bg-yellow-50 text-yellow-600', icon: Clock },
  personalizada: { label: 'Personalizada', color: 'bg-purple-50 text-purple-600', icon: MessageSquare },
};

const NotificacionesEmpleado: React.FC = () => {
  const [notificaciones, setNotificaciones] = useState<NotificacionEnviada[]>([]);
  const [loading, setLoading] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [busqueda, setBusqueda] = useState('');
  const [filtroTipo, setFiltroTipo] = useState('todos');
  const [modalAbierto, setModalAbierto] = useState(false);
  const [form, setForm] = useState<FormNotificacion>(formVacio);
  const [erroresForm, setErroresForm] = useState<Record<string, string>>({});
  const [mostrarPreview, setMostrarPreview] = useState(false);
  const [mostrarPlantillas, setMostrarPlantillas] = useState(true);
  const [toast, setToast] = useState<{ mensaje: string; tipo: 'exito' | 'error' } | null>(null);

  const mostrarToast = useCallback((mensaje: string, tipo: 'exito' | 'error') => {
    setToast({ mensaje, tipo });
    setTimeout(() => setToast(null), 3000);
  }, []);

  const cargarEnvios = useCallback(async (silencioso = false) => {
    try {
      if (!silencioso) setLoading(true);
      const res = await fetch(`${API_URL}/api/notificaciones/envios`, { headers: getHeaders() });
      const data = await res.json();
      if (data.success) setNotificaciones(data.envios || []);
    } catch (error) {
      console.error('Error cargando envíos:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { cargarEnvios(); }, [cargarEnvios]);

  // Datos al momento: se refrescan solos sin recargar la página
  useAutoRefresh(() => cargarEnvios(true), 30000);

  const notificacionesFiltradas = useMemo(() => {
    return notificaciones.filter(n => {
      const matchBusqueda = n.titulo.toLowerCase().includes(busqueda.toLowerCase()) || n.mensaje.toLowerCase().includes(busqueda.toLowerCase());
      const matchTipo = filtroTipo === 'todos' || n.tipo === filtroTipo;
      return matchBusqueda && matchTipo;
    });
  }, [notificaciones, busqueda, filtroTipo]);

  const usarPlantilla = (plantilla: Plantilla) => {
    setForm(prev => ({ ...prev, titulo: plantilla.titulo, mensaje: plantilla.mensaje, tipo: plantilla.tipo }));
    setMostrarPlantillas(false);
  };

  const validarForm = (): boolean => {
    const err: Record<string, string> = {};
    if (!form.titulo.trim()) err.titulo = 'Obligatorio';
    if (form.titulo.trim().length > 80) err.titulo = 'Máximo 80 caracteres';
    if (!form.mensaje.trim()) err.mensaje = 'Obligatorio';
    if (form.mensaje.trim().length < 10) err.mensaje = 'Mínimo 10 caracteres';
    if (form.mensaje.trim().length > 500) err.mensaje = 'Máximo 500 caracteres';
    if (form.audiencia === 'individual' && !form.destinatario_email.trim()) err.destinatario_email = 'Ingresa el email';
    if (form.audiencia === 'individual' && form.destinatario_email && !form.destinatario_email.includes('@')) err.destinatario_email = 'Email no válido';
    setErroresForm(err);
    return Object.keys(err).length === 0;
  };

  const enviarNotificacion = async () => {
    if (!validarForm()) return;
    try {
      setEnviando(true);
      const res = await fetch(`${API_URL}/api/notificaciones/enviar`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({
          tipo: form.tipo,
          titulo: form.titulo.trim(),
          mensaje: form.mensaje.trim(),
          audiencia: form.audiencia,
          ...(form.audiencia === 'individual' ? { destinatario_email: form.destinatario_email.trim() } : {}),
        }),
      });
      const data = await res.json();
      if (data.success) {
        mostrarToast(data.message || 'Notificación enviada', 'exito');
        setModalAbierto(false);
        setForm(formVacio);
        setMostrarPreview(false);
        setMostrarPlantillas(true);
        cargarEnvios();
      } else {
        mostrarToast(data.message || 'Error al enviar', 'error');
      }
    } catch {
      mostrarToast('Error de conexión', 'error');
    } finally {
      setEnviando(false);
    }
  };

  const statsData = useMemo(() => ({
    enviadas: notificaciones.filter(n => n.estado === 'enviada').length,
    totalDestinatarios: notificaciones.reduce((s, n) => s + (n.total_enviados || 0), 0),
  }), [notificaciones]);

  const formatearFecha = (f: string) => new Date(f).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });

  const mensajePreview = form.mensaje.replace('{nombre}', 'María García').replace('{pedido}', 'PIER-0058');

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 animate-spin text-pier-verde mx-auto" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Notificaciones</h1>
          <p className="text-sm text-gray-500 mt-1">Envía notificaciones a clientes</p>
        </div>
        <button onClick={() => { setForm(formVacio); setErroresForm({}); setMostrarPreview(false); setMostrarPlantillas(true); setModalAbierto(true); }}
          className="flex items-center gap-2 bg-pier-verde text-white px-5 py-2.5 rounded-xl font-medium hover:bg-pier-verde-oscuro transition-colors shadow-lg shadow-pier-verde/20">
          <Plus size={18} /> Nueva Notificación
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-green-50 rounded-lg flex items-center justify-center"><Send size={20} className="text-green-600" /></div>
            <div><p className="text-2xl font-bold text-gray-800">{statsData.enviadas}</p><p className="text-xs text-gray-500">Enviadas</p></div>
          </div>
        </div>
        <div className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-pier-verde/10 rounded-lg flex items-center justify-center"><Users size={20} className="text-pier-verde" /></div>
            <div><p className="text-2xl font-bold text-gray-800">{statsData.totalDestinatarios}</p><p className="text-xs text-gray-500">Destinatarios</p></div>
          </div>
        </div>
      </div>

      {/* Filtros */}
      <div className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
          <input type="text" placeholder="Buscar notificaciones..." value={busqueda} onChange={e => setBusqueda(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-pier-verde focus:ring-1 focus:ring-pier-verde" />
        </div>
        <select value={filtroTipo} onChange={e => setFiltroTipo(e.target.value)}
          className="px-4 py-2.5 border border-gray-200 rounded-xl text-sm bg-white focus:outline-none focus:border-pier-verde cursor-pointer">
          <option value="todos">Todos los tipos</option>
          {Object.entries(TIPOS_NOTIF).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
      </div>

      {/* Lista */}
      <div className="space-y-3">
        {notificacionesFiltradas.length === 0 ? (
          <div className="bg-white rounded-xl py-16 text-center border border-gray-100">
            <Bell size={48} className="mx-auto text-gray-300 mb-4" />
            <h3 className="text-lg font-semibold text-gray-500">No hay notificaciones</h3>
          </div>
        ) : notificacionesFiltradas.map(notif => {
          const tipoInfo = TIPOS_NOTIF[notif.tipo] || TIPOS_NOTIF.aviso;
          const TipoIcon = tipoInfo.icon;
          return (
            <div key={notif.id} className="bg-white rounded-xl border border-gray-100 shadow-sm p-4">
              <div className="flex items-start gap-3">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${tipoInfo.color}`}>
                  <TipoIcon size={18} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${tipoInfo.color}`}>{tipoInfo.label}</span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full font-semibold bg-green-50 text-green-700">Enviada</span>
                  </div>
                  <p className="font-semibold text-gray-800">{notif.titulo}</p>
                  <p className="text-sm text-gray-500 mt-1 line-clamp-2">{notif.mensaje}</p>
                  <div className="flex items-center gap-4 mt-2 text-xs text-gray-400 flex-wrap">
                    <span className="flex items-center gap-1"><Users size={12} /> {notif.audiencia}</span>
                    <span className="flex items-center gap-1"><Mail size={12} /> {notif.total_enviados} enviados</span>
                    <span className="flex items-center gap-1"><Calendar size={12} /> {formatearFecha(notif.created_at)}</span>
                    {notif.enviado_por_nombre && <span className="flex items-center gap-1"><User size={12} /> {notif.enviado_por_nombre}</span>}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal crear */}
      {modalAbierto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm anim-velo" onClick={() => setModalAbierto(false)} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] flex flex-col anim-pop">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
              <h3 className="text-lg font-bold text-gray-800">Nueva Notificación</h3>
              <button onClick={() => setModalAbierto(false)} className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg"><X size={18} /></button>
            </div>
            <div className="px-6 py-5 space-y-5 overflow-y-auto flex-1">
              {mostrarPlantillas && (
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="block text-sm font-semibold text-gray-700">Plantillas rápidas</label>
                    <button onClick={() => setMostrarPlantillas(false)} className="text-xs text-gray-400 hover:text-gray-600">Escribir desde cero</button>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {PLANTILLAS.map(pl => (
                      <button key={pl.id} onClick={() => usarPlantilla(pl)}
                        className="flex items-start gap-2.5 p-3 rounded-xl border border-gray-200 hover:border-pier-verde hover:bg-pier-verde/5 text-left transition-all">
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${TIPOS_NOTIF[pl.tipo].color}`}>
                          <pl.icono size={14} />
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-gray-800">{pl.nombre}</p>
                          <p className="text-[10px] text-gray-400 mt-0.5 line-clamp-2">{pl.titulo}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {!mostrarPlantillas && (
                <>
                  <button onClick={() => setMostrarPlantillas(true)} className="text-xs text-pier-verde hover:text-pier-verde-oscuro font-medium flex items-center gap-1">
                    <RotateCcw size={12} /> Usar plantilla
                  </button>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1.5">Título <span className="text-red-500">*</span></label>
                    <input type="text" value={form.titulo} maxLength={80} onChange={e => setForm(p => ({ ...p, titulo: e.target.value }))}
                      placeholder="Ej: 20% de descuento este fin de semana"
                      className={`w-full px-4 py-2.5 border rounded-xl text-sm focus:outline-none ${erroresForm.titulo ? 'border-red-300' : 'border-gray-200 focus:border-pier-verde focus:ring-1 focus:ring-pier-verde'}`} />
                    <div className="flex justify-between mt-1">
                      {erroresForm.titulo ? <p className="text-xs text-red-500">{erroresForm.titulo}</p> : <span />}
                      <p className="text-[10px] text-gray-400">{form.titulo.length}/80</p>
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1.5">Mensaje <span className="text-red-500">*</span></label>
                    <textarea value={form.mensaje} maxLength={500} onChange={e => setForm(p => ({ ...p, mensaje: e.target.value }))}
                      rows={4} placeholder="Escribe el contenido..."
                      className={`w-full px-4 py-2.5 border rounded-xl text-sm focus:outline-none resize-none ${erroresForm.mensaje ? 'border-red-300' : 'border-gray-200 focus:border-pier-verde focus:ring-1 focus:ring-pier-verde'}`} />
                    <div className="flex justify-between mt-1">
                      {erroresForm.mensaje ? <p className="text-xs text-red-500">{erroresForm.mensaje}</p> : <p className="text-[10px] text-gray-400">Usa {'{nombre}'} y {'{pedido}'} para personalizar</p>}
                      <p className={`text-[10px] ${form.mensaje.length > 450 ? 'text-orange-500' : 'text-gray-400'}`}>{form.mensaje.length}/500</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-1.5">Tipo</label>
                      <select value={form.tipo} onChange={e => setForm(p => ({ ...p, tipo: e.target.value as FormNotificacion['tipo'] }))}
                        className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-pier-verde cursor-pointer">
                        {Object.entries(TIPOS_NOTIF).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-1.5">Audiencia</label>
                      <select value={form.audiencia} onChange={e => setForm(p => ({ ...p, audiencia: e.target.value as FormNotificacion['audiencia'] }))}
                        className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-pier-verde cursor-pointer">
                        <option value="todos">Todos los clientes</option>
                        <option value="individual">Cliente individual</option>
                      </select>
                    </div>
                  </div>
                  {form.audiencia === 'individual' && (
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-1.5">Email del destinatario <span className="text-red-500">*</span></label>
                      <input type="email" value={form.destinatario_email} onChange={e => setForm(p => ({ ...p, destinatario_email: e.target.value }))}
                        placeholder="cliente@email.com"
                        className={`w-full px-4 py-2.5 border rounded-xl text-sm focus:outline-none ${erroresForm.destinatario_email ? 'border-red-300' : 'border-gray-200 focus:border-pier-verde focus:ring-1 focus:ring-pier-verde'}`} />
                      {erroresForm.destinatario_email && <p className="text-xs text-red-500 mt-1">{erroresForm.destinatario_email}</p>}
                    </div>
                  )}
                  {form.titulo && form.mensaje && (
                    <div>
                      <button onClick={() => setMostrarPreview(!mostrarPreview)}
                        className="flex items-center gap-1.5 text-sm font-medium text-pier-verde hover:text-pier-verde-oscuro mb-2">
                        <Eye size={14} /> {mostrarPreview ? 'Ocultar preview' : 'Ver preview'}
                      </button>
                      {mostrarPreview && (
                        <div className="p-4 bg-gray-50 rounded-xl border border-gray-200">
                          <div className="flex items-center gap-2 mb-2">
                            <div className="w-8 h-8 bg-pier-verde rounded-lg flex items-center justify-center"><Bell size={14} className="text-white" /></div>
                            <div>
                              <p className="text-xs text-gray-400">Pier Repostería</p>
                              <p className="text-sm font-bold text-gray-800">{form.titulo || 'Sin título'}</p>
                            </div>
                          </div>
                          <p className="text-sm text-gray-600 ml-10">{mensajePreview}</p>
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>
            {!mostrarPlantillas && (
              <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-gray-100 bg-gray-50/50">
                <button onClick={() => setModalAbierto(false)} className="px-5 py-2.5 text-sm font-medium text-gray-700 bg-white border border-gray-200 rounded-xl hover:bg-gray-50">Cancelar</button>
                <button onClick={enviarNotificacion} disabled={enviando}
                  className="flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-pier-verde rounded-xl hover:bg-pier-verde-oscuro shadow-lg shadow-pier-verde/20 disabled:opacity-50">
                  {enviando ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />} {enviando ? 'Enviando...' : 'Enviar ahora'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-6 right-6 z-50 animate-fade-in-up">
          <div className={`flex items-center gap-3 px-5 py-3 rounded-xl shadow-lg border ${toast.tipo === 'exito' ? 'bg-green-50 border-green-200 text-green-800' : 'bg-red-50 border-red-200 text-red-800'}`}>
            {toast.tipo === 'exito' ? <Check size={18} className="text-green-600" /> : <AlertTriangle size={18} className="text-red-600" />}
            <p className="text-sm font-medium">{toast.mensaje}</p>
            <button onClick={() => setToast(null)} className="ml-2 text-gray-400 hover:text-gray-600"><X size={14} /></button>
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificacionesEmpleado;
