import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShoppingCart, Trash2, Plus, Minus, ArrowRight, ShoppingBag, ChevronLeft } from 'lucide-react';

interface ItemCarrito {
  id: number;
  nombre: string;
  imagen: string;
  precio: number;
  tamano: string;
  cantidad: number;
}

const Carrito: React.FC = () => {
  const navigate = useNavigate();
  const [visibleSections, setVisibleSections] = useState<Set<string>>(new Set());
  
  // Datos mock del carrito
  const [items, setItems] = useState<ItemCarrito[]>([
    {
      id: 1,
      nombre: 'Pastel Tres Leches con Durazno',
      imagen: '/assets/imgStatic/productos/producto1.jpg',
      precio: 400,
      tamano: 'Grande',
      cantidad: 1
    },
    {
      id: 2,
      nombre: 'Cheesecake de Oreo',
      imagen: '/assets/imgStatic/productos/producto2.jpg',
      precio: 430,
      tamano: 'Único',
      cantidad: 2
    },
    {
      id: 3,
      nombre: 'Americano',
      imagen: '/assets/imgStatic/productos/producto5.jpg',
      precio: 30,
      tamano: 'Único',
      cantidad: 3
    }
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

  const actualizarCantidad = (id: number, nuevaCantidad: number) => {
    if (nuevaCantidad < 1) return;
    setItems(items.map(item => 
      item.id === id ? { ...item, cantidad: nuevaCantidad } : item
    ));
  };

  const eliminarItem = (id: number) => {
    setItems(items.filter(item => item.id !== id));
  };

  const subtotal = items.reduce((acc, item) => acc + (item.precio * item.cantidad), 0);
  const totalItems = items.reduce((acc, item) => acc + item.cantidad, 0);

  if (items.length === 0) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-pier-arena/30 to-white pt-32">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <div className="bg-white rounded-3xl shadow-xl p-12">
            <div className="w-24 h-24 bg-pier-verde/10 rounded-full flex items-center justify-center mx-auto mb-6">
              <ShoppingCart size={48} className="text-pier-verde" />
            </div>
            <h1 className="text-3xl font-heading font-bold text-pier-verde-oscuro mb-4">
              Tu carrito está vacío
            </h1>
            <p className="text-gray-600 mb-8">
              Parece que aún no has agregado productos a tu carrito. ¡Explora nuestro catálogo!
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
      {/* Header */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-pier-verde hover:text-pier-verde-oscuro transition-colors font-medium"
        >
          <ChevronLeft size={20} />
          Seguir comprando
        </button>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        <h1 className="text-4xl font-heading font-bold text-pier-verde-oscuro mb-8">
          Mi Carrito
          <span className="text-lg font-normal text-gray-500 ml-3">({totalItems} productos)</span>
        </h1>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Lista de productos */}
          <div 
            data-section="items"
            className={`lg:col-span-2 space-y-4 transition-all duration-700 ${
              visibleSections.has('items') ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-10'
            }`}
          >
            {items.map((item, index) => (
              <div
                key={item.id}
                className="bg-white rounded-2xl shadow-lg p-6 flex gap-6 hover:shadow-xl transition-all"
                style={{ transitionDelay: `${index * 100}ms` }}
              >
                {/* Imagen */}
                <div className="w-32 h-32 rounded-xl overflow-hidden flex-shrink-0">
                  <img
                    src={item.imagen}
                    alt={item.nombre}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=200';
                    }}
                  />
                </div>

                {/* Info */}
                <div className="flex-1 flex flex-col">
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="font-bold text-lg text-pier-verde-oscuro">{item.nombre}</h3>
                      <span className="inline-block px-3 py-1 bg-pier-verde/10 text-pier-verde text-sm rounded-full mt-2">
                        {item.tamano}
                      </span>
                    </div>
                    <button
                      onClick={() => eliminarItem(item.id)}
                      className="text-gray-400 hover:text-red-500 transition-colors p-2"
                    >
                      <Trash2 size={20} />
                    </button>
                  </div>

                  <div className="mt-auto flex items-center justify-between">
                    {/* Cantidad */}
                    <div className="flex items-center gap-3 bg-gray-100 rounded-full p-1">
                      <button
                        onClick={() => actualizarCantidad(item.id, item.cantidad - 1)}
                        className="w-8 h-8 rounded-full bg-white shadow flex items-center justify-center hover:bg-gray-50 transition-colors"
                      >
                        <Minus size={16} />
                      </button>
                      <span className="font-bold w-8 text-center">{item.cantidad}</span>
                      <button
                        onClick={() => actualizarCantidad(item.id, item.cantidad + 1)}
                        className="w-8 h-8 rounded-full bg-white shadow flex items-center justify-center hover:bg-gray-50 transition-colors"
                      >
                        <Plus size={16} />
                      </button>
                    </div>

                    {/* Precio */}
                    <p className="text-xl font-bold text-pier-verde">
                      ${(item.precio * item.cantidad).toLocaleString('es-MX')}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Resumen */}
          <div 
            data-section="resumen"
            className={`lg:col-span-1 transition-all duration-700 ${
              visibleSections.has('resumen') ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-10'
            }`}
          >
            <div className="bg-white rounded-2xl shadow-xl p-6 sticky top-28">
              <h2 className="text-xl font-bold text-pier-verde-oscuro mb-6">
                Resumen del Pedido
              </h2>

              <div className="space-y-4 mb-6">
                {items.map(item => (
                  <div key={item.id} className="flex justify-between text-sm">
                    <span className="text-gray-600">
                      {item.nombre} × {item.cantidad}
                    </span>
                    <span className="font-semibold">
                      ${(item.precio * item.cantidad).toLocaleString('es-MX')}
                    </span>
                  </div>
                ))}
              </div>

              <div className="border-t border-gray-200 pt-4 mb-6">
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Subtotal</span>
                  <span className="font-bold text-xl">${subtotal.toLocaleString('es-MX')}</span>
                </div>
                <p className="text-sm text-gray-500 mt-2">
                  * Recoger en sucursal (sin costo de envío)
                </p>
              </div>

              <div className="bg-pier-arena/50 rounded-xl p-4 mb-6">
                <div className="flex justify-between items-center">
                  <span className="text-lg font-bold text-pier-verde-oscuro">Total</span>
                  <span className="text-2xl font-bold text-pier-verde">
                    ${subtotal.toLocaleString('es-MX')}
                  </span>
                </div>
              </div>

              <button
                onClick={() => navigate('/cliente/checkout')}
                className="w-full bg-gradient-to-r from-pier-verde to-pier-verde-oscuro text-white py-4 rounded-full font-bold text-lg flex items-center justify-center gap-2 hover:shadow-xl hover:scale-[1.02] transition-all"
              >
                Proceder al Pago
                <ArrowRight size={20} />
              </button>

              <Link
                to="/productos"
                className="block text-center text-pier-verde hover:text-pier-verde-oscuro font-medium mt-4 transition-colors"
              >
                Seguir comprando
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Carrito;