import React, { useState, useCallback, useEffect } from 'react';
import {
  Palette, Check, AlertTriangle, Image, Eye, X, Sparkles,
  CalendarClock, ArrowUp, ArrowDown, Loader2
} from 'lucide-react';
import { CATALOGO_TEMAS, temaPorFecha, temaPorId, textoFechas, type Tema } from '../../temas/catalogo';

type Seccion = 'carrusel' | 'temas' | 'banners';

interface SlideCarrusel { id: number; titulo: string; subtitulo: string; cta: string; imagen: string; activo: boolean; orden: number; }
interface BannerPromo { id: number; titulo: string; texto: string; tipo: 'hero' | 'lateral' | 'footer'; activo: boolean; }

// Franja de preview con la paleta real del tema
const gradienteDe = (t: Tema) => `linear-gradient(135deg, ${t.colores.verde}, ${t.colores.dorado})`;

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const getHeaders = () => ({
  'Authorization': `Bearer ${localStorage.getItem('pierreposteria_token')}`,
  'Content-Type': 'application/json',
});

const slidesInicial: SlideCarrusel[] = [
  { id: 1, titulo: 'Endulzando momentos', subtitulo: 'ReposterÃ­a artesanal hecha con amor en Huejutla', cta: 'Ver catÃ¡logo', imagen: '/images/hero-1.jpg', activo: true, orden: 1 },
  { id: 2, titulo: 'Nuevos sabores de temporada', subtitulo: 'Descubre nuestra colecciÃ³n especial', cta: 'Explorar', imagen: '/images/hero-2.jpg', activo: true, orden: 2 },
  { id: 3, titulo: 'Pedidos en lÃ­nea', subtitulo: 'Paga online, recoge en sucursal', cta: 'Hacer pedido', imagen: '/images/hero-3.jpg', activo: true, orden: 3 },
  { id: 4, titulo: 'Cheesecakes artesanales', subtitulo: 'Los mejores cheesecakes de la Huasteca', cta: 'Ver cheesecakes', imagen: '/images/hero-4.jpg', activo: false, orden: 4 },
];

// El catÃ¡logo de temas vive en src/temas/catalogo.ts (Ãºnica fuente de verdad):
// aquÃ­ solo se elige cuÃ¡l estÃ¡ activo o si el sitio se viste solo por calendario.

const bannersInicial: BannerPromo[] = [
  { id: 1, titulo: 'Â¡EnvÃ­o gratis en tu primer pedido!', texto: 'RegÃ­strate y obtÃ©n envÃ­o gratis en tu primera compra.', tipo: 'hero', activo: true },
  { id: 2, titulo: 'CÃ³digo: TRESLECHES20', texto: '20% de descuento en todos los Tres Leches.', tipo: 'lateral', activo: true },
  { id: 3, titulo: 'Recoge en sucursal', texto: 'Haz tu pedido online y recoge cuando quieras.', tipo: 'footer', activo: true },
];

interface ConfiguracionResponse {
  success: boolean;
  configuracion: {
    slides?: string;
    banners?: string;
    tema_activo?: string;
    modo_auto?: string | boolean;
  };
}

// El backend guarda los valores con JSON.stringify: un string llega como '"navidad"'
const limpiarValor = (v: string) => v.replaceAll('"', '');

