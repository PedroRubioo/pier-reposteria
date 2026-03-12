import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, Star, Heart, ShoppingCart, SlidersHorizontal, X, Grid3X3, LayoutList, LogIn } from 'lucide-react';

interface Producto {
  id: number;
  nombre: string;
  categoria: string;
  descripcion: string;
  precio: number;
  precioGrande?: number;
  imagen: string;
  rating: number;
  reviews: number;
  sabor?: string;
  tamano?: string;
  tipo?: string;
  popular?: boolean;
}

// Rangos de precio predefinidos
const RANGOS_PRECIO = [
  { label: 'Todos', min: 0, max: 999 },
  { label: '$0 - $100', min: 0, max: 100 },
  { label: '$100 - $250', min: 100, max: 250 },
  { label: '$250 - $400', min: 250, max: 400 },
  { label: '$400+', min: 400, max: 999 },
];

const PRECIO_MIN = 0;
const PRECIO_MAX = 500;

const Productos: React.FC = () => {
  const navigate = useNavigate();
  const [busqueda, setBusqueda] = useState('');
  const [categoriaActiva, setCategoriaActiva] = useState('Todos');
  const [mostrarFiltros, setMostrarFiltros] = useState(false);
  const [visibleSections, setVisibleSections] = useState<Set<string>>(new Set());
  const [vistaGrid, setVistaGrid] = useState(true);
  
  // Modal de login requerido
  const [mostrarModalLogin, setMostrarModalLogin] = useState(false);
  const [accionPendiente, setAccionPendiente] = useState('');
  
  // Filtros avanzados
  const [filtroSabor, setFiltroSabor] = useState('Todos');
  const [filtroTamano, setFiltroTamano] = useState('Todos');
  const [filtroTipo, setFiltroTipo] = useState('Todos');
  const [rangoPrecios, setRangoPrecios] = useState<[number, number]>([PRECIO_MIN, PRECIO_MAX]);
  const [ordenarPor, setOrdenarPor] = useState('popular');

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

  const categorias = ['Todos', 'Pasteles', 'Cheesecakes', 'Pays', 'Postres', 'Cafetería'];
  const sabores = ['Todos', 'Chocolate', 'Vainilla', 'Frutas', 'Café', 'Nuez'];
  const tamanos = ['Todos', 'Chico', 'Grande', 'Único'];
  const tipos = ['Todos', 'Tres Leches', 'Tradicional', 'Especial'];

  // Productos basados en el menú real de Pier
  const productos: Producto[] = [
    // Pasteles
    { id: 1, nombre: 'Pastel de Zanahoria', categoria: 'Pasteles', descripcion: 'Delicioso pastel con nueces y cobertura de queso crema', precio: 225, precioGrande: 380, imagen: '/productos/zanahoria.jpg', rating: 5, reviews: 24, sabor: 'Nuez', tamano: 'Chico', tipo: 'Tradicional', popular: true },
    { id: 2, nombre: 'Tres Leches con Durazno y Nuez', categoria: 'Pasteles', descripcion: 'Clásico tres leches bañado en mezcla perfecta de leches', precio: 235, precioGrande: 400, imagen: '/productos/tresleches.jpg', rating: 5, reviews: 42, sabor: 'Frutas', tamano: 'Chico', tipo: 'Tres Leches', popular: true },
    { id: 3, nombre: 'Tres Leches con Fresas', categoria: 'Pasteles', descripcion: 'Tres leches con fresas frescas y cobertura de yogurt', precio: 235, precioGrande: 400, imagen: '/productos/treslechesfresa.jpg', rating: 5, reviews: 38, sabor: 'Frutas', tamano: 'Chico', tipo: 'Tres Leches' },
    { id: 4, nombre: 'Tres Leches Chocolate y Almendras', categoria: 'Pasteles', descripcion: 'Tres leches con chocolate y almendras crujientes', precio: 235, precioGrande: 400, imagen: '/productos/tresleschoco.jpg', rating: 5, reviews: 35, sabor: 'Chocolate', tamano: 'Chico', tipo: 'Tres Leches' },
    { id: 5, nombre: 'Pastel Doble Chocolate', categoria: 'Pasteles', descripcion: 'Para los amantes del chocolate intenso', precio: 245, precioGrande: 420, imagen: '/productos/doblechoco.jpg', rating: 5, reviews: 29, sabor: 'Chocolate', tamano: 'Chico', tipo: 'Tradicional', popular: true },
    { id: 6, nombre: 'Pastel Alemán', categoria: 'Pasteles', descripcion: 'Clásico pastel alemán de chocolate con coco', precio: 255, precioGrande: 430, imagen: '/productos/aleman.jpg', rating: 5, reviews: 31, sabor: 'Chocolate', tamano: 'Chico', tipo: 'Tradicional' },
    { id: 7, nombre: 'Pastel Choco Avellana', categoria: 'Pasteles', descripcion: 'Chocolate con crema de avellana', precio: 280, precioGrande: 460, imagen: '/productos/chocoavellana.jpg', rating: 5, reviews: 27, sabor: 'Chocolate', tamano: 'Chico', tipo: 'Especial' },
    { id: 8, nombre: 'Pastel Fresas con Crema', categoria: 'Pasteles', descripcion: 'Suave bizcocho con fresas naturales', precio: 225, precioGrande: 380, imagen: '/productos/fresascrema.jpg', rating: 5, reviews: 33, sabor: 'Frutas', tamano: 'Chico', tipo: 'Tradicional' },
    { id: 9, nombre: 'Pastel Queso con Zarzamora', categoria: 'Pasteles', descripcion: 'Cremoso pastel de queso con zarzamoras', precio: 225, precioGrande: 380, imagen: '/productos/quesozarza.jpg', rating: 5, reviews: 22, sabor: 'Frutas', tamano: 'Chico', tipo: 'Tradicional' },
    { id: 10, nombre: 'Pastel Cajetoso', categoria: 'Pasteles', descripcion: 'Delicioso pastel bañado en cajeta', precio: 225, precioGrande: 380, imagen: '/productos/cajetoso.jpg', rating: 5, reviews: 26, sabor: 'Café', tamano: 'Chico', tipo: 'Tradicional' },
    
    // Cheesecakes
    { id: 11, nombre: 'Cheesecake Tortuga', categoria: 'Cheesecakes', descripcion: 'Con caramelo, chocolate y nuez', precio: 430, imagen: '/productos/cstortuga.jpg', rating: 5, reviews: 41, sabor: 'Chocolate', tamano: 'Único', tipo: 'Especial', popular: true },
    { id: 12, nombre: 'Cheesecake Oreo', categoria: 'Cheesecakes', descripcion: 'Cremoso con galleta Oreo', precio: 430, imagen: '/productos/csoreo.jpg', rating: 5, reviews: 45, sabor: 'Chocolate', tamano: 'Único', tipo: 'Especial', popular: true },
    { id: 13, nombre: 'Cheesecake Zarzamora', categoria: 'Cheesecakes', descripcion: 'Con salsa de zarzamora natural', precio: 430, imagen: '/productos/cszarza.jpg', rating: 5, reviews: 28, sabor: 'Frutas', tamano: 'Único', tipo: 'Tradicional' },
    { id: 14, nombre: 'Cheesecake Fresa', categoria: 'Cheesecakes', descripcion: 'Con fresas frescas', precio: 430, imagen: '/productos/csfresa.jpg', rating: 5, reviews: 32, sabor: 'Frutas', tamano: 'Único', tipo: 'Tradicional' },
    { id: 15, nombre: 'Cheesecake Ferrero-Nutella', categoria: 'Cheesecakes', descripcion: 'Con Nutella y Ferrero Rocher', precio: 490, imagen: '/productos/csferrero.jpg', rating: 5, reviews: 38, sabor: 'Chocolate', tamano: 'Único', tipo: 'Especial', popular: true },
    { id: 16, nombre: 'Cheesecake Snickers', categoria: 'Cheesecakes', descripcion: 'Con caramelo, cacahuate y chocolate', precio: 490, imagen: '/productos/cssnickers.jpg', rating: 5, reviews: 29, sabor: 'Chocolate', tamano: 'Único', tipo: 'Especial' },
    
    // Pays
    { id: 17, nombre: 'Pay de Queso con Piña y Nuez', categoria: 'Pays', descripcion: 'Cremoso pay con piña caramelizada', precio: 400, imagen: '/productos/paypina.jpg', rating: 5, reviews: 24, sabor: 'Frutas', tamano: 'Único', tipo: 'Tradicional' },
    { id: 18, nombre: 'Pay de Queso con Plátano', categoria: 'Pays', descripcion: 'Con plátano fresco y caramelo', precio: 400, imagen: '/productos/payplatano.jpg', rating: 5, reviews: 21, sabor: 'Frutas', tamano: 'Único', tipo: 'Tradicional' },
    { id: 19, nombre: 'Pay de Queso con Manzana', categoria: 'Pays', descripcion: 'Con manzana caramelizada y canela', precio: 400, imagen: '/productos/paymanzana.jpg', rating: 5, reviews: 26, sabor: 'Frutas', tamano: 'Único', tipo: 'Tradicional' },
    
    // Postres
    { id: 20, nombre: 'Chocoflan', categoria: 'Postres', descripcion: 'Flan y pastel de chocolate en uno', precio: 225, precioGrande: 380, imagen: '/productos/chocoflan.jpg', rating: 5, reviews: 47, sabor: 'Chocolate', tamano: 'Chico', tipo: 'Especial', popular: true },
    { id: 21, nombre: 'Flan Napolitano', categoria: 'Postres', descripcion: 'Tradicional flan cremoso', precio: 225, precioGrande: 380, imagen: '/productos/flan.jpg', rating: 5, reviews: 35, sabor: 'Vainilla', tamano: 'Chico', tipo: 'Tradicional' },
    { id: 22, nombre: 'Mostachón Fresa y Durazno', categoria: 'Postres', descripcion: 'Merengue crujiente con frutas', precio: 430, imagen: '/productos/mostachon.jpg', rating: 5, reviews: 23, sabor: 'Frutas', tamano: 'Único', tipo: 'Especial' },
    { id: 23, nombre: 'Mostachón con Blueberries', categoria: 'Postres', descripcion: 'Merengue con arándanos frescos', precio: 460, imagen: '/productos/mostachonblue.jpg', rating: 5, reviews: 19, sabor: 'Frutas', tamano: 'Único', tipo: 'Especial' },
    
    // Cafetería
    { id: 24, nombre: 'Americano', categoria: 'Cafetería', descripcion: 'Café americano de grano seleccionado', precio: 30, imagen: '/productos/americano.jpg', rating: 5, reviews: 56, sabor: 'Café', tamano: 'Único', tipo: 'Tradicional' },
    { id: 25, nombre: 'Capuccino Tradicional', categoria: 'Cafetería', descripcion: 'Espresso con leche espumada', precio: 50, imagen: '/productos/capuccino.jpg', rating: 5, reviews: 42, sabor: 'Café', tamano: 'Único', tipo: 'Tradicional' },
    { id: 26, nombre: 'Latte Vainilla', categoria: 'Cafetería', descripcion: 'Café latte con esencia de vainilla', precio: 60, imagen: '/productos/lattevainilla.jpg', rating: 5, reviews: 38, sabor: 'Vainilla', tamano: 'Único', tipo: 'Especial' },
    { id: 27, nombre: 'Frappe Moka', categoria: 'Cafetería', descripcion: 'Frappe de moka con espresso', precio: 70, imagen: '/productos/frappemoka.jpg', rating: 5, reviews: 44, sabor: 'Chocolate', tamano: 'Único', tipo: 'Especial', popular: true },
    { id: 28, nombre: 'Frappe Oreo', categoria: 'Cafetería', descripcion: 'Frappe cremoso con galleta Oreo', precio: 70, imagen: '/productos/frappeoreo.jpg', rating: 5, reviews: 39, sabor: 'Chocolate', tamano: 'Único', tipo: 'Especial' },
    { id: 29, nombre: 'Chocolate Oaxaca', categoria: 'Cafetería', descripcion: 'Chocolate caliente tradicional', precio: 60, imagen: '/productos/chocolateoaxaca.jpg', rating: 5, reviews: 31, sabor: 'Chocolate', tamano: 'Único', tipo: 'Tradicional' },
  ];

  // Función para mostrar modal de login
  const mostrarRequiereLogin = useCallback((accion: string) => {
    setAccionPendiente(accion);
    setMostrarModalLogin(true);
  }, []);

  const cerrarModalLogin = useCallback(() => {
    setMostrarModalLogin(false);
    setAccionPendiente('');
  }, []);

  const irALogin = useCallback(() => {
    cerrarModalLogin();
    navigate('/login', { state: { from: '/productos', mensaje: `Inicia sesión para ${accionPendiente}` } });
  }, [navigate, accionPendiente, cerrarModalLogin]);

  const limpiarFiltros = useCallback(() => {
    setFiltroSabor('Todos');
    setFiltroTamano('Todos');
    setFiltroTipo('Todos');
    setRangoPrecios([PRECIO_MIN, PRECIO_MAX]);
    setOrdenarPor('popular');
  }, []);

  const filtrosActivos = useMemo(() => {
    let count = 0;
    if (filtroSabor !== 'Todos') count++;
    if (filtroTamano !== 'Todos') count++;
    if (filtroTipo !== 'Todos') count++;
    if (rangoPrecios[0] !== PRECIO_MIN || rangoPrecios[1] !== PRECIO_MAX) count++;
    return count;
  }, [filtroSabor, filtroTamano, filtroTipo, rangoPrecios]);

  const productosFiltrados = useMemo(() => {
    let filtered = productos.filter(producto => {
      const matchBusqueda = producto.nombre.toLowerCase().includes(busqueda.toLowerCase()) ||
                           producto.descripcion.toLowerCase().includes(busqueda.toLowerCase());
      const matchCategoria = categoriaActiva === 'Todos' || producto.categoria === categoriaActiva;
      const matchSabor = filtroSabor === 'Todos' || producto.sabor === filtroSabor;
      const matchTamano = filtroTamano === 'Todos' || producto.tamano === filtroTamano;
      const matchTipo = filtroTipo === 'Todos' || producto.tipo === filtroTipo;
      const matchPrecio = producto.precio >= rangoPrecios[0] && producto.precio <= rangoPrecios[1];
      
      return matchBusqueda && matchCategoria && matchSabor && matchTamano && matchTipo && matchPrecio;
    });

    // Ordenar
    switch (ordenarPor) {
      case 'precio-asc':
        filtered.sort((a, b) => a.precio - b.precio);
        break;
      case 'precio-desc':
        filtered.sort((a, b) => b.precio - a.precio);
        break;
      case 'nombre':
        filtered.sort((a, b) => a.nombre.localeCompare(b.nombre));
        break;
      case 'rating':
        filtered.sort((a, b) => b.reviews - a.reviews);
        break;
      case 'popular':
      default:
        filtered.sort((a, b) => (b.popular ? 1 : 0) - (a.popular ? 1 : 0));
        break;
    }

    return filtered;
  }, [busqueda, categoriaActiva, filtroSabor, filtroTamano, filtroTipo, rangoPrecios, ordenarPor]);

  // Calcular posición del slider
  const getSliderBackground = () => {
    const minPercent = ((rangoPrecios[0] - PRECIO_MIN) / (PRECIO_MAX - PRECIO_MIN)) * 100;
    const maxPercent = ((rangoPrecios[1] - PRECIO_MIN) / (PRECIO_MAX - PRECIO_MIN)) * 100;
    return `linear-gradient(to right, #e5e7eb ${minPercent}%, #6b7c3e ${minPercent}%, #6b7c3e ${maxPercent}%, #e5e7eb ${maxPercent}%)`;
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-pier-arena/30 to-white pt-24">
      {/* Hero compacto */}
      <section className="bg-gradient-to-br from-pier-verde-oscuro via-pier-verde to-pier-verde-oscuro text-white pt-6 pb-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h1 className="text-3xl md:text-4xl font-heading font-bold mb-2">
            Nuestros Productos
          </h1>
          <p className="text-pier-arena text-base max-w-2xl">
            Explora nuestra selección de pasteles, postres y bebidas artesanales.
          </p>
        </div>
      </section>

      {/* Barra de búsqueda y filtros */}
      <section className="sticky top-20 z-30 bg-white/95 backdrop-blur-md shadow-md py-3 -mt-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Fila principal */}
          <div className="flex flex-col sm:flex-row gap-3">
            {/* Búsqueda */}
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
              <input
                type="text"
                placeholder="Buscar productos..."
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-pier-verde focus:ring-1 focus:ring-pier-verde transition-all"
              />
              {busqueda && (
                <button 
                  onClick={() => setBusqueda('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  <X size={16} />
                </button>
              )}
            </div>

            {/* Ordenar */}
            <select
              value={ordenarPor}
              onChange={(e) => setOrdenarPor(e.target.value)}
              className="px-4 py-2.5 border border-gray-200 rounded-xl text-sm bg-white focus:outline-none focus:border-pier-verde cursor-pointer"
            >
              <option value="popular">Más populares</option>
              <option value="precio-asc">Precio: menor a mayor</option>
              <option value="precio-desc">Precio: mayor a menor</option>
              <option value="nombre">Nombre A-Z</option>
              <option value="rating">Mejor valorados</option>
            </select>

            {/* Botón filtros */}
            <button
              onClick={() => setMostrarFiltros(!mostrarFiltros)}
              className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all ${
                mostrarFiltros || filtrosActivos > 0
                  ? 'bg-pier-verde text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              <SlidersHorizontal size={18} />
              <span className="hidden sm:inline">Filtros</span>
              {filtrosActivos > 0 && (
                <span className="bg-white text-pier-verde text-xs font-bold w-5 h-5 rounded-full flex items-center justify-center">
                  {filtrosActivos}
                </span>
              )}
            </button>

            {/* Toggle vista */}
            <div className="hidden md:flex items-center gap-1 bg-gray-100 rounded-xl p-1">
              <button
                onClick={() => setVistaGrid(true)}
                className={`p-2 rounded-lg transition-colors ${vistaGrid ? 'bg-white shadow-sm text-pier-verde' : 'text-gray-500'}`}
              >
                <Grid3X3 size={18} />
              </button>
              <button
                onClick={() => setVistaGrid(false)}
                className={`p-2 rounded-lg transition-colors ${!vistaGrid ? 'bg-white shadow-sm text-pier-verde' : 'text-gray-500'}`}
              >
                <LayoutList size={18} />
              </button>
            </div>
          </div>

          {/* Categorías */}
          <div className="flex gap-2 mt-3 overflow-x-auto pb-1 scrollbar-hide">
            {categorias.map(categoria => (
              <button
                key={categoria}
                onClick={() => setCategoriaActiva(categoria)}
                className={`px-4 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-all ${
                  categoriaActiva === categoria
                    ? 'bg-pier-dorado text-white shadow-md'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {categoria}
              </button>
            ))}
          </div>

          {/* Panel de filtros avanzados */}
          <div className={`overflow-hidden transition-all duration-300 ${mostrarFiltros ? 'max-h-80 mt-3' : 'max-h-0'}`}>
            <div className="bg-gray-50 rounded-xl p-4">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {/* Sabor */}
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1.5">Sabor</label>
                  <select
                    value={filtroSabor}
                    onChange={(e) => setFiltroSabor(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg bg-white focus:outline-none focus:border-pier-verde"
                  >
                    {sabores.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>

                {/* Tamaño */}
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1.5">Tamaño</label>
                  <select
                    value={filtroTamano}
                    onChange={(e) => setFiltroTamano(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg bg-white focus:outline-none focus:border-pier-verde"
                  >
                    {tamanos.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>

                {/* Tipo */}
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1.5">Tipo</label>
                  <select
                    value={filtroTipo}
                    onChange={(e) => setFiltroTipo(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg bg-white focus:outline-none focus:border-pier-verde"
                  >
                    {tipos.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>

                {/* Rango de precio - Slider */}
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                    Precio: <span className="text-pier-verde">${rangoPrecios[0]} - ${rangoPrecios[1] >= 500 ? '500+' : rangoPrecios[1]}</span>
                  </label>
                  <div className="relative pt-1">
                    <div 
                      className="h-2 rounded-full"
                      style={{ background: getSliderBackground() }}
                    />
                    
                    <input
                      type="range"
                      min={PRECIO_MIN}
                      max={PRECIO_MAX}
                      value={rangoPrecios[0]}
                      onChange={(e) => {
                        const value = Math.min(Number(e.target.value), rangoPrecios[1] - 10);
                        setRangoPrecios([value, rangoPrecios[1]]);
                      }}
                      className="absolute top-1 left-0 w-full h-2 appearance-none bg-transparent pointer-events-none [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:bg-pier-verde [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:cursor-pointer [&::-webkit-slider-thumb]:shadow-md [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-white [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:appearance-none [&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:bg-pier-verde [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:cursor-pointer [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-white"
                    />
                    <input
                      type="range"
                      min={PRECIO_MIN}
                      max={PRECIO_MAX}
                      value={rangoPrecios[1]}
                      onChange={(e) => {
                        const value = Math.max(Number(e.target.value), rangoPrecios[0] + 10);
                        setRangoPrecios([rangoPrecios[0], value]);
                      }}
                      className="absolute top-1 left-0 w-full h-2 appearance-none bg-transparent pointer-events-none [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:bg-pier-verde [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:cursor-pointer [&::-webkit-slider-thumb]:shadow-md [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-white [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:appearance-none [&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:bg-pier-verde [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:cursor-pointer [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-white"
                    />
                  </div>
                  
                  {/* Rangos rápidos */}
                  <div className="flex flex-wrap gap-1 mt-2">
                    {RANGOS_PRECIO.slice(1).map((rango) => (
                      <button
                        key={rango.label}
                        onClick={() => setRangoPrecios([rango.min, Math.min(rango.max, PRECIO_MAX)])}
                        className={`px-2 py-0.5 text-xs rounded-full transition-colors ${
                          rangoPrecios[0] === rango.min && (rangoPrecios[1] === rango.max || rangoPrecios[1] === PRECIO_MAX)
                            ? 'bg-pier-verde text-white'
                            : 'bg-gray-200 text-gray-600 hover:bg-gray-300'
                        }`}
                      >
                        {rango.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              
              {/* Limpiar filtros */}
              {filtrosActivos > 0 && (
                <button
                  onClick={limpiarFiltros}
                  className="mt-3 text-pier-verde hover:text-pier-verde-oscuro text-sm font-medium flex items-center gap-1"
                >
                  <X size={14} />
                  Limpiar filtros ({filtrosActivos})
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Contador y resultados */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
        <div className="flex items-center justify-between">
          <p className="text-sm text-gray-600">
            <span className="font-bold text-pier-verde">{productosFiltrados.length}</span> productos encontrados
          </p>
          
          {/* Tags de filtros activos */}
          {filtrosActivos > 0 && (
            <div className="hidden md:flex items-center gap-2">
              {filtroSabor !== 'Todos' && (
                <span className="inline-flex items-center gap-1 px-2 py-1 bg-pier-verde/10 text-pier-verde text-xs rounded-full">
                  {filtroSabor}
                  <button onClick={() => setFiltroSabor('Todos')}><X size={12} /></button>
                </span>
              )}
              {filtroTamano !== 'Todos' && (
                <span className="inline-flex items-center gap-1 px-2 py-1 bg-pier-verde/10 text-pier-verde text-xs rounded-full">
                  {filtroTamano}
                  <button onClick={() => setFiltroTamano('Todos')}><X size={12} /></button>
                </span>
              )}
              {filtroTipo !== 'Todos' && (
                <span className="inline-flex items-center gap-1 px-2 py-1 bg-pier-verde/10 text-pier-verde text-xs rounded-full">
                  {filtroTipo}
                  <button onClick={() => setFiltroTipo('Todos')}><X size={12} /></button>
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Grid de productos */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        {productosFiltrados.length === 0 ? (
          <div className="text-center py-16">
            <div className="w-20 h-20 mx-auto mb-4 bg-gray-100 rounded-full flex items-center justify-center">
              <Search size={40} className="text-gray-400" />
            </div>
            <h3 className="text-xl font-bold text-gray-700 mb-2">No encontramos productos</h3>
            <p className="text-gray-500 mb-6 text-sm">Intenta con otros filtros o términos de búsqueda</p>
            <button
              onClick={() => {
                setBusqueda('');
                setCategoriaActiva('Todos');
                limpiarFiltros();
              }}
              className="bg-pier-verde text-white px-6 py-2.5 rounded-full text-sm font-bold hover:bg-pier-verde-oscuro transition-colors"
            >
              Ver todos los productos
            </button>
          </div>
        ) : vistaGrid ? (
          // Vista Grid
          <div 
            data-section="productos"
            className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6"
          >
            {productosFiltrados.map((producto, index) => (
              <div
                key={producto.id}
                className={`group bg-white rounded-2xl shadow-md overflow-hidden hover:shadow-xl transition-all duration-300 hover:-translate-y-1 ${
                  visibleSections.has('productos')
                    ? 'opacity-100 translate-y-0'
                    : 'opacity-0 translate-y-10'
                }`}
                style={{ transitionDelay: `${Math.min(index * 30, 300)}ms` }}
              >
                {/* Imagen */}
                <div className="relative aspect-square overflow-hidden">
                  <img
                    src={producto.imagen}
                    alt={producto.nombre}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=400';
                    }}
                  />
                  
                  {/* Badge popular */}
                  {producto.popular && (
                    <div className="absolute top-2 left-2 z-20 bg-pier-dorado text-white text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                      <Star size={10} className="fill-white" /> Popular
                    </div>
                  )}
                  
                  {/* Favorito - requiere login */}
                  <button
                    onClick={(e) => { 
                      e.preventDefault();
                      e.stopPropagation();
                      mostrarRequiereLogin('agregar a favoritos');
                    }}
                    className="absolute top-2 right-2 z-20 w-8 h-8 bg-white/90 hover:bg-white rounded-full flex items-center justify-center shadow hover:scale-110 transition-all cursor-pointer"
                  >
                    <Heart size={16} className="text-gray-400 hover:text-red-400" />
                  </button>

                  {/* Overlay */}
                  <div className="absolute inset-0 z-10 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center pointer-events-none">
                    <Link
                      to={`/producto/${producto.id}`}
                      className="bg-white text-pier-verde-oscuro px-4 py-2 rounded-full text-sm font-bold hover:bg-pier-verde hover:text-white transition-colors pointer-events-auto"
                    >
                      Ver Detalles
                    </Link>
                  </div>
                </div>

                {/* Info */}
                <div className="p-3">
                  <div className="flex items-center gap-1 mb-1">
                    <span className="text-[10px] font-medium text-pier-verde bg-pier-verde/10 px-1.5 py-0.5 rounded">
                      {producto.categoria}
                    </span>
                  </div>

                  <h3 className="font-bold text-gray-800 text-sm leading-tight line-clamp-1 group-hover:text-pier-verde transition-colors">
                    {producto.nombre}
                  </h3>
                  
                  <p className="text-gray-500 text-xs mt-0.5 line-clamp-1">
                    {producto.descripcion}
                  </p>

                  {/* Rating */}
                  <div className="flex items-center gap-0.5 mt-1.5">
                    {[...Array(producto.rating)].map((_, i) => (
                      <Star key={i} size={10} className="fill-yellow-400 text-yellow-400" />
                    ))}
                    <span className="text-[10px] text-gray-400 ml-1">({producto.reviews})</span>
                  </div>

                  {/* Precio y botón */}
                  <div className="flex items-center justify-between mt-2">
                    <div>
                      <p className="text-lg font-bold text-pier-verde">${producto.precio}</p>
                      {producto.precioGrande && (
                        <p className="text-[10px] text-gray-400">Grande: ${producto.precioGrande}</p>
                      )}
                    </div>
                    <button 
                      className="w-8 h-8 bg-pier-verde rounded-full flex items-center justify-center text-white hover:bg-pier-verde-oscuro hover:scale-110 transition-all"
                      onClick={(e) => { 
                        e.preventDefault(); 
                        mostrarRequiereLogin('agregar al carrito');
                      }}
                    >
                      <ShoppingCart size={14} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          // Vista Lista
          <div 
            data-section="productos"
            className="space-y-3"
          >
            {productosFiltrados.map((producto, index) => (
              <div
                key={producto.id}
                className={`group bg-white rounded-xl shadow-md overflow-hidden hover:shadow-lg transition-all duration-300 ${
                  visibleSections.has('productos')
                    ? 'opacity-100 translate-x-0'
                    : 'opacity-0 -translate-x-10'
                }`}
                style={{ transitionDelay: `${Math.min(index * 30, 300)}ms` }}
              >
                <div className="flex">
                  {/* Imagen */}
                  <Link to={`/producto/${producto.id}`} className="relative w-28 h-28 md:w-36 md:h-36 flex-shrink-0">
                    <img
                      src={producto.imagen}
                      alt={producto.nombre}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=400';
                      }}
                    />
                    {producto.popular && (
                      <div className="absolute top-2 left-2 bg-pier-dorado text-white text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                        <Star size={10} className="fill-white" /> Popular
                      </div>
                    )}
                  </Link>

                  {/* Info */}
                  <div className="flex-1 p-3 md:p-4 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs font-medium text-pier-verde bg-pier-verde/10 px-2 py-0.5 rounded">
                          {producto.categoria}
                        </span>
                        <div className="flex items-center gap-0.5">
                          {[...Array(producto.rating)].map((_, i) => (
                            <Star key={i} size={10} className="fill-yellow-400 text-yellow-400" />
                          ))}
                          <span className="text-xs text-gray-400 ml-1">({producto.reviews})</span>
                        </div>
                      </div>
                      <Link to={`/producto/${producto.id}`}>
                        <h3 className="font-bold text-gray-800 group-hover:text-pier-verde transition-colors">
                          {producto.nombre}
                        </h3>
                      </Link>
                      <p className="text-gray-500 text-sm mt-0.5 line-clamp-1">{producto.descripcion}</p>
                    </div>

                    <div className="flex items-center justify-between mt-2">
                      <div className="flex items-center gap-3">
                        <p className="text-xl font-bold text-pier-verde">${producto.precio}</p>
                        {producto.precioGrande && (
                          <p className="text-xs text-gray-400">Grande: ${producto.precioGrande}</p>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => mostrarRequiereLogin('agregar a favoritos')}
                          className="w-9 h-9 border border-gray-200 rounded-full flex items-center justify-center hover:border-red-300 transition-colors"
                        >
                          <Heart size={16} className="text-gray-400" />
                        </button>
                        <button 
                          onClick={() => mostrarRequiereLogin('agregar al carrito')}
                          className="bg-pier-verde text-white px-4 py-2 rounded-full text-sm font-medium hover:bg-pier-verde-oscuro transition-colors flex items-center gap-1"
                        >
                          <ShoppingCart size={14} />
                          <span className="hidden md:inline">Agregar</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Modal de Login Requerido */}
      {mostrarModalLogin && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          onClick={cerrarModalLogin}
        >
          {/* Overlay */}
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm animate-fadeIn" />
          
          {/* Modal */}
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
              {/* Ícono */}
              <div className="w-16 h-16 bg-pier-verde/10 rounded-full flex items-center justify-center mx-auto mb-4">
                <LogIn size={32} className="text-pier-verde" />
              </div>

              {/* Título */}
              <h3 className="text-xl font-bold text-gray-900 mb-2">
                Inicia sesión para continuar
              </h3>

              {/* Descripción */}
              <p className="text-gray-500 mb-6">
                Para <span className="font-semibold text-pier-verde">{accionPendiente}</span> necesitas tener una cuenta. 
                Inicia sesión o regístrate para disfrutar de todas las funciones.
              </p>

              {/* Botones */}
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

export default Productos;