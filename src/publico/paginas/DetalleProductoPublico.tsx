import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ShoppingCart, Heart, Star, ChevronLeft, ChevronRight, Plus, Minus, Share2, ThumbsUp, X, LogIn, Check } from 'lucide-react';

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
    id: 17,
    nombre: 'Pay de Queso con Piña y Nuez',
    categoria: 'Pays',
    descripcion: 'Cremoso pay de queso con piña caramelizada y nuez crujiente. Una combinación tropical irresistible.',
    imagenes: [
      '/assets/imgStatic/productos/producto17.jpg',
      '/assets/imgStatic/productos/producto17-2.jpg',
    ],
    precio: { unico: 400 },
    porciones: { unico: '10-12 porciones aprox.' },
    ingredientes: ['Queso crema', 'Piña caramelizada', 'Nuez', 'Base de galleta'],
    tiempoPreparacion: '24-48 horas',
    popular: false
  },
  {
    id: 18,
    nombre: 'Pay de Queso con Plátano',
    categoria: 'Pays',
    descripcion: 'Pay de queso suave con plátano fresco y un toque de caramelo. Dulce, cremoso y delicioso.',
    imagenes: [
      '/assets/imgStatic/productos/producto18.jpg',
      '/assets/imgStatic/productos/producto18-2.jpg',
    ],
    precio: { unico: 400 },
    porciones: { unico: '10-12 porciones aprox.' },
    ingredientes: ['Queso crema', 'Plátano', 'Caramelo', 'Base de galleta'],
    tiempoPreparacion: '24-48 horas',
    popular: false
  },
  {
    id: 19,
    nombre: 'Pay de Queso con Manzana',
    categoria: 'Pays',
    descripcion: 'Pay de queso artesanal con manzana caramelizada y canela. El favorito de la temporada.',
    imagenes: [
      '/assets/imgStatic/productos/producto19.jpg',
      '/assets/imgStatic/productos/producto19-2.jpg',
    ],
    precio: { unico: 400 },
    porciones: { unico: '10-12 porciones aprox.' },
    ingredientes: ['Queso crema', 'Manzana caramelizada', 'Canela', 'Base de galleta'],
    tiempoPreparacion: '24-48 horas',
    popular: false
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
  // Productos adicionales para coincidir con el catálogo
  {
    id: 7,
    nombre: 'Pastel Doble Chocolate',
    categoria: 'Pasteles',
    descripcion: 'Para los amantes del chocolate intenso. Bizcocho de chocolate con cobertura de ganache.',
    imagenes: [
      '/assets/imgStatic/productos/producto1.jpg',
    ],
    rating: 5,
    reviews: 29,
    precios: { chico: 245, grande: 420 },
    porciones: { chico: '12 porciones aprox.', grande: '20-25 porciones aprox.' },
    ingredientes: ['Chocolate amargo', 'Chocolate semi-amargo', 'Crema'],
    tiempoPreparacion: '24-48 horas',
    popular: true
  },
  {
    id: 11,
    nombre: 'Cheesecake Tortuga',
    categoria: 'Cheesecakes',
    descripcion: 'Cheesecake con caramelo, chocolate y nuez. Una combinación irresistible.',
    imagenes: [
      '/assets/imgStatic/productos/producto3.jpg',
    ],
    rating: 5,
    reviews: 41,
    precios: { unico: 430 },
    porciones: { unico: '12-15 porciones aprox.' },
    ingredientes: ['Queso crema', 'Caramelo', 'Chocolate', 'Nuez'],
    tiempoPreparacion: '24-48 horas',
    popular: true
  },
  {
    id: 12,
    nombre: 'Cheesecake Oreo',
    categoria: 'Cheesecakes',
    descripcion: 'Cremoso cheesecake con galleta Oreo.',
    imagenes: [
      '/assets/imgStatic/productos/producto3.jpg',
    ],
    rating: 5,
    reviews: 45,
    precios: { unico: 430 },
    porciones: { unico: '12-15 porciones aprox.' },
    ingredientes: ['Queso crema', 'Galleta Oreo'],
    tiempoPreparacion: '24-48 horas',
    popular: true
  },
  {
    id: 15,
    nombre: 'Cheesecake Ferrero-Nutella',
    categoria: 'Cheesecakes',
    descripcion: 'Con Nutella y Ferrero Rocher. El más premium de nuestros cheesecakes.',
    imagenes: [
      '/assets/imgStatic/productos/producto3.jpg',
    ],
    rating: 5,
    reviews: 38,
    precios: { unico: 490 },
    porciones: { unico: '12-15 porciones aprox.' },
    ingredientes: ['Queso crema', 'Nutella', 'Ferrero Rocher', 'Avellana'],
    tiempoPreparacion: '24-48 horas',
    popular: true
  },
  {
    id: 20,
    nombre: 'Chocoflan',
    categoria: 'Postres',
    descripcion: 'Flan y pastel de chocolate en uno. Dos postres perfectos combinados.',
    imagenes: [
      '/assets/imgStatic/productos/producto4.jpg',
    ],
    rating: 5,
    reviews: 47,
    precios: { chico: 225, grande: 380 },
    porciones: { chico: '12 porciones aprox.', grande: '20-25 porciones aprox.' },
    ingredientes: ['Chocolate', 'Huevo', 'Leche', 'Caramelo'],
    tiempoPreparacion: '24-48 horas',
    popular: true
  },
  {
    id: 27,
    nombre: 'Frappe Moka',
    categoria: 'Cafetería',
    descripcion: 'Frappe de moka con espresso y chocolate.',
    imagenes: [
      '/assets/imgStatic/productos/producto5.jpg',
    ],
    rating: 5,
    reviews: 44,
    precios: { unico: 70 },
    porciones: { unico: '1 bebida' },
    ingredientes: ['Espresso', 'Chocolate', 'Leche', 'Hielo'],
    tiempoPreparacion: 'Inmediato',
    popular: true
  },
];

