import React, { useState, useCallback, useEffect } from 'react';
import { AlertTriangle, Check, Edit3, Loader2, Plus, RotateCcw, Save, Trash2, X } from 'lucide-react';

// Temporadas que los empleados eligen al crear una promoción de temporada
// (Empleado › Promociones). Se editaban en la pestaña Contenido de
// Configuración, que se retiró con el Editor del sitio; se siguen guardando
// en promociones.temporadas, igual que siempre.

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const getHeaders = () => ({
  'Authorization': `Bearer ${localStorage.getItem('pierreposteria_token')}`,
  'Content-Type': 'application/json',
});

// nombre_temporada admite 100 caracteres y a las estacionales se les agrega el año
const MAX_TEMPORADA = 60;

interface RespuestaPromociones {
  success: boolean;
  config?: { temporadas?: unknown };
}

const guardarTemporadas = async (temporadas: string[]): Promise<boolean> => {
  try {
    const res = await fetch(`${API_URL}/api/configuracion`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify({ seccion: 'promociones', clave: 'temporadas', valor: temporadas }),
    });
    return res.ok;
  } catch {
    return false;
  }
};

const TemporadasPromociones: React.FC = () => {
  const [temporadas, setTemporadas] = useState<string[]>([]);
  const [guardadas, setGuardadas] = useState<string[]>([]);
  const [nuevaTemporada, setNuevaTemporada] = useState('');
  const [editandoTempIdx, setEditandoTempIdx] = useState<number | null>(null);
  const [editTempValor, setEditTempValor] = useState('');
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [toast, setToast] = useState<{ msg: string; tipo: 'exito' | 'error' } | null>(null);

  const mostrarToast = useCallback((m: string, t: 'exito' | 'error') => { setToast({ msg: m, tipo: t }); setTimeout(() => setToast(null), 3000); }, []);

  const cargar = useCallback(async () => {
    try {
      // Con token para que el service worker no lo sirva desde la caché
      const res = await fetch(`${API_URL}/api/configuracion/promociones`, { headers: getHeaders() });
      if (!res.ok) throw new Error('Error al cargar las temporadas');
      const data: RespuestaPromociones = await res.json();
      const guardado = data.config?.temporadas;
      const lista = Array.isArray(guardado) ? guardado.filter((t): t is string => typeof t === 'string') : [];
      setTemporadas(lista);
      setGuardadas(lista);
      setErrorCarga(false);
    } catch {
      // Sin la lista guardada no se edita: guardar encima borraría las temporadas
      setErrorCarga(true);
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => { cargar(); }, [cargar]);

  const reintentar = () => {
    setCargando(true);
    cargar();
  };

  /** ¿Ya está en la lista? (sin distinguir mayúsculas); `excepto` = la que se está editando */
  const repetida = (nombre: string, excepto: number | null) =>
    temporadas.some((t, i) => i !== excepto && t.toLocaleLowerCase('es-MX') === nombre.toLocaleLowerCase('es-MX'));

  const agregar = () => {
    const nombre = nuevaTemporada.trim();
    if (!nombre) return;
    if (repetida(nombre, null)) { mostrarToast('Esa temporada ya está en la lista', 'error'); return; }
    setTemporadas(p => [...p, nombre]);
    setNuevaTemporada('');
  };

  const confirmarEdicion = (indice: number) => {
    const nombre = editTempValor.trim();
    if (!nombre) { mostrarToast('Escribe el nombre de la temporada', 'error'); return; }
    if (repetida(nombre, indice)) { mostrarToast('Esa temporada ya está en la lista', 'error'); return; }
    setTemporadas(p => p.map((v, j) => j === indice ? nombre : v));
    setEditandoTempIdx(null);
  };

  // Al quitar, los índices se recorren: se cierra la que se estuviera editando
  const quitar = (indice: number) => {
    setTemporadas(p => p.filter((_, j) => j !== indice));
    setEditandoTempIdx(null);
  };

  const guardar = async () => {
    setGuardando(true);
    const ok = await guardarTemporadas(temporadas);
    setGuardando(false);
    if (ok) {
      setGuardadas(temporadas);
      mostrarToast('Temporadas guardadas', 'exito');
    } else {
      mostrarToast('Error al guardar las temporadas', 'error');
    }
  };

  const hayCambios = JSON.stringify(temporadas) !== JSON.stringify(guardadas);

  if (cargando) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="flex flex-col items-center gap-3">
          <Loader2 size={36} className="text-[#2d1b4e] animate-spin" />
          <p className="text-sm text-gray-500">Cargando temporadas...</p>
        </div>
      </div>
    );
  }

  if (errorCarga) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 min-h-[400px] text-center">
        <AlertTriangle size={36} className="text-red-500" />
        <p className="text-sm text-gray-600">No se pudieron cargar las temporadas.</p>
        <button
          onClick={reintentar}
          className="inline-flex items-center gap-2 px-4 py-2 bg-[#2d1b4e] text-white rounded-xl text-sm font-medium hover:bg-[#3a2260]"
        >
          <RotateCcw size={16} />
          Reintentar
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-800">Temporadas para Promociones</h2>
        <p className="text-sm text-gray-500 mt-1">
          Las que los empleados eligen al crear una promoción de temporada. Las estacionales (Primavera, Verano, Otoño, Invierno) agregan el año actual automáticamente. Las demás se muestran tal cual.
        </p>
      </div>

      <div className="bg-white border border-gray-100 rounded-2xl p-4 sm:p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap gap-2">
          {temporadas.map((t, i) => (
            <div key={i} className="group flex items-center gap-1 bg-gray-100 px-3 py-1.5 rounded-lg text-sm">
              {editandoTempIdx === i ? (
                <>
                  <input type="text" value={editTempValor} onChange={e => setEditTempValor(e.target.value)} maxLength={MAX_TEMPORADA}
                    onKeyDown={e => { if (e.key === 'Enter') confirmarEdicion(i); if (e.key === 'Escape') setEditandoTempIdx(null); }}
                    aria-label={`Nuevo nombre de ${t}`}
                    className="px-2 py-0.5 border border-purple-300 rounded text-xs w-32 focus:outline-none" autoFocus />
                  <button onClick={() => confirmarEdicion(i)} aria-label="Guardar el nombre"
                    className="text-green-500 hover:text-green-700"><Check size={14} /></button>
                  <button onClick={() => setEditandoTempIdx(null)} aria-label="Cancelar"
                    className="text-gray-400 hover:text-gray-600"><X size={14} /></button>
                </>
              ) : (
                <>
                  <span className="text-gray-700">{t}</span>
                  <button onClick={() => { setEditandoTempIdx(i); setEditTempValor(t); }} aria-label={`Editar ${t}`}
                    className="text-gray-400 hover:text-blue-500 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 transition-opacity"><Edit3 size={12} /></button>
                  <button onClick={() => quitar(i)} aria-label={`Quitar ${t}`}
                    className="text-gray-400 hover:text-red-500 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 transition-opacity"><Trash2 size={12} /></button>
                </>
              )}
            </div>
          ))}
          {temporadas.length === 0 && (
            <p className="text-sm text-gray-400">Sin temporadas: agrega al menos una para que los empleados puedan elegirla.</p>
          )}
        </div>

        <div className="flex gap-2">
          <input type="text" value={nuevaTemporada} onChange={e => setNuevaTemporada(e.target.value)} maxLength={MAX_TEMPORADA}
            onKeyDown={e => { if (e.key === 'Enter') agregar(); }}
            aria-label="Nueva temporada"
            placeholder="Nueva temporada..." className="flex-1 min-w-0 px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-purple-500" />
          <button onClick={agregar} disabled={!nuevaTemporada.trim()} aria-label="Agregar temporada"
            className="px-4 py-2 bg-[#2d1b4e] text-white rounded-xl text-sm font-medium hover:bg-[#3a2260] disabled:opacity-40">
            <Plus size={16} />
          </button>
        </div>

        <div className="flex justify-end pt-2 border-t border-gray-100">
          <button
            onClick={guardar}
            disabled={!hayCambios || guardando || temporadas.length === 0 || editandoTempIdx !== null}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#2d1b4e] text-white rounded-xl text-sm font-medium hover:bg-[#3a2260] disabled:opacity-40"
          >
            {guardando ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
            Guardar temporadas
          </button>
        </div>
      </div>

      {toast && (
        <div className="fixed bottom-6 right-6 z-50 animate-fade-in-up">
          <div className={`flex items-center gap-3 px-5 py-3 rounded-xl shadow-lg border ${toast.tipo === 'exito' ? 'bg-green-50 border-green-200 text-green-800' : 'bg-red-50 border-red-200 text-red-800'}`}>
            {toast.tipo === 'exito' ? <Check size={18} className="text-green-600" /> : <AlertTriangle size={18} className="text-red-600" />}
            <p className="text-sm font-medium">{toast.msg}</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default TemporadasPromociones;
