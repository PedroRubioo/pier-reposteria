import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ShoppingCart, Heart, Star, ChevronLeft, ChevronRight, Plus, Minus, Check, Share2, ChevronDown, ChevronUp, ThumbsUp, Camera, X, Send, AlertCircle, Edit3 } from 'lucide-react';

// Datos mock de productos (basados en el menú real de Pier)
const productosData = [
  {
    id: 1,
    nombre: 'Pastel de Zanahoria',
    categoria: 'Pasteles',
    descripcion: 'Delicioso pastel de zanahoria con nueces y cobertura de queso crema. Una receta tradicional que te transportará a los sabores caseros.',
    imagenes: [
      '/assets/imgStatic/productos/producto1.jpg',
      '/assets/imgStatic/productos/producto1-2.jpg',
      '/assets/imgStatic/productos/producto1-3.jpg',
      '/assets/imgStatic/productos/producto1-4.jpg',
      '/assets/imgStatic/productos/producto1-5.jpg',
      '/assets/imgStatic/productos/producto1-6.jpg',
    ],
    rating: 5,
    reviews: 24,
    precios: { chico: 225, grande: 380 },
    porciones: { chico: '12 porciones aprox.', grande: '20-25 porciones aprox.' },
    ingredientes: ['Zanahoria', 'Nuez', 'Canela', 'Queso crema'],
    tiempoPreparacion: '24-48 horas',
    popular: true
  },
  {
    id: 2,
    nombre: 'Pastel Tres Leches con Durazno y Nuez',
    categoria: 'Pasteles',
    descripcion: 'Nuestro clásico tres leches bañado en una mezcla perfecta de leches, decorado con durazno fresco y nuez.',
    imagenes: [
      '/assets/imgStatic/productos/producto2.jpg',
      '/assets/imgStatic/productos/producto2-2.jpg',
      '/assets/imgStatic/productos/producto2-3.jpg',
      '/assets/imgStatic/productos/producto2-4.jpg',
      '/assets/imgStatic/productos/producto2-5.jpg',
      '/assets/imgStatic/productos/producto2-6.jpg',
      '/assets/imgStatic/productos/producto2-7.jpg',
    ],
    rating: 5,
    reviews: 42,
    precios: { chico: 235, grande: 400 },
    porciones: { chico: '12 porciones aprox.', grande: '20-25 porciones aprox.' },
    ingredientes: ['Leche evaporada', 'Leche condensada', 'Crema', 'Durazno', 'Nuez'],
    tiempoPreparacion: '24-48 horas',
    popular: true
  },
  {
    id: 3,
    nombre: 'Cheesecake de Oreo',
    categoria: 'Cheesecakes',
    descripcion: 'Cremoso cheesecake con base de galleta Oreo y trozos de Oreo en cada bocado. Perfecto para los amantes del chocolate.',
    imagenes: [
      '/assets/imgStatic/productos/producto3.jpg',
      '/assets/imgStatic/productos/producto3-2.jpg',
      '/assets/imgStatic/productos/producto3-3.jpg',
      '/assets/imgStatic/productos/producto3-4.jpg',
      '/assets/imgStatic/productos/producto3-5.jpg',
    ],
    rating: 5,
    reviews: 38,
    precios: { unico: 430 },
    porciones: { unico: '12-15 porciones aprox.' },
    ingredientes: ['Queso crema', 'Galleta Oreo', 'Chocolate'],
    tiempoPreparacion: '24-48 horas',
    popular: true
  },
  {
    id: 4,
    nombre: 'Chocoflan',
    categoria: 'Postres',
    descripcion: 'La combinación perfecta de flan napolitano y pastel de chocolate. Dos postres en uno, cremoso y esponjoso.',
    imagenes: [
      '/assets/imgStatic/productos/producto4.jpg',
      '/assets/imgStatic/productos/producto4-2.jpg',
      '/assets/imgStatic/productos/producto4-3.jpg',
      '/assets/imgStatic/productos/producto4-4.jpg',
      '/assets/imgStatic/productos/producto4-5.jpg',
      '/assets/imgStatic/productos/producto4-6.jpg',
      '/assets/imgStatic/productos/producto4-7.jpg',
      '/assets/imgStatic/productos/producto4-8.jpg',
    ],
    rating: 5,
    reviews: 31,
    precios: { chico: 225, grande: 380 },
    porciones: { chico: '12 porciones aprox.', grande: '20-25 porciones aprox.' },
    ingredientes: ['Chocolate', 'Huevo', 'Leche', 'Caramelo'],
    tiempoPreparacion: '24-48 horas',
    popular: true
  },
  {
    id: 5,
    nombre: 'Americano',
    categoria: 'Cafetería',
    descripcion: 'Café americano preparado con granos seleccionados de la región. Disponible caliente o frío.',
    imagenes: [
      '/assets/imgStatic/productos/producto5.jpg',
      '/assets/imgStatic/productos/producto5-2.jpg',
      '/assets/imgStatic/productos/producto5-3.jpg',
    ],
    rating: 5,
    reviews: 56,
    precios: { unico: 30 },
    porciones: { unico: '1 bebida' },
    ingredientes: ['Café de grano', 'Agua purificada'],
    tiempoPreparacion: 'Inmediato',
    popular: false
  },
  {
    id: 6,
    nombre: 'Frappe Moka',
    categoria: 'Cafetería',
    descripcion: 'Delicioso frappe de moka con espresso, chocolate y leche. Perfecto para refrescarte.',
    imagenes: [
      '/assets/imgStatic/productos/producto6.jpg',
      '/assets/imgStatic/productos/producto6-2.jpg',
      '/assets/imgStatic/productos/producto6-3.jpg',
      '/assets/imgStatic/productos/producto6-4.jpg',
    ],
    rating: 5,
    reviews: 28,
    precios: { unico: 70 },
    porciones: { unico: '1 bebida' },
    ingredientes: ['Espresso', 'Chocolate', 'Leche', 'Hielo'],
    tiempoPreparacion: 'Inmediato',
    popular: true
  },
];

