import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { 
  ShoppingCart, 
  Package, 
  Heart, 
  Clock, 
  Star,
  ChevronRight,
  Plus,
  Calendar,
  MapPin,
  Timer,
  TrendingUp,
  Flame,
  Sparkles,
  Gift,
  Cake,
  Coffee,
  Cookie,
  IceCream,
  Cherry,
  Croissant,
  UtensilsCrossed
} from 'lucide-react';

export default function DashboardCliente() {
  const { user } = useAuth();
  const [visibleSections, setVisibleSections] = useState<Set<string>>(new Set());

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
  }, []);

  // Promoción principal activa
  const promocionPrincipal = {
    titulo: 'Semana del Tres Leches',
    subtitulo: '20% de descuento',
    descripcion: 'En todos los pasteles de tres leches',
    codigo: 'TRESLECHES20',
    validoHasta: '15 Feb 2025',
    imagen: 'https://images.unsplash.com/photo-1464349095431-e9a21285b5f3?w=600'
  };

  // Productos destacados / Más vendidos
  const productosDestacados = [
    {
      id: 1,
      nombre: 'Pastel Tres Leches',
      precio: 380,
      precioOriginal: 450,
      imagen: 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=400',
      rating: 4.9,
      ventas: 234,
      tag: 'Más vendido',
      tagColor: 'bg-red-500'
    },
    {
      id: 2,
      nombre: 'Cheesecake Oreo',
      precio: 420,
      imagen: 'https://images.unsplash.com/photo-1533134242443-d4fd215305ad?w=400',
      rating: 4.8,
      ventas: 189,
      tag: 'Popular',
      tagColor: 'bg-pier-dorado'
    },
    {
      id: 3,
      nombre: 'Chocoflan Especial',
      precio: 350,
      imagen: 'https://images.unsplash.com/photo-1606313564200-e75d5e30476c?w=400',
      rating: 4.9,
      ventas: 156,
      tag: 'Favorito',
      tagColor: 'bg-pink-500'
    },
    {
      id: 4,
      nombre: 'Red Velvet',
      precio: 480,
      imagen: 'https://images.unsplash.com/photo-1586788680434-30d324b2d46f?w=400',
      rating: 4.7,
      ventas: 98,
      tag: 'Premium',
      tagColor: 'bg-purple-500'
    },
  ];

  // Productos nuevos / Temporada
  const productosNuevos = [
    {
      id: 5,
      nombre: 'Tiramisú Artesanal',
      precio: 320,
      imagen: 'https://images.unsplash.com/photo-1571877227200-a0d98ea607e9?w=400',
      descripcion: 'Nuevo sabor italiano',
      esNuevo: true
    },
    {
      id: 6,
      nombre: 'Pastel de Fresas',
      precio: 400,
      imagen: 'https://images.unsplash.com/photo-1565958011703-44f9829ba187?w=400',
      descripcion: 'Edición de temporada',
      esTemporada: true
    },
    {
      id: 7,
      nombre: 'Carlota de Limón',
      precio: 280,
      imagen: 'https://images.unsplash.com/photo-1519915028121-7d3463d20b13?w=400',
      descripcion: 'Receta tradicional',
      esNuevo: true
    },
  ];

  // Categorías rápidas con iconos de Lucide
  const categorias = [
    { nombre: 'Pasteles', icono: Cake, cantidad: 24, color: 'from-pink-400 to-rose-500' },
    { nombre: 'Cheesecakes', icono: Cherry, cantidad: 12, color: 'from-amber-400 to-orange-500' },
    { nombre: 'Cupcakes', icono: IceCream, cantidad: 18, color: 'from-purple-400 to-pink-500' },
    { nombre: 'Galletas', icono: Cookie, cantidad: 15, color: 'from-amber-500 to-yellow-500' },
    { nombre: 'Pays', icono: Croissant, cantidad: 8, color: 'from-orange-400 to-red-500' },
    { nombre: 'Cafetería', icono: Coffee, cantidad: 20, color: 'from-stone-500 to-stone-700' },
  ];

  // Pedidos activos (si hay)
  const pedidosActivos = [
    {
      id: 'PIER-0042',
      producto: 'Pastel Tres Leches',
      estado: 'preparando',
      tiempoEstimado: '45 min',
      progreso: 60
    },
  ];

  // Productos favoritos del usuario (para reordenar)
  const misFavoritos = [
    {
      id: 1,
      nombre: 'Tres Leches',
      precio: 380,
      imagen: 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=400',
      ultimaCompra: 'Hace 2 semanas'
    },
    {
      id: 2,
      nombre: 'Cheesecake',
      precio: 420,
      imagen: 'https://images.unsplash.com/photo-1533134242443-d4fd215305ad?w=400',
      ultimaCompra: 'Hace 1 mes'
    },
  ];

  // Ofertas relámpago
  const ofertasRelampago = [
    {
      id: 8,
      nombre: 'Brownies x6',
      precioOriginal: 180,
      precioOferta: 120,
      descuento: 33,
      tiempoRestante: '2h 30m',
      imagen: 'https://images.unsplash.com/photo-1606313564200-e75d5e30476c?w=400'
    },
    {
      id: 9,
      nombre: 'Mini Cupcakes x12',
      precioOriginal: 240,
      precioOferta: 180,
      descuento: 25,
      tiempoRestante: '4h 15m',
      imagen: 'https://images.unsplash.com/photo-1587668178277-295251f900ce?w=400'
    },
  ];

  const getEstadoColor = (estado: string) => {
    switch (estado) {
      case 'preparando': return 'text-blue-600 bg-blue-100';
      case 'listo': return 'text-green-600 bg-green-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-pier-arena/30 to-white pt-24 pb-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Saludo + Pedido Activo (si existe) */}
        <div 
          data-section="hero"
          className={`mb-8 transition-all duration-700 ${
            visibleSections.has('hero') ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'
          }`}
        >
          <div className="flex flex-col lg:flex-row gap-6">
            {/* Saludo */}
            <div className="flex-1">
              <h1 className="text-2xl md:text-3xl font-bold text-gray-800 mb-2">
                Hola, {user?.nombre?.split(' ')[0] || 'Cliente'}
              </h1>
              <p className="text-gray-500">
                ¿Qué antojo dulce tienes hoy? Descubre nuestras deliciosas creaciones.
              </p>
            </div>

            {/* Pedido activo (si hay) */}
            {pedidosActivos.length > 0 && (
              <Link 
                to="/cliente/pedidos"
                className="lg:w-96 bg-white rounded-2xl p-4 shadow-lg border-l-4 border-pier-verde hover:shadow-xl transition-shadow group"
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <div className="w-10 h-10 bg-pier-verde/10 rounded-xl flex items-center justify-center">
                      <Package className="text-pier-verde" size={20} />
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">Pedido en curso</p>
                      <p className="font-semibold text-gray-800">#{pedidosActivos[0].id}</p>
                    </div>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getEstadoColor(pedidosActivos[0].estado)}`}>
                    Preparando
                  </span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">{pedidosActivos[0].producto}</span>
                  <span className="text-pier-verde font-medium flex items-center gap-1">
                    <Timer size={14} />
                    {pedidosActivos[0].tiempoEstimado}
                  </span>
                </div>
                {/* Barra de progreso */}
                <div className="mt-3 h-2 bg-gray-100 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-gradient-to-r from-pier-verde to-pier-verde-oscuro rounded-full transition-all"
                    style={{ width: `${pedidosActivos[0].progreso}%` }}
                  />
                </div>
              </Link>
            )}
          </div>
        </div>

        {/* Banner Promoción Principal */}
        <div 
          data-section="promo-principal"
          className={`mb-8 transition-all duration-700 ${
            visibleSections.has('promo-principal') ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'
          }`}
        >
          <div className="relative bg-white rounded-3xl overflow-hidden shadow-xl">
            <div className="flex flex-col md:flex-row">
              {/* Contenido izquierdo */}
              <div className="flex-1 p-8 md:p-10 bg-gradient-to-br from-pier-verde to-pier-verde-oscuro">
                <div className="flex items-center gap-2 mb-4">
                  <div className="w-8 h-8 bg-pier-dorado rounded-lg flex items-center justify-center">
                    <Flame className="text-white" size={18} />
                  </div>
                  <span className="bg-white/20 text-white px-3 py-1 rounded-full text-sm font-medium">
                    Oferta de la semana
                  </span>
                </div>
                
                <h2 className="text-3xl md:text-4xl font-bold text-white mb-3">
                  {promocionPrincipal.titulo}
                </h2>
                <p className="text-xl text-pier-dorado font-semibold mb-1">{promocionPrincipal.subtitulo}</p>
                <p className="text-white/80 mb-6">{promocionPrincipal.descripcion}</p>
                
                <div className="flex flex-wrap items-center gap-3 mb-6">
                  <Link
                    to="/cliente/productos"
                    className="bg-white text-pier-verde-oscuro px-6 py-3 rounded-full font-bold hover:bg-pier-arena hover:scale-105 transition-all shadow-lg"
                  >
                    Ver productos
                  </Link>
                  <div className="flex items-center gap-2 bg-pier-dorado/20 border border-pier-dorado/30 px-4 py-2.5 rounded-full">
                    <Gift size={18} className="text-pier-dorado" />
                    <span className="text-white font-mono font-bold tracking-wide">{promocionPrincipal.codigo}</span>
                  </div>
                </div>
                
                <p className="text-white/60 text-sm flex items-center gap-1">
                  <Calendar size={14} />
                  Válido hasta {promocionPrincipal.validoHasta}
                </p>
              </div>
              
              {/* Imagen derecha */}
              <div className="relative w-full md:w-2/5 h-64 md:h-auto min-h-[280px]">
                <img 
                  src={promocionPrincipal.imagen} 
                  alt="Promoción Tres Leches" 
                  className="w-full h-full object-cover"
                />
                {/* Overlay sutil para integración */}
                <div className="absolute inset-0 bg-gradient-to-r from-pier-verde-oscuro/20 via-transparent to-transparent md:block hidden" />
                <div className="absolute inset-0 bg-gradient-to-t from-pier-verde-oscuro/30 via-transparent to-transparent md:hidden" />
              </div>
            </div>
          </div>
        </div>

        {/* Categorías rápidas */}
        <div 
          data-section="categorias"
          className={`mb-10 transition-all duration-700 ${
            visibleSections.has('categorias') ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'
          }`}
        >
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-gray-800">Explora por categoría</h2>
            <Link to="/cliente/productos" className="text-pier-verde hover:text-pier-verde-oscuro text-sm font-medium flex items-center gap-1">
              Ver todo <ChevronRight size={16} />
            </Link>
          </div>
          
          <div className="grid grid-cols-3 md:grid-cols-6 gap-3">
            {categorias.map((cat, index) => {
              const IconComponent = cat.icono;
              return (
                <Link
                  key={index}
                  to={`/cliente/productos?categoria=${cat.nombre.toLowerCase()}`}
                  className="group bg-white rounded-2xl p-4 text-center shadow-md hover:shadow-xl transition-all hover:-translate-y-1"
                >
                  <div className={`w-14 h-14 mx-auto mb-2 bg-gradient-to-br ${cat.color} rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform`}>
                    <IconComponent size={26} className="text-white" />
                  </div>
                  <p className="font-semibold text-gray-800 text-sm">{cat.nombre}</p>
                  <p className="text-xs text-gray-400">{cat.cantidad} productos</p>
                </Link>
              );
            })}
          </div>
        </div>

        {/* Ofertas Relámpago */}
        {ofertasRelampago.length > 0 && (
          <div 
            data-section="ofertas"
            className={`mb-10 transition-all duration-700 ${
              visibleSections.has('ofertas') ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'
            }`}
          >
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <div className="w-10 h-10 bg-red-500 rounded-xl flex items-center justify-center animate-pulse">
                  <Timer className="text-white" size={20} />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-gray-800">Ofertas Relámpago</h2>
                  <p className="text-xs text-gray-500">Por tiempo limitado</p>
                </div>
              </div>
            </div>
            
            <div className="grid md:grid-cols-2 gap-4">
              {ofertasRelampago.map((oferta) => (
                <div 
                  key={oferta.id}
                  className="bg-white rounded-2xl p-4 shadow-lg flex gap-4 hover:shadow-xl transition-shadow group"
                >
                  <div className="relative w-24 h-24 flex-shrink-0">
                    <img 
                      src={oferta.imagen} 
                      alt={oferta.nombre}
                      className="w-full h-full object-cover rounded-xl"
                    />
                    <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs font-bold px-2 py-1 rounded-full">
                      -{oferta.descuento}%
                    </span>
                  </div>
                  <div className="flex-1">
                    <h3 className="font-bold text-gray-800 group-hover:text-pier-verde transition-colors">
                      {oferta.nombre}
                    </h3>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-xl font-bold text-pier-verde">${oferta.precioOferta}</span>
                      <span className="text-sm text-gray-400 line-through">${oferta.precioOriginal}</span>
                    </div>
                    <div className="flex items-center justify-between mt-3">
                      <span className="text-xs text-red-500 font-medium flex items-center gap-1">
                        <Clock size={12} />
                        Termina en {oferta.tiempoRestante}
                      </span>
                      <button className="bg-pier-verde text-white px-4 py-1.5 rounded-full text-sm font-medium hover:bg-pier-verde-oscuro transition-colors">
                        Agregar
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Productos Destacados */}
        <div 
          data-section="destacados"
          className={`mb-10 transition-all duration-700 ${
            visibleSections.has('destacados') ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'
          }`}
        >
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <TrendingUp className="text-pier-dorado" size={24} />
              <h2 className="text-xl font-bold text-gray-800">Los más vendidos</h2>
            </div>
            <Link to="/cliente/productos" className="text-pier-verde hover:text-pier-verde-oscuro text-sm font-medium flex items-center gap-1">
              Ver más <ChevronRight size={16} />
            </Link>
          </div>
          
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {productosDestacados.map((producto, index) => (
              <Link
                key={producto.id}
                to={`/cliente/productos/${producto.id}`}
                className="group bg-white rounded-2xl overflow-hidden shadow-lg hover:shadow-xl transition-all hover:-translate-y-1"
                style={{ transitionDelay: `${index * 50}ms` }}
              >
                <div className="relative h-40 overflow-hidden">
                  <img 
                    src={producto.imagen} 
                    alt={producto.nombre}
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                  />
                  <span className={`absolute top-3 left-3 ${producto.tagColor} text-white text-xs font-bold px-2 py-1 rounded-full`}>
                    {producto.tag}
                  </span>
                  <button 
                    className="absolute top-3 right-3 w-8 h-8 bg-white/90 backdrop-blur-sm rounded-full flex items-center justify-center text-gray-400 hover:text-red-500 hover:bg-white transition-all opacity-0 group-hover:opacity-100"
                    onClick={(e) => { e.preventDefault(); }}
                  >
                    <Heart size={16} />
                  </button>
                </div>
                <div className="p-4">
                  <h3 className="font-bold text-gray-800 group-hover:text-pier-verde transition-colors">
                    {producto.nombre}
                  </h3>
                  <div className="flex items-center gap-1 mt-1">
                    <Star size={14} className="text-yellow-400 fill-yellow-400" />
                    <span className="text-sm text-gray-600">{producto.rating}</span>
                    <span className="text-xs text-gray-400">({producto.ventas} vendidos)</span>
                  </div>
                  <div className="flex items-center justify-between mt-3">
                    <div className="flex items-center gap-2">
                      <span className="text-lg font-bold text-pier-verde">${producto.precio}</span>
                      {producto.precioOriginal && (
                        <span className="text-sm text-gray-400 line-through">${producto.precioOriginal}</span>
                      )}
                    </div>
                    <button 
                      className="w-8 h-8 bg-pier-verde text-white rounded-full flex items-center justify-center hover:bg-pier-verde-oscuro transition-colors"
                      onClick={(e) => { e.preventDefault(); }}
                    >
                      <Plus size={16} />
                    </button>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>

        {/* Grid: Novedades + Favoritos */}
        <div className="grid lg:grid-cols-3 gap-6 mb-10">
          {/* Productos Nuevos / Temporada */}
          <div 
            data-section="nuevos"
            className={`lg:col-span-2 transition-all duration-700 ${
              visibleSections.has('nuevos') ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-10'
            }`}
          >
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Sparkles className="text-purple-500" size={24} />
                <h2 className="text-xl font-bold text-gray-800">Novedades y Temporada</h2>
              </div>
            </div>
            
            <div className="grid sm:grid-cols-3 gap-4">
              {productosNuevos.map((producto) => (
                <Link
                  key={producto.id}
                  to={`/cliente/productos/${producto.id}`}
                  className="group bg-white rounded-2xl overflow-hidden shadow-lg hover:shadow-xl transition-all"
                >
                  <div className="relative h-32 overflow-hidden">
                    <img 
                      src={producto.imagen} 
                      alt={producto.nombre}
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                    />
                    {producto.esNuevo && (
                      <span className="absolute top-2 left-2 bg-purple-500 text-white text-xs font-bold px-2 py-1 rounded-full">
                        Nuevo
                      </span>
                    )}
                    {producto.esTemporada && (
                      <span className="absolute top-2 left-2 bg-orange-500 text-white text-xs font-bold px-2 py-1 rounded-full">
                        Temporada
                      </span>
                    )}
                  </div>
                  <div className="p-3">
                    <h3 className="font-bold text-gray-800 text-sm group-hover:text-pier-verde transition-colors">
                      {producto.nombre}
                    </h3>
                    <p className="text-xs text-gray-500 mt-0.5">{producto.descripcion}</p>
                    <p className="text-pier-verde font-bold mt-2">${producto.precio}</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>

          {/* Mis Favoritos / Reordenar */}
          <div 
            data-section="favoritos"
            className={`transition-all duration-700 ${
              visibleSections.has('favoritos') ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-10'
            }`}
          >
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Heart className="text-red-500" size={24} />
                <h2 className="text-xl font-bold text-gray-800">Pide de nuevo</h2>
              </div>
              <Link to="/cliente/favoritos" className="text-pier-verde hover:text-pier-verde-oscuro text-sm font-medium">
                Ver todos
              </Link>
            </div>
            
            <div className="bg-white rounded-2xl shadow-lg p-4 space-y-3">
              {misFavoritos.map((producto) => (
                <div 
                  key={producto.id}
                  className="flex items-center gap-3 p-2 rounded-xl hover:bg-gray-50 transition-colors group"
                >
                  <img 
                    src={producto.imagen} 
                    alt={producto.nombre}
                    className="w-16 h-16 object-cover rounded-xl"
                  />
                  <div className="flex-1">
                    <h3 className="font-semibold text-gray-800 group-hover:text-pier-verde transition-colors">
                      {producto.nombre}
                    </h3>
                    <p className="text-xs text-gray-400">{producto.ultimaCompra}</p>
                    <p className="text-pier-verde font-bold text-sm">${producto.precio}</p>
                  </div>
                  <button className="w-10 h-10 bg-pier-verde/10 text-pier-verde rounded-xl flex items-center justify-center hover:bg-pier-verde hover:text-white transition-colors">
                    <Plus size={18} />
                  </button>
                </div>
              ))}
              
              <Link 
                to="/cliente/favoritos"
                className="flex items-center justify-center gap-2 p-3 border-2 border-dashed border-gray-200 rounded-xl text-gray-400 hover:border-pier-verde hover:text-pier-verde transition-colors"
              >
                <Heart size={18} />
                <span className="text-sm font-medium">Ver más favoritos</span>
              </Link>
            </div>
          </div>
        </div>

        {/* Info de la tienda */}
        <div 
          data-section="tienda"
          className={`transition-all duration-700 ${
            visibleSections.has('tienda') ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'
          }`}
        >
          <div className="bg-gradient-to-r from-pier-verde to-pier-verde-oscuro rounded-3xl p-6 md:p-8 text-white">
            <div className="flex flex-col md:flex-row items-center justify-between gap-6">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center">
                  <MapPin size={32} />
                </div>
                <div>
                  <h3 className="text-xl font-bold">Pier Repostería</h3>
                  <p className="text-white/70">Huejutla de Reyes, Hidalgo</p>
                  <p className="text-sm text-white/60 flex items-center gap-1 mt-1">
                    <Clock size={14} />
                    Lun - Sáb: 9:00 AM - 8:00 PM
                  </p>
                </div>
              </div>
              
              <div className="flex gap-3">
                <Link
                  to="/contacto"
                  className="bg-white/20 backdrop-blur-sm px-6 py-3 rounded-full font-semibold hover:bg-white/30 transition-colors"
                >
                  Contactar
                </Link>
                <Link
                  to="/conocenos"
                  className="bg-white text-pier-verde px-6 py-3 rounded-full font-semibold hover:bg-pier-arena transition-colors"
                >
                  Conocer más
                </Link>
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}