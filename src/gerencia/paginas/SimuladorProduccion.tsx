import { useState, useEffect, useCallback } from 'react';
import { ChefHat, RefreshCw, Check, AlertTriangle, X } from 'lucide-react';
import AnalisisVentas from '../componentes/AnalisisVentas';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
const getToken = () => localStorage.getItem('pierreposteria_token');
const authHeaders = () => ({ 'Authorization': `Bearer ${getToken()}`, 'Content-Type': 'application/json' });

interface ProductoRanking {
  id: number;
  nombre: string;
  precio_chico: string;
  precio_grande: string | null;
  imagen_url: string | null;
  categoria_id: number;
  categoria: string;
  total_vendido: number;
  ingresos_totales: string;
}

const SimuladorProduccion = () => {
  const [productos, setProductos] = useState<ProductoRanking[]>([]);
  const [cargando, setCargando] = useState(true);
  const [toast, setToast] = useState<{ msg: string; tipo: 'exito' | 'error' } | null>(null);

  const mostrarToast = useCallback((m: string, t: 'exito' | 'error') => {
    setToast({ msg: m, tipo: t });
    setTimeout(() => setToast(null), 3000);
  }, []);

  useEffect(() => {
    const cargar = async () => {
      try {
        const res = await fetch(`${API_URL}/api/simulador/productos-ranking`, { headers: authHeaders() });
        const data: { success: boolean; productos: ProductoRanking[] } = await res.json();
        if (data.success) setProductos(data.productos);
      } catch { mostrarToast('Error cargando productos', 'error'); }
      finally { setCargando(false); }
    };
    cargar();
  }, [mostrarToast]);

  if (cargando) {
    return (
      <div className="flex items-center justify-center py-20">
        <RefreshCw size={32} className="animate-spin text-purple-500" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
          <ChefHat size={24} className="text-purple-500" />
          Analisis de Ventas y Prediccion
        </h1>
        <p className="text-sm text-gray-500 mt-1">
          Metricas operativas por periodo + modelo predictivo de demanda por producto
        </p>
      </div>

      <AnalisisVentas productos={productos} />

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 animate-fade-in-up">
          <div className={`flex items-center gap-3 px-5 py-3 rounded-xl shadow-lg border ${
            toast.tipo === 'exito' ? 'bg-green-50 border-green-200 text-green-800' : 'bg-red-50 border-red-200 text-red-800'
          }`}>
            {toast.tipo === 'exito' ? <Check size={18} /> : <AlertTriangle size={18} />}
            <p className="text-sm font-medium">{toast.msg}</p>
            <button onClick={() => setToast(null)}><X size={14} /></button>
          </div>
        </div>
      )}
    </div>
  );
};

export default SimuladorProduccion;
