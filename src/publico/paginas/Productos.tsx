import { Search, Filter, ShoppingCart, Heart, Star, ChevronDown, X, SlidersHorizontal } from 'lucide-react';
import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';

import producto1 from '../assets/imgStatic/productos/producto1.jpg';
import producto2 from '../assets/imgStatic/productos/producto2.jpg';
import producto3 from '../assets/imgStatic/productos/producto3.jpg';
import producto4 from '../assets/imgStatic/productos/producto4.jpg';
import producto5 from '../assets/imgStatic/productos/producto5.jpg';

interface Product {
  id: number;
  name: string;
  category: string;
  price: number;
  image: string;
  rating: number;
  description: string;
  popular: boolean;
  sabor: string;
  tamano: string;
  tipo: string;
}

const Productos: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Todos');
  const [favorites, setFavorites] = useState<Set<number>>(new Set());
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  
  // Filtros avanzados
  const [selectedSabor, setSelectedSabor] = useState('Todos');
  const [selectedTamano, setSelectedTamano] = useState('Todos');
  const [selectedTipo, setSelectedTipo] = useState('Todos');
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 1000]);

  const products: Product[] = useMemo(() => [
    {
      id: 1,
      name: 'Pastel de Chocolate Premium',
      category: 'Pasteles',
      price: 450,
      image: producto1,
      rating: 5,
      description: 'Delicioso pastel de chocolate con cobertura de ganache',
      popular: true,
      sabor: 'Chocolate',
      tamano: 'Grande',
      tipo: 'Fondant',
    },
    {
      id: 2,
      name: 'Rosca Cielito Lindo',
      category: 'Roscas',
      price: 320,
      image: producto2,
      rating: 5,
      description: 'Con glorias de Linares, sabor tradicional mexicano',
      popular: true,
      sabor: 'Nuez',
      tamano: 'Grande',
      tipo: 'Tradicional',
    },
    {
      id: 3,
      name: 'Mostachón de Maracuyá',
      category: 'Pays',
      price: 280,
      image: producto3,
      rating: 5,
      description: 'Explosión tropical en cada bocado, dulce y ácido perfecto',
      popular: true,
      sabor: 'Frutas',
      tamano: 'Mediano',
      tipo: 'Tradicional',
    },
    {
      id: 4,
      name: 'Postre Cuchereable Especial',
      category: 'Postres',
      price: 120,
      image: producto4,
      rating: 5,
      description: 'Postre individual perfecto para cualquier ocasión',
      popular: false,
      sabor: 'Vainilla',
      tamano: 'Individual',
      tipo: 'Tres Leches',
    },
    {
      id: 5,
      name: 'Soda Italiana Artesanal',
      category: 'Cafetería',
      price: 65,
      image: producto5,
      rating: 5,
      description: 'Bebida refrescante con ingredientes premium',
      popular: false,
      sabor: 'Frutas',
      tamano: 'Individual',
      tipo: 'Tradicional',
    },
    {
      id: 6,
      name: 'Pastel Tres Leches',
      category: 'Pasteles',
      price: 380,
      image: producto1,
      rating: 5,
      description: 'El clásico pastel tres leches con fresas frescas',
      popular: true,
      sabor: 'Vainilla',
      tamano: 'Grande',
      tipo: 'Tres Leches',
    },
    {
      id: 7,
      name: 'Cupcakes de Vainilla (6 pzas)',
      category: 'Postres',
      price: 180,
      image: producto4,
      rating: 4,
      description: 'Deliciosos cupcakes con betún de vainilla',
      popular: false,
      sabor: 'Vainilla',
      tamano: 'Individual',
      tipo: 'Fondant',
    },
    {
      id: 8,
      name: 'Pastel Personalizado',
      category: 'Pasteles',
      price: 650,
      image: producto2,
      rating: 5,
      description: 'Diseño a tu gusto para ocasiones especiales',
      popular: true,
      sabor: 'Chocolate',
      tamano: 'Familiar',
      tipo: 'Personalizado',
    },
    {
      id: 9,
      name: 'Café Americano',
      category: 'Cafetería',
      price: 45,
      image: producto5,
      rating: 4,
      description: 'Café de grano seleccionado, tostado artesanal',
      popular: false,
      sabor: 'Café',
      tamano: 'Individual',
      tipo: 'Tradicional',
    },
    {
      id: 10,
      name: 'Pay de Nuez',
      category: 'Pays',
      price: 350,
      image: producto3,
      rating: 5,
      description: 'Pay tradicional con nuez de Castilla',
      popular: true,
      sabor: 'Nuez',
      tamano: 'Grande',
      tipo: 'Tradicional',
    },
  ], []);

  // Opciones de filtros
  const categories = useMemo(() => ['Todos', 'Pasteles', 'Roscas', 'Pays', 'Postres', 'Cafetería'], []);
  const sabores = useMemo(() => ['Todos', 'Chocolate', 'Vainilla', 'Frutas', 'Café', 'Nuez'], []);
  const tamanos = useMemo(() => ['Todos', 'Individual', 'Mediano', 'Grande', 'Familiar'], []);
  const tipos = useMemo(() => ['Todos', 'Tres Leches', 'Fondant', 'Tradicional', 'Personalizado'], []);

  // Filtrar productos
  const filteredProducts = useMemo(() => {
    return products.filter(product => {
      const matchesSearch = product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           product.description.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCategory = selectedCategory === 'Todos' || product.category === selectedCategory;
      const matchesSabor = selectedSabor === 'Todos' || product.sabor === selectedSabor;
      const matchesTamano = selectedTamano === 'Todos' || product.tamano === selectedTamano;
      const matchesTipo = selectedTipo === 'Todos' || product.tipo === selectedTipo;
      const matchesPrice = product.price >= priceRange[0] && product.price <= priceRange[1];
      
      return matchesSearch && matchesCategory && matchesSabor && matchesTamano && matchesTipo && matchesPrice;
    });
  }, [products, searchTerm, selectedCategory, selectedSabor, selectedTamano, selectedTipo, priceRange]);

  // Contar filtros activos
  const activeFiltersCount = useMemo(() => {
    let count = 0;
    if (selectedSabor !== 'Todos') count++;
    if (selectedTamano !== 'Todos') count++;
    if (selectedTipo !== 'Todos') count++;
    if (priceRange[0] > 0 || priceRange[1] < 1000) count++;
    return count;
  }, [selectedSabor, selectedTamano, selectedTipo, priceRange]);

  const toggleFavorite = (id: number) => {
    setFavorites(prev => {
      const newFavorites = new Set(prev);
      if (newFavorites.has(id)) {
        newFavorites.delete(id);
      } else {
        newFavorites.add(id);
      }
      return newFavorites;
    });
  };

  const clearAllFilters = () => {
    setSelectedCategory('Todos');
    setSelectedSabor('Todos');
    setSelectedTamano('Todos');
    setSelectedTipo('Todos');
    setPriceRange([0, 1000]);
    setSearchTerm('');
  };

  const formatPrice = (price: number) => {
    return `$${price.toLocaleString('es-MX')}`;
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-pier-arena/30 to-white">
      {/* Hero Section */}
      <section className="relative bg-gradient-to-br from-pier-verde-oscuro via-pier-verde to-pier-verde-oscuro text-white pt-32 pb-12">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-10 left-10 w-64 h-64 bg-white rounded-full blur-3xl"></div>
          <div className="absolute bottom-10 right-10 w-96 h-96 bg-pier-dorado rounded-full blur-3xl"></div>
        </div>
        
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-5xl md:text-6xl font-heading font-bold mb-6">
            Nuestros Productos
          </h1>
          <p className="text-xl md:text-2xl text-pier-arena max-w-3xl mx-auto">
            Descubre nuestra selección artesanal de pasteles, postres y bebidas hechos con amor
          </p>
        </div>
      </section>

      {/* Búsqueda y Filtros */}
      <section className="sticky top-20 z-30 bg-white/95 backdrop-blur-md shadow-lg border-b border-pier-verde/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          {/* Fila 1: Búsqueda y botón de filtros avanzados */}
          <div className="flex flex-col md:flex-row gap-4 items-center justify-between mb-4">
            {/* Barra de búsqueda */}
            <div className="relative flex-1 max-w-xl w-full">
              <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
              <input
                type="text"
                placeholder="Buscar productos..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-12 pr-4 py-3 border-2 border-pier-verde/30 rounded-full focus:outline-none focus:border-pier-verde transition-all"
              />
            </div>

            {/* Botón filtros avanzados */}
            <button
              onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
              className={`flex items-center gap-2 px-5 py-3 rounded-full font-semibold transition-all ${
                showAdvancedFilters || activeFiltersCount > 0
                  ? 'bg-pier-verde text-white shadow-lg'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              <SlidersHorizontal size={18} />
              Filtros Avanzados
              {activeFiltersCount > 0 && (
                <span className="bg-pier-dorado text-white text-xs font-bold px-2 py-0.5 rounded-full">
                  {activeFiltersCount}
                </span>
              )}
              <ChevronDown 
                size={18} 
                className={`transition-transform ${showAdvancedFilters ? 'rotate-180' : ''}`}
              />
            </button>
          </div>

          {/* Fila 2: Filtros de categoría */}
          <div className="flex items-center gap-2 flex-wrap justify-center">
            <Filter className="text-pier-verde" size={20} />
            {categories.map(category => (
              <button
                key={category}
                onClick={() => setSelectedCategory(category)}
                className={`px-5 py-2 rounded-full font-semibold transition-all ${
                  selectedCategory === category
                    ? 'bg-pier-verde text-white shadow-lg scale-105'
                    : 'bg-gray-100 text-gray-600 hover:bg-pier-verde/20'
                }`}
              >
                {category}
              </button>
            ))}
          </div>

          {/* Panel de Filtros Avanzados */}
          <div className={`overflow-hidden transition-all duration-300 ${
            showAdvancedFilters ? 'max-h-[500px] opacity-100 mt-6' : 'max-h-0 opacity-0'
          }`}>
            <div className="bg-pier-arena/30 rounded-2xl p-6 border border-pier-verde/10">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold text-pier-verde-oscuro flex items-center gap-2">
                  <SlidersHorizontal size={18} />
                  Filtros Avanzados
                </h3>
                {activeFiltersCount > 0 && (
                  <button
                    onClick={clearAllFilters}
                    className="text-sm text-pier-verde hover:text-pier-verde-oscuro font-medium flex items-center gap-1"
                  >
                    <X size={16} />
                    Limpiar filtros
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {/* Filtro por Sabor */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    🍫 Sabor
                  </label>
                  <select
                    value={selectedSabor}
                    onChange={(e) => setSelectedSabor(e.target.value)}
                    className="w-full px-4 py-2.5 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-pier-verde transition-all bg-white"
                  >
                    {sabores.map(sabor => (
                      <option key={sabor} value={sabor}>{sabor}</option>
                    ))}
                  </select>
                </div>

                {/* Filtro por Tamaño */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    📏 Tamaño
                  </label>
                  <select
                    value={selectedTamano}
                    onChange={(e) => setSelectedTamano(e.target.value)}
                    className="w-full px-4 py-2.5 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-pier-verde transition-all bg-white"
                  >
                    {tamanos.map(tamano => (
                      <option key={tamano} value={tamano}>{tamano}</option>
                    ))}
                  </select>
                </div>

                {/* Filtro por Tipo */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    🎂 Tipo
                  </label>
                  <select
                    value={selectedTipo}
                    onChange={(e) => setSelectedTipo(e.target.value)}
                    className="w-full px-4 py-2.5 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-pier-verde transition-all bg-white"
                  >
                    {tipos.map(tipo => (
                      <option key={tipo} value={tipo}>{tipo}</option>
                    ))}
                  </select>
                </div>

                {/* Filtro por Precio */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    💰 Rango de Precio
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min="0"
                      max="1000"
                      value={priceRange[0]}
                      onChange={(e) => setPriceRange([Number(e.target.value), priceRange[1]])}
                      className="w-full px-3 py-2.5 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-pier-verde transition-all bg-white text-sm"
                      placeholder="Mín"
                    />
                    <span className="text-gray-400">-</span>
                    <input
                      type="number"
                      min="0"
                      max="1000"
                      value={priceRange[1]}
                      onChange={(e) => setPriceRange([priceRange[0], Number(e.target.value)])}
                      className="w-full px-3 py-2.5 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-pier-verde transition-all bg-white text-sm"
                      placeholder="Máx"
                    />
                  </div>
                </div>
              </div>

              {/* Tags de filtros activos */}
              {activeFiltersCount > 0 && (
                <div className="flex flex-wrap gap-2 mt-4 pt-4 border-t border-gray-200">
                  <span className="text-sm text-gray-500">Filtros activos:</span>
                  {selectedSabor !== 'Todos' && (
                    <span className="inline-flex items-center gap-1 px-3 py-1 bg-pier-verde/10 text-pier-verde text-sm rounded-full">
                      Sabor: {selectedSabor}
                      <button onClick={() => setSelectedSabor('Todos')}>
                        <X size={14} />
                      </button>
                    </span>
                  )}
                  {selectedTamano !== 'Todos' && (
                    <span className="inline-flex items-center gap-1 px-3 py-1 bg-pier-verde/10 text-pier-verde text-sm rounded-full">
                      Tamaño: {selectedTamano}
                      <button onClick={() => setSelectedTamano('Todos')}>
                        <X size={14} />
                      </button>
                    </span>
                  )}
                  {selectedTipo !== 'Todos' && (
                    <span className="inline-flex items-center gap-1 px-3 py-1 bg-pier-verde/10 text-pier-verde text-sm rounded-full">
                      Tipo: {selectedTipo}
                      <button onClick={() => setSelectedTipo('Todos')}>
                        <X size={14} />
                      </button>
                    </span>
                  )}
                  {(priceRange[0] > 0 || priceRange[1] < 1000) && (
                    <span className="inline-flex items-center gap-1 px-3 py-1 bg-pier-verde/10 text-pier-verde text-sm rounded-full">
                      Precio: {formatPrice(priceRange[0])} - {formatPrice(priceRange[1])}
                      <button onClick={() => setPriceRange([0, 1000])}>
                        <X size={14} />
                      </button>
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Grid de Productos */}
      <section className="py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Contador de resultados */}
          <div className="mb-8 text-center">
            <p className="text-gray-600 text-lg">
              Mostrando <span className="font-bold text-pier-verde">{filteredProducts.length}</span> producto{filteredProducts.length !== 1 ? 's' : ''}
            </p>
          </div>

          {filteredProducts.length === 0 ? (
            <div className="text-center py-20">
              <div className="text-6xl mb-4">😢</div>
              <h3 className="text-2xl font-bold text-gray-700 mb-2">No encontramos productos</h3>
              <p className="text-gray-500 mb-6">Intenta con otra búsqueda o ajusta los filtros</p>
              <button
                onClick={clearAllFilters}
                className="px-6 py-3 bg-pier-verde text-white rounded-full font-semibold hover:bg-pier-verde-oscuro transition-colors"
              >
                Limpiar todos los filtros
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {filteredProducts.map((product, index) => (
                <div
                  key={product.id}
                  className="group relative bg-white rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-500 overflow-hidden hover:-translate-y-2"
                  style={{
                    animation: `fadeInUp 0.6s ease-out ${index * 0.1}s both`
                  }}
                >
                  {/* Badge de popular */}
                  {product.popular && (
                    <div className="absolute top-4 left-4 z-10 bg-pier-dorado text-white px-4 py-1 rounded-full text-sm font-bold shadow-lg">
                      ⭐ Popular
                    </div>
                  )}

                  {/* Botón de favorito */}
                  <button
                    onClick={() => toggleFavorite(product.id)}
                    className="absolute top-4 right-4 z-10 w-10 h-10 bg-white/90 rounded-full flex items-center justify-center shadow-lg hover:scale-110 transition-transform"
                  >
                    <Heart
                      size={20}
                      className={`transition-colors ${
                        favorites.has(product.id) ? 'fill-red-500 text-red-500' : 'text-gray-400'
                      }`}
                    />
                  </button>

                  {/* Imagen del producto */}
                  <div className="relative h-64 overflow-hidden">
                    <img
                      src={product.image}
                      alt={product.name}
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
                  </div>

                  {/* Información del producto */}
                  <div className="p-6">
                    {/* Badges de categoría y tipo */}
                    <div className="flex flex-wrap gap-2 mb-3">
                      <span className="inline-block px-3 py-1 bg-pier-verde/10 text-pier-verde text-xs font-semibold rounded-full">
                        {product.category}
                      </span>
                      <span className="inline-block px-3 py-1 bg-pier-dorado/10 text-pier-dorado-oscuro text-xs font-semibold rounded-full">
                        {product.tamano}
                      </span>
                    </div>

                    {/* Nombre */}
                    <h3 className="text-xl font-bold text-pier-verde-oscuro mb-2 group-hover:text-pier-verde transition-colors">
                      {product.name}
                    </h3>

                    {/* Descripción */}
                    <p className="text-gray-600 text-sm mb-4 line-clamp-2">
                      {product.description}
                    </p>

                    {/* Tags de sabor y tipo */}
                    <div className="flex flex-wrap gap-1 mb-4">
                      <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded">
                        🍫 {product.sabor}
                      </span>
                      <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded">
                        🎂 {product.tipo}
                      </span>
                    </div>

                    {/* Rating */}
                    <div className="flex items-center mb-4">
                      {[...Array(product.rating)].map((_, i) => (
                        <Star key={i} className="text-yellow-400 fill-yellow-400" size={16} />
                      ))}
                      <span className="ml-2 text-sm text-gray-500">({product.rating}.0)</span>
                    </div>

                    {/* Precio y botón */}
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-gray-500">Precio desde</p>
                        <p className="text-2xl font-bold text-pier-verde">{formatPrice(product.price)}</p>
                      </div>
                      <button className="bg-gradient-to-r from-pier-verde to-pier-verde-oscuro text-white px-6 py-3 rounded-full font-semibold hover:shadow-lg hover:scale-105 transition-all flex items-center gap-2">
                        <ShoppingCart size={18} />
                        Pedir
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <style>{`
        @keyframes fadeInUp {
          from {
            opacity: 0;
            transform: translateY(30px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
    </div>
  );
};

export default Productos;