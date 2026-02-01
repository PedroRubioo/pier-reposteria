import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Heart, ShoppingCart, Trash2, ShoppingBag, Star } from 'lucide-react';

interface ProductoFavorito {
  id: number;
  nombre: string;
  categoria: string;
  imagen: string;
  precio: number;
  rating: number;
}

const Favoritos: React.FC = () => {
  const [visibleSections, setVisibleSections] = useState<Set<string>>(new Set());
  
  const [favoritos, setFavoritos] = useState<ProductoFavorito[]>([
    {
      id: 1,
      nombre: 'Pastel Tres Leches con Durazno',
      categoria: 'Pasteles',
      imagen: '/assets/imgStatic/productos/producto1.jpg',
      precio: 235,
      rating: 5
    },
    {
      id: 2,
      nombre: 'Cheesecake de Oreo',
      categoria: 'Cheesecakes',
      imagen: '/assets/imgStatic/productos/producto2.jpg',
      precio: 430,
      rating: 5
    },
    {
      id: 3,
      nombre: 'Chocoflan',
      categoria: 'Postres',
      imagen: '/assets/imgStatic/productos/producto3.jpg',
      precio: 225,
      rating: 5
    },
    {
      id: 4,
      nombre: 'Frappe Moka',
      categoria: 'Cafetería',
      imagen: '/assets/imgStatic/productos/producto5.jpg',
      precio: 70,
      rating: 5
    },
  ]);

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

  const eliminarFavorito = (id: number) => {
    setFavoritos(favoritos.filter(f => f.id !== id));
  };

  if (favoritos.length === 0) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-pier-arena/30 to-white pt-32">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <div className="bg-white rounded-3xl shadow-xl p-12">
            <div className="w-24 h-24 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-6">
              <Heart size={48} className="text-red-400" />
            </div>
            <h1 className="text-3xl font-heading font-bold text-pier-verde-oscuro mb-4">
              No tienes favoritos aún
            </h1>
            <p className="text-gray-600 mb-8">
              Explora nuestros productos y guarda tus favoritos para encontrarlos fácilmente.
            </p>
            <Link
              to="/productos"
              className="inline-flex items-center gap-2 bg-gradient-to-r from-pier-verde to-pier-verde-oscuro text-white px-8 py-4 rounded-full font-bold hover:shadow-xl hover:scale-105 transition-all"
            >
              <ShoppingBag size={20} />
              Ver Productos
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-pier-arena/30 to-white pt-24">
      {/* Hero */}
      <section className="bg-gradient-to-br from-pier-verde-oscuro via-pier-verde to-pier-verde-oscuro text-white pt-12 pb-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-sm">
              <Heart size={32} className="text-white" />
            </div>
            <div>
              <h1 className="text-4xl font-heading font-bold">Mis Favoritos</h1>
              <p className="text-pier-arena">{favoritos.length} productos guardados</p>
            </div>
          </div>
        </div>
      </section>

      {/* Lista de favoritos */}
      <section className="py-12 -mt-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div 
            data-section="favoritos"
            className="grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
          >
            {favoritos.map((producto, index) => (
              <div
                key={producto.id}
                className={`group bg-white rounded-2xl shadow-lg overflow-hidden hover:shadow-xl transition-all duration-500 hover:-translate-y-2 ${
                  visibleSections.has('favoritos')
                    ? 'opacity-100 translate-y-0'
                    : 'opacity-0 translate-y-10'
                }`}
                style={{ transitionDelay: `${index * 100}ms` }}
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
                  
                  {/* Botón eliminar */}
                  <button
                    onClick={() => eliminarFavorito(producto.id)}
                    className="absolute top-3 right-3 w-10 h-10 bg-white/90 rounded-full flex items-center justify-center shadow-lg hover:bg-red-50 hover:scale-110 transition-all"
                  >
                    <Heart size={20} className="fill-red-500 text-red-500" />
                  </button>

                  {/* Overlay con botón */}
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <Link
                      to={`/producto/${producto.id}`}
                      className="bg-white text-pier-verde-oscuro px-6 py-3 rounded-full font-bold hover:bg-pier-verde hover:text-white transition-colors transform scale-90 group-hover:scale-100"
                    >
                      Ver Producto
                    </Link>
                  </div>
                </div>

                {/* Info */}
                <div className="p-4">
                  <span className="inline-block px-3 py-1 bg-pier-verde/10 text-pier-verde text-xs font-semibold rounded-full mb-2">
                    {producto.categoria}
                  </span>
                  
                  <h3 className="font-bold text-pier-verde-oscuro mb-2 line-clamp-2 group-hover:text-pier-verde transition-colors">
                    {producto.nombre}
                  </h3>

                  {/* Rating */}
                  <div className="flex items-center gap-1 mb-3">
                    {[...Array(producto.rating)].map((_, i) => (
                      <Star key={i} size={14} className="fill-yellow-400 text-yellow-400" />
                    ))}
                  </div>

                  <div className="flex items-center justify-between">
                    <p className="text-xl font-bold text-pier-verde">
                      Desde ${producto.precio}
                    </p>
                    <button className="w-10 h-10 bg-pier-verde/10 rounded-full flex items-center justify-center text-pier-verde hover:bg-pier-verde hover:text-white transition-colors">
                      <ShoppingCart size={18} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};

export default Favoritos;