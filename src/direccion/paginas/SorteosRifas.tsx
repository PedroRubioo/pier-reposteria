import { AlertTriangle, Calendar, Check, Gift, Play, Sparkles, Trophy, Users } from 'lucide-react';
import React, { useCallback, useEffect, useRef, useState } from 'react';

interface Cliente { id: number; nombre: string; email: string; pedidos: number; }
interface Sorteo { id: number; nombre: string; premio: string; fecha: string; ganador: string; email: string; total: number; }

const clientesMock: Cliente[] = [
  { id: 1, nombre: 'María García López', email: 'maria.garcia@gmail.com', pedidos: 12 },
  { id: 2, nombre: 'Carlos Hernández', email: 'carlos.h@gmail.com', pedidos: 8 },
  { id: 3, nombre: 'Ana Martínez Pérez', email: 'ana.mp@gmail.com', pedidos: 15 },
  { id: 4, nombre: 'Sofía Méndez', email: 'sofia.m@gmail.com', pedidos: 6 },
  { id: 5, nombre: 'Jorge Ramírez', email: 'jorge.r@hotmail.com', pedidos: 3 },
  { id: 6, nombre: 'Roberto Sánchez', email: 'roberto.s@gmail.com', pedidos: 10 },
  { id: 7, nombre: 'Laura Pérez Luna', email: 'laura.pl@gmail.com', pedidos: 7 },
  { id: 8, nombre: 'Miguel Cruz', email: 'miguel.c@gmail.com', pedidos: 4 },
  { id: 9, nombre: 'Fernanda Díaz', email: 'fer.diaz@gmail.com', pedidos: 9 },
  { id: 10, nombre: 'Diego Morales', email: 'diego.m@hotmail.com', pedidos: 2 },
];

const historialInicial: Sorteo[] = [
  { id: 1, nombre: 'Sorteo San Valentín', premio: 'Cheesecake Oreo gratis', fecha: '2026-02-14', ganador: 'Ana Martínez Pérez', email: 'ana.mp@gmail.com', total: 10 },
  { id: 2, nombre: 'Sorteo Año Nuevo', premio: 'Pastel Tres Leches grande', fecha: '2025-12-31', ganador: 'María García López', email: 'maria.garcia@gmail.com', total: 8 },
];

