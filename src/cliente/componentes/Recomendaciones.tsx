import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Check } from 'lucide-react';

// Sugerencias de acompañantes calculadas por el backend a partir del
// historial real de compras (GET /api/recomendaciones/:productoId).
// El "+ Agregar" usa el flujo real del carrito.

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
const IMG_FALLBACK = 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=400';

interface ProductoRecomendado {
  id: number;
  nombre: string;
  categoria: string;
  precio_chico: string;
  precio_grande: string | null;
  imagen_url: string | null;
  stock_online: number;
  afinidad: number | null;
}

interface PropsDetalle {
  variante: 'detalle';
  productoId: number;
  /** Vista pública (sin sesión): los enlaces van al detalle público y
   *  "+ Agregar" pide iniciar sesión en lugar de tocar el carrito */
  publico?: boolean;
  alRequerirLogin?: () => void;
  onAgregado?: () => void;
}

interface PropsCarrito {
  variante: 'carrito';
  idsCarrito: number[];
  onAgregado?: () => void;
}

type Props = PropsDetalle | PropsCarrito;

const Recomendaciones = (props: Props) => {
  const [sugerencias, setSugerencias] = useState<ProductoRecomendado[]>([]);
  const [agregados, setAgregados] = useState<Set<number>>(new Set());

  const authHeaders = () => ({
    'Authorization': `Bearer ${localStorage.getItem('pierreposteria_token')}`,
    'Content-Type': 'application/json',
  });

  const clave = props.variante === 'detalle' ? `p${props.productoId}` : `c${props.idsCarrito.join('-')}`;

  useEffect(() => {
    let cancelado = false;
    const cargar = async () => {
      try {
        if (props.variante === 'detalle') {
          const res = await fetch(`${API_URL}/api/recomendaciones/${props.productoId}`);
          const data = await res.json();
          if (!cancelado && data.success) setSugerencias((data.recomendaciones as ProductoRecomendado[]).slice(0, 3));
        } else {
          if (props.idsCarrito.length === 0) { setSugerencias([]); return; }
          const respuestas = await Promise.all(props.idsCarrito.map(id =>
            fetch(`${API_URL}/api/recomendaciones/${id}`).then(r => r.json()).catch(() => null)
          ));
          if (cancelado) return;
          const enCarrito = new Set(props.idsCarrito);
          const mejores = new Map<number, ProductoRecomendado>();
          for (const data of respuestas) {
            if (!data?.success) continue;
            for (const reco of data.recomendaciones as ProductoRecomendado[]) {
              if (enCarrito.has(reco.id)) continue;
              const previo = mejores.get(reco.id);
              if (!previo || (reco.afinidad ?? -1) > (previo.afinidad ?? -1)) mejores.set(reco.id, reco);
            }
          }
          const lista = [...mejores.values()].sort((a, b) => (b.afinidad ?? -1) - (a.afinidad ?? -1)).slice(0, 2);
          setSugerencias(lista);
        }
      } catch { /* la sugerencia no debe romper la página */ }
    };
    cargar();
    return () => { cancelado = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clave]);

  if (sugerencias.length === 0) return null;

  const esPublico = props.variante === 'detalle' && props.publico === true;
  const rutaProducto = (id: number) => (esPublico ? `/producto/${id}` : `/cliente/producto/${id}`);

  const agregar = async (productoId: number) => {
    if (esPublico) {
      if (props.variante === 'detalle') props.alRequerirLogin?.();
      return;
    }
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
    } catch { /* silencioso */ }
  };

  const ChipAfinidad = ({ afinidad }: { afinidad: number | null }) => (
    <span className="text-[11px] bg-pier-arena text-pier-dorado-oscuro font-medium px-2.5 py-0.5 rounded-full whitespace-nowrap">
      {afinidad !== null ? `${afinidad}% de afinidad` : 'Popular'}
    </span>
  );

  if (props.variante === 'carrito') {
    return (
      <div className="bg-white rounded-2xl shadow-lg p-6">
        <h3 className="font-bold text-lg text-pier-verde-oscuro mb-4">Antes de pagar… ¿agregas el acompañante?</h3>
        <div className="grid sm:grid-cols-2 gap-4">
          {sugerencias.map(s => (
            <div key={s.id} className="flex items-center gap-3 border border-gray-100 rounded-xl p-3 hover:shadow-md transition-shadow">
              <img src={s.imagen_url || IMG_FALLBACK} alt={s.nombre} className="w-14 h-14 rounded-lg object-cover flex-shrink-0"
                onError={(e) => { (e.target as HTMLImageElement).src = IMG_FALLBACK; }} />
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-sm text-pier-verde-oscuro truncate">{s.nombre}</p>
                <p className="text-pier-verde font-bold text-sm">
                  {s.precio_grande ? 'Desde ' : ''}${parseFloat(s.precio_chico).toLocaleString('es-MX')}
                </p>
                <ChipAfinidad afinidad={s.afinidad} />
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
      <h2 className="text-2xl font-heading font-bold text-pier-verde-oscuro mb-6">Quienes compraron esto también llevaron…</h2>
      <div className="grid sm:grid-cols-3 gap-6">
        {sugerencias.map(s => (
          <div key={s.id} className="group bg-white border border-gray-100 rounded-2xl shadow-lg overflow-hidden hover:shadow-xl hover:-translate-y-1 transition-all">
            <Link to={rutaProducto(s.id)} className="block aspect-video overflow-hidden">
              <img src={s.imagen_url || IMG_FALLBACK} alt={s.nombre} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                onError={(e) => { (e.target as HTMLImageElement).src = IMG_FALLBACK; }} />
            </Link>
            <div className="p-4">
              <h3 className="font-bold text-pier-verde-oscuro truncate">{s.nombre}</h3>
              <div className="flex items-center justify-between gap-2 mt-1">
                <p className="text-pier-verde font-bold">
                  {s.precio_grande ? 'Desde ' : ''}${parseFloat(s.precio_chico).toLocaleString('es-MX')}
                </p>
                <ChipAfinidad afinidad={s.afinidad} />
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

export default Recomendaciones;
