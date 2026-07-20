import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Check } from 'lucide-react';
import { reglasPara, type ReglaRecomendacion } from '../datos/recomendacionesMock';

// La "inteligencia" (qué sugerir y con qué confianza) viene del diccionario
// de recomendacionesMock; todo lo demás es real: los productos se resuelven
// contra el catálogo de la BD y "+ Agregar" usa el flujo real del carrito.

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
const IMG_FALLBACK = 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=400';

interface ProductoCatalogo {
  id: number;
  nombre: string;
  categoria: string;
  precio_chico: string;
  precio_grande: string | null;
  imagen_url: string | null;
  stock_online: number;
}

interface Sugerencia {
  id: number;
  nombre: string;
  precio: number;
  tieneGrande: boolean;
  imagen: string;
  pct: number;
}

interface ItemResumenCarrito {
  producto_id: number;
  nombre: string;
  categoria: string;
}

interface PropsDetalle {
  variante: 'detalle';
  nombreProducto: string;
  categoria: string;
  excluirIds: number[];
  onAgregado?: () => void;
}

interface PropsCarrito {
  variante: 'carrito';
  itemsCarrito: ItemResumenCarrito[];
  onAgregado?: () => void;
}

type Props = PropsDetalle | PropsCarrito;

const BadgeApriori = () => (
  <span className="text-[10px] font-bold tracking-wide bg-pier-dorado-claro/60 text-pier-dorado-oscuro px-2.5 py-1 rounded-full whitespace-nowrap">
    REGLAS DE ASOCIACIÓN · APRIORI
  </span>
);