const SorteosRifas: React.FC = () => {
  const [minPedidos, setMinPedidos] = useState(0);
  const [nombre, setNombre] = useState('');
  const [premio, setPremio] = useState('');
  const [girando, setGirando] = useState(false);
  const [actual, setActual] = useState<Cliente | null>(null);
  const [ganador, setGanador] = useState<Cliente | null>(null);
  const [historial, setHistorial] = useState(historialInicial);
  const [toast, setToast] = useState<{ msg: string; tipo: 'exito' | 'error' } | null>(null);
  const intervalo = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    return () => { if (intervalo.current) clearInterval(intervalo.current); };
  }, []);

  const mostrarToast = useCallback((m: string, t: 'exito' | 'error') => { setToast({ msg: m, tipo: t }); setTimeout(() => setToast(null), 3000); }, []);
  const elegibles = clientesMock.filter(c => c.pedidos >= minPedidos);

  const iniciar = () => {
    if (!nombre.trim()) { mostrarToast('Escribe un nombre para el sorteo', 'error'); return; }
    if (!premio.trim()) { mostrarToast('Escribe el premio', 'error'); return; }
    if (elegibles.length < 2) { mostrarToast('Se necesitan al menos 2 participantes', 'error'); return; }

    setGanador(null);
    setGirando(true);
    let ciclos = 0;
    const totalCiclos = 20 + Math.floor(Math.random() * 10);

    intervalo.current = setInterval(() => {
      const idx = Math.floor(Math.random() * elegibles.length);
      setActual(elegibles[idx]);
      ciclos++;
      if (ciclos >= totalCiclos) {
        clearInterval(intervalo.current!);
        const ganIdx = Math.floor(Math.random() * elegibles.length);
        const g = elegibles[ganIdx];
        setActual(g);
        setGanador(g);
        setGirando(false);
        setHistorial(prev => [{
          id: prev.length + 1, nombre, premio, fecha: new Date().toISOString().split('T')[0],
          ganador: g.nombre, email: g.email, total: elegibles.length,
        }, ...prev]);
        mostrarToast(`${g.nombre.split(' ')[0]} ganó el sorteo`, 'exito');
      }
    }, ciclos < 15 ? 80 : 200);
  };

  const reiniciar = () => { setGanador(null); setActual(null); setNombre(''); setPremio(''); };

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
            <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2"><Gift size={18} className="text-purple-600" /> Nuevo sorteo</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Nombre del sorteo</label>
                <input type="text" value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Ej: Sorteo Día de las Madres"
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500" disabled={girando} />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Premio</label>
                <input type="text" value={premio} onChange={(e) => setPremio(e.target.value)} placeholder="Ej: Cheesecake gratis"
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500" disabled={girando} />
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Pedidos mínimos para participar</label>
                <input type="number" value={minPedidos} onChange={(e) => setMinPedidos(Number(e.target.value))} min={0}
                  className="w-24 px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-purple-500" disabled={girando} />
              </div>
              <div className="mt-6">
                <span className="text-xs text-gray-400 flex items-center gap-1"><Users size={12} /> {elegibles.length} participantes elegibles</span>
              </div>
            </div>
          </div>

          {/* Área de sorteo */}
          <div className={`bg-white rounded-2xl border-2 shadow-sm p-8 text-center transition-all ${girando ? 'border-purple-400 bg-purple-50/30' : ganador ? 'border-green-400 bg-green-50/30' : 'border-gray-100'}`}>
            {!actual && !ganador && (
              <div className="py-8">
                <Gift size={64} className="mx-auto text-gray-300 mb-4" />
                <p className="text-gray-500 text-lg">Configura el sorteo y presiona el botón</p>
              </div>
            )}

            {actual && (
              <div className="py-4">
                {ganador ? (
                  <div className="space-y-4">
                    <div className="w-20 h-20 mx-auto bg-gradient-to-br from-yellow-400 to-yellow-600 rounded-2xl flex items-center justify-center shadow-lg">
                      <Trophy size={40} className="text-white" />
                    </div>
                    <div>
                      <p className="text-xs text-green-600 font-semibold uppercase tracking-wider mb-1">Ganador</p>
                      <h3 className="text-3xl font-bold text-gray-800">{ganador.nombre}</h3>
                      <p className="text-sm text-gray-500 mt-1">{ganador.email}</p>
                      <p className="text-xs text-gray-400 mt-1">{ganador.pedidos} pedidos realizados</p>
                    </div>
                    <div className="inline-flex items-center gap-2 px-4 py-2 bg-green-100 rounded-xl">
                      <Sparkles size={16} className="text-green-600" />
                      <span className="text-sm font-semibold text-green-700">Premio: {premio}</span>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className={`w-20 h-20 mx-auto bg-gradient-to-br from-purple-500 to-purple-700 rounded-2xl flex items-center justify-center shadow-lg ${girando ? 'animate-pulse' : ''}`}>
                      <Gift size={40} className="text-white" />
                    </div>
                    <div>
                      <p className="text-xs text-purple-600 font-semibold uppercase tracking-wider mb-1">Seleccionando...</p>
                      <h3 className="text-2xl font-bold text-gray-800 transition-all">{actual.nombre}</h3>
                      <p className="text-sm text-gray-400">{actual.email}</p>
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="mt-6 flex items-center justify-center gap-3">
              {!ganador ? (
                <button onClick={iniciar} disabled={girando}
                  className={`flex items-center gap-2 px-8 py-3 rounded-xl text-sm font-bold text-white transition-all ${girando ? 'bg-purple-400 cursor-not-allowed' : 'bg-gradient-to-r from-[#2d1b4e] to-[#5a3d7a] hover:shadow-lg hover:scale-105'}`}>
                  <Play size={18} /> {girando ? 'Sorteando...' : 'Iniciar sorteo'}
                </button>
              ) : (
                <button onClick={reiniciar}
                  className="flex items-center gap-2 px-6 py-3 bg-white border border-gray-200 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-50">
                  <Gift size={16} /> Nuevo sorteo
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Panel derecho */}
        <div className="space-y-6">
          {/* Participantes */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm">
            <div className="px-5 py-4 border-b border-gray-100">
              <h3 className="font-bold text-gray-800 flex items-center gap-2"><Users size={16} className="text-purple-600" /> Participantes ({elegibles.length})</h3>
            </div>
            <div className="max-h-52 overflow-y-auto divide-y divide-gray-50">
              {elegibles.map(c => (
                <div key={c.id} className={`flex items-center justify-between px-5 py-2.5 ${ganador?.id === c.id ? 'bg-green-50' : ''}`}>
                  <div>
                    <p className={`text-sm ${ganador?.id === c.id ? 'font-bold text-green-700' : 'text-gray-700'}`}>{c.nombre}</p>
                    <p className="text-[10px] text-gray-400">{c.pedidos} pedidos</p>
                  </div>
                  {ganador?.id === c.id && <Trophy size={14} className="text-yellow-500" />}
                </div>
              ))}
            </div>
          </div>

          {/* Historial */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm">
            <div className="px-5 py-4 border-b border-gray-100">
              <h3 className="font-bold text-gray-800 flex items-center gap-2"><Calendar size={16} className="text-purple-600" /> Historial</h3>
            </div>
            <div className="max-h-60 overflow-y-auto divide-y divide-gray-50">
              {historial.map(s => (
                <div key={s.id} className="px-5 py-3">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold text-gray-800">{s.nombre}</p>
                    <span className="text-[10px] text-gray-400">{s.fecha}</span>
                  </div>
                  <p className="text-xs text-gray-500 mt-0.5">Premio: {s.premio}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <Trophy size={12} className="text-yellow-500" />
                    <span className="text-xs font-medium text-green-700">{s.ganador}</span>
                    <span className="text-[10px] text-gray-400">de {s.total} participantes</span>
                  </div>
                </div>
              ))}
            </div>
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