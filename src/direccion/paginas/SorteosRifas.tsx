import { AlertTriangle, Calendar, Check, Gift, Info, Loader2, Play, Sparkles, Trophy } from 'lucide-react';
import React, { useCallback, useEffect, useRef, useState } from 'react';

const API_URL = import.meta.env.VITE_API_URL ||
  (window.location.hostname === 'localhost'
    ? 'http://localhost:5000/api'
    : 'https://pier-reposteria-backend.onrender.com/api');

const getHeaders = () => ({
  'Authorization': `Bearer ${localStorage.getItem('pierreposteria_token')}`,
  'Content-Type': 'application/json',
});

interface Sorteo {
  id: number;
  nombre: string;
  premio: string;
  min_pedidos: number | null;
  ganador_id: number | null;
  ganador_nombre: string | null;
  ganador_apellido: string | null;
  total_participantes: number | null;
  created_at: string;
}

interface GanadorResult {
  nombre: string;
  apellido: string;
  email: string;
  totalParticipantes: number;
}

const NOMBRES_ANIMACION = [
  'Seleccionando...', 'Buscando ganador...', 'Calculando...', 'Revisando pedidos...',
  'Eligiendo al azar...', 'Un momento...', 'Casi listo...', 'Preparando resultado...',
];

const SorteosRifas: React.FC = () => {
  const [minPedidos, setMinPedidos] = useState(1);
  const [nombre, setNombre] = useState('');
  const [premio, setPremio] = useState('');
  const [girando, setGirando] = useState(false);
  const [textoAnimacion, setTextoAnimacion] = useState('');
  const [ganador, setGanador] = useState<GanadorResult | null>(null);
  const [historial, setHistorial] = useState<Sorteo[]>([]);
  const [cargandoHistorial, setCargandoHistorial] = useState(true);
  const [toast, setToast] = useState<{ msg: string; tipo: 'exito' | 'error' } | null>(null);
  const intervalo = useRef<ReturnType<typeof setInterval> | null>(null);

  const mostrarToast = useCallback((m: string, t: 'exito' | 'error') => {
    setToast({ msg: m, tipo: t });
    setTimeout(() => setToast(null), 4000);
  }, []);

  const cargarHistorial = useCallback(async () => {
    setCargandoHistorial(true);
    try {
      const res = await fetch(`${API_URL}/sorteos`, { headers: getHeaders() });
      const data: { success: boolean; sorteos: Sorteo[] } = await res.json();
      if (data.success) {
        setHistorial(data.sorteos);
      } else {
        mostrarToast('Error al cargar historial de sorteos', 'error');
      }
    } catch {
      mostrarToast('Error de conexión al cargar sorteos', 'error');
    } finally {
      setCargandoHistorial(false);
    }
  }, [mostrarToast]);

  useEffect(() => {
    cargarHistorial();
    return () => {
      if (intervalo.current) clearInterval(intervalo.current);
    };
  }, [cargarHistorial]);

  const iniciar = async () => {
    if (!nombre.trim()) { mostrarToast('Escribe un nombre para el sorteo', 'error'); return; }
    if (!premio.trim()) { mostrarToast('Escribe el premio', 'error'); return; }

    setGanador(null);
    setGirando(true);

    // Step 1: Create the sorteo record
    let sorteoId: number;
    try {
      const res = await fetch(`${API_URL}/sorteos`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ nombre: nombre.trim(), premio: premio.trim(), min_pedidos: minPedidos }),
      });
      const data: { success: boolean; sorteo: Sorteo; message?: string } = await res.json();
      if (!data.success) {
        mostrarToast(data.message || 'Error al crear el sorteo', 'error');
        setGirando(false);
        return;
      }
      sorteoId = data.sorteo.id;
    } catch {
      mostrarToast('Error de conexión al crear el sorteo', 'error');
      setGirando(false);
      return;
    }

    // Step 2: Start spinning animation
    let ciclo = 0;
    intervalo.current = setInterval(() => {
      setTextoAnimacion(NOMBRES_ANIMACION[ciclo % NOMBRES_ANIMACION.length]);
      ciclo++;
    }, 120);

    // Step 3: Execute the sorteo on the backend
    try {
      const res = await fetch(`${API_URL}/sorteos/${sorteoId}/ejecutar`, {
        method: 'POST',
        headers: getHeaders(),
      });
      const data: { success: boolean; ganador: { id: number; nombre: string; apellido: string; email: string }; total_participantes: number; message?: string } = await res.json();

      // Let the animation run a bit more for dramatic effect
      await new Promise<void>(resolve => setTimeout(resolve, 1500));

      if (intervalo.current) clearInterval(intervalo.current);

      if (!data.success) {
        setGirando(false);
        setTextoAnimacion('');
        mostrarToast(data.message || 'No hay participantes elegibles', 'error');
        await cargarHistorial();
        return;
      }

      // Step 4: Show the winner
      setGanador({
        nombre: data.ganador.nombre,
        apellido: data.ganador.apellido,
        email: data.ganador.email,
        totalParticipantes: data.total_participantes,
      });
      setGirando(false);
      setTextoAnimacion('');
      mostrarToast(`${data.ganador.nombre} ganó el sorteo`, 'exito');
      await cargarHistorial();
    } catch {
      if (intervalo.current) clearInterval(intervalo.current);
      setGirando(false);
      setTextoAnimacion('');
      mostrarToast('Error de conexión al ejecutar el sorteo', 'error');
    }
  };

  const reiniciar = () => {
    setGanador(null);
    setTextoAnimacion('');
    setNombre('');
    setPremio('');
  };

  const formatearFecha = (fecha: string) => {
    try {
      return new Date(fecha).toLocaleDateString('es-MX', { year: 'numeric', month: 'short', day: 'numeric' });
    } catch {
      return fecha;
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-800">Sorteos y Rifas</h2>
        <p className="text-sm text-gray-500 mt-1">Selecciona aleatoriamente un cliente como ganador</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Panel principal */}
        <div className="lg:col-span-2 space-y-6">
          {/* Configuración */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
            <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
              <Gift size={18} className="text-purple-600" /> Nuevo sorteo
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Nombre del sorteo</label>
                <input
                  type="text"
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  placeholder="Ej: Sorteo Día de las Madres"
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500"
                  disabled={girando}
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Premio</label>
                <input
                  type="text"
                  value={premio}
                  onChange={(e) => setPremio(e.target.value)}
                  placeholder="Ej: Cheesecake gratis"
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500"
                  disabled={girando}
                />
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Pedidos mínimos para participar</label>
                <input
                  type="number"
                  value={minPedidos}
                  onChange={(e) => setMinPedidos(Number(e.target.value))}
                  min={1}
                  className="w-24 px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-purple-500"
                  disabled={girando}
                />
              </div>
            </div>
            <div className="mt-3 flex items-start gap-2 text-xs text-gray-400">
              <Info size={14} className="mt-0.5 shrink-0" />
              <span>Los participantes se calculan automáticamente del sistema (clientes activos con {minPedidos}+ pedidos completados)</span>
            </div>
          </div>

          {/* Área de sorteo */}
          <div className={`bg-white rounded-2xl border-2 shadow-sm p-8 text-center transition-all ${girando ? 'border-purple-400 bg-purple-50/30' : ganador ? 'border-green-400 bg-green-50/30' : 'border-gray-100'}`}>
            {!textoAnimacion && !ganador && (
              <div className="py-8">
                <Gift size={64} className="mx-auto text-gray-300 mb-4" />
                <p className="text-gray-500 text-lg">Configura el sorteo y presiona el botón</p>
              </div>
            )}

            {girando && textoAnimacion && (
              <div className="py-4 space-y-4">
                <div className="w-20 h-20 mx-auto bg-gradient-to-br from-purple-500 to-purple-700 rounded-2xl flex items-center justify-center shadow-lg animate-pulse">
                  <Gift size={40} className="text-white" />
                </div>
                <div>
                  <p className="text-xs text-purple-600 font-semibold uppercase tracking-wider mb-1">Sorteando...</p>
                  <h3 className="text-2xl font-bold text-gray-800 transition-all">{textoAnimacion}</h3>
                </div>
              </div>
            )}

            {ganador && (
              <div className="py-4 space-y-4">
                <div className="w-20 h-20 mx-auto bg-gradient-to-br from-yellow-400 to-yellow-600 rounded-2xl flex items-center justify-center shadow-lg">
                  <Trophy size={40} className="text-white" />
                </div>
                <div>
                  <p className="text-xs text-green-600 font-semibold uppercase tracking-wider mb-1">Ganador</p>
                  <h3 className="text-3xl font-bold text-gray-800">{ganador.nombre} {ganador.apellido}</h3>
                  <p className="text-sm text-gray-500 mt-1">{ganador.email}</p>
                  <p className="text-xs text-gray-400 mt-1">De {ganador.totalParticipantes} participantes elegibles</p>
                </div>
                <div className="inline-flex items-center gap-2 px-4 py-2 bg-green-100 rounded-xl">
                  <Sparkles size={16} className="text-green-600" />
                  <span className="text-sm font-semibold text-green-700">Premio: {premio}</span>
                </div>
              </div>
            )}

            <div className="mt-6 flex items-center justify-center gap-3">
              {!ganador ? (
                <button
                  onClick={iniciar}
                  disabled={girando}
                  className={`flex items-center gap-2 px-8 py-3 rounded-xl text-sm font-bold text-white transition-all ${girando ? 'bg-purple-400 cursor-not-allowed' : 'bg-gradient-to-r from-[#2d1b4e] to-[#5a3d7a] hover:shadow-lg hover:scale-105'}`}
                >
                  {girando ? <Loader2 size={18} className="animate-spin" /> : <Play size={18} />}
                  {girando ? 'Sorteando...' : 'Iniciar sorteo'}
                </button>
              ) : (
                <button
                  onClick={reiniciar}
                  className="flex items-center gap-2 px-6 py-3 bg-white border border-gray-200 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  <Gift size={16} /> Nuevo sorteo
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Panel derecho - Historial */}
        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm">
            <div className="px-5 py-4 border-b border-gray-100">
              <h3 className="font-bold text-gray-800 flex items-center gap-2">
                <Calendar size={16} className="text-purple-600" /> Historial
              </h3>
            </div>
            {cargandoHistorial ? (
              <div className="flex items-center justify-center py-10">
                <Loader2 size={24} className="animate-spin text-purple-500" />
              </div>
            ) : historial.length === 0 ? (
              <div className="px-5 py-8 text-center">
                <Trophy size={32} className="mx-auto text-gray-300 mb-2" />
                <p className="text-sm text-gray-400">No hay sorteos registrados</p>
              </div>
            ) : (
              <div className="max-h-[500px] overflow-y-auto divide-y divide-gray-50">
                {historial.map(s => (
                  <div key={s.id} className="px-5 py-3">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-semibold text-gray-800">{s.nombre}</p>
                      <span className="text-[10px] text-gray-400">{formatearFecha(s.created_at)}</span>
                    </div>
                    <p className="text-xs text-gray-500 mt-0.5">Premio: {s.premio}</p>
                    {s.min_pedidos != null && (
                      <p className="text-[10px] text-gray-400 mt-0.5">Min. pedidos: {s.min_pedidos}</p>
                    )}
                    {s.ganador_nombre ? (
                      <div className="flex items-center gap-2 mt-1">
                        <Trophy size={12} className="text-yellow-500" />
                        <span className="text-xs font-medium text-green-700">
                          {s.ganador_nombre} {s.ganador_apellido}
                        </span>
                        {s.total_participantes != null && (
                          <span className="text-[10px] text-gray-400">de {s.total_participantes} participantes</span>
                        )}
                      </div>
                    ) : (
                      <p className="text-[10px] text-gray-400 mt-1 italic">Sin ganador aún</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {toast && (
        <div className="fixed bottom-6 right-6 z-50">
          <div className={`flex items-center gap-3 px-5 py-3 rounded-xl shadow-lg border ${toast.tipo === 'exito' ? 'bg-green-50 border-green-200 text-green-800' : 'bg-red-50 border-red-200 text-red-800'}`}>
            {toast.tipo === 'exito' ? <Check size={18} className="text-green-600" /> : <AlertTriangle size={18} className="text-red-600" />}
            <p className="text-sm font-medium">{toast.msg}</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default SorteosRifas;
