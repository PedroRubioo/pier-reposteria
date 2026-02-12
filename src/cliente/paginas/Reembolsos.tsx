import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  RotateCcw, 
  Clock, 
  Check, 
  X, 
  AlertCircle, 
  Camera, 
  ChevronDown, 
  ChevronUp, 
  Package, 
  FileText, 
  MessageSquare,
  ArrowLeft,
  Upload,
  Info
} from 'lucide-react';

type EstadoReembolso = 'pendiente' | 'en_revision' | 'aprobado' | 'rechazado' | 'procesado';

interface Reembolso {
  id: string;
  pedidoId: string;
  fecha: string;
  producto: string;
  cantidad: number;
  motivo: string;
  descripcion: string;
  estado: EstadoReembolso;
  monto: number;
  fotos: string[];
  respuestaAdmin?: string;
  fechaResolucion?: string;
}

const Reembolsos: React.FC = () => {
  const [visibleSections, setVisibleSections] = useState<Set<string>>(new Set());
  const [vistaActiva, setVistaActiva] = useState<'historial' | 'nueva'>('historial');
  const [reembolsoExpandido, setReembolsoExpandido] = useState<string | null>(null);
  const [filtroEstado, setFiltroEstado] = useState<string>('todos');

  // Estado del formulario nueva solicitud
  const [formData, setFormData] = useState({
    pedidoId: '',
    producto: '',
    motivo: '',
    descripcion: '',
  });
  const [fotosPreview, setFotosPreview] = useState<string[]>([]);
  const [enviando, setEnviando] = useState(false);
  const [enviado, setEnviado] = useState(false);

  // Datos mock de reembolsos
  const reembolsos: Reembolso[] = [
    {
      id: 'REEM-0012',
      pedidoId: 'PIER-0038',
      fecha: '2025-01-29',
      producto: 'Chocoflan Chico',
      cantidad: 1,
      motivo: 'Producto dañado',
      descripcion: 'El chocoflan llegó con la cubierta completamente desprendida, aparentemente se volteó durante el almacenamiento.',
      estado: 'aprobado',
      monto: 225,
      fotos: [],
      respuestaAdmin: 'Reembolso aprobado. El monto será devuelto a su método de pago original en un máximo de 3 horas hábiles.',
      fechaResolucion: '2025-01-29',
    },
    {
      id: 'REEM-0009',
      pedidoId: 'PIER-0025',
      fecha: '2025-01-21',
      producto: 'Pastel de Zanahoria Grande',
      cantidad: 1,
      motivo: 'No corresponde al pedido',
      descripcion: 'Solicité pastel de zanahoria con nuez pero me entregaron sin nuez.',
      estado: 'en_revision',
      monto: 380,
      fotos: [],
    },
    {
      id: 'REEM-0005',
      pedidoId: 'PIER-0015',
      fecha: '2025-01-10',
      producto: 'Cheesecake de Oreo',
      cantidad: 1,
      motivo: 'Producto en mal estado',
      descripcion: 'El cheesecake tenía un sabor ácido, posiblemente estaba pasado de fecha.',
      estado: 'rechazado',
      monto: 430,
      fotos: [],
      respuestaAdmin: 'Solicitud rechazada. El producto fue recogido fuera del horario acordado (más de 24 horas después). Según nuestras políticas, la recolección debe ser el mismo día.',
      fechaResolucion: '2025-01-12',
    },
    {
      id: 'REEM-0003',
      pedidoId: 'PIER-0010',
      fecha: '2025-01-05',
      producto: 'Rosca Cielito Lindo',
      cantidad: 1,
      motivo: 'Producto dañado',
      descripcion: 'La rosca estaba partida por la mitad al momento de recibirla.',
      estado: 'procesado',
      monto: 350,
      fotos: [],
      respuestaAdmin: 'Reembolso procesado exitosamente. El monto ha sido devuelto a su tarjeta.',
      fechaResolucion: '2025-01-06',
    },
  ];

  // Pedidos elegibles para reembolso (del mismo día)
  const pedidosElegibles = [
    { id: 'PIER-0042', productos: ['Pastel Tres Leches Grande', 'Cheesecake de Oreo'] },
    { id: 'PIER-0038', productos: ['Chocoflan Chico', 'Americano'] },
  ];

  const motivosReembolso = [
    'Producto dañado',
    'No corresponde al pedido',
    'Producto en mal estado',
    'Cantidad incorrecta',
    'Calidad no satisfactoria',
    'Otro',
  ];

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = entry.target.getAttribute('data-section');
            if (id) setVisibleSections((prev) => new Set([...prev, id]));
          }
        });
      },
      { threshold: 0.1 }
    );

    document.querySelectorAll('[data-section]').forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const getEstadoConfig = (estado: EstadoReembolso) => {
    switch (estado) {
      case 'pendiente':
        return { color: 'bg-yellow-100 text-yellow-700 border-yellow-300', icon: Clock, label: 'Pendiente' };
      case 'en_revision':
        return { color: 'bg-blue-100 text-blue-700 border-blue-300', icon: FileText, label: 'En Revisión' };
      case 'aprobado':
        return { color: 'bg-green-100 text-green-700 border-green-300', icon: Check, label: 'Aprobado' };
      case 'rechazado':
        return { color: 'bg-red-100 text-red-700 border-red-300', icon: X, label: 'Rechazado' };
      case 'procesado':
        return { color: 'bg-pier-verde/10 text-pier-verde border-pier-verde/30', icon: Check, label: 'Procesado' };
    }
  };

  const reembolsosFiltrados = filtroEstado === 'todos'
    ? reembolsos
    : reembolsos.filter((r) => r.estado === filtroEstado);

  const handleFotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    const nuevasFotos: string[] = [];
    Array.from(files).forEach((file) => {
      if (file.size <= 5 * 1024 * 1024 && fotosPreview.length + nuevasFotos.length < 3) {
        nuevasFotos.push(URL.createObjectURL(file));
      }
    });
    setFotosPreview([...fotosPreview, ...nuevasFotos]);
  };

  const handleEnviar = (e: React.FormEvent) => {
    e.preventDefault();
    setEnviando(true);
    setTimeout(() => {
      setEnviando(false);
      setEnviado(true);
    }, 2000);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-pier-arena/30 to-white pt-24 pb-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">

        {/* Header */}
        <div 
          data-section="header"
          className={`mb-8 transition-all duration-700 ${
            visibleSections.has('header') ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'
          }`}
        >
          <Link to="/cliente/pedidos" className="inline-flex items-center gap-2 text-pier-verde hover:text-pier-verde-oscuro mb-4 transition-colors">
            <ArrowLeft size={20} />
            Volver a Mis Pedidos
          </Link>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-3xl md:text-4xl font-heading font-bold text-pier-verde-oscuro flex items-center gap-3">
                <RotateCcw className="text-pier-dorado" size={36} />
                Reembolsos
              </h1>
              <p className="text-gray-600 mt-1">Solicita y da seguimiento a tus reembolsos</p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => { setVistaActiva('historial'); setEnviado(false); }}
                className={`px-5 py-2.5 rounded-xl font-semibold transition-all ${
                  vistaActiva === 'historial'
                    ? 'bg-pier-verde text-white shadow-lg'
                    : 'bg-white text-gray-600 hover:bg-pier-arena/50 border border-gray-200'
                }`}
              >
                Mis Solicitudes
              </button>
              <button
                onClick={() => { setVistaActiva('nueva'); setEnviado(false); }}
                className={`px-5 py-2.5 rounded-xl font-semibold transition-all ${
                  vistaActiva === 'nueva'
                    ? 'bg-pier-verde text-white shadow-lg'
                    : 'bg-white text-gray-600 hover:bg-pier-arena/50 border border-gray-200'
                }`}
              >
                Nueva Solicitud
              </button>
            </div>
          </div>
        </div>

        {/* Políticas de reembolso */}
        <div 
          data-section="politicas"
          className={`bg-blue-50 border border-blue-200 rounded-2xl p-5 mb-8 transition-all duration-700 ${
            visibleSections.has('politicas') ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'
          }`}
        >
          <div className="flex items-start gap-3">
            <Info className="text-blue-500 flex-shrink-0 mt-0.5" size={22} />
            <div>
              <h3 className="font-bold text-blue-800 mb-2">Políticas de Reembolso</h3>
              <ul className="text-sm text-blue-700 space-y-1">
                <li>• La solicitud debe realizarse el <strong>mismo día</strong> de la recolección</li>
                <li>• El producto debe estar al menos en un <strong>50% intacto</strong></li>
                <li>• Se requieren <strong>fotografías</strong> del producto como evidencia</li>
                <li>• Tiempo de resolución: máximo <strong>3 horas hábiles</strong></li>
                <li>• El reembolso se procesa por el <strong>mismo método de pago</strong> original</li>
              </ul>
            </div>
          </div>
        </div>

        {/* ============ HISTORIAL ============ */}
        {vistaActiva === 'historial' && (
          <>
            {/* Filtros */}
            <div 
              data-section="filtros"
              className={`flex flex-wrap gap-2 mb-6 transition-all duration-700 ${
                visibleSections.has('filtros') ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'
              }`}
            >
              {['todos', 'pendiente', 'en_revision', 'aprobado', 'rechazado', 'procesado'].map((estado) => (
                <button
                  key={estado}
                  onClick={() => setFiltroEstado(estado)}
                  className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                    filtroEstado === estado
                      ? 'bg-pier-verde text-white shadow-md'
                      : 'bg-white text-gray-600 hover:bg-gray-50 border border-gray-200'
                  }`}
                >
                  {estado === 'todos' ? 'Todos' : estado === 'en_revision' ? 'En Revisión' : estado.charAt(0).toUpperCase() + estado.slice(1)}
                </button>
              ))}
            </div>

            {/* Lista de reembolsos */}
            <div className="space-y-4">
              {reembolsosFiltrados.length === 0 ? (
                <div className="text-center py-16 bg-white rounded-2xl border border-gray-100">
                  <RotateCcw className="mx-auto text-gray-300 mb-4" size={48} />
                  <p className="text-gray-500 text-lg">No tienes solicitudes de reembolso</p>
                </div>
              ) : (
                reembolsosFiltrados.map((reembolso, index) => {
                  const config = getEstadoConfig(reembolso.estado);
                  const Icon = config.icon;
                  const expandido = reembolsoExpandido === reembolso.id;

                  return (
                    <div
                      key={reembolso.id}
                      data-section={`reem-${index}`}
                      className={`bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-all duration-500 overflow-hidden ${
                        visibleSections.has(`reem-${index}`) ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'
                      }`}
                    >
                      {/* Header del reembolso */}
                      <button
                        onClick={() => setReembolsoExpandido(expandido ? null : reembolso.id)}
                        className="w-full p-5 flex items-center justify-between text-left"
                      >
                        <div className="flex items-center gap-4">
                          <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${config.color}`}>
                            <Icon size={22} />
                          </div>
                          <div>
                            <div className="flex items-center gap-3">
                              <h3 className="font-bold text-pier-verde-oscuro">{reembolso.id}</h3>
                              <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${config.color}`}>
                                {config.label}
                              </span>
                            </div>
                            <p className="text-sm text-gray-500 mt-0.5">
                              {reembolso.producto} · Pedido {reembolso.pedidoId} · {new Date(reembolso.fecha).toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' })}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-4">
                          <span className="font-bold text-pier-verde-oscuro text-lg">${reembolso.monto}</span>
                          {expandido ? <ChevronUp size={20} className="text-gray-400" /> : <ChevronDown size={20} className="text-gray-400" />}
                        </div>
                      </button>

                      {/* Detalle expandido */}
                      {expandido && (
                        <div className="px-5 pb-5 border-t border-gray-100 pt-4 space-y-4">
                          <div className="grid sm:grid-cols-2 gap-4">
                            <div>
                              <p className="text-sm font-semibold text-gray-500 mb-1">Motivo</p>
                              <p className="text-gray-800">{reembolso.motivo}</p>
                            </div>
                            <div>
                              <p className="text-sm font-semibold text-gray-500 mb-1">Monto solicitado</p>
                              <p className="text-gray-800 font-bold text-xl">${reembolso.monto} MXN</p>
                            </div>
                          </div>

                          <div>
                            <p className="text-sm font-semibold text-gray-500 mb-1">Descripción</p>
                            <p className="text-gray-700 bg-gray-50 p-3 rounded-xl">{reembolso.descripcion}</p>
                          </div>

                          {reembolso.respuestaAdmin && (
                            <div className={`p-4 rounded-xl ${
                              reembolso.estado === 'rechazado' ? 'bg-red-50 border border-red-200' : 'bg-green-50 border border-green-200'
                            }`}>
                              <div className="flex items-center gap-2 mb-2">
                                <MessageSquare size={16} className={reembolso.estado === 'rechazado' ? 'text-red-500' : 'text-green-500'} />
                                <p className="text-sm font-semibold">Respuesta del equipo</p>
                              </div>
                              <p className="text-sm">{reembolso.respuestaAdmin}</p>
                              {reembolso.fechaResolucion && (
                                <p className="text-xs text-gray-500 mt-2">
                                  Resuelto: {new Date(reembolso.fechaResolucion).toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' })}
                                </p>
                              )}
                            </div>
                          )}

                          {/* Timeline */}
                          <div>
                            <p className="text-sm font-semibold text-gray-500 mb-3">Seguimiento</p>
                            <div className="space-y-3">
                              <div className="flex items-center gap-3">
                                <div className="w-3 h-3 rounded-full bg-pier-verde"></div>
                                <span className="text-sm text-gray-600">Solicitud enviada - {new Date(reembolso.fecha).toLocaleDateString('es-MX')}</span>
                              </div>
                              {(reembolso.estado !== 'pendiente') && (
                                <div className="flex items-center gap-3">
                                  <div className="w-3 h-3 rounded-full bg-blue-500"></div>
                                  <span className="text-sm text-gray-600">En revisión por el equipo</span>
                                </div>
                              )}
                              {(reembolso.estado === 'aprobado' || reembolso.estado === 'procesado') && (
                                <div className="flex items-center gap-3">
                                  <div className="w-3 h-3 rounded-full bg-green-500"></div>
                                  <span className="text-sm text-gray-600">Reembolso aprobado</span>
                                </div>
                              )}
                              {reembolso.estado === 'procesado' && (
                                <div className="flex items-center gap-3">
                                  <div className="w-3 h-3 rounded-full bg-pier-dorado"></div>
                                  <span className="text-sm text-gray-600">Monto devuelto - {reembolso.fechaResolucion && new Date(reembolso.fechaResolucion).toLocaleDateString('es-MX')}</span>
                                </div>
                              )}
                              {reembolso.estado === 'rechazado' && (
                                <div className="flex items-center gap-3">
                                  <div className="w-3 h-3 rounded-full bg-red-500"></div>
                                  <span className="text-sm text-gray-600">Solicitud rechazada</span>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </>
        )}

        {/* ============ NUEVA SOLICITUD ============ */}
        {vistaActiva === 'nueva' && !enviado && (
          <form 
            onSubmit={handleEnviar}
            data-section="form"
            className={`bg-white rounded-2xl border border-gray-100 shadow-sm p-6 md:p-8 space-y-6 transition-all duration-700 ${
              visibleSections.has('form') ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'
            }`}
          >
            <h2 className="text-xl font-bold text-pier-verde-oscuro flex items-center gap-2">
              <FileText className="text-pier-dorado" size={24} />
              Nueva Solicitud de Reembolso
            </h2>

            {/* Pedido */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Pedido *</label>
              <select
                value={formData.pedidoId}
                onChange={(e) => {
                  setFormData({ ...formData, pedidoId: e.target.value, producto: '' });
                }}
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-pier-verde focus:border-transparent transition-all bg-white"
                required
              >
                <option value="">Selecciona un pedido reciente</option>
                {pedidosElegibles.map((p) => (
                  <option key={p.id} value={p.id}>{p.id}</option>
                ))}
              </select>
              <p className="text-xs text-gray-400 mt-1">Solo pedidos del mismo día son elegibles</p>
            </div>

            {/* Producto */}
            {formData.pedidoId && (
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Producto *</label>
                <select
                  value={formData.producto}
                  onChange={(e) => setFormData({ ...formData, producto: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-pier-verde focus:border-transparent transition-all bg-white"
                  required
                >
                  <option value="">Selecciona el producto</option>
                  {pedidosElegibles
                    .find((p) => p.id === formData.pedidoId)
                    ?.productos.map((prod) => (
                      <option key={prod} value={prod}>{prod}</option>
                    ))}
                </select>
              </div>
            )}

            {/* Motivo */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Motivo *</label>
              <select
                value={formData.motivo}
                onChange={(e) => setFormData({ ...formData, motivo: e.target.value })}
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-pier-verde focus:border-transparent transition-all bg-white"
                required
              >
                <option value="">Selecciona el motivo</option>
                {motivosReembolso.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>

            {/* Descripción */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Describe el problema *</label>
              <textarea
                value={formData.descripcion}
                onChange={(e) => setFormData({ ...formData, descripcion: e.target.value })}
                rows={4}
                minLength={20}
                placeholder="Describe detalladamente el problema con tu producto (mínimo 20 caracteres)..."
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-pier-verde focus:border-transparent transition-all resize-none"
                required
              />
              <p className="text-xs text-gray-400 mt-1">{formData.descripcion.length}/20 caracteres mínimo</p>
            </div>

            {/* Fotos */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Fotografías del producto * <span className="font-normal text-gray-400">(máx. 3, JPG/PNG, 5MB c/u)</span>
              </label>
              <div className="flex flex-wrap gap-3">
                {fotosPreview.map((foto, i) => (
                  <div key={i} className="relative w-24 h-24 rounded-xl overflow-hidden border-2 border-pier-verde/30">
                    <img src={foto} alt={`Evidencia ${i + 1}`} className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setFotosPreview(fotosPreview.filter((_, idx) => idx !== i))}
                      className="absolute top-1 right-1 w-5 h-5 bg-red-500 text-white rounded-full flex items-center justify-center"
                    >
                      <X size={12} />
                    </button>
                  </div>
                ))}
                {fotosPreview.length < 3 && (
                  <label className="w-24 h-24 border-2 border-dashed border-gray-300 rounded-xl flex flex-col items-center justify-center cursor-pointer hover:border-pier-verde hover:bg-pier-verde/5 transition-all">
                    <Camera size={24} className="text-gray-400 mb-1" />
                    <span className="text-xs text-gray-400">Subir</span>
                    <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleFotoUpload} className="hidden" />
                  </label>
                )}
              </div>
            </div>

            {/* Botón enviar */}
            <button
              type="submit"
              disabled={enviando || !formData.pedidoId || !formData.producto || !formData.motivo || formData.descripcion.length < 20}
              className="w-full bg-pier-verde text-white py-4 rounded-xl font-bold text-lg hover:bg-pier-verde-oscuro transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg hover:shadow-xl"
            >
              {enviando ? (
                <span className="flex items-center justify-center gap-2">
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  Enviando solicitud...
                </span>
              ) : (
                'Enviar Solicitud de Reembolso'
              )}
            </button>
          </form>
        )}

        {/* Confirmación */}
        {vistaActiva === 'nueva' && enviado && (
          <div className="bg-white rounded-2xl border border-green-200 shadow-sm p-8 text-center">
            <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <Check className="text-green-500" size={40} />
            </div>
            <h2 className="text-2xl font-bold text-pier-verde-oscuro mb-2">¡Solicitud Enviada!</h2>
            <p className="text-gray-600 mb-2">Tu solicitud de reembolso ha sido registrada con el folio:</p>
            <p className="text-3xl font-bold text-pier-verde mb-4">REEM-0013</p>
            <p className="text-sm text-gray-500 mb-6">Recibirás una respuesta en un máximo de 3 horas hábiles.</p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <button
                onClick={() => { setVistaActiva('historial'); setEnviado(false); }}
                className="px-6 py-3 bg-pier-verde text-white rounded-xl font-semibold hover:bg-pier-verde-oscuro transition-all"
              >
                Ver Mis Solicitudes
              </button>
              <Link to="/cliente/pedidos" className="px-6 py-3 border border-gray-200 text-gray-600 rounded-xl font-semibold hover:bg-gray-50 transition-all">
                Ir a Mis Pedidos
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Reembolsos;