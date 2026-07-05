import { useState, useEffect, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Search, Check, AlertTriangle, MessageSquareWarning, Clock, Send,  ChevronDown, ChevronUp,  ExternalLink } from 'lucide-react';
import { useAutoRefresh } from '../../hooks/useAutoRefresh';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

interface Queja {
  id: number; ticket: string; tipo: 'queja' | 'sugerencia' | 'comentario';
  categoria: 'producto' | 'servicio' | 'plataforma' | 'otro';
  cliente_nombre: string; cliente_email: string; asunto: string; descripcion: string;
  pedido_numero: string | null;
  prioridad: 'alta' | 'media' | 'baja';
  estado: 'pendiente' | 'en_proceso' | 'resuelto';
  respuesta: string; created_at: string; updated_at: string;
}


const TIPOS = { queja: { label: 'Queja', color: 'bg-red-50 text-red-600' }, sugerencia: { label: 'Sugerencia', color: 'bg-blue-50 text-blue-600' }, comentario: { label: 'Comentario', color: 'bg-green-50 text-green-600' } };
const CATEGORIAS = { producto: 'Producto', servicio: 'Servicio', plataforma: 'Plataforma', otro: 'Otro' };
const PRIORIDADES = { alta: { label: 'Alta', color: 'text-red-600 bg-red-50' }, media: { label: 'Media', color: 'text-yellow-600 bg-yellow-50' }, baja: { label: 'Baja', color: 'text-gray-500 bg-gray-100' } };
const ESTADOS_QUEJA = { pendiente: { label: 'Pendiente', color: 'bg-yellow-50 text-yellow-700', dot: 'bg-yellow-500' }, en_proceso: { label: 'En proceso', color: 'bg-blue-50 text-blue-700', dot: 'bg-blue-500' }, resuelto: { label: 'Resuelto', color: 'bg-green-50 text-green-700', dot: 'bg-green-500' } };

const RESPUESTAS_RAPIDAS: Record<string, string[]> = {
  queja: [
    'Lamentamos mucho la experiencia que tuviste. Tomamos nota de tu comentario para mejorar nuestro servicio. Nos encantarÃ­a compensarte en tu prÃ³xima visita.',
    'Agradecemos que nos compartas tu experiencia. Ya tomamos medidas para que esto no vuelva a ocurrir. Te ofrecemos un descuento en tu prÃ³ximo pedido como disculpa.',
    'Sentimos mucho lo sucedido. Tu satisfacciÃ³n es muy importante para nosotros. Nos pondremos en contacto contigo directamente para resolverlo.',
  ],
  sugerencia: [
    'Â¡Excelente sugerencia! La compartiremos con nuestro equipo para evaluarla. Gracias por ayudarnos a mejorar.',
    'Nos encanta recibir ideas de nuestros clientes. Tomaremos en cuenta tu sugerencia para futuras mejoras en nuestro servicio.',
    'Gracias por tomarte el tiempo de escribirnos. Es una gran idea que vamos a considerar seriamente.',
  ],
  comentario: [
    'Â¡Muchas gracias por tus palabras! Nos motiva saber que disfrutas nuestros productos. Te esperamos pronto.',
    'Â¡Nos alegra mucho leer esto! Tu preferencia es lo que nos impulsa a seguir mejorando. Â¡Gracias por ser parte de Pier ReposterÃ­a!',
    'Gracias por compartir tu experiencia con nosotros. Nos llena de alegrÃ­a saber que te gustÃ³. Â¡Te esperamos de vuelta!',
  ],
};