const guardarConfiguracion = async (clave: string, valor: SlideCarrusel[] | BannerPromo[] | string | boolean): Promise<boolean> => {
  try {
    const res = await fetch(`${API_URL}/api/configuracion`, {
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
  const [temaActivoId, setTemaActivoId] = useState('normal');
  const [modoAuto, setModoAuto] = useState(false);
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
        const res = await fetch(`${API_URL}/api/configuracion/personalizacion`, {
          headers: getHeaders(),
        });
        if (!res.ok) throw new Error('Error al cargar configuraciÃ³n');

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

          // Tema activo y modo automÃ¡tico
          if (config.tema_activo) {
            const id = limpiarValor(String(config.tema_activo));
            if (temaPorId(id)) setTemaActivoId(id);
          }
          setModoAuto(config.modo_auto === true || limpiarValor(String(config.modo_auto ?? '')) === 'true');
        }
      } catch {
        // Silently use defaults if API fails
      } finally {
        setCargando(false);
      }
    };

    cargarConfiguracion();
  }, []);

  const temaActivo = temaPorId(temaActivoId);
  const temaDeHoy = temaPorFecha();

  const activarTema = async (id: string) => {
    setTemaActivoId(id);
    const tema = temaPorId(id);
    // Elegir a mano apaga el modo automÃ¡tico (la elecciÃ³n manual manda)
    const okTema = await guardarConfiguracion('tema_activo', id);
    let okAuto = true;
    if (modoAuto) {
      setModoAuto(false);
      okAuto = await guardarConfiguracion('modo_auto', false);
    }
    if (okTema && okAuto) {
      mostrarToast(`Tema "${tema?.nombre}" activado: el sitio cambiarÃ¡ en menos de un minuto`, 'exito');
    } else {
      mostrarToast('Error al guardar el tema', 'error');
    }
  };

  const toggleModoAuto = async () => {
    const nuevo = !modoAuto;
    setModoAuto(nuevo);
    const ok = await guardarConfiguracion('modo_auto', nuevo);
    if (ok) {
      mostrarToast(nuevo
        ? `Modo automÃ¡tico activado: hoy corresponde "${temaDeHoy.nombre}"`
        : 'Modo automÃ¡tico desactivado: se usa el tema elegido a mano', 'exito');
    } else {
      setModoAuto(!nuevo);
      mostrarToast('Error al guardar el modo automÃ¡tico', 'error');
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
          <p className="text-sm text-gray-500">Cargando configuraciÃ³n...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-800">PersonalizaciÃ³n del Sitio</h2>
        <p className="text-sm text-gray-500 mt-1">Modifica el aspecto visual de la pÃ¡gina pÃºblica</p>
      </div>

      {/* Tema vigente */}
      {(() => {
        const vigente = modoAuto ? temaDeHoy : temaActivo;
        if (!vigente) return null;
        return (
          <div className="flex items-center gap-3 bg-white border border-gray-100 rounded-xl p-3 shadow-sm">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center text-lg" style={{ background: gradienteDe(vigente) }}>{vigente.emoji}</div>
            <p className="text-sm text-gray-700">
              {modoAuto ? <>AutomÃ¡tico por temporada Â· hoy viste: <span className="font-bold">{vigente.nombre}</span></> : <>Tema activo: <span className="font-bold">{vigente.nombre}</span></>}
            </p>
            <div className="flex items-center gap-2 ml-auto">
              <div className="w-4 h-4 rounded-full border" style={{ backgroundColor: vigente.colores.verde }} />
              <div className="w-4 h-4 rounded-full border" style={{ backgroundColor: vigente.colores.dorado }} />
              <div className="w-4 h-4 rounded-full border" style={{ backgroundColor: vigente.colores.arena }} />
            </div>
          </div>
        );
      })()}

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
          <p className="text-xs text-gray-400">Arrastra para reordenar los slides del carrusel 3D de la pÃ¡gina de inicio.</p>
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
                  <p className="text-[10px] text-purple-500 mt-0.5">CTA: "{s.cta}" Â· {s.imagen}</p>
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
        <div className="space-y-4">
          {/* Modo automÃ¡tico por calendario */}
          <div className={`flex items-center justify-between bg-white border-2 rounded-xl p-4 shadow-sm transition-colors ${modoAuto ? 'border-purple-300' : 'border-gray-100'}`}>
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${modoAuto ? 'bg-purple-100' : 'bg-gray-100'}`}>
                <CalendarClock size={20} className={modoAuto ? 'text-purple-600' : 'text-gray-400'} />
              </div>
              <div>
                <p className="text-sm font-bold text-gray-800">Cambiar automÃ¡ticamente por temporada</p>
                <p className="text-xs text-gray-500">
                  {modoAuto
                    ? <>El sitio se viste solo segÃºn el calendario Â· hoy: <span className="font-semibold">{temaDeHoy.emoji} {temaDeHoy.nombre}</span></>
                    : 'Apagado: se usa el tema que elijas a mano'}
                </p>
              </div>
            </div>
            <button onClick={toggleModoAuto}
              className={`relative w-12 h-7 rounded-full transition-colors flex-shrink-0 ${modoAuto ? 'bg-purple-500' : 'bg-gray-300'}`}>
              <span className="absolute top-1 w-5 h-5 bg-white rounded-full shadow transition-all" style={{ left: modoAuto ? '26px' : '4px' }} />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {CATALOGO_TEMAS.map(t => {
              const activo = !modoAuto && t.id === temaActivoId;
              const esElDeHoy = modoAuto && t.id === temaDeHoy.id;
              return (
                <div key={t.id} className={`bg-white rounded-xl border-2 shadow-sm overflow-hidden transition-all hover:shadow-md hover:-translate-y-0.5 duration-200 ${activo || esElDeHoy ? 'border-purple-400 ring-2 ring-purple-100' : 'border-gray-100'}`}>
                  <div className="h-20 flex items-center justify-center text-4xl" style={{ background: gradienteDe(t) }}>
                    <span className="drop-shadow-lg">{t.emoji}</span>
                  </div>
                  <div className="p-4">
                    <div className="flex items-center justify-between mb-1">
                      <h4 className="text-sm font-bold text-gray-800">{t.nombre}</h4>
                      {activo && <span className="text-[10px] bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full font-semibold">Activo</span>}
                      {esElDeHoy && <span className="text-[10px] bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full font-semibold">Hoy</span>}
                    </div>
                    <p className="text-xs text-gray-400 mb-1.5">{t.descripcion}</p>
                    <p className="text-[10px] text-purple-500 font-medium mb-3 flex items-center gap-1"><CalendarClock size={10} /> {textoFechas(t)}</p>
                    <div className="flex items-center gap-2 mb-3">
                      <div className="w-5 h-5 rounded-full border-2 border-white shadow" style={{ backgroundColor: t.colores.verde }} />
                      <div className="w-5 h-5 rounded-full border-2 border-white shadow" style={{ backgroundColor: t.colores.dorado }} />
                      <div className="w-5 h-5 rounded-full border-2 border-white shadow" style={{ backgroundColor: t.colores.arena }} />
                    </div>
                    <div className="flex gap-2">
                      <button onClick={() => setPreviewTema(t)} className="flex-1 text-xs px-3 py-2 bg-gray-100 text-gray-600 rounded-lg font-medium hover:bg-gray-200">
                        <Eye size={12} className="inline mr-1" />Preview
                      </button>
                      {!activo && (
                        <button onClick={() => activarTema(t.id)} className="flex-1 text-xs px-3 py-2 bg-[#2d1b4e] text-white rounded-lg font-medium hover:bg-[#3a2260]">Activar</button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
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
              <div><label className="block text-sm font-semibold text-gray-700 mb-1">TÃ­tulo</label>
                <input type="text" value={editandoSlide.titulo} onChange={(e) => setEditandoSlide(p => p ? { ...p, titulo: e.target.value } : p)}
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-purple-500" /></div>
              <div><label className="block text-sm font-semibold text-gray-700 mb-1">SubtÃ­tulo</label>
                <input type="text" value={editandoSlide.subtitulo} onChange={(e) => setEditandoSlide(p => p ? { ...p, subtitulo: e.target.value } : p)}
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-purple-500" /></div>
              <div><label className="block text-sm font-semibold text-gray-700 mb-1">Texto del botÃ³n (CTA)</label>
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
            <div className="h-32 flex items-center justify-center" style={{ background: gradienteDe(previewTema) }}>
              <div className="text-center text-white">
                <span className="text-4xl block mb-1 drop-shadow">{previewTema.emoji}</span>
                <h3 className="text-xl font-bold drop-shadow">{previewTema.nombre}</h3>
              </div>
            </div>
            <div className="p-6">
              <p className="text-sm text-gray-600 mb-1">{previewTema.descripcion}</p>
              <p className="text-xs text-purple-500 font-medium mb-4 flex items-center gap-1"><CalendarClock size={12} /> Temporada: {textoFechas(previewTema)}</p>
              <div className="flex items-center gap-3 mb-4">
                <div className="flex-1 p-3 rounded-xl text-center text-white text-xs font-bold" style={{ backgroundColor: previewTema.colores.verde }}>Primario</div>
                <div className="flex-1 p-3 rounded-xl text-center text-white text-xs font-bold" style={{ backgroundColor: previewTema.colores.dorado }}>Acento</div>
                <div className="flex-1 p-3 rounded-xl text-center text-xs font-bold border" style={{ backgroundColor: previewTema.colores.arena }}>Fondo</div>
              </div>
              {/* Mini-vista de cÃ³mo se verÃ¡ el sitio con este tema */}
              <div className="rounded-xl border border-gray-100 overflow-hidden mb-4">
                <div className="px-4 py-3" style={{ backgroundColor: previewTema.colores.arena }}>
                  <div className="h-2.5 w-24 rounded-full mb-2" style={{ backgroundColor: previewTema.colores.verdeOscuro }} />
                  <div className="h-2 w-40 rounded-full mb-3" style={{ backgroundColor: previewTema.colores.verdeClaro }} />
                  <div className="inline-block px-4 py-1.5 rounded-full text-[10px] font-bold text-white" style={{ background: `linear-gradient(90deg, ${previewTema.colores.dorado}, ${previewTema.colores.doradoOscuro})` }}>BotÃ³n de acciÃ³n</div>
                </div>
              </div>
              <p className="text-[10px] text-gray-400 mb-4">Al activarlo, TODO el sitio pÃºblico y del cliente cambia de colores con una transiciÃ³n suave{previewTema.decoracion !== 'ninguna' ? ' e incluye decoraciÃ³n animada de temporada' : ''}. Tarda menos de un minuto en reflejarse.</p>
              <div className="flex gap-3">
                <button onClick={() => setPreviewTema(null)} className="flex-1 px-4 py-2.5 text-sm font-medium text-gray-700 bg-gray-100 rounded-xl hover:bg-gray-200">Cerrar</button>
                {previewTema.id !== temaActivoId && (
                  <button onClick={() => { activarTema(previewTema.id); setPreviewTema(null); }}
                    className="flex-1 px-4 py-2.5 text-sm font-medium text-white bg-[#2d1b4e] rounded-xl hover:bg-[#3a2260]">Activar tema</button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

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

export default PersonalizacionSitio;
