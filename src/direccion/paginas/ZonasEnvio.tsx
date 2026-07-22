import { useState, useEffect, useCallback } from 'react';
import {
  Truck, Plus, Pencil, Trash2, Check, AlertTriangle, Loader2, X, MapPin
} from 'lucide-react';
import { useAutoRefresh } from '../../hooks/useAutoRefresh';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const getHeaders = (): Record<string, string> => ({
  'Authorization': `Bearer ${localStorage.getItem('pierreposteria_token')}`,
  'Content-Type': 'application/json',
});

interface Zona {
  id: number;
  nombre: string;
  tarifa: string;
  activa: boolean;
  created_at: string;
  colonias: string[];
}

interface Toast {
  msg: string;
  tipo: 'exito' | 'error';
}

const FORM_INICIAL = { nombre: '', tarifa: '', colonias: [] as string[] };

const ZonasEnvio = () => {
  const [zonas, setZonas] = useState<Zona[]>([]);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [toast, setToast] = useState<Toast | null>(null);
  const [modalZona, setModalZona] = useState<Zona | 'nueva' | null>(null);
  const [confirmarBorrar, setConfirmarBorrar] = useState<Zona | null>(null);
  const [form, setForm] = useState(FORM_INICIAL);
  const [coloniaInput, setColoniaInput] = useState('');

  const mostrarToast = useCallback((msg: string, tipo: 'exito' | 'error') => {
    setToast({ msg, tipo });
    setTimeout(() => setToast(null), 3000);
  }, []);

  const cargarZonas = useCallback(async (silencioso = false) => {
    try {
      const res = await fetch(`${API_URL}/api/zonas-envio`, { headers: getHeaders() });
      const data = await res.json();
      if (data.success) setZonas(data.zonas);
      else if (!silencioso) mostrarToast('Error al cargar zonas', 'error');
    } catch { if (!silencioso) mostrarToast('Error de conexión', 'error'); }
    finally { setCargando(false); }
  }, [mostrarToast]);

  useEffect(() => { cargarZonas(); }, [cargarZonas]);

  // Datos al momento: se refrescan solos sin recargar la página
  useAutoRefresh(() => cargarZonas(true), 60000);

  const abrirModal = (zona: Zona | 'nueva') => {
    setModalZona(zona);
    setColoniaInput('');
    setForm(zona === 'nueva' ? FORM_INICIAL : { nombre: zona.nombre, tarifa: zona.tarifa, colonias: [...zona.colonias] });
  };

  const agregarColonia = () => {
    const colonia = coloniaInput.trim();
    if (!colonia) return;
    if (form.colonias.some(c => c.toLowerCase() === colonia.toLowerCase())) {
      mostrarToast('Esa colonia ya está en la lista', 'error');
      return;
    }
    setForm(p => ({ ...p, colonias: [...p.colonias, colonia] }));
    setColoniaInput('');
  };

  const guardarZona = async () => {
    if (!form.nombre.trim() || form.tarifa === '' || isNaN(parseFloat(form.tarifa)) || parseFloat(form.tarifa) < 0) {
      mostrarToast('Nombre y tarifa válida son requeridos', 'error');
      return;
    }
    setGuardando(true);
    const esNueva = modalZona === 'nueva';
    try {
      const res = await fetch(esNueva ? `${API_URL}/api/zonas-envio` : `${API_URL}/api/zonas-envio/${(modalZona as Zona).id}`, {
        method: esNueva ? 'POST' : 'PUT',
        headers: getHeaders(),
        body: JSON.stringify({ nombre: form.nombre.trim(), tarifa: parseFloat(form.tarifa), colonias: form.colonias }),
      });
      const data = await res.json();
      if (data.success) {
        mostrarToast(data.message, 'exito');
        setModalZona(null);
        setCargando(true);
        await cargarZonas();
      } else {
        mostrarToast(data.message || 'Error al guardar zona', 'error');
      }
    } catch { mostrarToast('Error de conexión', 'error'); }
    finally { setGuardando(false); }
  };

  const toggleActiva = async (zona: Zona) => {
    try {
      const res = await fetch(`${API_URL}/api/zonas-envio/${zona.id}`, {
        method: 'PUT', headers: getHeaders(),
        body: JSON.stringify({ activa: !zona.activa }),
      });
      const data = await res.json();
      if (data.success) {
        setZonas(p => p.map(z => z.id === zona.id ? { ...z, activa: !zona.activa } : z));
        mostrarToast(`Zona ${!zona.activa ? 'activada' : 'desactivada'}`, 'exito');
      } else { mostrarToast(data.message, 'error'); }
    } catch { mostrarToast('Error de conexión', 'error'); }
  };

  const borrarZona = async () => {
    if (!confirmarBorrar) return;
    setGuardando(true);
    try {
      const res = await fetch(`${API_URL}/api/zonas-envio/${confirmarBorrar.id}`, {
        method: 'DELETE', headers: getHeaders(),
      });
      const data = await res.json();
      if (data.success) {
        setZonas(p => p.filter(z => z.id !== confirmarBorrar.id));
        mostrarToast(data.message, 'exito');
      } else { mostrarToast(data.message, 'error'); }
    } catch { mostrarToast('Error de conexión', 'error'); }
    finally { setGuardando(false); setConfirmarBorrar(null); }
  };

  if (cargando) {
    return (
      <div className="space-y-6">
        <div className="h-16 esqueleto" />
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          <div className="h-52 esqueleto" /><div className="h-52 esqueleto" /><div className="h-52 esqueleto" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Zonas y Tarifas de Envío</h2>
          <p className="text-sm text-gray-500 mt-1">Colonias de Huejutla y comunidades cercanas; la tarifa aplica a toda la zona</p>
        </div>
        <button onClick={() => abrirModal('nueva')}
          className="flex items-center gap-2 px-4 py-2.5 bg-[#2d1b4e] text-white rounded-xl text-sm font-medium hover:bg-[#3a2260] transition-colors">
          <Plus size={16} /> Nueva zona
        </button>
      </div>

      {zonas.length === 0 ? (
        <div className="bg-white rounded-xl py-16 text-center border border-gray-100">
          <Truck size={48} className="mx-auto text-gray-300 mb-4" />
          <h3 className="text-lg font-semibold text-gray-500">Sin zonas de envío</h3>
          <p className="text-sm text-gray-400 mt-1">Crea la primera zona para habilitar el envío a domicilio.</p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4 lista-escalonada">
          {zonas.map(zona => (
            <div key={zona.id} className={`bg-white rounded-xl border shadow-sm p-5 ${zona.activa ? 'border-gray-100' : 'border-gray-200 opacity-70'}`}>
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h3 className="font-bold text-gray-800">{zona.nombre}</h3>
                  <p className="text-2xl font-bold text-[#2d1b4e] mt-1">${parseFloat(zona.tarifa).toLocaleString('es-MX')}</p>
                </div>
                <button onClick={() => toggleActiva(zona)}
                  className={`relative w-11 h-6 rounded-full transition-colors ${zona.activa ? 'bg-purple-500' : 'bg-gray-300'}`}
                  title={zona.activa ? 'Desactivar zona' : 'Activar zona'}>
                  <span className="absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-all" style={{ left: zona.activa ? '22px' : '2px' }} />
                </button>
              </div>
              <div className="mb-4">
                <p className="text-[11px] font-bold text-gray-400 mb-1.5 flex items-center gap-1"><MapPin size={11} /> COLONIAS / COMUNIDADES ({zona.colonias.length})</p>
                <div className="flex flex-wrap gap-1.5">
                  {zona.colonias.length === 0 && <span className="text-xs text-gray-400">Sin colonias ni comunidades — la zona no cotiza envíos</span>}
                  {zona.colonias.map(c => (
                    <span key={c} className="text-[11px] bg-purple-50 text-purple-700 px-2 py-0.5 rounded-full font-medium">{c}</span>
                  ))}
                </div>
              </div>
              <div className="flex items-center gap-2 pt-3 border-t border-gray-100">
                <button onClick={() => abrirModal(zona)}
                  className="flex items-center gap-1.5 text-xs font-medium text-purple-600 hover:bg-purple-50 px-3 py-2 rounded-lg transition-colors">
                  <Pencil size={13} /> Editar
                </button>
                <button onClick={() => setConfirmarBorrar(zona)}
                  className="flex items-center gap-1.5 text-xs font-medium text-red-600 hover:bg-red-50 px-3 py-2 rounded-lg transition-colors">
                  <Trash2 size={13} /> Eliminar
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal crear/editar zona */}
      {modalZona && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm anim-velo" onClick={() => { if (!guardando) setModalZona(null); }} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 anim-pop">
            <h3 className="text-lg font-bold text-gray-800 mb-4">{modalZona === 'nueva' ? 'Nueva zona de envío' : `Editar ${(modalZona as Zona).nombre}`}</h3>
            <div className="space-y-4 mb-6">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Nombre *</label>
                <input type="text" value={form.nombre} onChange={e => setForm(p => ({ ...p, nombre: e.target.value }))}
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500"
                  placeholder="Zona 1 - Centro" maxLength={100} />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Tarifa (MXN) *</label>
                <input type="number" min="0" step="1" value={form.tarifa} onChange={e => setForm(p => ({ ...p, tarifa: e.target.value }))}
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500"
                  placeholder="25" />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Colonias o comunidades</label>
                <div className="flex gap-2">
                  <input type="text" value={coloniaInput} onChange={e => setColoniaInput(e.target.value)}
                    onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); agregarColonia(); } }}
                    className="flex-1 px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500"
                    placeholder="Colonia o comunidad y presiona Enter" maxLength={120} />
                  <button onClick={agregarColonia} className="px-3 py-2 bg-purple-50 text-purple-600 rounded-xl hover:bg-purple-100 transition-colors"><Plus size={16} /></button>
                </div>
                {form.colonias.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {form.colonias.map(c => (
                      <span key={c} className="flex items-center gap-1 text-[11px] bg-purple-50 text-purple-700 px-2 py-1 rounded-full font-medium">
                        {c}
                        <button onClick={() => setForm(p => ({ ...p, colonias: p.colonias.filter(x => x !== c) }))} className="hover:text-purple-900"><X size={11} /></button>
                      </span>
                    ))}
                  </div>
                )}
                <p className="text-[11px] text-gray-400 mt-1.5">Cada colonia o comunidad solo puede pertenecer a una zona; todas comparten la tarifa de su zona.</p>
              </div>
            </div>
            <div className="flex gap-3">
              <button onClick={() => setModalZona(null)} disabled={guardando}
                className="flex-1 px-4 py-2.5 text-sm font-medium text-gray-700 bg-gray-100 rounded-xl hover:bg-gray-200 disabled:opacity-50">Cancelar</button>
              <button onClick={guardarZona} disabled={guardando}
                className="flex-1 px-4 py-2.5 text-sm font-medium text-white bg-[#2d1b4e] rounded-xl hover:bg-[#3a2260] disabled:opacity-50 flex items-center justify-center gap-2">
                {guardando ? <><Loader2 size={14} className="animate-spin" /> Guardando...</> : 'Guardar'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal confirmar borrado */}
      {confirmarBorrar && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm anim-velo" onClick={() => { if (!guardando) setConfirmarBorrar(null); }} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 text-center anim-pop">
            <div className="w-12 h-12 mx-auto rounded-xl bg-red-50 flex items-center justify-center mb-4">
              <Trash2 size={24} className="text-red-500" />
            </div>
            <h3 className="text-lg font-bold text-gray-800 mb-2">Eliminar zona</h3>
            <p className="text-sm text-gray-500 mb-1">
              ¿Eliminar "{confirmarBorrar.nombre}"? Sus {confirmarBorrar.colonias.length} colonias/comunidades quedarán sin cobertura de envío.
            </p>
            <div className="flex gap-3 mt-6">
              <button onClick={() => setConfirmarBorrar(null)} disabled={guardando}
                className="flex-1 px-4 py-2.5 text-sm font-medium text-gray-700 bg-gray-100 rounded-xl hover:bg-gray-200 disabled:opacity-50">Cancelar</button>
              <button onClick={borrarZona} disabled={guardando}
                className="flex-1 px-4 py-2.5 text-sm font-medium text-white bg-red-500 rounded-xl hover:bg-red-600 disabled:opacity-50 flex items-center justify-center gap-2">
                {guardando ? <><Loader2 size={14} className="animate-spin" /> Eliminando...</> : 'Eliminar'}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-6 right-6 z-50 animate-fade-in-up">
          <div className={`flex items-center gap-3 px-5 py-3 rounded-xl shadow-lg border ${toast.tipo === 'exito' ? 'bg-green-50 border-green-200 text-green-800' : 'bg-red-50 border-red-200 text-red-800'}`}>
            {toast.tipo === 'exito'
              ? <Check size={18} className="text-green-600" />
              : <AlertTriangle size={18} className="text-red-600" />}
            <p className="text-sm font-medium">{toast.msg}</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default ZonasEnvio;