// Reseñas mock por producto (indexadas por productoId)
const resenasData: Record<number, { nombre: string; fecha: string; rating: number; titulo: string; comentario: string; verificada: boolean; util: number }[]> = {
  1: [
    { nombre: 'María González', fecha: '2025-01-28', rating: 5, titulo: '¡Increíble sabor casero!', comentario: 'El mejor pastel de zanahoria que he probado. La cobertura de queso crema estaba perfecta y las nueces le dan un toque espectacular. Sin duda lo volvería a pedir para cualquier celebración.', verificada: true, util: 12 },
    { nombre: 'Carlos Ramírez', fecha: '2025-01-22', rating: 5, titulo: 'Perfecto para el cumpleaños', comentario: 'Lo pedí para el cumpleaños de mi mamá y quedó fascinada. Muy esponjoso y con la cantidad justa de dulzor.', verificada: true, util: 8 },
    { nombre: 'Ana Martínez', fecha: '2025-01-15', rating: 4, titulo: 'Muy bueno', comentario: 'Me gustó mucho el sabor, solo le doy 4 porque me hubiera gustado más cobertura. Pero en general excelente producto.', verificada: true, util: 5 },
    { nombre: 'Roberto López', fecha: '2025-01-10', rating: 5, titulo: 'Repito sin dudar', comentario: 'Ya es la tercera vez que lo pido. Siempre consistente, siempre delicioso. El tamaño grande rinde perfecto para 20 personas.', verificada: true, util: 15 },
    { nombre: 'Laura Sánchez', fecha: '2025-01-05', rating: 5, titulo: 'El mejor de Huejutla', comentario: 'He probado pasteles de zanahoria en muchos lugares y este es por mucho el mejor. Las nueces están muy frescas.', verificada: true, util: 10 },
    { nombre: 'Diego Hernández', fecha: '2024-12-28', rating: 4, titulo: 'Muy rico', comentario: 'Buen pastel, bonita presentación. Lo único es que tardaron un poco más de lo que esperaba pero valió la pena la espera.', verificada: true, util: 3 },
  ],
  2: [
    { nombre: 'Patricia Ruiz', fecha: '2025-01-29', rating: 5, titulo: '¡El tres leches perfecto!', comentario: 'Está bañado en su punto justo, ni muy seco ni muy empapado. El durazno fresco le da un toque espectacular.', verificada: true, util: 18 },
    { nombre: 'Fernando Castro', fecha: '2025-01-20', rating: 5, titulo: 'Tradición en cada bocado', comentario: 'Me recuerda al que hacía mi abuela. Excelente calidad y la nuez le da una textura increíble.', verificada: true, util: 9 },
    { nombre: 'Sofía Mendoza', fecha: '2025-01-12', rating: 5, titulo: 'Para toda ocasión', comentario: 'Lo he pedido para reuniones familiares y siempre es un éxito. Todos preguntan dónde lo compré.', verificada: true, util: 14 },
  ],
  3: [
    { nombre: 'Valentina Torres', fecha: '2025-01-27', rating: 5, titulo: '¡Adicta al cheesecake de Oreo!', comentario: 'La base de galleta Oreo está crujiente y el relleno cremoso. Perfecto equilibrio. Ya lo pedí 4 veces este mes.', verificada: true, util: 22 },
    { nombre: 'Miguel Ángel Reyes', fecha: '2025-01-18', rating: 4, titulo: 'Muy bueno pero podría tener más Oreo', comentario: 'El cheesecake en sí es espectacular, cremoso y con buen sabor. Me hubiera gustado más trozos de Oreo dentro del relleno.', verificada: true, util: 7 },
  ],
  4: [
    { nombre: 'Isabel Flores', fecha: '2025-01-25', rating: 5, titulo: 'Dos postres en uno', comentario: 'El chocoflan es una genialidad. La parte de flan cremosa y el chocolate esponjoso. Perfecto para los que no se deciden.', verificada: true, util: 11 },
    { nombre: 'Andrés Morales', fecha: '2025-01-14', rating: 5, titulo: 'Favorito de la familia', comentario: 'Cada vez que hay reunión familiar, piden que yo lleve el chocoflan de Pier. Nunca decepciona.', verificada: true, util: 8 },
  ],
  5: [
    { nombre: 'Camila Ortiz', fecha: '2025-01-30', rating: 5, titulo: 'Café con carácter', comentario: 'Se nota que usan buen grano. Tiene cuerpo sin ser amargo. Perfecto para acompañar cualquier postre.', verificada: true, util: 6 },
  ],
  6: [
    { nombre: 'Alejandro Vega', fecha: '2025-01-26', rating: 5, titulo: 'Refrescante y delicioso', comentario: 'El frappe moka tiene el balance perfecto entre café y chocolate. No es demasiado dulce. Me encanta.', verificada: true, util: 9 },
    { nombre: 'Daniela Cruz', fecha: '2025-01-19', rating: 5, titulo: 'Mi bebida favorita de Pier', comentario: 'Cada que voy a recoger un pedido, no puedo irme sin mi frappe moka. Es adictivo.', verificada: true, util: 4 },
  ],
};

