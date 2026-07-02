import { useState, useEffect, useCallback } from 'react';
import { User, Phone, Mail, Loader2, AlertTriangle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const PerfilRepartidor = () => {
  const { user } = useAuth();
  const [disponible, setDisponible] = useState<boolean | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');

  const authHeaders = useCallback(() => ({
    'Authorization': `Bearer ${localStorage.getItem('pierreposteria_token')}`,
    'Content-Type': 'application/json',
  }), []);

  useEffect(() => {
    const cargar = async () => {
      try {
        const res = await fetch(`${API_URL}/api/entregas/disponibilidad`, { headers: authHeaders() });
        const data = await res.json();
        if (data.success) setDisponible(data.disponible);
      } catch { setError('Error al consultar disponibilidad'); }
    };
    cargar();
  }, [authHeaders]);

  const toggleDisponibilidad = async () => {
    if (disponible === null) return;
    setGuardando(true);
    setError('');
    try {
      const res = await fetch(`${API_URL}/api/entregas/disponibilidad`, {
        method: 'PUT', headers: authHeaders(),
        body: JSON.stringify({ disponible: !disponible }),
      });
      const data = await res.json();
      if (data.success) setDisponible(data.disponible);
      else setError(data.message || 'Error al cambiar disponibilidad');
    } catch { setError('Error de conexión'); }
    finally { setGuardando(false); }
  };

  return (
    <div className="max-w-xl space-y-5">
      <h1 className="text-xl font-bold text-gray-800">Mi Perfil</h1>

      {error && (
        <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-xl text-sm">
          <AlertTriangle size={16} /> {error}
        </div>
      )}

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
        <div className="flex items-center gap-4 mb-5">
          <div className="w-14 h-14 bg-gradient-to-br from-[#1a2744] to-[#33507e] rounded-2xl flex items-center justify-center text-white font-bold text-lg">
            {(user?.nombre || 'R').charAt(0).toUpperCase()}
          </div>
          <div>
            <p className="font-bold text-gray-800">{user?.nombre} {user?.apellido || ''}</p>
            <p className="text-xs text-amber-600 font-semibold">Repartidor</p>
          </div>
        </div>
        <div className="space-y-2 text-sm text-gray-600">
          <p className="flex items-center gap-2"><Mail size={14} className="text-gray-400" />{user?.email}</p>
          {user?.telefono && <p className="flex items-center gap-2"><Phone size={14} className="text-gray-400" />{user.telefono}</p>}
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="font-bold text-gray-800 text-sm">Disponibilidad</p>
            <p className="text-xs text-gray-500 mt-0.5">
              {disponible === null
                ? 'Cargando...'
                : disponible
                  ? 'Puedes recibir nuevas asignaciones'
                  : 'No recibirás nuevas asignaciones'}
            </p>
          </div>
          {disponible === null ? (
            <Loader2 size={20} className="animate-spin text-gray-400" />
          ) : (
            <button onClick={toggleDisponibilidad} disabled={guardando}
              className={`relative w-14 h-8 rounded-full transition-colors disabled:opacity-50 ${disponible ? 'bg-green-500' : 'bg-gray-300'}`}>
              <span className={`absolute top-1 w-6 h-6 bg-white rounded-full shadow transition-all ${disponible ? 'left-7' : 'left-1'}`} />
            </button>
          )}
        </div>
      </div>

      <div className="bg-blue-50 border border-blue-100 rounded-2xl p-4 flex items-start gap-3">
        <User size={16} className="text-blue-500 mt-0.5 flex-shrink-0" />
        <p className="text-xs text-blue-800">
          Las entregas que te asigne la sucursal aparecen en la pestaña <strong>Entregas</strong>.
          Marca cada pedido como "en camino" al salir y confirma la entrega con el nombre de quien recibe.
        </p>
      </div>
    </div>
  );
};

export default PerfilRepartidor;
