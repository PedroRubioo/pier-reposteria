import React, { useState, useCallback, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Check, AlertTriangle, Eye, CalendarClock, Loader2 } from 'lucide-react';
import { CATALOGO_TEMAS, temaPorFecha, temaPorId, textoFechas, type Tema } from '../../temas/catalogo';

// Franja de preview con la paleta real del tema
const gradienteDe = (t: Tema) => `linear-gradient(135deg, ${t.colores.verde}, ${t.colores.dorado})`;

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const getHeaders = () => ({
  'Authorization': `Bearer ${localStorage.getItem('pierreposteria_token')}`,
  'Content-Type': 'application/json',
});

// El catálogo de temas vive en src/temas/catalogo.ts (única fuente de verdad):
// aquí solo se elige cuál está activo o si el sitio se viste solo por calendario.
// El carrusel, la promoción y demás textos y fotos de las páginas públicas se
// editan en Dirección → Editor del sitio (/direccion/sitio).

interface ConfiguracionResponse {
  success: boolean;
  configuracion: {
    tema_activo?: string;
    modo_auto?: string | boolean;
  };
}

// El backend guarda los valores con JSON.stringify: un string llega como '"navidad"'
const limpiarValor = (v: string) => v.replaceAll('"', '');

const guardarConfiguracion = async (clave: string, valor: string | boolean): Promise<boolean> => {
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
  const [temaActivoId, setTemaActivoId] = useState('normal');
  const [modoAuto, setModoAuto] = useState(false);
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
        if (!res.ok) throw new Error('Error al cargar configuración');

        const data: ConfiguracionResponse = await res.json();
        if (data.success && data.configuracion) {
          const config = data.configuracion;

          // Tema activo y modo automático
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
    // Elegir a mano apaga el modo automático (la elección manual manda)
    const okTema = await guardarConfiguracion('tema_activo', id);
    let okAuto = true;
    if (modoAuto) {
      setModoAuto(false);
      okAuto = await guardarConfiguracion('modo_auto', false);
    }
    if (okTema && okAuto) {
      mostrarToast(`Tema "${tema?.nombre}" activado: el sitio cambiará en menos de un minuto`, 'exito');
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
        ? `Modo automático activado: hoy corresponde "${temaDeHoy.nombre}"`
        : 'Modo automático desactivado: se usa el tema elegido a mano', 'exito');
    } else {
      setModoAuto(!nuevo);
      mostrarToast('Error al guardar el modo automático', 'error');
    }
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
        <h2 className="text-2xl font-bold text-gray-800">Temas por Temporada</h2>
        <p className="text-sm text-gray-500 mt-1">
          Colores y decoración de la página pública. Los textos y fotos de cada página se cambian en el{' '}
          <Link to="/direccion/sitio" className="font-semibold text-purple-700 hover:underline">Editor del sitio</Link>.
        </p>
      </div>

      {/* Tema vigente */}
      {(() => {
        const vigente = modoAuto ? temaDeHoy : temaActivo;
        if (!vigente) return null;
        return (
          <div className="flex items-center gap-3 bg-white border border-gray-100 rounded-xl p-3 shadow-sm">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center text-lg" style={{ background: gradienteDe(vigente) }}>{vigente.emoji}</div>
            <p className="text-sm text-gray-700">
              {modoAuto ? <>Automático por temporada · hoy viste: <span className="font-bold">{vigente.nombre}</span></> : <>Tema activo: <span className="font-bold">{vigente.nombre}</span></>}
            </p>
            <div className="flex items-center gap-2 ml-auto">
              <div className="w-4 h-4 rounded-full border" style={{ backgroundColor: vigente.colores.verde }} />
              <div className="w-4 h-4 rounded-full border" style={{ backgroundColor: vigente.colores.dorado }} />
              <div className="w-4 h-4 rounded-full border" style={{ backgroundColor: vigente.colores.arena }} />
            </div>
          </div>
        );
      })()}

      {/* Temas */}
      <div className="space-y-4">
        {/* Modo automático por calendario */}
        <div className={`flex items-center justify-between bg-white border-2 rounded-xl p-4 shadow-sm transition-colors ${modoAuto ? 'border-purple-300' : 'border-gray-100'}`}>
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${modoAuto ? 'bg-purple-100' : 'bg-gray-100'}`}>
              <CalendarClock size={20} className={modoAuto ? 'text-purple-600' : 'text-gray-400'} />
            </div>
            <div>
              <p className="text-sm font-bold text-gray-800">Cambiar automáticamente por temporada</p>
              <p className="text-xs text-gray-500">
                {modoAuto
                  ? <>El sitio se viste solo según el calendario · hoy: <span className="font-semibold">{temaDeHoy.emoji} {temaDeHoy.nombre}</span></>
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

      {/* Modal preview tema */}
      {previewTema && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm anim-velo" onClick={() => setPreviewTema(null)} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden anim-pop">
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
              {/* Mini-vista de cómo se verá el sitio con este tema */}
              <div className="rounded-xl border border-gray-100 overflow-hidden mb-4">
                <div className="px-4 py-3" style={{ backgroundColor: previewTema.colores.arena }}>
                  <div className="h-2.5 w-24 rounded-full mb-2" style={{ backgroundColor: previewTema.colores.verdeOscuro }} />
                  <div className="h-2 w-40 rounded-full mb-3" style={{ backgroundColor: previewTema.colores.verdeClaro }} />
                  <div className="inline-block px-4 py-1.5 rounded-full text-[10px] font-bold text-white" style={{ background: `linear-gradient(90deg, ${previewTema.colores.dorado}, ${previewTema.colores.doradoOscuro})` }}>Botón de acción</div>
                </div>
              </div>
              <p className="text-[10px] text-gray-400 mb-4">Al activarlo, TODO el sitio público y del cliente cambia de colores con una transición suave{previewTema.decoracion !== 'ninguna' ? ' e incluye decoración animada de temporada' : ''}. Tarda menos de un minuto en reflejarse.</p>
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