// Reseñas mock por producto
const resenasData: Record<number, { nombre: string; fecha: string; rating: number; titulo: string; comentario: string; verificada: boolean; util: number }[]> = {
  1: [
    { nombre: 'María G.', fecha: '2025-01-28', rating: 5, titulo: 'Increíble sabor casero', comentario: 'El mejor pastel de zanahoria que he probado. La cobertura de queso crema estaba perfecta y las nueces le dan un toque espectacular.', verificada: true, util: 12 },
    { nombre: 'Carlos R.', fecha: '2025-01-22', rating: 5, titulo: 'Perfecto para el cumpleaños', comentario: 'Lo pedí para el cumpleaños de mi mamá y quedó fascinada. Muy esponjoso y con la cantidad justa de dulzor.', verificada: true, util: 8 },
    { nombre: 'Ana M.', fecha: '2025-01-15', rating: 4, titulo: 'Muy bueno', comentario: 'Me gustó mucho el sabor, solo le doy 4 porque me hubiera gustado más cobertura.', verificada: true, util: 5 },
  ],
  2: [
    { nombre: 'Patricia R.', fecha: '2025-01-29', rating: 5, titulo: 'El tres leches perfecto', comentario: 'Está bañado en su punto justo, ni muy seco ni muy empapado. El durazno fresco le da un toque espectacular.', verificada: true, util: 18 },
    { nombre: 'Fernando C.', fecha: '2025-01-20', rating: 5, titulo: 'Tradición en cada bocado', comentario: 'Me recuerda al que hacía mi abuela. Excelente calidad.', verificada: true, util: 9 },
  ],
  3: [
    { nombre: 'Valentina T.', fecha: '2025-01-27', rating: 5, titulo: 'Adicta al cheesecake de Oreo', comentario: 'La base de galleta Oreo está crujiente y el relleno cremoso. Perfecto equilibrio.', verificada: true, util: 22 },
  ],
  4: [
    { nombre: 'Isabel F.', fecha: '2025-01-25', rating: 5, titulo: 'Dos postres en uno', comentario: 'El chocoflan es una genialidad. La parte de flan cremosa y el chocolate esponjoso.', verificada: true, util: 11 },
  ],
  5: [
    { nombre: 'Camila O.', fecha: '2025-01-30', rating: 5, titulo: 'Café con carácter', comentario: 'Se nota que usan buen grano. Tiene cuerpo sin ser amargo.', verificada: true, util: 6 },
  ],
  6: [
    { nombre: 'Alejandro V.', fecha: '2025-01-26', rating: 5, titulo: 'Refrescante y delicioso', comentario: 'El frappe moka tiene el balance perfecto entre café y chocolate.', verificada: true, util: 9 },
  ],
};