const RecomendacionesApriori = (props: Props) => {
  const [catalogo, setCatalogo] = useState<ProductoCatalogo[]>([]);
  const [agregados, setAgregados] = useState<Set<number>>(new Set());

  const authHeaders = () => ({
    'Authorization': `Bearer ${localStorage.getItem('pierreposteria_token')}`,
    'Content-Type': 'application/json',
  });

  useEffect(() => {
    fetch(`${API_URL}/api/productos`)
      .then(r => r.json())
      .then(d => { if (d.success && Array.isArray(d.productos)) setCatalogo(d.productos); })
      .catch(() => {});
  }, []);

  // Reglas aplicables según el contexto (producto visto o contenido del carrito)
  let reglas: ReglaRecomendacion[];
  if (props.variante === 'detalle') {
    reglas = reglasPara(props.nombreProducto, props.categoria);
  } else {
    const nombresEnCarrito = new Set(props.itemsCarrito.map(i => i.nombre.trim().toLowerCase()));
    const mejores = new Map<string, number>();
    for (const item of props.itemsCarrito) {
      for (const regla of reglasPara(item.nombre, item.categoria)) {
        if (nombresEnCarrito.has(regla.producto.trim().toLowerCase())) continue;
        const previo = mejores.get(regla.producto) ?? 0;
        if (regla.pct > previo) mejores.set(regla.producto, regla.pct);
      }
    }
    reglas = [...mejores.entries()]
      .map(([producto, pct]) => ({ producto, pct }))
      .sort((a, b) => b.pct - a.pct);
  }

  // Resolución contra el catálogo real: sin producto, inactivo o agotado → fuera
  const idsExcluidos = new Set(
    props.variante === 'detalle' ? props.excluirIds : props.itemsCarrito.map(i => i.producto_id)
  );
  const maximo = props.variante === 'detalle' ? 3 : 2;
  const sugerencias: Sugerencia[] = [];
  for (const regla of reglas) {
    if (sugerencias.length >= maximo) break;
    const prod = catalogo.find(p => p.nombre.trim().toLowerCase() === regla.producto.trim().toLowerCase());
    if (!prod || idsExcluidos.has(prod.id) || prod.stock_online === 0) continue;
    sugerencias.push({
      id: prod.id,
      nombre: prod.nombre,
      precio: parseFloat(prod.precio_chico),
      tieneGrande: prod.precio_grande !== null,
      imagen: prod.imagen_url || IMG_FALLBACK,
      pct: regla.pct,
    });
  }

  if (sugerencias.length === 0) return null;

  const agregar = async (productoId: number) => {
    try {
      const res = await fetch(`${API_URL}/api/carrito`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ producto_id: productoId, cantidad: 1, tamano: 'chico' }),
      });
      const data = await res.json();
      if (data.success) {
        setAgregados(prev => new Set([...prev, productoId]));
        props.onAgregado?.();
        setTimeout(() => setAgregados(prev => {
          const nuevo = new Set(prev);
          nuevo.delete(productoId);
          return nuevo;
        }), 2000);
      }
    } catch { /* silencioso: la sugerencia no debe romper la página */ }
  };

  if (props.variante === 'carrito') {
    return (
      <div className="bg-white rounded-2xl shadow-lg p-6">
        <div className="flex items-center gap-2.5 flex-wrap">
          <h3 className="font-bold text-lg text-pier-verde-oscuro">Antes de pagar… ¿agregas el acompañante?</h3>
          <BadgeApriori />
        </div>
        <p className="text-xs text-gray-500 mt-0.5 mb-4">Sugerencias según los tickets de venta · cifras ilustrativas</p>
        <div className="grid sm:grid-cols-2 gap-4">
          {sugerencias.map(s => (
            <div key={s.id} className="flex items-center gap-3 border border-gray-100 rounded-xl p-3 hover:shadow-md transition-shadow">
              <img src={s.imagen} alt={s.nombre} className="w-14 h-14 rounded-lg object-cover flex-shrink-0"
                onError={(e) => { (e.target as HTMLImageElement).src = IMG_FALLBACK; }} />
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-sm text-pier-verde-oscuro truncate">{s.nombre}</p>
                <p className="text-pier-verde font-bold text-sm">{s.tieneGrande ? 'Desde ' : ''}${s.precio.toLocaleString('es-MX')}</p>
                <span className="inline-block text-[10px] bg-pier-arena text-pier-dorado-oscuro font-medium px-2 py-0.5 rounded-full mt-0.5">
                  🧾 {s.pct}% lo acompañan
                </span>
              </div>
              <button onClick={() => agregar(s.id)}
                className={`flex items-center gap-1 rounded-lg px-3 py-2 text-xs font-semibold transition-colors flex-shrink-0 ${
                  agregados.has(s.id)
                    ? 'bg-green-500 text-white'
                    : 'border border-pier-verde/50 text-pier-verde-oscuro hover:bg-pier-verde hover:text-white'
                }`}>
                {agregados.has(s.id) ? <Check size={13} /> : <Plus size={13} />} Agregar
              </button>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="mt-16 bg-white rounded-3xl shadow-xl p-8">
      <div className="flex items-center gap-3 flex-wrap mb-1">
        <h2 className="text-2xl font-heading font-bold text-pier-verde-oscuro">Quienes compraron esto también llevaron…</h2>
        <BadgeApriori />
      </div>
      <p className="text-sm text-gray-500 mb-6">Sugerencias según los tickets de venta · cifras ilustrativas</p>
      <div className="grid sm:grid-cols-3 gap-6">
        {sugerencias.map(s => (
          <div key={s.id} className="group bg-white border border-gray-100 rounded-2xl shadow-lg overflow-hidden hover:shadow-xl hover:-translate-y-1 transition-all">
            <Link to={`/cliente/producto/${s.id}`} className="block aspect-video overflow-hidden">
              <img src={s.imagen} alt={s.nombre} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                onError={(e) => { (e.target as HTMLImageElement).src = IMG_FALLBACK; }} />
            </Link>
            <div className="p-4">
              <h3 className="font-bold text-pier-verde-oscuro truncate">{s.nombre}</h3>
              <div className="flex items-center justify-between gap-2 mt-1">
                <p className="text-pier-verde font-bold">{s.tieneGrande ? 'Desde ' : ''}${s.precio.toLocaleString('es-MX')}</p>
                <span className="text-[11px] bg-pier-arena text-pier-dorado-oscuro font-medium px-2.5 py-0.5 rounded-full whitespace-nowrap">
                  🧾 {s.pct}% lo acompañan
                </span>
              </div>
              <button onClick={() => agregar(s.id)}
                className={`mt-3 w-full flex items-center justify-center gap-1.5 rounded-xl py-2 text-sm font-semibold transition-colors ${
                  agregados.has(s.id)
                    ? 'bg-green-500 text-white'
                    : 'border border-pier-verde/50 text-pier-verde-oscuro hover:bg-pier-verde hover:text-white'
                }`}>
                {agregados.has(s.id) ? <><Check size={15} /> ¡Agregado!</> : <><Plus size={15} /> Agregar</>}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default RecomendacionesApriori;
