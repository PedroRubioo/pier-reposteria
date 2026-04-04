import React, { useState, useCallback, useEffect } from 'react';
import {
  Palette, Check, AlertTriangle, Image, Eye, X, Sparkles,
  Sun, Snowflake, Heart, Leaf, Star, Moon, Gift, ArrowUp, ArrowDown, Loader2
} from 'lucide-react';

type Seccion = 'carrusel' | 'temas' | 'banners';

interface SlideCarrusel { id: number; titulo: string; subtitulo: string; cta: string; imagen: string; activo: boolean; orden: number; }
interface Tema { id: string; nombre: string; descripcion: string; icono: typeof Sun; colores: { primario: string; secundario: string; acento: string }; preview: string; activo: boolean; }
interface BannerPromo { id: number; titulo: string; texto: string; tipo: 'hero' | 'lateral' | 'footer'; activo: boolean; }

const API_URL = import.meta.env.VITE_API_URL ||
  (window.location.hostname === 'localhost'
    ? 'http://localhost:5000/api'
    : 'https://pier-reposteria-backend.onrender.com/api');

const getHeaders = () => ({
  'Authorization': `Bearer ${localStorage.getItem('pierreposteria_token')}`,
  'Content-Type': 'application/json',
});

const slidesInicial: SlideCarrusel[] = [
  { id: 1, titulo: 'Endulzando momentos', subtitulo: 'Repostería artesanal hecha con amor en Huejutla', cta: 'Ver catálogo', imagen: '/images/hero-1.jpg', activo: true, orden: 1 },
  { id: 2, titulo: 'Nuevos sabores de temporada', subtitulo: 'Descubre nuestra colección especial', cta: 'Explorar', imagen: '/images/hero-2.jpg', activo: true, orden: 2 },
  { id: 3, titulo: 'Pedidos en línea', subtitulo: 'Paga online, recoge en sucursal', cta: 'Hacer pedido', imagen: '/images/hero-3.jpg', activo: true, orden: 3 },
  { id: 4, titulo: 'Cheesecakes artesanales', subtitulo: 'Los mejores cheesecakes de la Huasteca', cta: 'Ver cheesecakes', imagen: '/images/hero-4.jpg', activo: false, orden: 4 },
];

const temasInicial: Tema[] = [
  { id: 'normal', nombre: 'Normal', descripcion: 'Diseño base del sitio con colores de marca', icono: Star,
    colores: { primario: '#6b7c3e', secundario: '#d4a574', acento: '#f5f1ed' }, preview: 'bg-gradient-to-br from-[#6b7c3e] to-[#d4a574]', activo: true },
  { id: 'san-valentin', nombre: 'San Valentín', descripcion: 'Tonos rosados y rojos con corazones', icono: Heart,
    colores: { primario: '#e91e63', secundario: '#f48fb1', acento: '#fce4ec' }, preview: 'bg-gradient-to-br from-[#e91e63] to-[#f48fb1]', activo: false },
  { id: 'primavera', nombre: 'Primavera', descripcion: 'Colores frescos y florales', icono: Leaf,
    colores: { primario: '#4caf50', secundario: '#81c784', acento: '#e8f5e9' }, preview: 'bg-gradient-to-br from-[#4caf50] to-[#81c784]', activo: false },
  { id: 'dia-madres', nombre: 'Día de las Madres', descripcion: 'Tonos cálidos y elegantes', icono: Heart,
    colores: { primario: '#9c27b0', secundario: '#ce93d8', acento: '#f3e5f5' }, preview: 'bg-gradient-to-br from-[#9c27b0] to-[#ce93d8]', activo: false },
  { id: 'verano', nombre: 'Verano', descripcion: 'Colores tropicales vibrantes', icono: Sun,
    colores: { primario: '#ff9800', secundario: '#ffcc02', acento: '#fff8e1' }, preview: 'bg-gradient-to-br from-[#ff9800] to-[#ffcc02]', activo: false },
  { id: 'dia-muertos', nombre: 'Día de Muertos', descripcion: 'Naranjas, morados y cempasúchil', icono: Moon,
    colores: { primario: '#ff6f00', secundario: '#7b1fa2', acento: '#fbe9e7' }, preview: 'bg-gradient-to-br from-[#ff6f00] to-[#7b1fa2]', activo: false },
  { id: 'navidad', nombre: 'Navidad', descripcion: 'Rojo, verde y dorado festivo', icono: Gift,
    colores: { primario: '#c62828', secundario: '#2e7d32', acento: '#ffecb3' }, preview: 'bg-gradient-to-br from-[#c62828] to-[#2e7d32]', activo: false },
  { id: 'invierno', nombre: 'Invierno', descripcion: 'Tonos fríos y acogedores', icono: Snowflake,
    colores: { primario: '#1565c0', secundario: '#90caf9', acento: '#e3f2fd' }, preview: 'bg-gradient-to-br from-[#1565c0] to-[#90caf9]', activo: false },
];