const DetalleProductoPublico: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [producto, setProducto] = useState<any>(null);
  const [tamanoSeleccionado, setTamanoSeleccionado] = useState<'chico' | 'grande' | 'unico'>('chico');
  const [cantidad, setCantidad] = useState(1);
  const [imagenActiva, setImagenActiva] = useState(0);
  const [imagenAnterior, setImagenAnterior] = useState<number | null>(null);
  const [direccionImg, setDireccionImg] = useState<'izq' | 'der'>('der');
  const [animandoImg, setAnimandoImg] = useState(false);
  const [visibleSections, setVisibleSections] = useState<Set<string>>(new Set());

  // Modal de login requerido
  const [mostrarModalLogin, setMostrarModalLogin] = useState(false);
  const [accionPendiente, setAccionPendiente] = useState('');

  // Modal de reseñas
  const [modalResenas, setModalResenas] = useState(false);
  const [modalCerrando, setModalCerrando] = useState(false);
  const [filtroModalEstrellas, setFiltroModalEstrellas] = useState(0);
  const [ordenModal, setOrdenModal] = useState<'recientes' | 'utiles'>('recientes');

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

  // Función para mostrar modal de login
  const mostrarRequiereLogin = (accion: string) => {
    setAccionPendiente(accion);
    setMostrarModalLogin(true);
  };

  const cerrarModalLogin = () => {
    setMostrarModalLogin(false);
    setAccionPendiente('');
  };

  const irALogin = () => {
    cerrarModalLogin();
    navigate('/login', { state: { from: `/producto/${id}`, mensaje: `Inicia sesión para ${accionPendiente}` } });
  };

  const abrirModalResenas = () => {
    setModalResenas(true);
    setModalCerrando(false);
    document.body.style.overflow = 'hidden';
  };

  const cerrarModalResenas = () => {
    if (modalCerrando) return;
    setModalCerrando(true);
    setTimeout(() => {
      setModalResenas(false);
      setModalCerrando(false);
      document.body.style.overflow = '';
    }, 320);
  };

  useEffect(() => {
    return () => { document.body.style.overflow = ''; };
  }, []);

  useEffect(() => {
    const found = productosData.find(p => p.id === Number(id));
    if (found) {
      setProducto(found);
      setImagenActiva(0);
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

  const productosRelacionados = productosData
    .filter(p => p.categoria === producto.categoria && p.id !== producto.id)
    .slice(0, 3);

  const resenasProducto = resenasData[producto.id] || [];
  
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

  const ResenaItem = ({ resena, compact = false }: { resena: typeof resenasProducto[0]; compact?: boolean }) => (
    <div className={`${compact ? 'py-5' : 'pb-6'} border-b border-gray-100 last:border-0`}>
      <div className="flex items-start justify-between mb-2">
        <div className="flex items-center gap-3">
          <div className={`${compact ? 'w-9 h-9 text-sm' : 'w-10 h-10'} bg-gradient-to-br from-pier-dorado to-pier-dorado-oscuro rounded-full flex items-center justify-center text-white font-bold flex-shrink-0`}>
            {resena.nombre.charAt(0)}
          </div>
          <div>
            <p className="font-semibold text-pier-verde-oscuro text-sm">{resena.nombre}</p>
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
        <span className="text-xs text-gray-400 flex-shrink-0">
          {new Date(resena.fecha).toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' })}
        </span>
      </div>
      <div className="ml-[48px]">
        <p className="font-semibold text-gray-800 mb-1 text-sm">{resena.titulo}</p>
        <p className="text-gray-600 leading-relaxed text-sm">{resena.comentario}</p>
        <button className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-pier-verde mt-2 transition-colors">
          <ThumbsUp size={12} />
          Útil ({resena.util})
        </button>
      </div>
    </div>
  );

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
            <span className="text-xs text-gray-500 w-6 text-right">{stars}</span>
            <Star size={12} className="fill-yellow-400 text-yellow-400" />
            <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
              <div className="h-full bg-yellow-400 rounded-full transition-all duration-500" style={{ width: `${pct}%` }}></div>
            </div>
            <span className="text-xs text-gray-400 w-6">{count}</span>
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-b from-pier-arena/30 to-white pt-24">
      {/* Navegación */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-pier-verde hover:text-pier-verde-oscuro transition-colors font-medium"
        >
          <ChevronLeft size={20} />
          Volver al catálogo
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

                {producto.imagenes.length > 1 && (
                  <div className="absolute bottom-4 right-4 bg-black/50 text-white text-xs px-3 py-1.5 rounded-full backdrop-blur-sm" style={{ zIndex: 10 }}>
                    {imagenActiva + 1} / {producto.imagenes.length}
                  </div>
                )}
              </div>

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
              
              {producto.popular && (
                <div className="absolute top-4 left-4 bg-pier-dorado text-white px-4 py-2 rounded-full font-bold shadow-lg flex items-center gap-1">
                  <Star size={16} className="fill-white" /> Popular
                </div>
              )}

              {/* Favorito - requiere login */}
              <button
                onClick={() => mostrarRequiereLogin('agregar a favoritos')}
                className="absolute top-4 right-4 w-12 h-12 bg-white rounded-full shadow-lg flex items-center justify-center hover:scale-110 transition-transform"
              >
                <Heart size={24} className="text-gray-400" />
              </button>
            </div>
          </div>

          {/* Información */}
          <div className="flex flex-col">
            <span className="inline-block px-4 py-1 bg-pier-verde/10 text-pier-verde text-sm font-semibold rounded-full w-fit mb-4">
              {producto.categoria}
            </span>

            <h1 className="text-4xl font-heading font-bold text-pier-verde-oscuro mb-4">
              {producto.nombre}
            </h1>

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

            {/* Botones - Requieren login */}
            <div className="flex gap-4">
              <button
                onClick={() => mostrarRequiereLogin('agregar al carrito')}
                className="flex-1 py-4 rounded-full font-bold text-lg flex items-center justify-center gap-2 bg-gradient-to-r from-pier-verde to-pier-verde-oscuro text-white hover:shadow-xl hover:scale-[1.02] transition-all"
              >
                <ShoppingCart size={24} />
                Agregar al Carrito
              </button>
              <button className="w-14 h-14 rounded-full border-2 border-gray-200 flex items-center justify-center hover:bg-gray-50 transition-colors">
                <Share2 size={20} className="text-gray-600" />
              </button>
            </div>

            {/* Aviso de login */}
            <div className="mt-4 p-4 bg-amber-50 border border-amber-200 rounded-xl">
              <p className="text-sm text-amber-800 flex items-center gap-2">
                <LogIn size={16} />
                <span><Link to="/login" className="font-semibold hover:underline">Inicia sesión</Link> o <Link to="/registro" className="font-semibold hover:underline">regístrate</Link> para realizar pedidos</span>
              </p>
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
        {resenasProducto.length > 0 && (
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
                  onClick={abrirModalResenas}
                  className="w-full mt-6 py-3.5 border border-gray-200 rounded-xl text-pier-verde font-semibold hover:bg-pier-verde/5 transition-all flex items-center justify-center gap-2"
                >
                  Mostrar todas las opiniones ({resenasProducto.length})
                </button>
              )}

              {/* Escribir reseña - requiere login */}
              <div className="text-center mt-6 pt-6 border-t border-gray-100">
                <button
                  onClick={() => mostrarRequiereLogin('escribir una opinión')}
                  className="inline-flex items-center gap-2 bg-pier-verde text-white px-6 py-3 rounded-full font-semibold hover:bg-pier-verde-oscuro transition-all shadow-md hover:shadow-lg"
                >
                  <Star size={18} />
                  Escribir una opinión
                </button>
              </div>
            </div>

            {/* Modal de reseñas */}
            {modalResenas && (
              <div 
                className="fixed inset-0 z-50 flex items-center justify-center p-4"
                onClick={cerrarModalResenas}
              >
                <div 
                  className="absolute inset-0 bg-black/50 backdrop-blur-sm"
                  style={{ animation: modalCerrando ? 'overlayOut 0.3s ease-out forwards' : 'overlayIn 0.3s ease-out forwards' }}
                />
                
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
                      onClick={cerrarModalResenas}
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
                    <button
                      onClick={() => { cerrarModalResenas(); mostrarRequiereLogin('escribir una opinión'); }}
                      className="w-full inline-flex items-center justify-center gap-2 bg-pier-verde text-white py-3 rounded-xl font-semibold hover:bg-pier-verde-oscuro transition-all"
                    >
                      <Star size={18} />
                      Escribir una opinión
                    </button>
                  </div>
                </div>
              </div>
            )}
          </>
        )}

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

      {/* Modal de Login Requerido */}
      {mostrarModalLogin && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          onClick={cerrarModalLogin}
        >
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm animate-fadeIn" />
          
          <div 
            className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 animate-scaleIn"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={cerrarModalLogin}
              className="absolute top-4 right-4 w-8 h-8 rounded-full hover:bg-gray-100 flex items-center justify-center transition-colors"
            >
              <X size={20} className="text-gray-500" />
            </button>

            <div className="text-center">
              <div className="w-16 h-16 bg-pier-verde/10 rounded-full flex items-center justify-center mx-auto mb-4">
                <LogIn size={32} className="text-pier-verde" />
              </div>

              <h3 className="text-xl font-bold text-gray-900 mb-2">
                Inicia sesión para continuar
              </h3>

              <p className="text-gray-500 mb-6">
                Para <span className="font-semibold text-pier-verde">{accionPendiente}</span> necesitas tener una cuenta. 
                Inicia sesión o regístrate para disfrutar de todas las funciones.
              </p>

              <div className="space-y-3">
                <button
                  onClick={irALogin}
                  className="w-full bg-pier-verde text-white py-3 rounded-xl font-bold hover:bg-pier-verde-oscuro transition-colors flex items-center justify-center gap-2"
                >
                  <LogIn size={20} />
                  Iniciar Sesión
                </button>
                <Link
                  to="/registro"
                  onClick={cerrarModalLogin}
                  className="block w-full border-2 border-pier-verde text-pier-verde py-3 rounded-xl font-bold hover:bg-pier-verde/5 transition-colors"
                >
                  Crear Cuenta
                </Link>
                <button
                  onClick={cerrarModalLogin}
                  className="w-full text-gray-500 py-2 text-sm hover:text-gray-700 transition-colors"
                >
                  Continuar explorando
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Estilos de animación */}
      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes scaleIn {
          from { opacity: 0; transform: scale(0.95); }
          to { opacity: 1; transform: scale(1); }
        }
        .animate-fadeIn {
          animation: fadeIn 0.2s ease-out forwards;
        }
        .animate-scaleIn {
          animation: scaleIn 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
      `}</style>
    </div>
  );
};

export default DetalleProductoPublico;