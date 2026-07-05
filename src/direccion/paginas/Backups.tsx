import { useState, useEffect } from 'react';
import {
  Database, Download, Trash2, RefreshCw, Clock, Shield, AlertCircle,
  Check, X, HardDrive, CloudOff, Play, Upload, ChevronDown, ChevronUp,
  CheckSquare, Square, FileDown, UploadCloud, AlertTriangle
} from 'lucide-react';

interface Backup {
  id: number;
  nombre: string;
  creado: string;
  tamaÃ±o: string;
  url: string;
}

interface Tabla {
  nombre: string;
  registros: number;
}

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export default function Backups() {
  // â”€â”€ Estado general â”€â”€
  const [toast, setToast] = useState<{ msg: string; tipo: 'exito' | 'error' } | null>(null);
  const [seccionAbierta, setSeccionAbierta] = useState<'backups' | 'copias' | 'restaurar'>('backups');

  // â”€â”€ Backups automÃ¡ticos â”€â”€
  const [backups, setBackups] = useState<Backup[]>([]);
  const [cargando, setCargando] = useState(false);
  const [cargado, setCargado] = useState(false);
  const [eliminando, setEliminando] = useState<number | null>(null);
  const [confirmarEliminar, setConfirmarEliminar] = useState<number | null>(null);

  // â”€â”€ Copia de seguridad manual â”€â”€
  const [generando, setGenerando] = useState(false);
  const [tablas, setTablas] = useState<Tabla[]>([]);
  const [tablasSeleccionadas, setTablasSeleccionadas] = useState<string[]>([]);
  const [cargandoTablas, setCargandoTablas] = useState(false);
  const [generandoSelectivo, setGenerandoSelectivo] = useState(false);

  // â”€â”€ Restaurar â”€â”€
  const [archivoSQL, setArchivoSQL] = useState<string>('');
  const [nombreArchivo, setNombreArchivo] = useState('');
  const [restaurando, setRestaurando] = useState(false);
  const [confirmarRestaurar, setConfirmarRestaurar] = useState(false);

  const mostrarToast = (msg: string, tipo: 'exito' | 'error') => {
    setToast({ msg, tipo });
    setTimeout(() => setToast(null), 4000);
  };

  const getToken = () => localStorage.getItem('pierreposteria_token');

  const headers = () => ({
    'Authorization': `Bearer ${getToken()}`,
    'Content-Type': 'application/json'
  });

  // â”€â”€ BACKUPS AUTOMÃTICOS â”€â”€
  const cargarBackups = async () => {
    setCargando(true);
    try {
      const res = await fetch(`${API_URL}/api/backups/list`, { headers: { 'Authorization': `Bearer ${getToken()}` } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (data.success) {
        setBackups(data.backups);
        setCargado(true);
      }
    } catch {
      mostrarToast('Error al cargar backups', 'error');
    } finally {
      setCargando(false);
    }
  };

  const descargarBackup = async (backup: Backup) => {
    try {
      const res = await fetch(`${API_URL}/api/backups/download/${backup.id}`, {
        headers: { 'Authorization': `Bearer ${getToken()}` }
      });
      if (!res.ok) throw new Error('Error');
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${backup.nombre}.zip`;
      a.click();
      window.URL.revokeObjectURL(url);
      mostrarToast('Backup descargado', 'exito');
    } catch {
      mostrarToast('Error al descargar', 'error');
    }
  };

  const eliminarBackup = async (backup: Backup) => {
    setEliminando(backup.id);
    try {
      const res = await fetch(`${API_URL}/api/backups/delete/${backup.id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${getToken()}` }
      });
      const data = await res.json();
      if (data.success) {
        setBackups(prev => prev.filter(b => b.id !== backup.id));
        mostrarToast('Backup eliminado', 'exito');
      }
    } catch {
      mostrarToast('Error al eliminar', 'error');
    } finally {
      setEliminando(null);
      setConfirmarEliminar(null);
    }
  };

  // â”€â”€ GENERAR RESPALDO MANUAL â”€â”€
  const generarRespaldo = async () => {
    setGenerando(true);
    try {
      const res = await fetch(`${API_URL}/api/backups/generar`, {
        method: 'POST',
        headers: headers()
      });
      const data = await res.json();
      if (data.success) {
        mostrarToast(data.message, 'exito');
        setTimeout(() => cargarBackups(), 35000);
      } else {
        mostrarToast(data.message, 'error');
      }
    } catch {
      mostrarToast('Error al generar respaldo', 'error');
    } finally {
      setGenerando(false);
    }
  };

  // â”€â”€ TABLAS PARA BACKUP SELECTIVO â”€â”€
  const cargarTablas = async () => {
    setCargandoTablas(true);
    try {
      const res = await fetch(`${API_URL}/api/backups/tablas`, { headers: headers() });
      const data = await res.json();
      if (data.success) setTablas(data.tablas);
    } catch {
      mostrarToast('Error al cargar tablas', 'error');
    } finally {
      setCargandoTablas(false);
    }
  };

  const toggleTabla = (nombre: string) => {
    setTablasSeleccionadas(prev =>
      prev.includes(nombre) ? prev.filter(t => t !== nombre) : [...prev, nombre]
    );
  };

  const seleccionarTodas = () => {
    if (tablasSeleccionadas.length === tablas.length) {
      setTablasSeleccionadas([]);
    } else {
      setTablasSeleccionadas(tablas.map(t => t.nombre));
    }
  };

  const generarBackupSelectivo = async () => {
    if (tablasSeleccionadas.length === 0) {
      mostrarToast('Selecciona al menos una tabla', 'error');
      return;
    }
    setGenerandoSelectivo(true);
    try {
      const res = await fetch(`${API_URL}/api/backups/backup-selectivo`, {
        method: 'POST',
        headers: headers(),
        body: JSON.stringify({ tablas: tablasSeleccionadas })
      });
      if (!res.ok) throw new Error('Error');
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `backup-selectivo-${Date.now()}.sql`;
      a.click();
      window.URL.revokeObjectURL(url);
      mostrarToast(`Backup de ${tablasSeleccionadas.length} tabla(s) descargado`, 'exito');
    } catch {
      mostrarToast('Error al generar backup selectivo', 'error');
    } finally {
      setGenerandoSelectivo(false);
    }
  };

  // â”€â”€ RESTAURAR â”€â”€
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.name.endsWith('.sql')) {
      mostrarToast('Solo se aceptan archivos .sql', 'error');
      return;
    }
    setNombreArchivo(file.name);
    const reader = new FileReader();
    reader.onload = (ev) => setArchivoSQL(ev.target?.result as string);
    reader.readAsText(file);
    e.target.value = '';
  };

  const restaurarBackup = async () => {
    if (!archivoSQL.trim()) {
      mostrarToast('Sube un archivo .sql primero', 'error');
      return;
    }
    setRestaurando(true);
    try {
      const res = await fetch(`${API_URL}/api/backups/restaurar`, {
        method: 'POST',
        headers: headers(),
        body: JSON.stringify({ sql: archivoSQL })
      });
      const data = await res.json();
      if (data.success) {
        mostrarToast('Backup restaurado exitosamente', 'exito');
        setArchivoSQL('');
        setNombreArchivo('');
      } else {
        mostrarToast(data.message, 'error');
      }
    } catch {
      mostrarToast('Error al restaurar', 'error');
    } finally {
      setRestaurando(false);
      setConfirmarRestaurar(false);
    }
  };

  // Cargar tablas cuando se abre la secciÃ³n de copias
  useEffect(() => {
    if (seccionAbierta === 'copias' && tablas.length === 0) cargarTablas();
  }, [seccionAbierta]);

  // â”€â”€ RENDER â”€â”€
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
          <p className="text-sm text-gray-500 mt-1">GestiÃ³n completa de copias de seguridad y restauraciÃ³n</p>
        </div>
      </div>

      {/* Stats */}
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
              <p className="text-xs text-gray-500">Frecuencia automÃ¡tica</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-green-50 rounded-xl flex items-center justify-center">
              <Shield size={20} className="text-green-500" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-800">7 dÃ­as</p>
              <p className="text-xs text-gray-500">RetenciÃ³n</p>
            </div>
          </div>
        </div>
      </div>

      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      {/* SECCIÃ“N 1: BACKUPS AUTOMÃTICOS            */}
      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <button
          onClick={() => setSeccionAbierta(seccionAbierta === 'backups' ? 'backups' : 'backups')}
          className="w-full flex items-center justify-between px-6 py-4 hover:bg-gray-50/50 transition-all"
        >
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-purple-100 rounded-lg flex items-center justify-center">
              <RefreshCw size={16} className="text-purple-600" />
            </div>
            <div className="text-left">
              <h3 className="font-bold text-gray-800">Backups AutomÃ¡ticos</h3>
              <p className="text-xs text-gray-500">GitHub Actions â€” generados diariamente vÃ­a pg_dump</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={(e) => { e.stopPropagation(); cargarBackups(); }}
              disabled={cargando}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
                cargando ? 'bg-gray-100 text-gray-400' : 'bg-gradient-to-r from-[#2d1b4e] to-[#3a2260] text-white hover:shadow-lg hover:shadow-purple-500/20'
              }`}
            >
              <RefreshCw size={14} className={cargando ? 'animate-spin' : ''} />
              {cargando ? 'Cargando...' : cargado ? 'Actualizar' : 'Cargar'}
            </button>
          </div>
        </button>

        {cargado && backups.length > 0 && (
          <div className="border-t border-gray-100">
            <div className="overflow-x-auto max-h-[400px] overflow-y-auto">
              <table className="w-full">
                <thead className="sticky top-0 bg-gray-50/95 backdrop-blur-sm">
                  <tr>
                    <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 uppercase">Nombre</th>
                    <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 uppercase">Fecha</th>
                    <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 uppercase">TamaÃ±o</th>
                    <th className="text-right px-6 py-3 text-xs font-semibold text-gray-500 uppercase">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {backups.map((b) => (
                    <tr key={b.id} className="hover:bg-gray-50/50 transition-colors">
                      <td className="px-6 py-3">
                        <div className="flex items-center gap-2.5">
                          <Database size={14} className="text-purple-400" />
                          <span className="text-sm font-medium text-gray-800">{b.nombre}</span>
                        </div>
                      </td>
                      <td className="px-6 py-3 text-sm text-gray-600">{b.creado}</td>
                      <td className="px-6 py-3">
                        <span className="text-xs font-medium bg-gray-100 px-2 py-1 rounded-lg text-gray-700">{b.tamaÃ±o}</span>
                      </td>
                      <td className="px-6 py-3">
                        <div className="flex items-center justify-end gap-2">
                          <button onClick={() => descargarBackup(b)} className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-purple-700 bg-purple-50 rounded-lg hover:bg-purple-100 transition-all">
                            <Download size={13} /> Descargar
                          </button>
                          {confirmarEliminar === b.id ? (
                            <div className="flex items-center gap-1">
                              <span className="text-xs text-red-600">Â¿Seguro?</span>
                              <button onClick={() => eliminarBackup(b)} disabled={eliminando === b.id} className="px-2 py-1.5 text-xs font-medium text-white bg-red-500 rounded-lg hover:bg-red-600 disabled:opacity-50">
                                {eliminando === b.id ? <RefreshCw size={12} className="animate-spin" /> : 'SÃ­'}
                              </button>
                              <button onClick={() => setConfirmarEliminar(null)} className="px-2 py-1.5 text-xs text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200">No</button>
                            </div>
                          ) : (
                            <button onClick={() => setConfirmarEliminar(b.id)} className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-red-600 bg-red-50 rounded-lg hover:bg-red-100 transition-all">
                              <Trash2 size={13} /> Eliminar
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="px-6 py-3 bg-gray-50/50 border-t border-gray-100">
              <p className="text-xs text-gray-500 flex items-center gap-1.5">
                <Clock size={12} /> Backup diario a las 12:00 AM (MÃ©xico). RetenciÃ³n: 7 dÃ­as.
              </p>
            </div>
          </div>
        )}

        {cargado && backups.length === 0 && (
          <div className="border-t border-gray-100 p-8 text-center">
            <CloudOff size={32} className="text-gray-300 mx-auto mb-2" />
            <p className="text-sm text-gray-400">Sin backups disponibles</p>
          </div>
        )}
      </div>

      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      {/* SECCIÃ“N 2: COPIAS DE SEGURIDAD MANUAL     */}
      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <button
          onClick={() => setSeccionAbierta(seccionAbierta === 'copias' ? 'backups' : 'copias')}
          className="w-full flex items-center justify-between px-6 py-4 hover:bg-gray-50/50 transition-all"
        >
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-amber-100 rounded-lg flex items-center justify-center">
              <FileDown size={16} className="text-amber-600" />
            </div>
            <div className="text-left">
              <h3 className="font-bold text-gray-800">Copias de Seguridad</h3>
              <p className="text-xs text-gray-500">Generar respaldo completo o seleccionar tablas especÃ­ficas</p>
            </div>
          </div>
          {seccionAbierta === 'copias' ? <ChevronUp size={18} className="text-gray-400" /> : <ChevronDown size={18} className="text-gray-400" />}
        </button>

        {seccionAbierta === 'copias' && (
          <div className="border-t border-gray-100 p-6 space-y-6">
            {/* Respaldo completo */}
            <div className="flex items-center justify-between p-4 bg-purple-50/50 rounded-xl border border-purple-100">
              <div>
                <h4 className="font-semibold text-gray-800">Respaldo completo</h4>
                <p className="text-xs text-gray-500 mt-0.5">Ejecuta pg_dump contra Neon vÃ­a GitHub Actions (21 tablas, 3 esquemas)</p>
              </div>
              <button
                onClick={generarRespaldo}
                disabled={generando}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                  generando ? 'bg-gray-200 text-gray-400' : 'bg-gradient-to-r from-[#2d1b4e] to-[#3a2260] text-white hover:shadow-lg hover:shadow-purple-500/20'
                }`}
              >
                {generando ? <RefreshCw size={16} className="animate-spin" /> : <Play size={16} />}
                {generando ? 'Generando...' : 'Generar ahora'}
              </button>
            </div>

            {/* Respaldo selectivo */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h4 className="font-semibold text-gray-800">Respaldo selectivo por tablas</h4>
                <button
                  onClick={seleccionarTodas}
                  className="text-xs text-purple-600 hover:text-purple-800 font-medium"
                >
                  {tablasSeleccionadas.length === tablas.length ? 'Deseleccionar todas' : 'Seleccionar todas'}
                </button>
              </div>

              {cargandoTablas ? (
                <div className="flex items-center justify-center py-8">
                  <RefreshCw size={20} className="animate-spin text-gray-400" />
                </div>
              ) : tablas.length > 0 ? (
                <>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 max-h-[280px] overflow-y-auto pr-1">
                    {tablas.map((t) => {
                      const selected = tablasSeleccionadas.includes(t.nombre);
                      return (
                        <button
                          key={t.nombre}
                          onClick={() => toggleTabla(t.nombre)}
                          className={`flex items-center gap-2 px-3 py-2.5 rounded-xl text-left transition-all border ${
                            selected
                              ? 'bg-purple-50 border-purple-300 text-purple-800'
                              : 'bg-white border-gray-200 text-gray-600 hover:border-purple-200 hover:bg-purple-50/30'
                          }`}
                        >
                          {selected ? <CheckSquare size={14} className="text-purple-600 flex-shrink-0" /> : <Square size={14} className="text-gray-400 flex-shrink-0" />}
                          <div className="min-w-0">
                            <p className="text-xs font-medium truncate">{t.nombre}</p>
                            <p className="text-[10px] text-gray-400">{t.registros} reg.</p>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-100">
                    <p className="text-xs text-gray-500">
                      {tablasSeleccionadas.length} de {tablas.length} tablas seleccionadas
                    </p>
                    <button
                      onClick={generarBackupSelectivo}
                      disabled={tablasSeleccionadas.length === 0 || generandoSelectivo}
                      className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
                        tablasSeleccionadas.length === 0 || generandoSelectivo
                          ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                          : 'bg-amber-500 text-white hover:bg-amber-600 hover:shadow-lg'
                      }`}
                    >
                      {generandoSelectivo ? <RefreshCw size={14} className="animate-spin" /> : <FileDown size={14} />}
                      {generandoSelectivo ? 'Generando...' : 'Descargar .sql'}
                    </button>
                  </div>
                </>
              ) : (
                <p className="text-sm text-gray-400 text-center py-4">Cargando tablas...</p>
              )}
            </div>
          </div>
        )}
      </div>

      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      {/* SECCIÃ“N 3: RESTAURAR                      */}
      {/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <button
          onClick={() => setSeccionAbierta(seccionAbierta === 'restaurar' ? 'backups' : 'restaurar')}
          className="w-full flex items-center justify-between px-6 py-4 hover:bg-gray-50/50 transition-all"
        >
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center">
              <UploadCloud size={16} className="text-green-600" />
            </div>
            <div className="text-left">
              <h3 className="font-bold text-gray-800">Restaurar Backup</h3>
              <p className="text-xs text-gray-500">Subir un archivo .sql y ejecutarlo contra la base de datos</p>
            </div>
          </div>
          {seccionAbierta === 'restaurar' ? <ChevronUp size={18} className="text-gray-400" /> : <ChevronDown size={18} className="text-gray-400" />}
        </button>

        {seccionAbierta === 'restaurar' && (
          <div className="border-t border-gray-100 p-6 space-y-4">
            {/* Warning */}
            <div className="flex items-start gap-3 p-4 bg-amber-50 border border-amber-200 rounded-xl">
              <AlertTriangle size={18} className="text-amber-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-amber-800">PrecauciÃ³n</p>
                <p className="text-xs text-amber-700 mt-0.5">
                  La restauraciÃ³n ejecuta SQL directamente en la base de datos de producciÃ³n. Se recomienda generar un backup antes de restaurar. No se permiten comandos DROP DATABASE ni DROP SCHEMA.
                </p>
              </div>
            </div>

            {/* Upload zone */}
            <label className={`block border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all ${
              nombreArchivo ? 'border-green-300 bg-green-50' : 'border-gray-200 bg-gray-50 hover:border-purple-300 hover:bg-purple-50/30'
            }`}>
              <input type="file" accept=".sql" onChange={handleFileUpload} className="hidden" />
              {nombreArchivo ? (
                <>
                  <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-3">
                    <Check size={24} className="text-green-600" />
                  </div>
                  <p className="text-sm font-semibold text-green-700">{nombreArchivo}</p>
                  <p className="text-xs text-green-600 mt-1">{(archivoSQL.length / 1024).toFixed(1)} KB â€” Listo para restaurar</p>
                  <p className="text-xs text-gray-400 mt-2">Clic para cambiar archivo</p>
                </>
              ) : (
                <>
                  <Upload size={32} className="mx-auto text-gray-400 mb-2" />
                  <p className="text-sm font-medium text-gray-600">Arrastra un archivo .sql aquÃ­</p>
                  <p className="text-xs text-gray-400 mt-1">o haz clic para buscar</p>
                </>
              )}
            </label>

            {/* BotÃ³n restaurar */}
            {nombreArchivo && (
              <div className="flex items-center justify-between pt-2">
                <button
                  onClick={() => { setArchivoSQL(''); setNombreArchivo(''); setConfirmarRestaurar(false); }}
                  className="text-sm text-gray-500 hover:text-gray-700"
                >
                  Cancelar
                </button>

                {confirmarRestaurar ? (
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-red-600 font-medium">Â¿EstÃ¡s seguro?</span>
                    <button
                      onClick={restaurarBackup}
                      disabled={restaurando}
                      className="flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-red-500 rounded-xl hover:bg-red-600 disabled:opacity-50"
                    >
                      {restaurando ? <RefreshCw size={14} className="animate-spin" /> : <Check size={14} />}
                      {restaurando ? 'Restaurando...' : 'SÃ­, restaurar'}
                    </button>
                    <button
                      onClick={() => setConfirmarRestaurar(false)}
                      className="px-3 py-2 text-sm text-gray-600 bg-gray-100 rounded-xl hover:bg-gray-200"
                    >
                      No
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => setConfirmarRestaurar(true)}
                    className="flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-green-600 rounded-xl hover:bg-green-700 hover:shadow-lg transition-all"
                  >
                    <UploadCloud size={16} /> Restaurar backup
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 animate-fade-in-up">
          <div className={`flex items-center gap-3 px-5 py-3 rounded-xl shadow-lg border ${
            toast.tipo === 'exito' ? 'bg-green-50 border-green-200 text-green-800' : 'bg-red-50 border-red-200 text-red-800'
          }`}>
            {toast.tipo === 'exito' ? <Check size={18} className="text-green-600" /> : <AlertCircle size={18} className="text-red-600" />}
            <p className="text-sm font-medium">{toast.msg}</p>
            <button onClick={() => setToast(null)} className="ml-2 text-gray-400 hover:text-gray-600"><X size={14} /></button>
          </div>
        </div>
      )}
    </div>
  );
}