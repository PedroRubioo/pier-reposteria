import { useState, useEffect, useCallback, useRef } from 'react';
import { Images, Upload, Trash2, Check, AlertCircle, ImagePlus, Loader2 } from 'lucide-react';
import EncabezadoPagina from '../../components/admin/EncabezadoPagina';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

// Galería del local que se muestra en la página pública "Conócenos"
// (carrusel cinematográfico) y la imagen de fondo de esa sección.
// Las fotos se suben a Cloudinary y las URLs se guardan en la
// configuración del sitio (sección "nosotros").

interface FotoLocal {
  url: string;
  public_id?: string;
}

const GaleriaLocal = () => {
  const [galeria, setGaleria] = useState<FotoLocal[]>([]);
  const [fondo, setFondo] = useState<FotoLocal | null>(null);
  const [cargando, setCargando] = useState(true);
  const [subiendo, setSubiendo] = useState(false);
  const [subiendoFondo, setSubiendoFondo] = useState(false);
  const [toast, setToast] = useState<{ msg: string; tipo: 'exito' | 'error' } | null>(null);
  const inputGaleriaRef = useRef<HTMLInputElement>(null);
  const inputFondoRef = useRef<HTMLInputElement>(null);

  const token = () => localStorage.getItem('pierreposteria_token');

  const mostrarToast = (msg: string, tipo: 'exito' | 'error') => {
    setToast({ msg, tipo });
    setTimeout(() => setToast(null), 3000);
  };

  useEffect(() => {
    // Con token: el service worker no guarda en caché las peticiones
    // autenticadas. Agregar o quitar fotos reescribe la lista completa, así
    // que debe partir siempre de la versión actual del servidor.
    fetch(`${API_URL}/api/configuracion/nosotros`, { headers: { 'Authorization': `Bearer ${localStorage.getItem('pierreposteria_token')}` } })
      .then(r => r.json())
      .then(data => {
        if (data.success && data.config) {
          try {
            const cruda = data.config.galeria_local;
            const lista = typeof cruda === 'string' ? JSON.parse(cruda) : cruda;
            if (Array.isArray(lista)) {
              setGaleria(lista.map((x: FotoLocal | string) => (typeof x === 'string' ? { url: x } : x)).filter(f => f.url));
            }
          } catch { /* galería vacía */ }
          const f = data.config.fondo_conocenos;
          if (typeof f === 'string' && f.startsWith('http')) setFondo({ url: f });
        }
      })
      .catch(() => mostrarToast('Error al cargar la galería', 'error'))
      .finally(() => setCargando(false));
  }, []);

  const guardarConfig = useCallback(async (clave: string, valor: string) => {
    const res = await fetch(`${API_URL}/api/configuracion`, {
      method: 'PUT',
      headers: { 'Authorization': `Bearer ${token()}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ seccion: 'nosotros', clave, valor }),
    });
    const data = await res.json();
    if (!data.success) throw new Error(data.message || 'No se pudo guardar');
  }, []);

  const subirImagen = async (archivo: File): Promise<FotoLocal> => {
    const form = new FormData();
    form.append('imagen', archivo);
    const res = await fetch(`${API_URL}/api/upload/imagen`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${token()}` },
      body: form,
    });
    const data = await res.json();
    const url = data.imagen?.url || data.url;
    if (!data.success || !url) throw new Error(data.message || 'Error al subir la imagen');
    return { url, public_id: data.imagen?.public_id || data.public_id };
  };

  const agregarFotos = async (archivos: FileList | null) => {
    if (!archivos || archivos.length === 0) return;
    setSubiendo(true);
    try {
      const nuevas: FotoLocal[] = [];
      for (const archivo of Array.from(archivos)) nuevas.push(await subirImagen(archivo));
      const lista = [...galeria, ...nuevas];
      await guardarConfig('galeria_local', JSON.stringify(lista));
      setGaleria(lista);
      mostrarToast(`${nuevas.length} foto${nuevas.length > 1 ? 's' : ''} agregada${nuevas.length > 1 ? 's' : ''} a Conócenos`, 'exito');
    } catch (e) {
      mostrarToast(e instanceof Error ? e.message : 'Error al subir', 'error');
    } finally {
      setSubiendo(false);
      if (inputGaleriaRef.current) inputGaleriaRef.current.value = '';
    }
  };

  const quitarFoto = async (indice: number) => {
    const foto = galeria[indice];
    const lista = galeria.filter((_, i) => i !== indice);
    try {
      await guardarConfig('galeria_local', JSON.stringify(lista));
      setGaleria(lista);
      mostrarToast('Foto eliminada de la galería', 'exito');
      if (foto.public_id) {
        fetch(`${API_URL}/api/upload/imagen`, {
          method: 'DELETE',
          headers: { 'Authorization': `Bearer ${token()}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ public_id: foto.public_id }),
        }).catch(() => {});
      }
    } catch (e) {
      mostrarToast(e instanceof Error ? e.message : 'Error al guardar', 'error');
    }
  };

  const cambiarFondo = async (archivos: FileList | null) => {
    if (!archivos || archivos.length === 0) return;
    setSubiendoFondo(true);
    try {
      const nueva = await subirImagen(archivos[0]);
      await guardarConfig('fondo_conocenos', nueva.url);
      setFondo(nueva);
      mostrarToast('Fondo de Conócenos actualizado', 'exito');
    } catch (e) {
      mostrarToast(e instanceof Error ? e.message : 'Error al subir', 'error');
    } finally {
      setSubiendoFondo(false);
      if (inputFondoRef.current) inputFondoRef.current.value = '';
    }
  };

  if (cargando) {
    return (
      <div className="space-y-6">
        <div className="h-16 esqueleto" />
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          <div className="h-40 esqueleto" /><div className="h-40 esqueleto" /><div className="h-40 esqueleto" /><div className="h-40 esqueleto" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <EncabezadoPagina
        titulo="Galería del Local"
        subtitulo="Las fotos que viven en la página Conócenos: el recorrido visual y el fondo de la sección"
        icono={Images}
        acento="bg-purple-100 text-purple-700"
        acciones={
          <label className={`flex items-center gap-2 px-4 py-2.5 bg-[#2d1b4e] text-white rounded-xl text-sm font-medium hover:bg-[#3a2260] transition-colors cursor-pointer presionable ${subiendo ? 'opacity-60 pointer-events-none' : ''}`}>
            {subiendo ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />} {subiendo ? 'Subiendo…' : 'Subir fotos'}
            <input ref={inputGaleriaRef} type="file" accept="image/*" multiple className="hidden" onChange={e => agregarFotos(e.target.files)} />
          </label>
        }
      />

      {/* Galería del recorrido */}
      <div className="tarjeta-admin p-5">
        <h3 className="font-bold text-gray-800 mb-1">Recorrido visual</h3>
        <p className="text-xs text-gray-500 mb-4">Estas fotos giran en la experiencia de Conócenos. Recomendado: fotos horizontales del local, 6 a 10 imágenes.</p>
        {galeria.length === 0 ? (
          <div className="text-center py-12">
            <ImagePlus size={44} className="mx-auto text-gray-300 mb-3" />
            <p className="text-sm text-gray-500 font-medium">Aún no hay fotos del local</p>
            <p className="text-xs text-gray-400 mt-1">Mientras no subas fotos, Conócenos muestra imágenes de relleno.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 lista-escalonada">
            {galeria.map((foto, i) => (
              <div key={foto.url} className="group relative rounded-xl overflow-hidden border border-gray-100 aspect-video bg-pier-arena">
                <img src={foto.url} alt={`Foto del local ${i + 1}`} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                <button onClick={() => quitarFoto(i)} title="Quitar de la galería"
                  className="absolute top-2 right-2 w-8 h-8 bg-white/90 hover:bg-red-50 text-red-500 rounded-lg flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow presionable">
                  <Trash2 size={15} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Fondo de la sección */}
      <div className="tarjeta-admin p-5">
        <div className="flex items-center justify-between flex-wrap gap-2 mb-1">
          <h3 className="font-bold text-gray-800">Fondo de «Visita Nuestro Local»</h3>
          <label className={`flex items-center gap-2 px-3 py-2 border border-gray-200 rounded-xl text-xs font-medium text-gray-700 hover:bg-gray-50 transition-colors cursor-pointer presionable ${subiendoFondo ? 'opacity-60 pointer-events-none' : ''}`}>
            {subiendoFondo ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />} {fondo ? 'Cambiar fondo' : 'Subir fondo'}
            <input ref={inputFondoRef} type="file" accept="image/*" className="hidden" onChange={e => cambiarFondo(e.target.files)} />
          </label>
        </div>
        <p className="text-xs text-gray-500 mb-4">La página la oscurece automáticamente para que el texto y las fotos se lean perfecto.</p>
        {fondo ? (
          <div className="relative rounded-xl overflow-hidden aspect-[3/1] max-w-2xl">
            <img src={fondo.url} alt="Fondo de Conócenos" className="w-full h-full object-cover" />
            <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
              <p className="text-white/90 text-sm font-medium">Así se verá, con el oscurecido aplicado</p>
            </div>
          </div>
        ) : (
          <p className="text-sm text-gray-400">Sin fondo configurado: se usa el degradado verde del tema.</p>
        )}
      </div>

      {toast && (
        <div className="fixed bottom-6 right-6 z-50 animate-fade-in-up">
          <div className={`flex items-center gap-3 px-5 py-3 rounded-xl shadow-lg border ${toast.tipo === 'exito' ? 'bg-green-50 border-green-200 text-green-800' : 'bg-red-50 border-red-200 text-red-800'}`}>
            {toast.tipo === 'exito' ? <Check size={18} className="text-green-600" /> : <AlertCircle size={18} className="text-red-600" />}
            <p className="text-sm font-medium">{toast.msg}</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default GaleriaLocal;
