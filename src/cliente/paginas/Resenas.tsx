import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  Star, 
  Camera, 
  X, 
  ChevronDown, 
  ChevronUp, 
  MessageSquare, 
  ArrowLeft, 
  ThumbsUp,
  Check,
  Filter,
  Edit3,
  Award,
  Clock
} from 'lucide-react';

type EstadoResena = 'pendiente' | 'aprobada' | 'rechazada';

interface Resena {
  id: string;
  pedidoId: string;
  productoId: number;
  productoNombre: string;
  productoImagen: string;
  calificacion: number;
  titulo: string;
  comentario: string;
  fotos: string[];
  fecha: string;
  estado: EstadoResena;
  utilCount: number;
}

interface PedidoPorResenar {
  pedidoId: string;
  fecha: string;
  productos: { id: number; nombre: string; imagen: string; resenado: boolean }[];
}

const Resenas: React.FC = () => {
  const [visibleSections, setVisibleSections] = useState<Set<string>>(new Set());
  const [vistaActiva, setVistaActiva] = useState<'mis-resenas' | 'por-resenar' | 'escribir'>('mis-resenas');
  const [resenaExpandida, setResenaExpandida] = useState<string | null>(null);
  const [filtroEstrellas, setFiltroEstrellas] = useState<number>(0);

  // Estado del formulario
  const [productoSeleccionado, setProductoSeleccionado] = useState<{ pedidoId: string; id: number; nombre: string; imagen: string } | null>(null);
  const [formCalificacion, setFormCalificacion] = useState(0);
  const [formHover, setFormHover] = useState(0);
  const [formTitulo, setFormTitulo] = useState('');
  const [formComentario, setFormComentario] = useState('');
  const [formFotos, setFormFotos] = useState<string[]>([]);
  const [enviando, setEnviando] = useState(false);
  const [enviado, setEnviado] = useState(false);

  // Datos mock de reseñas
  const misResenas: Resena[] = [
    {
      id: 'RES-0018',
      pedidoId: 'PIER-0025',
      productoId: 1,
      productoNombre: 'Pastel de Zanahoria Grande',
      productoImagen: '/assets/imgStatic/productos/producto1.jpg',
      calificacion: 5,
      titulo: '¡Increíble sabor casero!',
      comentario: 'El mejor pastel de zanahoria que he probado. La cobertura de queso crema estaba perfecta y las nueces le dan un toque espectacular. Sin duda lo volvería a pedir para cualquier celebración.',
      fotos: [],
      fecha: '2025-01-22',
      estado: 'aprobada',
      utilCount: 12,
    },
    {
      id: 'RES-0015',
      pedidoId: 'PIER-0020',
      productoId: 3,
      productoNombre: 'Cheesecake de Oreo',
      productoImagen: '/assets/imgStatic/productos/producto3.jpg',
      calificacion: 4,
      titulo: 'Muy bueno, pero podría mejorar',
      comentario: 'El cheesecake estaba delicioso y cremoso. Le doy 4 estrellas porque me hubiera gustado más galleta Oreo en la base. La presentación fue impecable.',
      fotos: [],
      fecha: '2025-01-15',
      estado: 'aprobada',
      utilCount: 5,
    },
    {
      id: 'RES-0010',
      pedidoId: 'PIER-0015',
      productoId: 5,
      productoNombre: 'Mostachón de Maracuyá',
      productoImagen: '/assets/imgStatic/productos/producto5.jpg',
      calificacion: 5,
      titulo: '¡Explosión de sabor!',
      comentario: 'El maracuyá le da un toque tropical único. La textura del mostachón es perfecta. Lo pedí para una reunión y todos quedaron encantados.',
      fotos: [],
      fecha: '2025-01-08',
      estado: 'pendiente',
      utilCount: 0,
    },
  ];

  // Pedidos entregados pendientes de reseña
  const pedidosPorResenar: PedidoPorResenar[] = [
    {
      pedidoId: 'PIER-0042',
      fecha: '2025-01-30',
      productos: [
        { id: 2, nombre: 'Pastel Tres Leches Grande', imagen: '/assets/imgStatic/productos/producto2.jpg', resenado: false },
        { id: 3, nombre: 'Cheesecake de Oreo', imagen: '/assets/imgStatic/productos/producto3.jpg', resenado: false },
      ],
    },
    {
      pedidoId: 'PIER-0038',
      fecha: '2025-01-28',
      productos: [
        { id: 4, nombre: 'Chocoflan Chico', imagen: '/assets/imgStatic/productos/producto4.jpg', resenado: false },
        { id: 8, nombre: 'Americano', imagen: '/assets/imgStatic/productos/producto5.jpg', resenado: true },
      ],
    },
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

  const getEstadoConfig = (estado: EstadoResena) => {
    switch (estado) {
      case 'pendiente':
        return { color: 'bg-yellow-100 text-yellow-700', label: 'En revisión', icon: Clock };
      case 'aprobada':
        return { color: 'bg-green-100 text-green-700', label: 'Publicada', icon: Check };
      case 'rechazada':
        return { color: 'bg-red-100 text-red-700', label: 'Rechazada', icon: X };
    }
  };

  const resenasFiltradas = filtroEstrellas === 0
    ? misResenas
    : misResenas.filter((r) => r.calificacion === filtroEstrellas);

  const totalPorResenar = pedidosPorResenar.reduce(
    (acc, p) => acc + p.productos.filter((prod) => !prod.resenado).length, 0
  );

  const handleFotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    Array.from(files).forEach((file) => {
      if (file.size <= 5 * 1024 * 1024 && formFotos.length < 5) {
        setFormFotos((prev) => [...prev, URL.createObjectURL(file)]);
      }
    });
  };

  const iniciarResena = (pedidoId: string, producto: { id: number; nombre: string; imagen: string }) => {
    setProductoSeleccionado({ pedidoId, ...producto });
    setFormCalificacion(0);
    setFormTitulo('');
    setFormComentario('');
    setFormFotos([]);
    setEnviado(false);
    setVistaActiva('escribir');
  };

  const handleEnviar = (e: React.FormEvent) => {
    e.preventDefault();
    if (formCalificacion === 0 || formComentario.length < 20) return;
    setEnviando(true);
    setTimeout(() => {
      setEnviando(false);
      setEnviado(true);
    }, 2000);
  };

  // Componente de estrellas interactivo
  const EstrellasInput = () => (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((estrella) => (
        <button
          key={estrella}
          type="button"
          onClick={() => setFormCalificacion(estrella)}
          onMouseEnter={() => setFormHover(estrella)}
          onMouseLeave={() => setFormHover(0)}
          className="transition-transform hover:scale-125"
        >
          <Star
            size={36}
            className={`transition-colors ${
              estrella <= (formHover || formCalificacion)
                ? 'text-yellow-400 fill-yellow-400'
                : 'text-gray-300'
            }`}
          />
        </button>
      ))}
      {formCalificacion > 0 && (
        <span className="ml-3 text-lg font-semibold text-gray-600 self-center">
          {formCalificacion === 1 ? 'Malo' : formCalificacion === 2 ? 'Regular' : formCalificacion === 3 ? 'Bueno' : formCalificacion === 4 ? 'Muy bueno' : '¡Excelente!'}
        </span>
      )}
    </div>
  );

  // Componente de estrellas estático
  const Estrellas = ({ count, size = 16 }: { count: number; size?: number }) => (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          size={size}
          className={i <= count ? 'text-yellow-400 fill-yellow-400' : 'text-gray-300'}
        />
      ))}
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-b from-pier-arena/30 to-white py-8 px-4 sm:px-6 lg:px-8">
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
                <Star className="text-yellow-400 fill-yellow-400" size={36} />
                Mis Reseñas
              </h1>
              <p className="text-gray-600 mt-1">Comparte tu experiencia y ayuda a otros clientes</p>
            </div>
            <div className="flex gap-2 flex-wrap">
              <button
                onClick={() => setVistaActiva('mis-resenas')}
                className={`px-4 py-2.5 rounded-xl font-semibold transition-all text-sm ${
                  vistaActiva === 'mis-resenas'
                    ? 'bg-pier-verde text-white shadow-lg'
                    : 'bg-white text-gray-600 hover:bg-pier-arena/50 border border-gray-200'
                }`}
              >
                Mis Reseñas ({misResenas.length})
              </button>
              <button
                onClick={() => setVistaActiva('por-resenar')}
                className={`px-4 py-2.5 rounded-xl font-semibold transition-all text-sm relative ${
                  vistaActiva === 'por-resenar'
                    ? 'bg-pier-verde text-white shadow-lg'
                    : 'bg-white text-gray-600 hover:bg-pier-arena/50 border border-gray-200'
                }`}
              >
                Por Reseñar
                {totalPorResenar > 0 && (
                  <span className="absolute -top-2 -right-2 w-5 h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">
                    {totalPorResenar}
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Estadísticas */}
        <div 
          data-section="stats"
          className={`grid grid-cols-3 gap-4 mb-8 transition-all duration-700 ${
            visibleSections.has('stats') ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'
          }`}
        >
          <div className="bg-white rounded-2xl p-5 border border-gray-100 text-center shadow-sm">
            <p className="text-3xl font-bold text-pier-verde-oscuro">{misResenas.length}</p>
            <p className="text-sm text-gray-500">Reseñas escritas</p>
          </div>
          <div className="bg-white rounded-2xl p-5 border border-gray-100 text-center shadow-sm">
            <div className="flex items-center justify-center gap-1">
              <p className="text-3xl font-bold text-pier-dorado">
                {(misResenas.reduce((acc, r) => acc + r.calificacion, 0) / misResenas.length).toFixed(1)}
              </p>
              <Star size={20} className="text-yellow-400 fill-yellow-400" />
            </div>
            <p className="text-sm text-gray-500">Promedio</p>
          </div>
          <div className="bg-white rounded-2xl p-5 border border-gray-100 text-center shadow-sm">
            <p className="text-3xl font-bold text-pier-verde">{misResenas.reduce((acc, r) => acc + r.utilCount, 0)}</p>
            <p className="text-sm text-gray-500">Personas ayudadas</p>
          </div>
        </div>

        {/* ============ MIS RESEÑAS ============ */}
        {vistaActiva === 'mis-resenas' && (
          <>
            {/* Filtro estrellas */}
            <div className="flex flex-wrap gap-2 mb-6">
              <button
                onClick={() => setFiltroEstrellas(0)}
                className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                  filtroEstrellas === 0 ? 'bg-pier-verde text-white' : 'bg-white text-gray-600 border border-gray-200'
                }`}
              >
                Todas
              </button>
              {[5, 4, 3, 2, 1].map((n) => (
                <button
                  key={n}
                  onClick={() => setFiltroEstrellas(n)}
                  className={`px-4 py-2 rounded-full text-sm font-medium transition-all flex items-center gap-1 ${
                    filtroEstrellas === n ? 'bg-pier-verde text-white' : 'bg-white text-gray-600 border border-gray-200'
                  }`}
                >
                  {n} <Star size={12} className={filtroEstrellas === n ? 'fill-white' : 'fill-yellow-400 text-yellow-400'} />
                </button>
              ))}
            </div>

            {/* Lista de reseñas */}
            <div className="space-y-4">
              {resenasFiltradas.length === 0 ? (
                <div className="text-center py-16 bg-white rounded-2xl border border-gray-100">
                  <Star className="mx-auto text-gray-300 mb-4" size={48} />
                  <p className="text-gray-500 text-lg">No tienes reseñas con esta calificación</p>
                </div>
              ) : (
                resenasFiltradas.map((resena, index) => {
                  const config = getEstadoConfig(resena.estado);
                  const StatusIcon = config.icon;
                  const expandida = resenaExpandida === resena.id;

                  return (
                    <div
                      key={resena.id}
                      data-section={`res-${index}`}
                      className={`bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-all duration-500 overflow-hidden ${
                        visibleSections.has(`res-${index}`) ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'
                      }`}
                    >
                      <button
                        onClick={() => setResenaExpandida(expandida ? null : resena.id)}
                        className="w-full p-5 flex items-center justify-between text-left"
                      >
                        <div className="flex items-center gap-4">
                          <img
                            src={resena.productoImagen}
                            alt={resena.productoNombre}
                            className="w-16 h-16 rounded-xl object-cover shadow-sm"
                          />
                          <div>
                            <div className="flex items-center gap-2 mb-1">
                              <Estrellas count={resena.calificacion} />
                              <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${config.color}`}>
                                {config.label}
                              </span>
                            </div>
                            <h3 className="font-bold text-pier-verde-oscuro">{resena.productoNombre}</h3>
                            <p className="text-sm text-gray-500">{new Date(resena.fecha).toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' })}</p>
                          </div>
                        </div>
                        {expandida ? <ChevronUp size={20} className="text-gray-400" /> : <ChevronDown size={20} className="text-gray-400" />}
                      </button>

                      {expandida && (
                        <div className="px-5 pb-5 border-t border-gray-100 pt-4 space-y-3">
                          <h4 className="font-bold text-lg text-pier-verde-oscuro">{resena.titulo}</h4>
                          <p className="text-gray-700 leading-relaxed">{resena.comentario}</p>
                          <div className="flex items-center gap-4 text-sm text-gray-500 pt-2">
                            <span className="flex items-center gap-1">
                              <ThumbsUp size={14} />
                              {resena.utilCount} personas lo encontraron útil
                            </span>
                            <span>Pedido {resena.pedidoId}</span>
                            <span className="flex items-center gap-1 text-pier-verde">
                              <Award size={14} />
                              Compra verificada
                            </span>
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

        {/* ============ POR RESEÑAR ============ */}
        {vistaActiva === 'por-resenar' && (
          <div className="space-y-6">
            {pedidosPorResenar.map((pedido, pIndex) => (
              <div
                key={pedido.pedidoId}
                data-section={`ped-${pIndex}`}
                className={`bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden transition-all duration-500 ${
                  visibleSections.has(`ped-${pIndex}`) ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'
                }`}
              >
                <div className="p-5 bg-gradient-to-r from-pier-arena/30 to-white border-b border-gray-100">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-bold text-pier-verde-oscuro">Pedido {pedido.pedidoId}</h3>
                      <p className="text-sm text-gray-500">
                        {new Date(pedido.fecha).toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' })}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="divide-y divide-gray-50">
                  {pedido.productos.map((producto) => (
                    <div key={producto.id} className="p-5 flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <img
                          src={producto.imagen}
                          alt={producto.nombre}
                          className="w-14 h-14 rounded-xl object-cover shadow-sm"
                        />
                        <div>
                          <p className="font-semibold text-gray-800">{producto.nombre}</p>
                          {producto.resenado && (
                            <span className="text-xs text-green-600 flex items-center gap-1 mt-0.5">
                              <Check size={12} /> Ya reseñado
                            </span>
                          )}
                        </div>
                      </div>
                      {!producto.resenado ? (
                        <button
                          onClick={() => iniciarResena(pedido.pedidoId, producto)}
                          className="flex items-center gap-2 bg-pier-dorado text-white px-5 py-2.5 rounded-xl font-semibold hover:bg-pier-dorado-oscuro transition-all shadow-sm text-sm"
                        >
                          <Edit3 size={16} />
                          Escribir Reseña
                        </button>
                      ) : (
                        <span className="text-sm text-gray-400">Completado</span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))}

            {totalPorResenar === 0 && (
              <div className="text-center py-16 bg-white rounded-2xl border border-gray-100">
                <Check className="mx-auto text-green-400 mb-4" size={48} />
                <p className="text-gray-500 text-lg">¡Has reseñado todos tus productos!</p>
              </div>
            )}
          </div>
        )}

        {/* ============ ESCRIBIR RESEÑA ============ */}
        {vistaActiva === 'escribir' && !enviado && productoSeleccionado && (
          <form
            onSubmit={handleEnviar}
            data-section="form"
            className={`bg-white rounded-2xl border border-gray-100 shadow-sm p-6 md:p-8 space-y-6 transition-all duration-700 ${
              visibleSections.has('form') ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'
            }`}
          >
            {/* Producto */}
            <div className="flex items-center gap-4 p-4 bg-pier-arena/30 rounded-xl">
              <img
                src={productoSeleccionado.imagen}
                alt={productoSeleccionado.nombre}
                className="w-20 h-20 rounded-xl object-cover shadow-md"
              />
              <div>
                <p className="text-sm text-gray-500">Reseña para:</p>
                <h3 className="text-xl font-bold text-pier-verde-oscuro">{productoSeleccionado.nombre}</h3>
                <p className="text-sm text-gray-500">Pedido {productoSeleccionado.pedidoId}</p>
              </div>
            </div>

            {/* Calificación */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-3">Tu calificación *</label>
              <EstrellasInput />
            </div>

            {/* Título */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Título de tu reseña</label>
              <input
                type="text"
                value={formTitulo}
                onChange={(e) => setFormTitulo(e.target.value)}
                placeholder="Ej: ¡Increíble sabor!"
                maxLength={100}
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-pier-verde focus:border-transparent transition-all"
              />
            </div>

            {/* Comentario */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Tu comentario *</label>
              <textarea
                value={formComentario}
                onChange={(e) => setFormComentario(e.target.value)}
                rows={5}
                minLength={20}
                placeholder="Cuéntanos sobre tu experiencia con este producto (mínimo 20 caracteres)..."
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-pier-verde focus:border-transparent transition-all resize-none"
                required
              />
              <p className={`text-xs mt-1 ${formComentario.length >= 20 ? 'text-green-500' : 'text-gray-400'}`}>
                {formComentario.length}/20 caracteres mínimo
              </p>
            </div>

            {/* Fotos */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Fotos del producto <span className="font-normal text-gray-400">(opcional, máx. 5)</span>
              </label>
              <div className="flex flex-wrap gap-3">
                {formFotos.map((foto, i) => (
                  <div key={i} className="relative w-20 h-20 rounded-xl overflow-hidden border-2 border-pier-verde/30">
                    <img src={foto} alt={`Foto ${i + 1}`} className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setFormFotos(formFotos.filter((_, idx) => idx !== i))}
                      className="absolute top-1 right-1 w-5 h-5 bg-red-500 text-white rounded-full flex items-center justify-center"
                    >
                      <X size={10} />
                    </button>
                  </div>
                ))}
                {formFotos.length < 5 && (
                  <label className="w-20 h-20 border-2 border-dashed border-gray-300 rounded-xl flex flex-col items-center justify-center cursor-pointer hover:border-pier-verde hover:bg-pier-verde/5 transition-all">
                    <Camera size={20} className="text-gray-400" />
                    <span className="text-xs text-gray-400 mt-1">Subir</span>
                    <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleFotoUpload} className="hidden" />
                  </label>
                )}
              </div>
            </div>

            {/* Botones */}
            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setVistaActiva('por-resenar')}
                className="px-6 py-3 border border-gray-200 text-gray-600 rounded-xl font-semibold hover:bg-gray-50 transition-all"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={enviando || formCalificacion === 0 || formComentario.length < 20}
                className="flex-1 bg-pier-verde text-white py-3 rounded-xl font-bold hover:bg-pier-verde-oscuro transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg"
              >
                {enviando ? (
                  <span className="flex items-center justify-center gap-2">
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    Enviando...
                  </span>
                ) : (
                  'Publicar Reseña'
                )}
              </button>
            </div>
          </form>
        )}

        {/* Confirmación */}
        {vistaActiva === 'escribir' && enviado && (
          <div className="bg-white rounded-2xl border border-green-200 shadow-sm p-8 text-center">
            <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <Check className="text-green-500" size={40} />
            </div>
            <h2 className="text-2xl font-bold text-pier-verde-oscuro mb-2">¡Gracias por tu reseña!</h2>
            <p className="text-gray-600 mb-6">Será revisada y publicada pronto. Tu opinión ayuda a otros clientes.</p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <button
                onClick={() => setVistaActiva('mis-resenas')}
                className="px-6 py-3 bg-pier-verde text-white rounded-xl font-semibold hover:bg-pier-verde-oscuro transition-all"
              >
                Ver Mis Reseñas
              </button>
              <button
                onClick={() => { setVistaActiva('por-resenar'); setEnviado(false); }}
                className="px-6 py-3 border border-gray-200 text-gray-600 rounded-xl font-semibold hover:bg-gray-50 transition-all"
              >
                Reseñar Otro Producto
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Resenas;