import { AlertTriangle, Check, ExternalLink, MessageCircle, Search, Send, ShieldAlert, Star, ThumbsDown, ThumbsUp, X } from 'lucide-react';
import React, { useCallback, useMemo, useState } from 'react';

// ============================================
// TIPOS
// ============================================
interface Resena {
  id: number;
  producto_id: number;
  producto_nombre: string;
  producto_categoria: string;
  cliente_nombre: string;
  rating: number;
  titulo: string;
  comentario: string;
  respuesta_negocio: string;
  estado: 'pendiente' | 'aprobada' | 'rechazada';
  motivo_rechazo: string;
  auto_aprobada: boolean;
  verificada: boolean;
  util_count: number;
  created_at: string;
}

// ============================================
// DETECCIÓN DE LENGUAJE INAPROPIADO (mock)
// En producción esto sería un servicio o IA
// ============================================
const PALABRAS_INAPROPIADAS = [
  'basura', 'asco', 'porquería', 'estafa', 'robo', 'mierda', 'idiota',
  'asdf', 'spam', 'xxx', 'http://', 'https://',
];

const detectarLenguajeInapropiado = (texto: string): boolean => {
  const textoLower = texto.toLowerCase();
  return PALABRAS_INAPROPIADAS.some(palabra => textoLower.includes(palabra));
};

// ============================================
// DATOS MOCK
// ============================================
const resenasMock: Resena[] = [
  {
    id: 1, producto_id: 1, producto_nombre: 'Pastel Tres Leches con Durazno', producto_categoria: 'Pasteles',
    cliente_nombre: 'María García López', rating: 5, titulo: '¡Increíble sabor casero!',
    comentario: 'Increíble sabor, la textura perfecta y el durazno fresco. Lo pedimos para el cumpleaños de mi mamá y fue un éxito.',
    respuesta_negocio: '', estado: 'aprobada', motivo_rechazo: '', auto_aprobada: true, verificada: true, util_count: 12, created_at: '2026-02-28T10:00:00'
  },
  {
    id: 2, producto_id: 3, producto_nombre: 'Cheesecake Oreo', producto_categoria: 'Cheesecakes',
    cliente_nombre: 'Carlos Hernández', rating: 5, titulo: 'El mejor cheesecake de Huejutla',
    comentario: 'El mejor cheesecake que he probado en Huejutla. La base de galleta y la cremosidad son perfectas.',
    respuesta_negocio: '', estado: 'aprobada', motivo_rechazo: '', auto_aprobada: true, verificada: true, util_count: 7, created_at: '2026-02-27T16:00:00'
  },
  {
    id: 3, producto_id: 22, producto_nombre: 'Frappe Moka', producto_categoria: 'Cafetería',
    cliente_nombre: 'Ana Martínez', rating: 4, titulo: 'Muy rico, faltó espresso',
    comentario: 'Muy rico el frappe, solo le faltó un poco más de espresso para mi gusto. Pero en general excelente.',
    respuesta_negocio: '¡Gracias Ana! La próxima vez puedes pedir un shot extra de espresso sin costo adicional.',
    estado: 'aprobada', motivo_rechazo: '', auto_aprobada: true, verificada: true, util_count: 5, created_at: '2026-02-26T14:00:00'
  },
  {
    id: 4, producto_id: 15, producto_nombre: 'Chocoflan', producto_categoria: 'Postres',
    cliente_nombre: 'Roberto Sánchez', rating: 5, titulo: 'Sin comparación',
    comentario: 'Simplemente delicioso. El chocoflan de Pier no tiene comparación.',
    respuesta_negocio: '', estado: 'aprobada', motivo_rechazo: '', auto_aprobada: true, verificada: true, util_count: 8, created_at: '2026-02-25T11:00:00'
  },
  {
    id: 5, producto_id: 7, producto_nombre: 'Pastel Doble Chocolate', producto_categoria: 'Pasteles',
    cliente_nombre: 'Usuario123', rating: 1, titulo: 'no sirve',
    comentario: 'asdf no sirve para nada basura',
    respuesta_negocio: '', estado: 'pendiente', motivo_rechazo: '',
    auto_aprobada: false, verificada: false, util_count: 0, created_at: '2026-02-24T09:00:00'
  },
  {
    id: 6, producto_id: 10, producto_nombre: 'Pay de Queso con Zarzamora', producto_categoria: 'Pays',
    cliente_nombre: 'Fernando López', rating: 2, titulo: 'Muy malo',
    comentario: 'Una porquería total, ni siquiera sabía a queso. Estafa completa.',
    respuesta_negocio: '', estado: 'pendiente', motivo_rechazo: '',
    auto_aprobada: false, verificada: true, util_count: 0, created_at: '2026-02-23T18:30:00'
  },
];

