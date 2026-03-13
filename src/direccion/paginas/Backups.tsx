import { useState } from 'react';
import { Database, Download, Trash2, RefreshCw, Clock, Shield, AlertCircle, Check, X, HardDrive, CloudOff } from 'lucide-react';

interface Backup {
  id: number;
  nombre: string;
  creado: string;
  tamaño: string;
  url: string;
}

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export default function Backups() {
  const [backups, setBackups] = useState<Backup[]>([]);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState('');
  const [eliminando, setEliminando] = useState<number | null>(null);
  const [confirmarEliminar, setConfirmarEliminar] = useState<number | null>(null);
  const [toast, setToast] = useState<{ msg: string; tipo: 'exito' | 'error' } | null>(null);
  const [cargado, setCargado] = useState(false);

  const mostrarToast = (msg: string, tipo: 'exito' | 'error') => {
    setToast({ msg, tipo });
    setTimeout(() => setToast(null), 3500);
  };

  const getToken = () => localStorage.getItem('pierreposteria_token');

  const cargarBackups = async () => {
    setCargando(true);
    setError('');

    try {
      const res = await fetch(`${API_URL}/api/backups/list`, {
        headers: { 'Authorization': `Bearer ${getToken()}` }
      });

      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();

      if (data.success) {
        setBackups(data.backups);
        setCargado(true);
        if (data.backups.length === 0) {
          mostrarToast('No hay backups disponibles', 'error');
        }
      } else {
        setError(data.message || 'No se pudieron cargar los backups');
      }
    } catch (err) {
      setError('Error de conexión con el servidor');
      console.error(err);
    } finally {
      setCargando(false);
    }
  };

  const descargarBackup = async (backup: Backup) => {
    try {
      const res = await fetch(`${API_URL}/api/backups/download/${backup.id}`, {
        headers: { 'Authorization': `Bearer ${getToken()}` }
      });

      if (!res.ok) throw new Error('Error al descargar');

      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${backup.nombre}.zip`;
      a.click();
      window.URL.revokeObjectURL(url);
      mostrarToast(`Backup "${backup.nombre}" descargado`, 'exito');
    } catch (err) {
      mostrarToast('Error al descargar el backup', 'error');
    }
  };

  const eliminarBackup = async (backup: Backup) => {
    setEliminando(backup.id);

    try {
      const res = await fetch(`${API_URL}/api/backups/delete/${backup.id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${getToken()}` }
      });

      if (!res.ok) throw new Error('Error al eliminar');
      const data = await res.json();

      if (data.success) {
        setBackups(prev => prev.filter(b => b.id !== backup.id));
        mostrarToast(`Backup "${backup.nombre}" eliminado`, 'exito');
      } else {
        mostrarToast(data.message || 'No se pudo eliminar', 'error');
      }
    } catch (err) {
      mostrarToast('Error al eliminar el backup', 'error');
    } finally {
      setEliminando(null);
      setConfirmarEliminar(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2.5">
            <div className="w-9 h-9 bg-purple-100 rounded-xl flex items-center justify-center">
              <Database size={20} className="text-purple-600" />
            </div>
            Respaldo de Base de Datos
          </h2>
          <p className="text-sm text-gray-500 mt-1">
            Backups automáticos generados diariamente vía GitHub Actions + Neon PostgreSQL
          </p>
        </div>
        <button
          onClick={cargarBackups}
          disabled={cargando}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-sm transition-all ${
            cargando
              ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
              : 'bg-gradient-to-r from-[#2d1b4e] to-[#3a2260] text-white hover:shadow-lg hover:shadow-purple-500/20'
          }`}
        >
          <RefreshCw size={16} className={cargando ? 'animate-spin' : ''} />
          {cargando ? 'Cargando...' : cargado ? 'Actualizar' : 'Ver backups'}
        </button>
      </div>

      {/* Stats cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-purple-50 rounded-xl flex items-center justify-center">
              <HardDrive size={20} className="text-purple-500" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-800">{backups.length}</p>
              <p className="text-xs text-gray-500">Backups disponibles</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-amber-50 rounded-xl flex items-center justify-center">
              <Clock size={20} className="text-amber-500" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-800">Diario</p>
              <p className="text-xs text-gray-500">Frecuencia de backup</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-green-50 rounded-xl flex items-center justify-center">
              <Shield size={20} className="text-green-500" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-800">7 días</p>
              <p className="text-xs text-gray-500">Retención de artifacts</p>
            </div>
          </div>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="flex items-center gap-3 p-4 bg-red-50 border border-red-200 rounded-xl">
          <AlertCircle size={18} className="text-red-500 flex-shrink-0" />
          <p className="text-sm text-red-700">{error}</p>
          <button onClick={() => setError('')} className="ml-auto text-red-400 hover:text-red-600">
            <X size={16} />
          </button>
        </div>
      )}

      {/* Tabla de backups */}
      {cargado && backups.length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-gray-50/80 border-b border-gray-100">
                  <th className="text-left px-6 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">Nombre</th>
                  <th className="text-left px-6 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">Fecha</th>
                  <th className="text-left px-6 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">Tamaño</th>
                  <th className="text-right px-6 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {backups.map((backup) => (
                  <tr key={backup.id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-purple-50 rounded-lg flex items-center justify-center flex-shrink-0">
                          <Database size={14} className="text-purple-500" />
                        </div>
                        <span className="text-sm font-medium text-gray-800">{backup.nombre}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {backup.creado}
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-sm font-medium text-gray-700 bg-gray-100 px-2.5 py-1 rounded-lg">
                        {backup.tamaño}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-end gap-2">
                        {/* Descargar */}
                        <button
                          onClick={() => descargarBackup(backup)}
                          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-purple-700 bg-purple-50 rounded-lg hover:bg-purple-100 transition-all"
                        >
                          <Download size={14} /> Descargar
                        </button>

                        {/* Eliminar */}
                        {confirmarEliminar === backup.id ? (
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs text-red-600 font-medium">¿Seguro?</span>
                            <button
                              onClick={() => eliminarBackup(backup)}
                              disabled={eliminando === backup.id}
                              className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-white bg-red-500 rounded-lg hover:bg-red-600 transition-all disabled:opacity-50"
                            >
                              {eliminando === backup.id ? (
                                <RefreshCw size={12} className="animate-spin" />
                              ) : (
                                <Check size={12} />
                              )}
                              Sí
                            </button>
                            <button
                              onClick={() => setConfirmarEliminar(null)}
                              className="flex items-center px-2.5 py-1.5 text-xs font-medium text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200 transition-all"
                            >
                              <X size={12} /> No
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => setConfirmarEliminar(backup.id)}
                            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-600 bg-red-50 rounded-lg hover:bg-red-100 transition-all"
                          >
                            <Trash2 size={14} /> Eliminar
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Footer info */}
          <div className="px-6 py-4 bg-gray-50/50 border-t border-gray-100">
            <p className="text-xs text-gray-500 flex items-center gap-1.5">
              <Clock size={12} />
              Los backups se generan automáticamente cada día a las 12:00 AM (hora México) y se retienen por 7 días.
            </p>
          </div>
        </div>
      )}

      {/* Estado vacío */}
      {cargado && backups.length === 0 && !error && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-12 text-center">
          <div className="w-16 h-16 bg-gray-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <CloudOff size={32} className="text-gray-400" />
          </div>
          <h3 className="text-lg font-bold text-gray-400 mb-1">Sin backups disponibles</h3>
          <p className="text-sm text-gray-400">
            Los artifacts de GitHub se eliminan después de 7 días. Ejecuta el workflow manualmente desde GitHub Actions si necesitas uno ahora.
          </p>
        </div>
      )}

      {/* Estado inicial */}
      {!cargado && !cargando && !error && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-12 text-center">
          <div className="w-16 h-16 bg-purple-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Database size={32} className="text-purple-300" />
          </div>
          <h3 className="text-lg font-bold text-gray-400 mb-1">Backups de Neon PostgreSQL</h3>
          <p className="text-sm text-gray-400 max-w-md mx-auto">
            Haz clic en <strong>"Ver backups"</strong> para consultar los respaldos generados automáticamente por GitHub Actions.
          </p>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 animate-fade-in-up">
          <div className={`flex items-center gap-3 px-5 py-3 rounded-xl shadow-lg border ${
            toast.tipo === 'exito'
              ? 'bg-green-50 border-green-200 text-green-800'
              : 'bg-red-50 border-red-200 text-red-800'
          }`}>
            {toast.tipo === 'exito' ? <Check size={18} className="text-green-600" /> : <AlertCircle size={18} className="text-red-600" />}
            <p className="text-sm font-medium">{toast.msg}</p>
            <button onClick={() => setToast(null)} className="ml-2 text-gray-400 hover:text-gray-600">
              <X size={14} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}