const DetalleProductoCliente: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [producto, setProducto] = useState<any>(null);
  const [tamanoSeleccionado, setTamanoSeleccionado] = useState<'chico' | 'grande' | 'unico'>('chico');
  const [cantidad, setCantidad] = useState(1);
  const [esFavorito, setEsFavorito] = useState(false);
  const [agregadoAlCarrito, setAgregadoAlCarrito] = useState(false);
  const [imagenActiva, setImagenActiva] = useState(0);
  const [imagenAnterior, setImagenAnterior] = useState<number | null>(null);
  const [direccionImg, setDireccionImg] = useState<'izq' | 'der'>('der');
  const [animandoImg, setAnimandoImg] = useState(false);

  const cambiarImagen = (nueva: number, dir?: 'izq' | 'der') => {
    if (nueva === imagenActiva || animandoImg) return;
    setDireccionImg(dir ?? (nueva > imagenActiva ? 'der' : 'izq'));
    setImagenAnterior(imagenActiva);
    setImagenActiva(nueva);
    setAnimandoImg(true);
    setTimeout(() => {
      setImagenAnterior(null);
      setAnimandoImg(false);
    }, 500);
  };
  const [visibleSections, setVisibleSections] = useState<Set<string>>(new Set());
  const [resenasVisibles, setResenasVisibles] = useState(3);
  const [resenasExpandidas, setResenasExpandidas] = useState(false);
  const [modalResenas, setModalResenas] = useState(false);
  const [modalCerrando, setModalCerrando] = useState(false);
  const [filtroModalEstrellas, setFiltroModalEstrellas] = useState(0);
  const [ordenModal, setOrdenModal] = useState<'recientes' | 'utiles'>('recientes');

  // Estados del formulario de reseña inline
  const [mostrarFormResena, setMostrarFormResena] = useState(false);
  const [resenaCalificacion, setResenaCalificacion] = useState(0);
  const [resenaHover, setResenaHover] = useState(0);
  const [resenaTitulo, setResenaTitulo] = useState('');
  const [resenaComentario, setResenaComentario] = useState('');
  const [resenaEnviada, setResenaEnviada] = useState(false);
  const [resenaError, setResenaError] = useState('');

  // Mock: verificar si el usuario ya dejó reseña en este producto
  const [resenasLocales, setResenasLocales] = useState<{ nombre: string; fecha: string; rating: number; titulo: string; comentario: string; verificada: boolean; util: number }[]>([]);
  const yaReseno = resenaEnviada || resenasLocales.length > 0;

  // Likes
  const [likesData, setLikesData] = useState<Record<string, boolean>>({});
  const [likesExtra, setLikesExtra] = useState<Record<string, number>>({});

  const toggleLike = (resenaKey: string) => {
    setLikesData(prev => ({ ...prev, [resenaKey]: !prev[resenaKey] }));
    setLikesExtra(prev => ({ ...prev, [resenaKey]: (prev[resenaKey] || 0) + (likesData[resenaKey] ? -1 : 1) }));
  };

  // Edición de reseña propia
  const [editandoResena, setEditandoResena] = useState(false);

  const iniciarEdicion = () => {
    if (resenasLocales.length > 0) {
      const r = resenasLocales[0];
      setResenaCalificacion(r.rating);
      setResenaTitulo(r.titulo);
      setResenaComentario(r.comentario);
      setEditandoResena(true);
      setMostrarFormResena(true);
      setResenaEnviada(false);
      setTimeout(() => document.getElementById('form-resena-inline')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 100);
    }
  };

  // Scroll al formulario
  const abrirFormConScroll = () => {
    setMostrarFormResena(true);
    setTimeout(() => document.getElementById('form-resena-inline')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 100);
  };

  const enviarResena = () => {
    setResenaError('');
    if (resenaCalificacion === 0) { setResenaError('Selecciona una calificación'); return; }
    if (!resenaTitulo.trim()) { setResenaError('Escribe un título para tu reseña'); return; }
    if (!resenaComentario.trim()) { setResenaError('Escribe tu opinión'); return; }
    if (resenaComentario.trim().length < 10) { setResenaError('Tu opinión debe tener al menos 10 caracteres'); return; }

    const nueva = {
      nombre: 'Pedro Rubio',
      fecha: new Date().toISOString().split('T')[0],
      rating: resenaCalificacion,
      titulo: resenaTitulo.trim(),
      comentario: resenaComentario.trim(),
      verificada: true,
      util: editandoResena ? (resenasLocales[0]?.util || 0) : 0,
    };
    setResenasLocales([nueva]);
    setResenaEnviada(true);
    setMostrarFormResena(false);
    setEditandoResena(false);
    setResenaTitulo('');
    setResenaComentario('');
    setResenaCalificacion(0);
  };

  const abrirModal = () => {
    setModalResenas(true);
    setModalCerrando(false);
    document.body.style.overflow = 'hidden';
  };

  const cerrarModal = () => {
    if (modalCerrando) return;
    setModalCerrando(true);
    setTimeout(() => {
      setModalResenas(false);
      setModalCerrando(false);
      document.body.style.overflow = '';
    }, 320);
  };

  // Cleanup al desmontar
  useEffect(() => {
    return () => { document.body.style.overflow = ''; };
  }, []);

  useEffect(() => {
    const found = productosData.find(p => p.id === Number(id));
    if (found) {
      setProducto(found);
      setImagenActiva(0);
      // Determinar tamaño inicial
      if (found.precios.unico !== undefined) {
        setTamanoSeleccionado('unico');
      } else {
        setTamanoSeleccionado('chico');
      }
    }
  }, [id]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const sectionId = entry.target.getAttribute('data-section');
            if (sectionId) {
              setVisibleSections((prev) => new Set([...prev, sectionId]));
            }
          }
        });
      },
      { threshold: 0.1 }
    );

    const sections = document.querySelectorAll('[data-section]');
    sections.forEach((section) => observer.observe(section));

    return () => observer.disconnect();
  }, [producto]);

  if (!producto) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-pier-arena/30">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-pier-verde mx-auto mb-4"></div>
          <p className="text-gray-600">Cargando producto...</p>
        </div>
      </div>
    );
  }

  const precioActual = producto.precios[tamanoSeleccionado] || producto.precios.unico;
  const porcionesActual = producto.porciones[tamanoSeleccionado] || producto.porciones.unico;
  const tieneTamanos = producto.precios.chico !== undefined && producto.precios.grande !== undefined;

  const handleAgregarCarrito = () => {
    setAgregadoAlCarrito(true);
    // Aquí iría la lógica real de agregar al carrito (context/localStorage)
    setTimeout(() => setAgregadoAlCarrito(false), 2000);
  };

  const productosRelacionados = productosData
    .filter(p => p.categoria === producto.categoria && p.id !== producto.id)
    .slice(0, 3);

  return (
    <div className="min-h-screen bg-gradient-to-b from-pier-arena/30 to-white pt-24">
      {/* Navegación */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-pier-verde hover:text-pier-verde-oscuro transition-colors font-medium"
        >
          <ChevronLeft size={20} />
          Volver
        </button>
      </div>

      {/* Contenido Principal */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        <div 
          data-section="main"
          className={`grid lg:grid-cols-2 gap-12 transition-all duration-1000 ${
            visibleSections.has('main') ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'
          }`}
        >
          {/* Galería de Imágenes */}
          <div className="flex gap-4">
            {/* Thumbnails laterales */}
            <div className="hidden sm:flex flex-col gap-2 flex-shrink-0">
              {producto.imagenes.map((img: string, idx: number) => (
                <button
                  key={idx}
                  onMouseEnter={() => cambiarImagen(idx)}
                  onClick={() => cambiarImagen(idx)}
                  className={`w-16 h-16 rounded-xl overflow-hidden border-2 transition-all flex-shrink-0 ${
                    imagenActiva === idx ? 'border-pier-verde shadow-md' : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <img
                    src={img}
                    alt={`${producto.nombre} - ${idx + 1}`}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=100';
                    }}
                  />
                </button>
              ))}
            </div>

            {/* Imagen principal */}
            <div className="relative flex-1">
              <div className="aspect-square rounded-3xl overflow-hidden shadow-2xl bg-white relative">
                <style>{`
                  @keyframes imgEntraDer {
                    0% { opacity: 0; transform: translateX(6%) scale(0.98); }
                    100% { opacity: 1; transform: translateX(0) scale(1); }
                  }
                  @keyframes imgSaleDer {
                    0% { opacity: 1; transform: translateX(0) scale(1); }
                    100% { opacity: 0; transform: translateX(-4%) scale(0.98); }
                  }
                  @keyframes imgEntraIzq {
                    0% { opacity: 0; transform: translateX(-6%) scale(0.98); }
                    100% { opacity: 1; transform: translateX(0) scale(1); }
                  }
                  @keyframes imgSaleIzq {
                    0% { opacity: 1; transform: translateX(0) scale(1); }
                    100% { opacity: 0; transform: translateX(4%) scale(0.98); }
                  }
                `}</style>

                {/* Imagen anterior (sale) */}
                {imagenAnterior !== null && (
                  <img
                    src={producto.imagenes[imagenAnterior]}
                    alt=""
                    className="absolute inset-0 w-full h-full object-cover"
                    style={{ animation: `${direccionImg === 'der' ? 'imgSaleDer' : 'imgSaleIzq'} 0.45s cubic-bezier(0.4, 0, 0.2, 1) forwards`, zIndex: 1 }}
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=600';
                    }}
                  />
                )}

                {/* Imagen actual (entra) */}
                <img
                  key={imagenActiva}
                  src={producto.imagenes[imagenActiva]}
                  alt={producto.nombre}
                  className="absolute inset-0 w-full h-full object-cover"
                  style={imagenAnterior !== null
                    ? { animation: `${direccionImg === 'der' ? 'imgEntraDer' : 'imgEntraIzq'} 0.45s cubic-bezier(0.4, 0, 0.2, 1) forwards`, zIndex: 2 }
                    : { zIndex: 2 }
                  }
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=600';
                  }}
                />

                {/* Flechas de navegación */}
                {producto.imagenes.length > 1 && (
                  <>
                    <button
                      onClick={() => {
                        const prev = imagenActiva === 0 ? producto.imagenes.length - 1 : imagenActiva - 1;
                        cambiarImagen(prev, 'izq');
                      }}
                      className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 bg-white/90 hover:bg-white rounded-full shadow-lg flex items-center justify-center transition-all hover:scale-110"
                      style={{ zIndex: 10 }}
                    >
                      <ChevronLeft size={20} className="text-gray-700" />
                    </button>
                    <button
                      onClick={() => {
                        const next = imagenActiva === producto.imagenes.length - 1 ? 0 : imagenActiva + 1;
                        cambiarImagen(next, 'der');
                      }}
                      className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 bg-white/90 hover:bg-white rounded-full shadow-lg flex items-center justify-center transition-all hover:scale-110"
                      style={{ zIndex: 10 }}
                    >
                      <ChevronRight size={20} className="text-gray-700" />
                    </button>
                  </>
                )}

                {/* Contador */}
                {producto.imagenes.length > 1 && (
                  <div className="absolute bottom-4 right-4 bg-black/50 text-white text-xs px-3 py-1.5 rounded-full backdrop-blur-sm" style={{ zIndex: 10 }}>
                    {imagenActiva + 1} / {producto.imagenes.length}
                  </div>
                )}
              </div>

              {/* Indicadores móviles (dots) */}
              {producto.imagenes.length > 1 && (
                <div className="flex sm:hidden justify-center gap-1.5 mt-4">
                  {producto.imagenes.map((_: string, idx: number) => (
                    <button
                      key={idx}
                      onClick={() => cambiarImagen(idx)}
                      className={`rounded-full transition-all ${
                        imagenActiva === idx ? 'w-6 h-2 bg-pier-verde' : 'w-2 h-2 bg-gray-300'
                      }`}
                    />
                  ))}
                </div>
              )}
              
              {/* Badge Popular */}
              {producto.popular && (
                <div className="absolute top-4 left-4 bg-pier-dorado text-white px-4 py-2 rounded-full font-bold shadow-lg">
                  ⭐ Popular
                </div>
              )}

              {/* Botón Favorito */}
              <button
                onClick={() => setEsFavorito(!esFavorito)}
                className="absolute top-4 right-4 w-12 h-12 bg-white rounded-full shadow-lg flex items-center justify-center hover:scale-110 transition-transform"
              >
                <Heart
                  size={24}
                  className={esFavorito ? 'fill-red-500 text-red-500' : 'text-gray-400'}
                />
              </button>
            </div>
          </div>

          {/* Información */}
          <div className="flex flex-col">
            {/* Categoría */}
            <span className="inline-block px-4 py-1 bg-pier-verde/10 text-pier-verde text-sm font-semibold rounded-full w-fit mb-4">
              {producto.categoria}
            </span>

            {/* Nombre */}
            <h1 className="text-4xl font-heading font-bold text-pier-verde-oscuro mb-4">
              {producto.nombre}
            </h1>

            {/* Rating */}
            <div className="flex items-center gap-2 mb-6">
              <div className="flex">
                {[...Array(5)].map((_, i) => (
                  <Star
                    key={i}
                    size={20}
                    className={i < producto.rating ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'}
                  />
                ))}
              </div>
              <button 
                onClick={() => document.getElementById('resenas-producto')?.scrollIntoView({ behavior: 'smooth' })}
                className="text-pier-verde hover:underline cursor-pointer"
              >
                ({producto.reviews} reseñas)
              </button>
            </div>

            {/* Descripción */}
            <p className="text-gray-600 text-lg mb-8 leading-relaxed">
              {producto.descripcion}
            </p>

            {/* Selector de Tamaño */}
            {tieneTamanos && (
              <div className="mb-8">
                <h3 className="font-bold text-pier-verde-oscuro mb-3">Selecciona el tamaño:</h3>
                <div className="grid grid-cols-2 gap-4">
                  <button
                    onClick={() => setTamanoSeleccionado('chico')}
                    className={`p-4 rounded-xl border-2 transition-all ${
                      tamanoSeleccionado === 'chico'
                        ? 'border-pier-verde bg-pier-verde/10'
                        : 'border-gray-200 hover:border-pier-verde/50'
                    }`}
                  >
                    <div className="text-left">
                      <p className="font-bold text-pier-verde-oscuro">Chico</p>
                      <p className="text-sm text-gray-500">12 porciones aprox.</p>
                      <p className="text-xl font-bold text-pier-verde mt-2">${producto.precios.chico}</p>
                    </div>
                  </button>
                  <button
                    onClick={() => setTamanoSeleccionado('grande')}
                    className={`p-4 rounded-xl border-2 transition-all ${
                      tamanoSeleccionado === 'grande'
                        ? 'border-pier-verde bg-pier-verde/10'
                        : 'border-gray-200 hover:border-pier-verde/50'
                    }`}
                  >
                    <div className="text-left">
                      <p className="font-bold text-pier-verde-oscuro">Grande</p>
                      <p className="text-sm text-gray-500">20-25 porciones aprox.</p>
                      <p className="text-xl font-bold text-pier-verde mt-2">${producto.precios.grande}</p>
                    </div>
                  </button>
                </div>
              </div>
            )}

            {/* Precio (si no tiene tamaños) */}
            {!tieneTamanos && (
              <div className="mb-8">
                <p className="text-sm text-gray-500">{porcionesActual}</p>
                <p className="text-4xl font-bold text-pier-verde">${precioActual}</p>
              </div>
            )}

            {/* Cantidad */}
            <div className="mb-8">
              <h3 className="font-bold text-pier-verde-oscuro mb-3">Cantidad:</h3>
              <div className="flex items-center gap-4">
                <button
                  onClick={() => setCantidad(Math.max(1, cantidad - 1))}
                  className="w-12 h-12 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center transition-colors"
                >
                  <Minus size={20} />
                </button>
                <span className="text-2xl font-bold w-12 text-center">{cantidad}</span>
                <button
                  onClick={() => setCantidad(cantidad + 1)}
                  className="w-12 h-12 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center transition-colors"
                >
                  <Plus size={20} />
                </button>
              </div>
            </div>

            {/* Total */}
            <div className="bg-pier-arena/50 rounded-2xl p-6 mb-8">
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Total:</span>
                <span className="text-3xl font-bold text-pier-verde">
                  ${(precioActual * cantidad).toLocaleString('es-MX')}
                </span>
              </div>
              {tieneTamanos && (
                <p className="text-sm text-gray-500 mt-2">
                  {tamanoSeleccionado === 'chico' ? 'Chico' : 'Grande'} × {cantidad}
                </p>
              )}
            </div>

            {/* Botones */}
            <div className="flex gap-4">
              <button
                onClick={handleAgregarCarrito}
                disabled={agregadoAlCarrito}
                className={`flex-1 py-4 rounded-full font-bold text-lg flex items-center justify-center gap-2 transition-all ${
                  agregadoAlCarrito
                    ? 'bg-green-500 text-white'
                    : 'bg-gradient-to-r from-pier-verde to-pier-verde-oscuro text-white hover:shadow-xl hover:scale-[1.02]'
                }`}
              >
                {agregadoAlCarrito ? (
                  <>
                    <Check size={24} />
                    ¡Agregado!
                  </>
                ) : (
                  <>
                    <ShoppingCart size={24} />
                    Agregar al Carrito
                  </>
                )}
              </button>
              <button className="w-14 h-14 rounded-full border-2 border-gray-200 flex items-center justify-center hover:bg-gray-50 transition-colors">
                <Share2 size={20} className="text-gray-600" />
              </button>
            </div>

            {/* Info adicional */}
            <div className="mt-8 pt-8 border-t border-gray-200">
              <div className="grid grid-cols-2 gap-6 text-sm">
                <div>
                  <p className="text-gray-500 mb-1">Tiempo de preparación</p>
                  <p className="font-semibold text-pier-verde-oscuro">{producto.tiempoPreparacion}</p>
                </div>
                <div>
                  <p className="text-gray-500 mb-1">Recoger en</p>
                  <p className="font-semibold text-pier-verde-oscuro">Sucursal Principal</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Ingredientes */}
        <div 
          data-section="ingredientes"
          className={`mt-16 bg-white rounded-3xl shadow-xl p-8 transition-all duration-1000 ${
            visibleSections.has('ingredientes') ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'
          }`}
        >
          <h2 className="text-2xl font-heading font-bold text-pier-verde-oscuro mb-6">
            Ingredientes Principales
          </h2>
          <div className="flex flex-wrap gap-3">
            {producto.ingredientes.map((ingrediente: string, index: number) => (
              <span
                key={index}
                className="px-4 py-2 bg-pier-verde/10 text-pier-verde rounded-full font-medium"
              >
                {ingrediente}
              </span>
            ))}
          </div>
        </div>


        {/* Reseñas del Producto */}
        {(() => {
          const resenasProducto = [...resenasLocales, ...(resenasData[producto.id] || [])];
          
          const distribucion = [5, 4, 3, 2, 1].map((stars) => {
            const count = resenasProducto.filter((r) => r.rating === stars).length;
            const pct = resenasProducto.length > 0 ? Math.round((count / resenasProducto.length) * 100) : 0;
            return { stars, count, pct };
          });
          const promedioReal = resenasProducto.length > 0
            ? (resenasProducto.reduce((acc, r) => acc + r.rating, 0) / resenasProducto.length).toFixed(1)
            : '0.0';

          const resenasModal = resenasProducto
            .filter((r) => filtroModalEstrellas === 0 || r.rating === filtroModalEstrellas)
            .sort((a, b) => {
              if (ordenModal === 'utiles') return b.util - a.util;
              return new Date(b.fecha).getTime() - new Date(a.fecha).getTime();
            });

          const ResenaItem = ({ resena, compact = false, idx = 0 }: { resena: typeof resenasProducto[0]; compact?: boolean; idx?: number }) => {
            const likeKey = `${producto.id}-${resena.nombre}-${resena.fecha}`;
            const liked = likesData[likeKey] || false;
            const extraLikes = likesExtra[likeKey] || 0;
            const esPropia = resena.nombre === 'Pedro Rubio';

            return (
            <div className={`${compact ? 'py-5' : 'pb-6'} border-b border-gray-100 last:border-0`}>
              <div className="flex items-start justify-between mb-2">
                <div className="flex items-center gap-3">
                  <div className={`${compact ? 'w-9 h-9 text-sm' : 'w-10 h-10'} bg-gradient-to-br ${esPropia ? 'from-pier-verde to-pier-verde-oscuro' : 'from-pier-dorado to-pier-dorado-oscuro'} rounded-full flex items-center justify-center text-white font-bold flex-shrink-0`}>
                    {resena.nombre.charAt(0)}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="font-semibold text-pier-verde-oscuro text-sm">{resena.nombre}</p>
                      {esPropia && <span className="text-[10px] bg-pier-verde/10 text-pier-verde px-2 py-0.5 rounded-full font-semibold">Tú</span>}
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <div className="flex gap-0.5">
                        {[...Array(5)].map((_, i) => (
                          <Star key={i} size={12} className={i < resena.rating ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'} />
                        ))}
                      </div>
                      {resena.verificada && (
                        <span className="text-xs text-pier-verde flex items-center gap-0.5">
                          <Check size={10} /> Compra verificada
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {esPropia && !compact && (
                    <button onClick={iniciarEdicion} className="text-xs text-pier-dorado hover:text-pier-dorado-oscuro flex items-center gap-1 transition-colors">
                      <Edit3 size={12} /> Editar
                    </button>
                  )}
                  <span className="text-xs text-gray-400 flex-shrink-0">
                    {new Date(resena.fecha).toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </span>
                </div>
              </div>
              <div className="ml-[48px]">
                <p className="font-semibold text-gray-800 mb-1 text-sm">{resena.titulo}</p>
                <p className="text-gray-600 leading-relaxed text-sm">{resena.comentario}</p>
                {!esPropia && (
                  <button onClick={() => toggleLike(likeKey)}
                    className={`flex items-center gap-1.5 text-xs mt-2 transition-all ${liked ? 'text-pier-verde font-semibold' : 'text-gray-400 hover:text-pier-verde'}`}>
                    <ThumbsUp size={12} className={`transition-transform ${liked ? 'scale-110 fill-pier-verde' : ''}`} />
                    Útil ({resena.util + extraLikes})
                  </button>
                )}
              </div>
            </div>
            );
          };

          const ResumenCalificacion = ({ compacto = false }: { compacto?: boolean }) => (
            <div className={`flex flex-col sm:flex-row items-center gap-6 ${compacto ? '' : 'mb-8 pb-8 border-b border-gray-100'}`}>
              <div className="text-center">
                <p className={`${compacto ? 'text-4xl' : 'text-5xl'} font-bold text-pier-verde-oscuro`}>{promedioReal}</p>
                <div className="flex gap-0.5 mt-1 justify-center">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} size={compacto ? 14 : 18} className={i < Math.round(Number(promedioReal)) ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'} />
                  ))}
                </div>
                <p className="text-xs text-gray-500 mt-1">{resenasProducto.length} calificaciones</p>
              </div>
              <div className="flex-1 space-y-1.5 w-full">
                {distribucion.map(({ stars, count, pct }) => (
                  <div key={stars} className="flex items-center gap-2">
                    <span className="text-xs text-gray-500 w-6 text-right">{stars}★</span>
                    <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                      <div className="h-full bg-yellow-400 rounded-full transition-all duration-500" style={{ width: `${pct}%` }}></div>
                    </div>
                    <span className="text-xs text-gray-400 w-6">{count}</span>
                  </div>
                ))}
              </div>
            </div>
          );

          return resenasProducto.length > 0 ? (
            <>
              <div 
                id="resenas-producto"
                data-section="resenas"
                className={`mt-16 bg-white rounded-3xl shadow-xl p-8 transition-all duration-1000 ${
                  visibleSections.has('resenas') ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'
                }`}
              >
                <h2 className="text-2xl font-heading font-bold text-pier-verde-oscuro mb-8">
                  Opiniones del producto
                </h2>

                <ResumenCalificacion />

                <div className="space-y-6">
                  {resenasProducto.slice(0, 3).map((resena, idx) => (
                    <ResenaItem key={idx} resena={resena} />
                  ))}
                </div>

                {resenasProducto.length > 3 && (
                  <button
                    onClick={abrirModal}
                    className="w-full mt-6 py-3.5 border border-gray-200 rounded-xl text-pier-verde font-semibold hover:bg-pier-verde/5 transition-all flex items-center justify-center gap-2"
                  >
                    Mostrar todas las opiniones ({resenasProducto.length})
                  </button>
                )}

                <div className="mt-6 pt-6 border-t border-gray-100">
                  {resenaEnviada ? (
                    <div className="flex items-center justify-center gap-3 py-4 bg-green-50 rounded-xl">
                      <Check size={20} className="text-green-600" />
                      <p className="text-green-700 font-semibold">¡Gracias por tu opinión! Tu reseña ha sido enviada.</p>
                    </div>
                  ) : mostrarFormResena ? (
                    <div id="form-resena-inline" className="bg-pier-arena/30 rounded-2xl p-6 space-y-4">
                      <div className="flex items-center justify-between">
                        <h3 className="text-lg font-bold text-pier-verde-oscuro">{editandoResena ? 'Editar tu reseña' : `Tu opinión sobre ${producto.nombre}`}</h3>
                        <button onClick={() => { setMostrarFormResena(false); setResenaError(''); }} className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg"><X size={18} /></button>
                      </div>

                      {/* Calificación */}
                      <div>
                        <p className="text-sm font-semibold text-gray-700 mb-2">Calificación</p>
                        <div className="flex items-center gap-1">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <button key={star} onMouseEnter={() => setResenaHover(star)} onMouseLeave={() => setResenaHover(0)} onClick={() => setResenaCalificacion(star)}
                              className="transition-transform hover:scale-125">
                              <Star size={28} className={`${(resenaHover || resenaCalificacion) >= star ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'} transition-colors`} />
                            </button>
                          ))}
                          {resenaCalificacion > 0 && <span className="ml-2 text-sm text-gray-500">{resenaCalificacion === 5 ? 'Excelente' : resenaCalificacion === 4 ? 'Muy bueno' : resenaCalificacion === 3 ? 'Bueno' : resenaCalificacion === 2 ? 'Regular' : 'Malo'}</span>}
                        </div>
                      </div>

                      {/* Título */}
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-1.5">Título de tu reseña</label>
                        <input type="text" value={resenaTitulo} onChange={(e) => setResenaTitulo(e.target.value)} placeholder="Ej: ¡Increíble sabor!" maxLength={80}
                          className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl text-sm focus:outline-none focus:border-pier-verde transition-all" />
                      </div>

                      {/* Comentario */}
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-1.5">Tu opinión</label>
                        <textarea value={resenaComentario} onChange={(e) => setResenaComentario(e.target.value)} placeholder="Cuéntanos tu experiencia con este producto..." rows={4} maxLength={500}
                          className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl text-sm focus:outline-none focus:border-pier-verde transition-all resize-none" />
                        <p className="text-xs text-gray-400 text-right mt-1">{resenaComentario.length}/500</p>
                      </div>

                      {/* Error */}
                      {resenaError && (
                        <div className="flex items-center gap-2 text-red-600 text-sm bg-red-50 px-4 py-2.5 rounded-xl">
                          <AlertCircle size={16} />{resenaError}
                        </div>
                      )}

                      {/* Botones */}
                      <div className="flex gap-3">
                        <button onClick={() => { setMostrarFormResena(false); setResenaError(''); }}
                          className="flex-1 py-3 border border-gray-200 rounded-xl text-gray-600 font-semibold hover:bg-gray-50 transition-all">
                          Cancelar
                        </button>
                        <button onClick={enviarResena}
                          className="flex-1 py-3 bg-pier-verde text-white rounded-xl font-semibold hover:bg-pier-verde-oscuro transition-all flex items-center justify-center gap-2">
                          <Send size={16} /> {editandoResena ? 'Guardar cambios' : 'Publicar reseña'}
                        </button>
                      </div>
                    </div>
                  ) : !yaReseno ? (
                    <div className="text-center">
                      <button onClick={abrirFormConScroll}
                        className="inline-flex items-center gap-2 bg-pier-verde text-white px-6 py-3 rounded-full font-semibold hover:bg-pier-verde-oscuro transition-all shadow-md hover:shadow-lg">
                        <Star size={18} />
                        Escribir una opinión
                      </button>
                    </div>
                  ) : null}
                </div>
              </div>

              {modalResenas && (
                <div 
                  className="fixed inset-0 z-50 flex items-center justify-center p-4"
                  onClick={cerrarModal}
                >
                  <div 
                    className="absolute inset-0 bg-black/50 backdrop-blur-sm"
                    style={{ animation: modalCerrando ? 'overlayOut 0.3s ease-out forwards' : 'overlayIn 0.3s ease-out forwards' }}
                  ></div>
                  
                  <div 
                    className="relative bg-white rounded-3xl shadow-2xl w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden"
                    style={{ animation: modalCerrando ? 'modalSalida 0.3s ease-in forwards' : 'modalEntrada 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards' }}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <style>{`
                      @keyframes modalEntrada {
                        0% { opacity: 0; transform: translateY(50px) scale(0.92); }
                        100% { opacity: 1; transform: translateY(0) scale(1); }
                      }
                      @keyframes modalSalida {
                        0% { opacity: 1; transform: translateY(0) scale(1); }
                        100% { opacity: 0; transform: translateY(40px) scale(0.94); }
                      }
                      @keyframes overlayIn {
                        0% { opacity: 0; }
                        100% { opacity: 1; }
                      }
                      @keyframes overlayOut {
                        0% { opacity: 1; }
                        100% { opacity: 0; }
                      }
                    `}</style>
                    <div className="flex items-center justify-between p-6 border-b border-gray-100 flex-shrink-0">
                      <h2 className="text-xl font-heading font-bold text-pier-verde-oscuro">
                        Opiniones del producto
                      </h2>
                      <button
                        onClick={cerrarModal}
                        className="w-9 h-9 rounded-full hover:bg-gray-100 flex items-center justify-center transition-colors"
                      >
                        <X size={20} className="text-gray-500" />
                      </button>
                    </div>

                    <div className="overflow-y-auto flex-1 p-6">
                      <ResumenCalificacion compacto />

                      <div className="flex flex-wrap items-center gap-3 mt-6 mb-6 pb-4 border-b border-gray-100">
                        <select
                          value={ordenModal}
                          onChange={(e) => setOrdenModal(e.target.value as 'recientes' | 'utiles')}
                          className="text-sm border border-gray-200 rounded-lg px-3 py-2 bg-white focus:ring-2 focus:ring-pier-verde focus:border-transparent"
                        >
                          <option value="recientes">Más recientes</option>
                          <option value="utiles">Más útiles</option>
                        </select>
                        <select
                          value={filtroModalEstrellas}
                          onChange={(e) => setFiltroModalEstrellas(Number(e.target.value))}
                          className="text-sm border border-gray-200 rounded-lg px-3 py-2 bg-white focus:ring-2 focus:ring-pier-verde focus:border-transparent"
                        >
                          <option value={0}>Todas las calificaciones</option>
                          <option value={5}>5 estrellas</option>
                          <option value={4}>4 estrellas</option>
                          <option value={3}>3 estrellas</option>
                          <option value={2}>2 estrellas</option>
                          <option value={1}>1 estrella</option>
                        </select>
                        <span className="text-sm text-gray-400 ml-auto">
                          {resenasModal.length} opinión{resenasModal.length !== 1 ? 'es' : ''}
                        </span>
                      </div>

                      <div className="space-y-1">
                        {resenasModal.length === 0 ? (
                          <div className="text-center py-12">
                            <Star className="mx-auto text-gray-300 mb-3" size={36} />
                            <p className="text-gray-500">No hay opiniones con esta calificación</p>
                          </div>
                        ) : (
                          resenasModal.map((resena, idx) => (
                            <ResenaItem key={idx} resena={resena} compact />
                          ))
                        )}
                      </div>
                    </div>

                    <div className="p-4 border-t border-gray-100 flex-shrink-0">
                      {!yaReseno ? (
                        <button
                          onClick={() => { cerrarModal(); setTimeout(() => { abrirFormConScroll(); }, 400); }}
                          className="w-full inline-flex items-center justify-center gap-2 bg-pier-verde text-white py-3 rounded-xl font-semibold hover:bg-pier-verde-oscuro transition-all"
                        >
                          <Star size={18} />
                          Escribir una opinión
                        </button>
                      ) : (
                        <div className="flex items-center justify-center gap-2 py-3 text-green-600">
                          <Check size={18} /><span className="font-semibold text-sm">Ya dejaste tu reseña en este producto</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </>
          ) : (
            <div
              id="resenas-producto"
              data-section="resenas"
              className={`mt-16 bg-white rounded-3xl shadow-xl p-8 transition-all duration-1000 ${
                visibleSections.has('resenas') ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'
              }`}
            >
              <h2 className="text-2xl font-heading font-bold text-pier-verde-oscuro mb-6">
                Opiniones del producto
              </h2>
              {resenaEnviada ? (
                <div className="flex items-center justify-center gap-3 py-6 bg-green-50 rounded-xl">
                  <Check size={20} className="text-green-600" />
                  <p className="text-green-700 font-semibold">¡Gracias! Tu reseña ha sido enviada y será la primera de este producto.</p>
                </div>
              ) : mostrarFormResena ? (
                <div id="form-resena-inline" className="bg-pier-arena/30 rounded-2xl p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-bold text-pier-verde-oscuro">Sé el primero en opinar sobre {producto.nombre}</h3>
                    <button onClick={() => { setMostrarFormResena(false); setResenaError(''); }} className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg"><X size={18} /></button>
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-gray-700 mb-2">Calificación</p>
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button key={star} onMouseEnter={() => setResenaHover(star)} onMouseLeave={() => setResenaHover(0)} onClick={() => setResenaCalificacion(star)} className="transition-transform hover:scale-125">
                          <Star size={28} className={`${(resenaHover || resenaCalificacion) >= star ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'} transition-colors`} />
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1.5">Título</label>
                    <input type="text" value={resenaTitulo} onChange={(e) => setResenaTitulo(e.target.value)} placeholder="Ej: ¡Increíble sabor!" maxLength={80} className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl text-sm focus:outline-none focus:border-pier-verde transition-all" />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1.5">Tu opinión</label>
                    <textarea value={resenaComentario} onChange={(e) => setResenaComentario(e.target.value)} placeholder="Cuéntanos tu experiencia..." rows={4} maxLength={500} className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl text-sm focus:outline-none focus:border-pier-verde transition-all resize-none" />
                    <p className="text-xs text-gray-400 text-right mt-1">{resenaComentario.length}/500</p>
                  </div>
                  {resenaError && <div className="flex items-center gap-2 text-red-600 text-sm bg-red-50 px-4 py-2.5 rounded-xl"><AlertCircle size={16} />{resenaError}</div>}
                  <div className="flex gap-3">
                    <button onClick={() => { setMostrarFormResena(false); setResenaError(''); }} className="flex-1 py-3 border border-gray-200 rounded-xl text-gray-600 font-semibold hover:bg-gray-50 transition-all">Cancelar</button>
                    <button onClick={enviarResena} className="flex-1 py-3 bg-pier-verde text-white rounded-xl font-semibold hover:bg-pier-verde-oscuro transition-all flex items-center justify-center gap-2"><Send size={16} /> Publicar</button>
                  </div>
                </div>
              ) : (
                <div className="text-center py-10">
                  <Star size={48} className="mx-auto text-gray-300 mb-4" />
                  <p className="text-gray-500 mb-4">Este producto aún no tiene reseñas. ¡Sé el primero!</p>
                  <button onClick={abrirFormConScroll}
                    className="inline-flex items-center gap-2 bg-pier-verde text-white px-6 py-3 rounded-full font-semibold hover:bg-pier-verde-oscuro transition-all shadow-md hover:shadow-lg">
                    <Star size={18} /> Escribir la primera opinión
                  </button>
                </div>
              )}
            </div>
          );
        })()}

        {/* Productos Relacionados */}
        {productosRelacionados.length > 0 && (
          <div 
            data-section="relacionados"
            className={`mt-16 transition-all duration-1000 ${
              visibleSections.has('relacionados') ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'
            }`}
          >
            <h2 className="text-2xl font-heading font-bold text-pier-verde-oscuro mb-8">
              También te puede gustar
            </h2>
            <div className="grid md:grid-cols-3 gap-6">
              {productosRelacionados.map((prod) => (
                <Link
                  key={prod.id}
                  to={`/producto/${prod.id}`}
                  className="group bg-white rounded-2xl shadow-lg overflow-hidden hover:shadow-xl transition-all hover:-translate-y-2"
                >
                  <div className="aspect-video overflow-hidden">
                    <img
                      src={prod.imagenes[0]}
                      alt={prod.nombre}
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=400';
                      }}
                    />
                  </div>
                  <div className="p-4">
                    <h3 className="font-bold text-pier-verde-oscuro group-hover:text-pier-verde transition-colors">
                      {prod.nombre}
                    </h3>
                    <p className="text-pier-verde font-bold mt-2">
                      Desde ${prod.precios.chico || prod.precios.unico}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
};

export default DetalleProductoCliente;