// ============================================
// COMPONENTE
// ============================================
const GestionResenas: React.FC = () => {
  const [resenas, setResenas] = useState<Resena[]>(resenasMock);
  const [busqueda, setBusqueda] = useState('');
  const [filtroEstado, setFiltroEstado] = useState('todos');
  const [respuestaAbierta, setRespuestaAbierta] = useState<number | null>(null);
  const [respuestaTexto, setRespuestaTexto] = useState('');
  const [modalAccion, setModalAccion] = useState<{ resena: Resena; accion: 'aprobar' | 'rechazar' } | null>(null);
  const [motivoRechazo, setMotivoRechazo] = useState('');
  const [toast, setToast] = useState<{ mensaje: string; tipo: 'exito' | 'error' } | null>(null);

  const mostrarToast = useCallback((mensaje: string, tipo: 'exito' | 'error') => {
    setToast({ mensaje, tipo });
    setTimeout(() => setToast(null), 3000);
  }, []);

  const resenasFiltradas = useMemo(() => {
    return resenas.filter(r => {
      const matchBusqueda = r.producto_nombre.toLowerCase().includes(busqueda.toLowerCase()) ||
                            r.cliente_nombre.toLowerCase().includes(busqueda.toLowerCase()) ||
                            r.titulo.toLowerCase().includes(busqueda.toLowerCase()) ||
                            r.comentario.toLowerCase().includes(busqueda.toLowerCase());
      const matchEstado = filtroEstado === 'todos' || r.estado === filtroEstado;
      return matchBusqueda && matchEstado;
    }).sort((a, b) => {
      if (a.estado === 'pendiente' && b.estado !== 'pendiente') return -1;
      if (a.estado !== 'pendiente' && b.estado === 'pendiente') return 1;
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });
  }, [resenas, busqueda, filtroEstado]);

  const procesarAccion = () => {
    if (!modalAccion) return;
    if (modalAccion.accion === 'rechazar' && motivoRechazo.length < 10) {
      mostrarToast('El motivo debe tener al menos 10 caracteres', 'error');
      return;
    }
    setResenas(prev => prev.map(r => r.id === modalAccion.resena.id ? {
      ...r,
      estado: modalAccion.accion === 'aprobar' ? 'aprobada' as const : 'rechazada' as const,
      motivo_rechazo: modalAccion.accion === 'rechazar' ? motivoRechazo : '',
    } : r));
    mostrarToast(`Reseña ${modalAccion.accion === 'aprobar' ? 'aprobada' : 'rechazada'}`, 'exito');
    setModalAccion(null);
    setMotivoRechazo('');
  };

  const enviarRespuesta = (resenaId: number) => {
    if (respuestaTexto.trim().length < 5) {
      mostrarToast('La respuesta debe tener al menos 5 caracteres', 'error');
      return;
    }
    setResenas(prev => prev.map(r => r.id === resenaId ? { ...r, respuesta_negocio: respuestaTexto.trim() } : r));
    mostrarToast('Respuesta publicada exitosamente', 'exito');
    setRespuestaAbierta(null);
    setRespuestaTexto('');
  };

  const renderStars = (rating: number) => (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map(i => (
        <Star key={i} size={14} className={i <= rating ? 'text-pier-dorado fill-current' : 'text-gray-300'} />
      ))}
      <span className="text-xs text-gray-500 ml-1">{rating}.0</span>
    </div>
  );

  const stats = useMemo(() => ({
    pendientes: resenas.filter(r => r.estado === 'pendiente').length,
    aprobadas: resenas.filter(r => r.estado === 'aprobada').length,
    promedio: (resenas.filter(r => r.estado === 'aprobada').reduce((s, r) => s + r.rating, 0) / Math.max(resenas.filter(r => r.estado === 'aprobada').length, 1)).toFixed(1),
    sinResponder: resenas.filter(r => r.estado === 'aprobada' && !r.respuesta_negocio).length,
  }), [resenas]);

  const getEstadoStyle = (e: string) => {
    switch (e) {
      case 'pendiente': return 'bg-yellow-50 text-yellow-700';
      case 'aprobada': return 'bg-green-50 text-green-700';
      case 'rechazada': return 'bg-red-50 text-red-600';
      default: return 'bg-gray-100 text-gray-500';
    }
  };

  const formatearFecha = (f: string) => new Date(f).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-800">Gestión de Reseñas</h2>
        <p className="text-sm text-gray-500 mt-1">Las reseñas se aprueban automáticamente. Solo se retienen las que contienen lenguaje inapropiado.</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { icon: ShieldAlert, bg: 'bg-yellow-50', color: 'text-yellow-600', val: stats.pendientes, label: 'Requieren revisión' },
          { icon: Check, bg: 'bg-green-50', color: 'text-green-600', val: stats.aprobadas, label: 'Aprobadas' },
          { icon: Star, bg: 'bg-pier-dorado/10', color: 'text-pier-dorado', val: stats.promedio, label: 'Rating promedio' },
          { icon: MessageCircle, bg: 'bg-blue-50', color: 'text-blue-600', val: stats.sinResponder, label: 'Sin responder' },
        ].map((s, i) => (
          <div key={i} className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm">
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 ${s.bg} rounded-lg flex items-center justify-center`}>
                <s.icon size={20} className={s.color} />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-800">{s.val}</p>
                <p className="text-xs text-gray-500">{s.label}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Filtros */}
      <div className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
          <input type="text" placeholder="Buscar por producto, cliente o contenido..." value={busqueda} onChange={(e) => setBusqueda(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-pier-verde focus:ring-1 focus:ring-pier-verde" />
        </div>
        <select value={filtroEstado} onChange={(e) => setFiltroEstado(e.target.value)}
          className="px-4 py-2.5 border border-gray-200 rounded-xl text-sm bg-white focus:outline-none focus:border-pier-verde cursor-pointer">
          <option value="todos">Todas</option>
          <option value="pendiente">Requieren revisión</option>
          <option value="aprobada">Aprobadas</option>
          <option value="rechazada">Rechazadas</option>
        </select>
      </div>

      {/* Lista */}
      <div className="space-y-3">
        {resenasFiltradas.length === 0 ? (
          <div className="bg-white rounded-xl py-16 text-center border border-gray-100">
            <Star size={48} className="mx-auto text-gray-300 mb-4" />
            <h3 className="text-lg font-semibold text-gray-500">No hay reseñas</h3>
          </div>
        ) : resenasFiltradas.map(resena => (
          <div key={resena.id} className={`bg-white rounded-xl border shadow-sm overflow-hidden ${
            resena.estado === 'pendiente' ? 'border-yellow-200' : 'border-gray-100'
          }`}>
            {/* Alerta pendientes */}
            {resena.estado === 'pendiente' && (
              <div className="flex items-center gap-2 px-4 py-2 bg-yellow-50 border-b border-yellow-100">
                <ShieldAlert size={14} className="text-yellow-600" />
                <span className="text-xs font-medium text-yellow-700">Retenida por lenguaje inapropiado — requiere revisión manual</span>
              </div>
            )}

            <div className="p-4 space-y-3">
              {/* Header */}
              <div>
                <div className="flex items-center gap-2 flex-wrap mb-1">
                  <p className="font-semibold text-gray-800">{resena.cliente_nombre}</p>
                  {renderStars(resena.rating)}
                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${getEstadoStyle(resena.estado)}`}>
                    {resena.estado === 'pendiente' ? 'En revisión' : resena.estado.charAt(0).toUpperCase() + resena.estado.slice(1)}
                  </span>
                  {resena.auto_aprobada && resena.estado === 'aprobada' && (
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-50 text-blue-600 font-medium">Auto-aprobada</span>
                  )}
                </div>
                {/* Producto con link */}
                <a
                  href={`/producto/${resena.producto_id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs text-pier-verde hover:text-pier-verde-oscuro font-medium transition-colors group"
                >
                  {resena.producto_nombre}
                  <span className="text-gray-400">·</span>
                  <span className="text-gray-400 group-hover:text-gray-500">{resena.producto_categoria}</span>
                  <ExternalLink size={10} className="opacity-0 group-hover:opacity-100 transition-opacity" />
                </a>
                <p className="text-xs text-gray-400 mt-0.5">{formatearFecha(resena.created_at)}</p>
              </div>

              {/* Título y Comentario */}
              {resena.titulo && <p className="text-sm font-semibold text-gray-800 mb-1">{resena.titulo}</p>}
              <p className="text-sm text-gray-700">{resena.comentario}</p>

              {/* Badges: verificada + likes */}
              <div className="flex items-center gap-3 mt-2">
                {resena.verificada && (
                  <span className="text-[10px] text-pier-verde flex items-center gap-1 bg-pier-verde/5 px-2 py-0.5 rounded-full"><Check size={10} /> Compra verificada</span>
                )}
                {resena.util_count > 0 && (
                  <span className="text-[10px] text-gray-400 flex items-center gap-1"><ThumbsUp size={10} /> {resena.util_count} personas la encontraron útil</span>
                )}
              </div>

              {/* Respuesta existente */}
              {resena.respuesta_negocio && (
                <div className="ml-4 p-3 bg-pier-verde/5 rounded-xl border-l-2 border-pier-verde">
                  <p className="text-xs font-semibold text-pier-verde mb-1">Respuesta de Pier Repostería</p>
                  <p className="text-sm text-gray-700">{resena.respuesta_negocio}</p>
                </div>
              )}

              {/* Motivo rechazo */}
              {resena.estado === 'rechazada' && resena.motivo_rechazo && (
                <div className="ml-4 p-3 bg-red-50 rounded-xl border-l-2 border-red-300">
                  <p className="text-xs font-semibold text-red-600 mb-1">Motivo del rechazo</p>
                  <p className="text-sm text-gray-700">{resena.motivo_rechazo}</p>
                </div>
              )}

              {/* Campo respuesta abierto */}
              {respuestaAbierta === resena.id && (
                <div className="ml-4 space-y-2">
                  <p className="text-xs font-semibold text-gray-600">Responder como Pier Repostería:</p>
                  <textarea
                    value={respuestaTexto}
                    onChange={(e) => setRespuestaTexto(e.target.value)}
                    rows={3}
                    placeholder="Escribe tu respuesta al cliente... (visible públicamente)"
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-pier-verde focus:ring-1 focus:ring-pier-verde resize-none"
                    autoFocus
                  />
                  <div className="flex items-center justify-between">
                    <p className="text-[10px] text-gray-400">Visible para todos los clientes en la página del producto</p>
                    <div className="flex gap-2">
                      <button onClick={() => { setRespuestaAbierta(null); setRespuestaTexto(''); }}
                        className="px-3 py-1.5 text-xs font-medium text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors">
                        Cancelar
                      </button>
                      <button onClick={() => enviarRespuesta(resena.id)}
                        className="flex items-center gap-1.5 px-4 py-1.5 text-xs font-medium text-white bg-pier-verde rounded-lg hover:bg-pier-verde-oscuro transition-colors">
                        <Send size={12} /> Publicar respuesta
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Barra de acciones */}
              <div className="flex items-center justify-between pt-2 border-t border-gray-50">
                {resena.estado === 'pendiente' && (
                  <div className="flex items-center gap-2">
                    <button onClick={() => setModalAccion({ resena, accion: 'aprobar' })}
                      className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-green-700 bg-green-50 rounded-lg hover:bg-green-100 transition-colors">
                      <ThumbsUp size={13} /> Aprobar
                    </button>
                    <button onClick={() => { setModalAccion({ resena, accion: 'rechazar' }); setMotivoRechazo(''); }}
                      className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-600 bg-red-50 rounded-lg hover:bg-red-100 transition-colors">
                      <ThumbsDown size={13} /> Rechazar
                    </button>
                  </div>
                )}

                {resena.estado === 'aprobada' && !resena.respuesta_negocio && respuestaAbierta !== resena.id && (
                  <button onClick={() => { setRespuestaAbierta(resena.id); setRespuestaTexto(''); }}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-pier-verde bg-pier-verde/10 rounded-lg hover:bg-pier-verde/20 transition-colors">
                    <MessageCircle size={13} /> Responder como Pier Repostería
                  </button>
                )}

                {resena.estado === 'aprobada' && resena.respuesta_negocio && (
                  <span className="flex items-center gap-1.5 text-[10px] text-pier-verde font-medium">
                    <Check size={12} /> Respondida
                  </span>
                )}

                {resena.estado === 'rechazada' && (
                  <span className="flex items-center gap-1.5 text-[10px] text-red-500 font-medium">
                    <X size={12} /> No publicada
                  </span>
                )}

                <a href={`/producto/${resena.producto_id}`} target="_blank" rel="noopener noreferrer"
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-500 bg-gray-50 rounded-lg hover:bg-gray-100 hover:text-gray-700 transition-colors">
                  <ExternalLink size={12} /> Ver producto
                </a>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Modal Aprobar/Rechazar */}
      {modalAccion && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setModalAccion(null)} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6">
            <h3 className="text-lg font-bold text-gray-800 mb-2">
              {modalAccion.accion === 'aprobar' ? 'Aprobar reseña' : 'Rechazar reseña'}
            </h3>
            <p className="text-sm text-gray-500 mb-1">De <span className="font-bold">{modalAccion.resena.cliente_nombre}</span></p>
            <p className="text-xs text-gray-400 mb-4">Sobre: {modalAccion.resena.producto_nombre}</p>
            <div className="p-3 bg-gray-50 rounded-xl mb-4">
              <p className="text-sm text-gray-600 italic">"{modalAccion.resena.comentario}"</p>
            </div>
            {modalAccion.accion === 'aprobar' && (
              <p className="text-sm text-green-700 bg-green-50 p-3 rounded-xl mb-4">Esta reseña será visible públicamente en la página del producto.</p>
            )}
            {modalAccion.accion === 'rechazar' && (
              <div className="mb-4">
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Motivo del rechazo <span className="text-red-500">*</span></label>
                <textarea value={motivoRechazo} onChange={(e) => setMotivoRechazo(e.target.value)}
                  rows={3} placeholder="Explica por qué se rechaza (mín. 10 caracteres)..."
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-pier-verde resize-none" />
                <p className="text-xs text-gray-400 mt-1">{motivoRechazo.length}/10 caracteres mínimo</p>
              </div>
            )}
            <div className="flex gap-3">
              <button onClick={() => setModalAccion(null)}
                className="flex-1 px-4 py-2.5 text-sm font-medium text-gray-700 bg-gray-100 rounded-xl hover:bg-gray-200">Cancelar</button>
              <button onClick={procesarAccion}
                className={`flex-1 px-4 py-2.5 text-sm font-medium rounded-xl ${
                  modalAccion.accion === 'aprobar' ? 'bg-pier-verde text-white hover:bg-pier-verde-oscuro' : 'bg-red-500 text-white hover:bg-red-600'
                }`}>{modalAccion.accion === 'aprobar' ? 'Aprobar' : 'Rechazar'}</button>
            </div>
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

export default GestionResenas;