const bannersInicial: BannerPromo[] = [
  { id: 1, titulo: '¡Envío gratis en tu primer pedido!', texto: 'Regístrate y obtén envío gratis en tu primera compra.', tipo: 'hero', activo: true },
  { id: 2, titulo: 'Código: TRESLECHES20', texto: '20% de descuento en todos los Tres Leches.', tipo: 'lateral', activo: true },
  { id: 3, titulo: 'Recoge en sucursal', texto: 'Haz tu pedido online y recoge cuando quieras.', tipo: 'footer', activo: true },
];

interface ConfiguracionResponse {
  success: boolean;
  seccion: string;
  configuracion: {
    slides?: string;
    banners?: string;
    tema_activo?: string;
  };
}

const guardarConfiguracion = async (clave: string, valor: SlideCarrusel[] | BannerPromo[] | string): Promise<boolean> => {
  try {
    const res = await fetch(`${API_URL}/configuracion`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify({ seccion: 'personalizacion', clave, valor }),
    });
    return res.ok;
  } catch {
    return false;
  }
};

const PersonalizacionSitio: React.FC = () => {
  const [seccion, setSeccion] = useState<Seccion>('carrusel');
  const [slides, setSlides] = useState<SlideCarrusel[]>(slidesInicial);
  const [temas, setTemas] = useState<Tema[]>(temasInicial);
  const [banners, setBanners] = useState<BannerPromo[]>(bannersInicial);
  const [editandoSlide, setEditandoSlide] = useState<SlideCarrusel | null>(null);
  const [previewTema, setPreviewTema] = useState<Tema | null>(null);
  const [toast, setToast] = useState<{ msg: string; tipo: 'exito' | 'error' } | null>(null);
  const [cargando, setCargando] = useState(true);

  const mostrarToast = useCallback((m: string, t: 'exito' | 'error') => { setToast({ msg: m, tipo: t }); setTimeout(() => setToast(null), 3000); }, []);

  // Fetch initial configuration from API
  useEffect(() => {
    const cargarConfiguracion = async () => {
      try {
        const res = await fetch(`${API_URL}/configuracion/personalizacion`, {
          headers: getHeaders(),
        });
        if (!res.ok) throw new Error('Error al cargar configuración');

        const data: ConfiguracionResponse = await res.json();
        if (data.success && data.configuracion) {
          const config = data.configuracion;

          // Parse slides
          if (config.slides) {
            try {
              const parsedSlides: SlideCarrusel[] = typeof config.slides === 'string'
                ? JSON.parse(config.slides)
                : config.slides;
              if (Array.isArray(parsedSlides) && parsedSlides.length > 0) {
                setSlides(parsedSlides);
              }
            } catch {
              // Use defaults on parse error
            }
          }

          // Parse banners
          if (config.banners) {
            try {
              const parsedBanners: BannerPromo[] = typeof config.banners === 'string'
                ? JSON.parse(config.banners)
                : config.banners;
              if (Array.isArray(parsedBanners) && parsedBanners.length > 0) {
                setBanners(parsedBanners);
              }
            } catch {
              // Use defaults on parse error
            }
          }

          // Set active theme
          if (config.tema_activo) {
            const temaActivoId = typeof config.tema_activo === 'string'
              ? config.tema_activo
              : String(config.tema_activo);
            setTemas(prev => prev.map(t => ({ ...t, activo: t.id === temaActivoId })));
          }
        }
      } catch {
        // Silently use defaults if API fails
      } finally {
        setCargando(false);
      }
    };

    cargarConfiguracion();
  }, []);

  const temaActivo = temas.find(t => t.activo);

  const activarTema = async (id: string) => {
    setTemas(prev => prev.map(t => ({ ...t, activo: t.id === id })));
    const tema = temasInicial.find(t => t.id === id);

    const ok = await guardarConfiguracion('tema_activo', id);
    if (ok) {
      mostrarToast(`Tema "${tema?.nombre}" activado`, 'exito');
    } else {
      mostrarToast('Error al guardar el tema', 'error');
    }
  };

  const moverSlide = async (id: number, dir: 'up' | 'down') => {
    let nuevosSlides: SlideCarrusel[] = [];
    setSlides(prev => {
      const sorted = [...prev].sort((a, b) => a.orden - b.orden);
      const idx = sorted.findIndex(s => s.id === id);
      if ((dir === 'up' && idx === 0) || (dir === 'down' && idx === sorted.length - 1)) return prev;
      const swapIdx = dir === 'up' ? idx - 1 : idx + 1;
      const updated = sorted.map((s, i) => {
        if (i === idx) return { ...s, orden: sorted[swapIdx].orden };
        if (i === swapIdx) return { ...s, orden: sorted[idx].orden };
        return s;
      });
      nuevosSlides = updated;
      return updated;
    });

    if (nuevosSlides.length > 0) {
      const ok = await guardarConfiguracion('slides', nuevosSlides);
      if (!ok) mostrarToast('Error al guardar orden de slides', 'error');
    }
  };

  const toggleSlide = async (id: number) => {
    let nuevosSlides: SlideCarrusel[] = [];
    setSlides(prev => {
      const updated = prev.map(x => x.id === id ? { ...x, activo: !x.activo } : x);
      nuevosSlides = updated;
      return updated;
    });

    const ok = await guardarConfiguracion('slides', nuevosSlides);
    if (!ok) mostrarToast('Error al guardar cambios del slide', 'error');
  };

  const guardarSlide = async () => {
    if (!editandoSlide) return;
    const nuevosSlides = slides.map(s => s.id === editandoSlide.id ? editandoSlide : s);
    setSlides(nuevosSlides);
    setEditandoSlide(null);

    const ok = await guardarConfiguracion('slides', nuevosSlides);
    if (ok) {
      mostrarToast('Slide actualizado', 'exito');
    } else {
      mostrarToast('Error al guardar el slide', 'error');
    }
  };

  const toggleBanner = async (id: number) => {
    let nuevosBanners: BannerPromo[] = [];
    setBanners(prev => {
      const updated = prev.map(x => x.id === id ? { ...x, activo: !x.activo } : x);
      nuevosBanners = updated;
      return updated;
    });

    const ok = await guardarConfiguracion('banners', nuevosBanners);
    if (!ok) mostrarToast('Error al guardar cambios del banner', 'error');
  };

  if (cargando) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="flex flex-col items-center gap-3">
          <Loader2 size={36} className="text-[#2d1b4e] animate-spin" />
          <p className="text-sm text-gray-500">Cargando configuración...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-800">Personalización del Sitio</h2>
        <p className="text-sm text-gray-500 mt-1">Modifica el aspecto visual de la página pública</p>
      </div>

      {/* Tema activo indicator */}
      {temaActivo && (
        <div className="flex items-center gap-3 bg-white border border-gray-100 rounded-xl p-3 shadow-sm">
          <div className={`w-8 h-8 rounded-lg ${temaActivo.preview}`} />
          <p className="text-sm text-gray-700">Tema activo: <span className="font-bold">{temaActivo.nombre}</span></p>
          <div className="flex items-center gap-2 ml-auto">
            <div className="w-4 h-4 rounded-full border" style={{ backgroundColor: temaActivo.colores.primario }} />
            <div className="w-4 h-4 rounded-full border" style={{ backgroundColor: temaActivo.colores.secundario }} />
            <div className="w-4 h-4 rounded-full border" style={{ backgroundColor: temaActivo.colores.acento }} />
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="flex items-center gap-1 bg-white border border-gray-200 rounded-xl p-1 shadow-sm">
        {([
          { key: 'carrusel' as const, label: 'Carrusel Hero', icon: Image },
          { key: 'temas' as const, label: 'Temas por Temporada', icon: Palette },
          { key: 'banners' as const, label: 'Banners', icon: Sparkles },
        ]).map(s => (
          <button key={s.key} onClick={() => setSeccion(s.key)}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all flex-1 justify-center ${seccion === s.key ? 'bg-[#2d1b4e] text-white' : 'text-gray-600 hover:bg-gray-100'}`}>
            <s.icon size={16} />{s.label}
          </button>
        ))}
      </div>

      {/* Carrusel */}
      {seccion === 'carrusel' && (
        <div className="space-y-3">
          <p className="text-xs text-gray-400">Arrastra para reordenar los slides del carrusel 3D de la página de inicio.</p>
          {[...slides].sort((a, b) => a.orden - b.orden).map(s => (
            <div key={s.id} className={`bg-white rounded-xl border shadow-sm p-4 ${s.activo ? 'border-gray-100' : 'border-gray-200 opacity-60'}`}>
              <div className="flex items-center gap-4">
                <div className="flex flex-col gap-1">
                  <button onClick={() => moverSlide(s.id, 'up')} className="p-1 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded"><ArrowUp size={14} /></button>
                  <button onClick={() => moverSlide(s.id, 'down')} className="p-1 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded"><ArrowDown size={14} /></button>
                </div>
                <div className="w-20 h-14 bg-gray-100 rounded-lg flex items-center justify-center flex-shrink-0">
                  <Image size={20} className="text-gray-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-gray-800">{s.titulo}</p>
                  <p className="text-xs text-gray-400 truncate">{s.subtitulo}</p>
                  <p className="text-[10px] text-purple-500 mt-0.5">CTA: "{s.cta}" · {s.imagen}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button onClick={() => setEditandoSlide({...s})} className="text-xs text-purple-600 hover:bg-purple-50 px-3 py-1.5 rounded-lg font-medium">Editar</button>
                  <button onClick={() => toggleSlide(s.id)}
                    className={`text-xs px-3 py-1.5 rounded-lg font-medium ${s.activo ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                    {s.activo ? 'Activo' : 'Inactivo'}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Temas */}
      {seccion === 'temas' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {temas.map(t => {
            const Icon = t.icono;
            return (
              <div key={t.id} className={`bg-white rounded-xl border-2 shadow-sm overflow-hidden transition-all cursor-pointer hover:shadow-md ${t.activo ? 'border-purple-400 ring-2 ring-purple-100' : 'border-gray-100'}`}>
                <div className={`h-20 ${t.preview} flex items-center justify-center`}>
                  <Icon size={32} className="text-white drop-shadow-lg" />
                </div>
                <div className="p-4">
                  <div className="flex items-center justify-between mb-1">
                    <h4 className="text-sm font-bold text-gray-800">{t.nombre}</h4>
                    {t.activo && <span className="text-[10px] bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full font-semibold">Activo</span>}
                  </div>
                  <p className="text-xs text-gray-400 mb-3">{t.descripcion}</p>
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-5 h-5 rounded-full border-2 border-white shadow" style={{ backgroundColor: t.colores.primario }} />
                    <div className="w-5 h-5 rounded-full border-2 border-white shadow" style={{ backgroundColor: t.colores.secundario }} />
                    <div className="w-5 h-5 rounded-full border-2 border-white shadow" style={{ backgroundColor: t.colores.acento }} />
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => setPreviewTema(t)} className="flex-1 text-xs px-3 py-2 bg-gray-100 text-gray-600 rounded-lg font-medium hover:bg-gray-200">
                      <Eye size={12} className="inline mr-1" />Preview
                    </button>
                    {!t.activo && (
                      <button onClick={() => activarTema(t.id)} className="flex-1 text-xs px-3 py-2 bg-[#2d1b4e] text-white rounded-lg font-medium hover:bg-[#3a2260]">Activar</button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Banners */}
      {seccion === 'banners' && (
        <div className="space-y-3">
          {banners.map(b => (
            <div key={b.id} className={`bg-white rounded-xl border shadow-sm p-5 ${b.activo ? 'border-gray-100' : 'border-gray-200 opacity-60'}`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${b.tipo === 'hero' ? 'bg-blue-50 text-blue-700' : b.tipo === 'lateral' ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-600'}`}>{b.tipo}</span>
                  <div><p className="text-sm font-semibold text-gray-800">{b.titulo}</p><p className="text-xs text-gray-400">{b.texto}</p></div>
                </div>
                <button onClick={() => toggleBanner(b.id)}
                  className={`text-xs px-3 py-1.5 rounded-lg font-medium ${b.activo ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                  {b.activo ? 'Activo' : 'Inactivo'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal editar slide */}
      {editandoSlide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setEditandoSlide(null)} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-gray-800">Editar Slide #{editandoSlide.orden}</h3>
              <button onClick={() => setEditandoSlide(null)} className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg"><X size={18} /></button>
            </div>
            <div className="space-y-4">
              <div><label className="block text-sm font-semibold text-gray-700 mb-1">Título</label>
                <input type="text" value={editandoSlide.titulo} onChange={(e) => setEditandoSlide(p => p ? { ...p, titulo: e.target.value } : p)}
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-purple-500" /></div>
              <div><label className="block text-sm font-semibold text-gray-700 mb-1">Subtítulo</label>
                <input type="text" value={editandoSlide.subtitulo} onChange={(e) => setEditandoSlide(p => p ? { ...p, subtitulo: e.target.value } : p)}
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-purple-500" /></div>
              <div><label className="block text-sm font-semibold text-gray-700 mb-1">Texto del botón (CTA)</label>
                <input type="text" value={editandoSlide.cta} onChange={(e) => setEditandoSlide(p => p ? { ...p, cta: e.target.value } : p)}
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-purple-500" /></div>
              <div><label className="block text-sm font-semibold text-gray-700 mb-1">Ruta de imagen</label>
                <input type="text" value={editandoSlide.imagen} onChange={(e) => setEditandoSlide(p => p ? { ...p, imagen: e.target.value } : p)}
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-purple-500" /></div>
            </div>
            <div className="flex gap-3 mt-6">
              <button onClick={() => setEditandoSlide(null)} className="flex-1 px-4 py-2.5 text-sm font-medium text-gray-700 bg-gray-100 rounded-xl hover:bg-gray-200">Cancelar</button>
              <button onClick={guardarSlide} className="flex-1 px-4 py-2.5 text-sm font-medium text-white bg-[#2d1b4e] rounded-xl hover:bg-[#3a2260]">Guardar</button>
            </div>
          </div>
        </div>
      )}

      {/* Modal preview tema */}
      {previewTema && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setPreviewTema(null)} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden">
            <div className={`h-32 ${previewTema.preview} flex items-center justify-center`}>
              <div className="text-center text-white">
                <previewTema.icono size={36} className="mx-auto mb-2 drop-shadow" />
                <h3 className="text-xl font-bold drop-shadow">{previewTema.nombre}</h3>
              </div>
            </div>
            <div className="p-6">
              <p className="text-sm text-gray-600 mb-4">{previewTema.descripcion}</p>
              <div className="flex items-center gap-3 mb-4">
                <div className="flex-1 p-3 rounded-xl text-center text-white text-xs font-bold" style={{ backgroundColor: previewTema.colores.primario }}>Primario</div>
                <div className="flex-1 p-3 rounded-xl text-center text-white text-xs font-bold" style={{ backgroundColor: previewTema.colores.secundario }}>Secundario</div>
                <div className="flex-1 p-3 rounded-xl text-center text-xs font-bold border" style={{ backgroundColor: previewTema.colores.acento }}>Acento</div>
              </div>
              <p className="text-[10px] text-gray-400 mb-4">Al activar este tema se cambiarán los colores y elementos decorativos de todo el sitio público.</p>
              <div className="flex gap-3">
                <button onClick={() => setPreviewTema(null)} className="flex-1 px-4 py-2.5 text-sm font-medium text-gray-700 bg-gray-100 rounded-xl hover:bg-gray-200">Cerrar</button>
                {!previewTema.activo && (
                  <button onClick={() => { activarTema(previewTema.id); setPreviewTema(null); }}
                    className="flex-1 px-4 py-2.5 text-sm font-medium text-white bg-[#2d1b4e] rounded-xl hover:bg-[#3a2260]">Activar tema</button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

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

export default PersonalizacionSitio;
