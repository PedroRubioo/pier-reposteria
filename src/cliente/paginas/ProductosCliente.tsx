import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Search, Filter, Star, Heart, ShoppingCart, X, SlidersHorizontal, ChevronDown } from 'lucide-react';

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

const ProductosCliente: React.FC = () => {
  const [busqueda, setBusqueda] = useState('');
  const [categoriaActiva, setCategoriaActiva] = useState('Todos');
  const [mostrarFiltros, setMostrarFiltros] = useState(false);
  const [favoritos, setFavoritos] = useState<number[]>([]);
  const [visibleSections, setVisibleSections] = useState<Set<string>>(new Set());
  
  // Filtros avanzados
  const [filtroSabor, setFiltroSabor] = useState('');
  const [filtroTamano, setFiltroTamano] = useState('');
  const [filtroTipo, setFiltroTipo] = useState('');
  const [precioMin, setPrecioMin] = useState('');
  const [precioMax, setPrecioMax] = useState('');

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

  const toggleFavorito = (id: number) => {
    setFavoritos(prev => 
      prev.includes(id) ? prev.filter(f => f !== id) : [...prev, id]
    );
  };

  const limpiarFiltros = () => {
    setFiltroSabor('');
    setFiltroTamano('');
    setFiltroTipo('');
    setPrecioMin('');
    setPrecioMax('');
  };

  const filtrosActivos = [filtroSabor, filtroTamano, filtroTipo, precioMin, precioMax].filter(f => f && f !== 'Todos').length;

  const productosFiltrados = useMemo(() => {
    return productos.filter(producto => {
      const matchBusqueda = producto.nombre.toLowerCase().includes(busqueda.toLowerCase()) ||
                           producto.descripcion.toLowerCase().includes(busqueda.toLowerCase());
      const matchCategoria = categoriaActiva === 'Todos' || producto.categoria === categoriaActiva;
      const matchSabor = !filtroSabor || filtroSabor === 'Todos' || producto.sabor === filtroSabor;
      const matchTamano = !filtroTamano || filtroTamano === 'Todos' || producto.tamano === filtroTamano;
      const matchTipo = !filtroTipo || filtroTipo === 'Todos' || producto.tipo === filtroTipo;
      const matchPrecioMin = !precioMin || producto.precio >= Number(precioMin);
      const matchPrecioMax = !precioMax || producto.precio <= Number(precioMax);
      
      return matchBusqueda && matchCategoria && matchSabor && matchTamano && matchTipo && matchPrecioMin && matchPrecioMax;
    });
  }, [busqueda, categoriaActiva, filtroSabor, filtroTamano, filtroTipo, precioMin, precioMax]);

  return (
    <div className="min-h-screen bg-gradient-to-b from-pier-arena/30 to-white pt-24">
      {/* Hero */}
      <section className="bg-gradient-to-br from-pier-verde-oscuro via-pier-verde to-pier-verde-oscuro text-white pt-8 pb-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h1 className="text-4xl md:text-5xl font-heading font-bold mb-4">
            Nuestros Productos
          </h1>
          <p className="text-pier-arena text-lg max-w-2xl">
            Explora nuestra selección de pasteles, postres y bebidas artesanales. ¡Agrega tus favoritos al carrito!
          </p>
        </div>
      </section>

      {/* Barra de búsqueda y filtros */}
      <section className="sticky top-20 z-30 bg-white/95 backdrop-blur-md shadow-md py-4 -mt-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row gap-4">
            {/* Búsqueda */}
            <div className="relative flex-1">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
              <input
                type="text"
                placeholder="Buscar productos..."
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                className="w-full pl-12 pr-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-pier-verde transition-all"
              />
            </div>

            {/* Botón filtros avanzados */}
            <button
              onClick={() => setMostrarFiltros(!mostrarFiltros)}
              className={`flex items-center justify-center gap-2 px-6 py-3 rounded-xl font-semibold transition-all ${
                mostrarFiltros || filtrosActivos > 0
                  ? 'bg-pier-verde text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              <SlidersHorizontal size={20} />
              Filtros
              {filtrosActivos > 0 && (
                <span className="bg-white text-pier-verde text-xs font-bold px-2 py-0.5 rounded-full">
                  {filtrosActivos}
                </span>
              )}
            </button>
          </div>

          {/* Categorías */}
          <div className="flex gap-2 mt-4 overflow-x-auto pb-2 scrollbar-hide">
            {categorias.map(categoria => (
              <button
                key={categoria}
                onClick={() => setCategoriaActiva(categoria)}
                className={`px-5 py-2 rounded-full font-semibold whitespace-nowrap transition-all ${
                  categoriaActiva === categoria
                    ? 'bg-pier-dorado text-white shadow-lg'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {categoria}
              </button>
            ))}
          </div>

          {/* Panel de filtros avanzados */}
          <div className={`overflow-hidden transition-all duration-300 ${mostrarFiltros ? 'max-h-96 mt-4' : 'max-h-0'}`}>
            <div className="bg-pier-arena/30 rounded-xl p-6">
              <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Sabor</label>
                  <select
                    value={filtroSabor}
                    onChange={(e) => setFiltroSabor(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:border-pier-verde"
                  >
                    {sabores.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Tamaño</label>
                  <select
                    value={filtroTamano}
                    onChange={(e) => setFiltroTamano(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:border-pier-verde"
                  >
                    {tamanos.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Tipo</label>
                  <select
                    value={filtroTipo}
                    onChange={(e) => setFiltroTipo(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:border-pier-verde"
                  >
                    {tipos.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Precio mín</label>
                  <input
                    type="number"
                    value={precioMin}
                    onChange={(e) => setPrecioMin(e.target.value)}
                    placeholder="$0"
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:border-pier-verde"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Precio máx</label>
                  <input
                    type="number"
                    value={precioMax}
                    onChange={(e) => setPrecioMax(e.target.value)}
                    placeholder="$999"
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:border-pier-verde"
                  />
                </div>
              </div>
              
              {filtrosActivos > 0 && (
                <button
                  onClick={limpiarFiltros}
                  className="mt-4 text-pier-verde hover:text-pier-verde-oscuro font-medium text-sm"
                >
                  Limpiar filtros
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Contador de resultados */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <p className="text-gray-600">
          Mostrando <span className="font-bold text-pier-verde">{productosFiltrados.length}</span> productos
        </p>
      </div>

      {/* Grid de productos */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        {productosFiltrados.length === 0 ? (
          <div className="text-center py-20">
            <div className="text-6xl mb-4">🔍</div>
            <h3 className="text-2xl font-bold text-gray-700 mb-2">No encontramos productos</h3>
            <p className="text-gray-500 mb-6">Intenta con otros filtros o términos de búsqueda</p>
            <button
              onClick={() => {
                setBusqueda('');
                setCategoriaActiva('Todos');
                limpiarFiltros();
              }}
              className="bg-pier-verde text-white px-6 py-3 rounded-full font-bold hover:bg-pier-verde-oscuro transition-colors"
            >
              Ver todos los productos
            </button>
          </div>
        ) : (
          <div 
            data-section="productos"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
          >
            {productosFiltrados.map((producto, index) => (
              <div
                key={producto.id}
                className={`group bg-white rounded-2xl shadow-lg overflow-hidden hover:shadow-xl transition-all duration-500 hover:-translate-y-2 ${
                  visibleSections.has('productos')
                    ? 'opacity-100 translate-y-0'
                    : 'opacity-0 translate-y-10'
                }`}
                style={{ transitionDelay: `${Math.min(index * 50, 500)}ms` }}
              >
                {/* Imagen */}
                <div className="relative aspect-square overflow-hidden">
                  <img
                    src={producto.imagen}
                    alt={producto.nombre}
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=400';
                    }}
                  />
                  
                  {/* Badge popular */}
                  {producto.popular && (
                    <div className="absolute top-3 left-3 bg-pier-dorado text-white text-xs font-bold px-3 py-1 rounded-full">
                      ⭐ Popular
                    </div>
                  )}
                  
                  {/* Favorito */}
                  <button
                    onClick={() => toggleFavorito(producto.id)}
                    className="absolute top-3 right-3 w-10 h-10 bg-white/90 rounded-full flex items-center justify-center shadow-lg hover:scale-110 transition-transform"
                  >
                    <Heart
                      size={20}
                      className={favoritos.includes(producto.id) ? 'fill-red-500 text-red-500' : 'text-gray-400'}
                    />
                  </button>

                  {/* Overlay con botón */}
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <Link
                      to={`/cliente/producto/${producto.id}`}
                      className="bg-white text-pier-verde-oscuro px-6 py-3 rounded-full font-bold hover:bg-pier-verde hover:text-white transition-colors transform scale-90 group-hover:scale-100"
                    >
                      Ver Detalles
                    </Link>
                  </div>
                </div>

                {/* Info */}
                <div className="p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-xs font-semibold text-pier-verde bg-pier-verde/10 px-2 py-1 rounded-full">
                      {producto.categoria}
                    </span>
                    {producto.tamano && producto.tamano !== 'Único' && (
                      <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded-full">
                        {producto.tamano}
                      </span>
                    )}
                  </div>

                  <h3 className="font-bold text-pier-verde-oscuro mb-1 line-clamp-1 group-hover:text-pier-verde transition-colors">
                    {producto.nombre}
                  </h3>
                  
                  <p className="text-gray-500 text-sm mb-3 line-clamp-2">
                    {producto.descripcion}
                  </p>

                  {/* Rating */}
                  <div className="flex items-center gap-1 mb-3">
                    {[...Array(producto.rating)].map((_, i) => (
                      <Star key={i} size={14} className="fill-yellow-400 text-yellow-400" />
                    ))}
                    <span className="text-xs text-gray-400 ml-1">({producto.reviews})</span>
                  </div>

                  {/* Precio y botón */}
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xl font-bold text-pier-verde">
                        ${producto.precio}
                      </p>
                      {producto.precioGrande && (
                        <p className="text-xs text-gray-400">
                          Grande: ${producto.precioGrande}
                        </p>
                      )}
                    </div>
                    <button className="w-10 h-10 bg-pier-verde rounded-full flex items-center justify-center text-white hover:bg-pier-verde-oscuro hover:scale-110 transition-all">
                      <ShoppingCart size={18} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

export default ProductosCliente;