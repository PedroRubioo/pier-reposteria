import { useState, useEffect } from 'react';
import {
  MessageSquare, Send, Clock, CheckCircle, AlertCircle, RefreshCw,
  Plus, X, ChevronDown, ChevronUp, Loader2
} from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

type TipoQueja = 'queja' | 'sugerencia' | 'comentario';
type CategoriaQueja = 'producto' | 'servicio' | 'plataforma' | 'otro';
type EstadoQueja = 'pendiente' | 'en_proceso' | 'resuelto';

interface Queja {
  id: number;
  numero_ticket: string;
  tipo: TipoQueja;
  categoria: CategoriaQueja;
  asunto: string;
  descripcion: string;
  estado: EstadoQueja;
  respuesta: string | null;
  pedido_id: number | null;
  created_at: string;
}

interface Pedido {
  id: number;
  numero: string;
  estado: string;
  total: string | number;
  created_at: string;
}

interface FormData {
  tipo: TipoQueja;
  categoria: CategoriaQueja;
  asunto: string;
  descripcion: string;
  pedido_id: string;
}

const getToken = () => localStorage.getItem('pierreposteria_token');
const authHeaders = () => ({
  'Authorization': `Bearer ${getToken()}`,
  'Content-Type': 'application/json'
});

const Quejas = () => {
  const [quejas, setQuejas] = useState<Queja[]>([]);
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [cargando, setCargando] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [quejaExpandida, setQuejaExpandida] = useState<number | null>(null);
  const [toast, setToast] = useState<{ mensaje: string; tipo: 'exito' | 'error' } | null>(null);

  const [form, setForm] = useState<FormData>({
    tipo: 'queja',
    categoria: 'producto',
    asunto: '',
    descripcion: '',
    pedido_id: ''
  });

  const mostrarToast = (mensaje: string, tipo: 'exito' | 'error') => {
    setToast({ mensaje, tipo });
    setTimeout(() => setToast(null), 4000);
  };

  const cargarQuejas = async () => {
    try {
      const res = await fetch(`${API_URL}/api/quejas/mis-quejas`, { headers: authHeaders() });
      const data = await res.json();
      if (data.success) setQuejas(data.quejas);
    } catch {
      /* silencio */
    } finally {
      setCargando(false);
    }
  };

  const cargarPedidos = async () => {
    try {
      const res = await fetch(`${API_URL}/api/pedidos/mis-pedidos`, { headers: authHeaders() });
      const data = await res.json();
      if (data.success) setPedidos(data.pedidos);
    } catch {
      /* silencio */
    }
  };

  useEffect(() => {
    cargarQuejas();
    cargarPedidos();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.asunto.trim() || !form.descripcion.trim()) {
      mostrarToast('Completa todos los campos obligatorios', 'error');
      return;
    }

    setEnviando(true);
    try {
      const body: Record<string, string | number> = {
        tipo: form.tipo,
        categoria: form.categoria,
        asunto: form.asunto.trim(),
        descripcion: form.descripcion.trim()
      };
      if (form.pedido_id) body.pedido_id = Number(form.pedido_id);

      const res = await fetch(`${API_URL}/api/quejas`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify(body)
      });
      const data = await res.json();

      if (data.success) {
        mostrarToast('Tu queja ha sido enviada correctamente', 'exito');
        setForm({ tipo: 'queja', categoria: 'producto', asunto: '', descripcion: '', pedido_id: '' });
        setMostrarFormulario(false);
        cargarQuejas();
      } else {
        mostrarToast(data.message || 'Error al enviar la queja', 'error');
      }
    } catch {
      mostrarToast('Error de conexión al enviar la queja', 'error');
    } finally {
      setEnviando(false);
    }
  };

  const getEstadoBadge = (estado: EstadoQueja) => {
    switch (estado) {
      case 'pendiente':
        return { label: 'Pendiente', color: 'bg-yellow-100 text-yellow-700', icon: <Clock size={14} /> };
      case 'en_proceso':
        return { label: 'En proceso', color: 'bg-blue-100 text-blue-700', icon: <RefreshCw size={14} /> };
      case 'resuelto':
        return { label: 'Resuelto', color: 'bg-green-100 text-green-700', icon: <CheckCircle size={14} /> };
    }
  };

  const getTipoLabel = (tipo: TipoQueja) => {
    switch (tipo) {
      case 'queja': return 'Queja';
      case 'sugerencia': return 'Sugerencia';
      case 'comentario': return 'Comentario';
    }
  };

  const getCategoriaLabel = (categoria: CategoriaQueja) => {
    switch (categoria) {
      case 'producto': return 'Producto';
      case 'servicio': return 'Servicio';
      case 'plataforma': return 'Plataforma';
      case 'otro': return 'Otro';
    }
  };

  const formatearFecha = (fechaStr: string) => {
    return new Date(fechaStr).toLocaleDateString('es-MX', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
  };

  if (cargando) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-pier-arena/30 to-white pt-32 flex items-center justify-center">
        <RefreshCw size={32} className="animate-spin text-pier-verde" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-pier-arena/30 to-white pt-24">
      {/* Toast */}
      {toast && (
        <div className={`fixed top-28 right-6 z-50 px-6 py-4 rounded-xl shadow-2xl flex items-center gap-3 animate-slide-in-right ${toast.tipo === 'exito' ? 'bg-green-500 text-white' : 'bg-red-500 text-white'}`}>
          {toast.tipo === 'exito' ? <CheckCircle size={20} /> : <AlertCircle size={20} />}
          <span className="font-medium">{toast.mensaje}</span>
          <button onClick={() => setToast(null)} className="ml-2 hover:opacity-70"><X size={16} /></button>
        </div>
      )}

      {/* Header */}
      <section className="bg-gradient-to-br from-pier-verde-oscuro via-pier-verde to-pier-verde-oscuro text-white pt-12 pb-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-sm">
                <MessageSquare size={32} className="text-white" />
              </div>
              <div>
                <h1 className="text-4xl font-heading font-bold">Mis Quejas</h1>
                <p className="text-pier-arena">{quejas.length} quejas registradas</p>
              </div>
            </div>
            <button
              onClick={() => setMostrarFormulario(true)}
              className="flex items-center gap-2 bg-white text-pier-verde font-semibold px-6 py-3 rounded-xl hover:bg-pier-arena transition-colors shadow-lg"
            >
              <Plus size={20} />
              Nueva Queja
            </button>
          </div>
        </div>
      </section>

      {/* Modal Formulario */}
      {mostrarFormulario && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
              <h2 className="text-xl font-heading font-bold text-gray-800">Nueva Queja o Sugerencia</h2>
              <button onClick={() => setMostrarFormulario(false)} className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-5">
              {/* Tipo */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Tipo</label>
                <select
                  value={form.tipo}
                  onChange={e => setForm({ ...form, tipo: e.target.value as TipoQueja })}
                  className="w-full border border-gray-200 rounded-xl px-4 py-3 text-gray-700 focus:ring-2 focus:ring-pier-verde focus:border-transparent outline-none transition-all"
                >
                  <option value="queja">Queja</option>
                  <option value="sugerencia">Sugerencia</option>
                  <option value="comentario">Comentario</option>
                </select>
              </div>

              {/* Categoria */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Categoria</label>
                <select
                  value={form.categoria}
                  onChange={e => setForm({ ...form, categoria: e.target.value as CategoriaQueja })}
                  className="w-full border border-gray-200 rounded-xl px-4 py-3 text-gray-700 focus:ring-2 focus:ring-pier-verde focus:border-transparent outline-none transition-all"
                >
                  <option value="producto">Producto</option>
                  <option value="servicio">Servicio</option>
                  <option value="plataforma">Plataforma</option>
                  <option value="otro">Otro</option>
                </select>
              </div>

              {/* Pedido asociado (opcional) */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Pedido asociado <span className="text-gray-400 font-normal">(opcional)</span>
                </label>
                <select
                  value={form.pedido_id}
                  onChange={e => setForm({ ...form, pedido_id: e.target.value })}
                  className="w-full border border-gray-200 rounded-xl px-4 py-3 text-gray-700 focus:ring-2 focus:ring-pier-verde focus:border-transparent outline-none transition-all"
                >
                  <option value="">Sin pedido asociado</option>
                  {pedidos.map(p => (
                    <option key={p.id} value={p.id}>
                      #{p.numero} - ${parseFloat(String(p.total)).toFixed(2)} ({p.estado})
                    </option>
                  ))}
                </select>
              </div>

              {/* Asunto */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Asunto *</label>
                <input
                  type="text"
                  value={form.asunto}
                  onChange={e => setForm({ ...form, asunto: e.target.value })}
                  placeholder="Describe brevemente tu queja"
                  maxLength={150}
                  className="w-full border border-gray-200 rounded-xl px-4 py-3 text-gray-700 focus:ring-2 focus:ring-pier-verde focus:border-transparent outline-none transition-all"
                />
              </div>

              {/* Descripcion */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Descripcion *</label>
                <textarea
                  value={form.descripcion}
                  onChange={e => setForm({ ...form, descripcion: e.target.value })}
                  placeholder="Detalla tu queja o sugerencia..."
                  rows={4}
                  maxLength={1000}
                  className="w-full border border-gray-200 rounded-xl px-4 py-3 text-gray-700 focus:ring-2 focus:ring-pier-verde focus:border-transparent outline-none transition-all resize-none"
                />
                <p className="text-xs text-gray-400 mt-1 text-right">{form.descripcion.length}/1000</p>
              </div>

              <button
                type="submit"
                disabled={enviando}
                className="w-full bg-gradient-to-r from-pier-verde to-pier-verde-oscuro text-white font-semibold py-3 rounded-xl hover:shadow-lg transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {enviando ? (
                  <><Loader2 size={20} className="animate-spin" /> Enviando...</>
                ) : (
                  <><Send size={20} /> Enviar Queja</>
                )}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Lista de Quejas */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {quejas.length === 0 ? (
          <div className="text-center py-20">
            <MessageSquare size={64} className="mx-auto text-gray-300 mb-4" />
            <h3 className="text-xl font-semibold text-gray-600 mb-2">No tienes quejas registradas</h3>
            <p className="text-gray-400 mb-6">Si tienes alguna queja, sugerencia o comentario, no dudes en hacernoslo saber.</p>
            <button
              onClick={() => setMostrarFormulario(true)}
              className="inline-flex items-center gap-2 bg-pier-verde text-white font-semibold px-6 py-3 rounded-xl hover:bg-pier-verde-oscuro transition-colors"
            >
              <Plus size={20} /> Crear Primera Queja
            </button>
          </div>
        ) : (
          <div className="space-y-4 lista-escalonada">
            {quejas.map(queja => {
              const badge = getEstadoBadge(queja.estado);
              const expandida = quejaExpandida === queja.id;

              return (
                <div key={queja.id} className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-md transition-shadow">
                  <button
                    onClick={() => setQuejaExpandida(expandida ? null : queja.id)}
                    className="w-full px-6 py-5 flex items-center justify-between text-left"
                  >
                    <div className="flex items-center gap-4 flex-1 min-w-0">
                      <div className="w-12 h-12 bg-pier-verde/10 rounded-xl flex items-center justify-center flex-shrink-0">
                        <MessageSquare size={22} className="text-pier-verde" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-3 flex-wrap">
                          <span className="text-xs font-mono text-gray-400">{queja.numero_ticket}</span>
                          <span className={`inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-full ${badge.color}`}>
                            {badge.icon} {badge.label}
                          </span>
                          <span className="text-xs bg-gray-100 text-gray-600 px-2.5 py-1 rounded-full">{getTipoLabel(queja.tipo)}</span>
                          <span className="text-xs bg-gray-100 text-gray-600 px-2.5 py-1 rounded-full">{getCategoriaLabel(queja.categoria)}</span>
                        </div>
                        <h3 className="font-semibold text-gray-800 mt-1 truncate">{queja.asunto}</h3>
                        <p className="text-sm text-gray-400">{formatearFecha(queja.created_at)}</p>
                      </div>
                    </div>
                    {expandida ? <ChevronUp size={20} className="text-gray-400 flex-shrink-0" /> : <ChevronDown size={20} className="text-gray-400 flex-shrink-0" />}
                  </button>

                  {expandida && (
                    <div className="px-6 pb-6 border-t border-gray-50 pt-4 space-y-4">
                      <div>
                        <h4 className="text-sm font-semibold text-gray-500 mb-1">Descripcion</h4>
                        <p className="text-gray-700 whitespace-pre-line">{queja.descripcion}</p>
                      </div>
                      {queja.pedido_id && (
                        <div>
                          <h4 className="text-sm font-semibold text-gray-500 mb-1">Pedido asociado</h4>
                          <p className="text-gray-700">Pedido #{queja.pedido_id}</p>
                        </div>
                      )}
                      {queja.estado === 'resuelto' && queja.respuesta && (
                        <div className="bg-green-50 border border-green-200 rounded-xl p-4">
                          <div className="flex items-center gap-2 mb-2">
                            <CheckCircle size={18} className="text-green-600" />
                            <h4 className="font-semibold text-green-700">Respuesta del equipo</h4>
                          </div>
                          <p className="text-green-800 whitespace-pre-line">{queja.respuesta}</p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};

export default Quejas;