const GestionQuejas = () => {
  const [quejas, setQuejas] = useState<Queja[]>([]);
  
  const getToken = () => localStorage.getItem('pierreposteria_token');
  const authHeaders = () => ({ 'Authorization': `Bearer ${getToken()}`, 'Content-Type': 'application/json' });

  const cargarQuejas = async () => {
    try {
      const res = await fetch(`${API_URL}/api/quejas`, { headers: authHeaders() });
      const data = await res.json();
      if (data.success) setQuejas(data.quejas);
    } catch { console.error('Error cargando quejas'); }
    
  };
  useEffect(() => { cargarQuejas(); }, []);

  // Datos al momento: se refrescan solos sin recargar la pÃ¡gina
  useAutoRefresh(cargarQuejas, 30000);

  const [busqueda, setBusqueda] = useState('');
  const [filtroEstado, setFiltroEstado] = useState('todos');
  const [filtroTipo, setFiltroTipo] = useState('todos');
  const [quejaExpandida, setQuejaExpandida] = useState<number | null>(null);
  const [respuestaTexto, setRespuestaTexto] = useState('');
  const [toast, setToast] = useState<{ mensaje: string; tipo: 'exito' | 'error' } | null>(null);

  const mostrarToast = useCallback((mensaje: string, tipo: 'exito' | 'error') => {
    setToast({ mensaje, tipo });
    setTimeout(() => setToast(null), 3000);
  }, []);

  const quejasFiltradas = useMemo(() => {
    return quejas.filter(q => {
      const matchBusqueda = q.ticket.toLowerCase().includes(busqueda.toLowerCase()) ||
                            q.cliente_nombre.toLowerCase().includes(busqueda.toLowerCase()) ||
                            q.asunto.toLowerCase().includes(busqueda.toLowerCase());
      const matchEstado = filtroEstado === 'todos' || q.estado === filtroEstado;
      const matchTipo = filtroTipo === 'todos' || q.tipo === filtroTipo;
      return matchBusqueda && matchEstado && matchTipo;
    }).sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }, [quejas, busqueda, filtroEstado, filtroTipo]);

  const enviarRespuesta = (quejaId: number) => {
    if (respuestaTexto.trim().length < 10) {
      mostrarToast('La respuesta debe tener al menos 10 caracteres', 'error');
      return;
    }
    fetch(`${API_URL}/api/quejas/${quejaId}`, { method: 'PUT', headers: authHeaders(), body: JSON.stringify({ estado: 'resuelto', respuesta: respuestaTexto.trim() }) }).catch(() => {});
    setQuejas(prev => prev.map(q => q.id === quejaId ? { ...q, respuesta: respuestaTexto.trim(), estado: 'resuelto' as const, updated_at: new Date().toISOString() } : q));
    mostrarToast('Respuesta enviada y ticket resuelto', 'exito');
    setRespuestaTexto('');
  };

  const marcarEnProceso = (quejaId: number) => {
    fetch(`${API_URL}/api/quejas/${quejaId}`, { method: 'PUT', headers: authHeaders(), body: JSON.stringify({ estado: 'en_proceso' }) }).catch(() => {});
    setQuejas(prev => prev.map(q => q.id === quejaId ? { ...q, estado: 'en_proceso' as const, updated_at: new Date().toISOString() } : q));
    mostrarToast('Ticket marcado en proceso', 'exito');
  };

  const tiempoTranscurrido = (fecha: string): { texto: string; urgente: boolean } => {
    const diff = Date.now() - new Date(fecha).getTime();
    const horas = Math.floor(diff / (1000 * 60 * 60));
    const dias = Math.floor(horas / 24);
    if (dias > 2) return { texto: `${dias} dÃ­as sin respuesta`, urgente: true };
    if (dias >= 1) return { texto: `${dias} dÃ­a${dias > 1 ? 's' : ''} sin respuesta`, urgente: true };
    if (horas >= 1) return { texto: `${horas}h sin respuesta`, urgente: horas > 12 };
    return { texto: 'Reciente', urgente: false };
  };

  const stats = useMemo(() => ({
    pendientes: quejas.filter(q => q.estado === 'pendiente').length,
    enProceso: quejas.filter(q => q.estado === 'en_proceso').length,
    resueltos: quejas.filter(q => q.estado === 'resuelto').length,
    quejasTotales: quejas.filter(q => q.tipo === 'queja').length,
  }), [quejas]);

  const formatearFecha = (f: string) => new Date(f).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-gray-800">Quejas y Sugerencias</h2>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { icon: Clock, bg: 'bg-yellow-50', color: 'text-yellow-600', val: stats.pendientes, label: 'Pendientes' },
          { icon: MessageSquareWarning, bg: 'bg-blue-50', color: 'text-blue-600', val: stats.enProceso, label: 'En proceso' },
          { icon: Check, bg: 'bg-green-50', color: 'text-green-600', val: stats.resueltos, label: 'Resueltos' },
          { icon: AlertTriangle, bg: 'bg-red-50', color: 'text-red-500', val: stats.quejasTotales, label: 'Quejas' },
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
          <input type="text" placeholder="Buscar por ticket, cliente o asunto..." value={busqueda} onChange={(e) => setBusqueda(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-pier-verde focus:ring-1 focus:ring-pier-verde" />
        </div>
        <select value={filtroTipo} onChange={(e) => setFiltroTipo(e.target.value)}
          className="px-4 py-2.5 border border-gray-200 rounded-xl text-sm bg-white focus:outline-none focus:border-pier-verde cursor-pointer">
          <option value="todos">Todos los tipos</option>
          <option value="queja">Quejas</option>
          <option value="sugerencia">Sugerencias</option>
          <option value="comentario">Comentarios</option>
        </select>
        <select value={filtroEstado} onChange={(e) => setFiltroEstado(e.target.value)}
          className="px-4 py-2.5 border border-gray-200 rounded-xl text-sm bg-white focus:outline-none focus:border-pier-verde cursor-pointer">
          <option value="todos">Todos</option>
          <option value="pendiente">Pendientes</option>
          <option value="en_proceso">En proceso</option>
          <option value="resuelto">Resueltos</option>
        </select>
      </div>

      <div className="space-y-3">
        {quejasFiltradas.length === 0 ? (
          <div className="bg-white rounded-xl py-16 text-center border border-gray-100">
            <MessageSquareWarning size={48} className="mx-auto text-gray-300 mb-4" />
            <h3 className="text-lg font-semibold text-gray-500">No hay mensajes</h3>
          </div>
        ) : quejasFiltradas.map(queja => {
          const isExpanded = quejaExpandida === queja.id;
          const tipoInfo = TIPOS[queja.tipo];
          const estadoInfo = ESTADOS_QUEJA[queja.estado];
          const prioridadInfo = PRIORIDADES[queja.prioridad];
          const tiempo = queja.estado !== 'resuelto' ? tiempoTranscurrido(queja.created_at) : null;
          return (
            <div key={queja.id} className={`bg-white rounded-xl border shadow-sm overflow-hidden ${
              tiempo?.urgente ? 'border-red-200' : 'border-gray-100'
            }`}>
              <div className="flex items-center justify-between p-4 cursor-pointer hover:bg-gray-50" onClick={() => { setQuejaExpandida(isExpanded ? null : queja.id); setRespuestaTexto(''); }}>
                <div className="flex items-center gap-4 min-w-0">
                  <div className="flex flex-col items-center gap-1">
                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${tipoInfo.color}`}>{tipoInfo.label}</span>
                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${prioridadInfo.color}`}>{prioridadInfo.label}</span>
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <code className="text-xs text-gray-400">{queja.ticket}</code>
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${estadoInfo.color}`}>
                        <span className={`w-1 h-1 rounded-full ${estadoInfo.dot}`} />{estadoInfo.label}
                      </span>
                      {tiempo && (
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium ${
                          tiempo.urgente ? 'bg-red-50 text-red-600' : 'bg-gray-50 text-gray-400'
                        }`}>
                          <Clock size={9} />{tiempo.texto}
                        </span>
                      )}
                    </div>
                    <p className="font-semibold text-gray-800 truncate">{queja.asunto}</p>
                    <p className="text-xs text-gray-400">{queja.cliente_nombre} Â· {formatearFecha(queja.created_at)}</p>
                  </div>
                </div>
                {isExpanded ? <ChevronUp size={16} className="text-gray-400" /> : <ChevronDown size={16} className="text-gray-400" />}
              </div>
              {isExpanded && (
                <div className="border-t border-gray-100 p-4 bg-gray-50/50 space-y-4">
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                    <div><p className="text-xs text-gray-500">Cliente</p><p className="font-medium">{queja.cliente_nombre}</p><p className="text-xs text-gray-400">{queja.cliente_email}</p></div>
                    <div><p className="text-xs text-gray-500">CategorÃ­a</p><p className="font-medium">{CATEGORIAS[queja.categoria]}</p></div>
                    <div><p className="text-xs text-gray-500">Pedido</p>
                      {queja.pedido_numero ? (
                        <Link to="/empleado/pedidos" className="text-sm font-medium text-pier-verde hover:text-pier-verde-oscuro flex items-center gap-1">
                          {queja.pedido_numero} <ExternalLink size={12} />
                        </Link>
                      ) : <p className="font-medium text-gray-400">N/A</p>}
                    </div>
                    <div><p className="text-xs text-gray-500">Fecha</p><p className="font-medium">{formatearFecha(queja.created_at)}</p></div>
                  </div>
                  <div><p className="text-xs text-gray-500 mb-1">Mensaje del cliente</p><p className="text-sm text-gray-700 bg-white p-3 rounded-xl border border-gray-100">{queja.descripcion}</p></div>
                  {queja.respuesta && (
                    <div className="p-3 bg-pier-verde/5 rounded-xl border border-pier-verde/10">
                      <p className="text-xs font-semibold text-pier-verde mb-1">Respuesta de Pier ReposterÃ­a</p>
                      <p className="text-sm text-gray-700">{queja.respuesta}</p>
                    </div>
                  )}
                  {queja.estado !== 'resuelto' && (
                    <div className="space-y-3">
                      {queja.estado === 'pendiente' && (
                        <button onClick={() => marcarEnProceso(queja.id)}
                          className="text-xs text-blue-600 hover:text-blue-800 font-medium">Marcar como en proceso</button>
                      )}
                      <div>
                        <label className="block text-xs font-semibold text-gray-700 mb-1.5">Responder al cliente</label>
                        <div className="flex flex-wrap gap-1.5 mb-2">
                          {(RESPUESTAS_RAPIDAS[queja.tipo] || RESPUESTAS_RAPIDAS.comentario).map((nota, idx) => (
                            <button key={idx} onClick={() => setRespuestaTexto(nota)}
                              className={`text-[11px] px-3 py-1.5 rounded-full border transition-all ${
                                respuestaTexto === nota
                                  ? 'bg-pier-verde/10 border-pier-verde/30 text-pier-verde font-semibold'
                                  : 'bg-white border-gray-200 text-gray-600 hover:border-pier-verde/30 hover:bg-pier-verde/5'
                              }`}>
                              {nota.slice(0, 50)}...
                            </button>
                          ))}
                        </div>
                        <textarea value={respuestaTexto} onChange={(e) => setRespuestaTexto(e.target.value)}
                          rows={3} placeholder="Escribe tu respuesta o selecciona una respuesta rÃ¡pida..."
                          className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-pier-verde focus:ring-1 focus:ring-pier-verde resize-none" />
                      </div>
                      <div className="flex justify-end">
                        <button onClick={() => enviarRespuesta(queja.id)}
                          className="flex items-center gap-2 bg-pier-verde text-white px-5 py-2.5 rounded-xl text-sm font-medium hover:bg-pier-verde-oscuro transition-colors">
                          <Send size={14} /> Enviar respuesta
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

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

export default GestionQuejas;