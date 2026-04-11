import React, { useState, useEffect, useCallback } from 'react';
import {
  FileText, Save, Check, AlertTriangle, Clock, MapPin, Phone, Mail,
  Globe, Instagram, Facebook, Eye, X, Store, Megaphone, Info, MessageSquare, Star, Loader2
} from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const getHeaders = () => ({
  'Authorization': `Bearer ${localStorage.getItem('pierreposteria_token')}`,
  'Content-Type': 'application/json',
});

type Seccion = 'general' | 'horarios' | 'banners' | 'paginas' | 'redes';

interface InfoNegocio {
  nombre: string;
  slogan: string;
  descripcion: string;
  telefono: string;
  email: string;
  direccion: string;
  whatsapp: string;
}

interface Horario {
  dia: string;
  apertura: string;
  cierre: string;
  cerrado: boolean;
}

interface Banner {
  id: number;
  titulo: string;
  subtitulo: string;
  activo: boolean;
  tipo: string;
}

interface RedSocial {
  nombre: string;
  url: string;
  icono: string;
  activa: boolean;
}

const SECCIONES: { key: Seccion; label: string; icon: typeof FileText }[] = [
  { key: 'general', label: 'Info General', icon: Store },
  { key: 'horarios', label: 'Horarios', icon: Clock },
  { key: 'banners', label: 'Banners', icon: Megaphone },
  { key: 'paginas', label: 'Páginas', icon: FileText },
  { key: 'redes', label: 'Redes', icon: Globe },
];

const DEFAULTS_INFO: InfoNegocio = { nombre: 'Pier Repostería', slogan: 'Endulzando momentos desde Huejutla', descripcion: 'Somos una repostería artesanal ubicada en Huejutla de Reyes, Hidalgo. Nos especializamos en pasteles, cheesecakes, postres y cafetería con los mejores ingredientes.', telefono: '771-775-0043', email: 'contacto@pier-reposteria.com', direccion: 'Calle Principal #45, Centro, Huejutla de Reyes, Hidalgo', whatsapp: '527717750043' };

const DEFAULTS_HORARIOS: Horario[] = [
  { dia: 'Lunes', apertura: '09:00', cierre: '20:00', cerrado: false },
  { dia: 'Martes', apertura: '09:00', cierre: '20:00', cerrado: false },
  { dia: 'Miércoles', apertura: '09:00', cierre: '20:00', cerrado: false },
  { dia: 'Jueves', apertura: '09:00', cierre: '20:00', cerrado: false },
  { dia: 'Viernes', apertura: '09:00', cierre: '21:00', cerrado: false },
  { dia: 'Sábado', apertura: '10:00', cierre: '21:00', cerrado: false },
  { dia: 'Domingo', apertura: '10:00', cierre: '18:00', cerrado: false },
];

const DEFAULTS_BANNERS: Banner[] = [
  { id: 1, titulo: '¡Nuevos sabores de temporada!', subtitulo: 'Descubre nuestra Rosca de Reyes y más', activo: true, tipo: 'hero' },
  { id: 2, titulo: 'Semana del Tres Leches', subtitulo: '20% OFF con código TRESLECHES20', activo: true, tipo: 'promocion' },
  { id: 3, titulo: 'Horarios especiales Semana Santa', subtitulo: 'Consulta nuestros horarios actualizados', activo: false, tipo: 'informativo' },
];

const DEFAULTS_REDES: RedSocial[] = [
  { nombre: 'Instagram', url: 'https://instagram.com/pierreposteria', icono: 'instagram', activa: true },
  { nombre: 'Facebook', url: 'https://facebook.com/pierreposteria', icono: 'facebook', activa: true },
  { nombre: 'TikTok', url: '', icono: 'globe', activa: false },
  { nombre: 'Sitio Web', url: 'https://pier-reposteria.com', icono: 'globe', activa: true },
];

const paginasData = [
  { key: 'inicio', nombre: 'Página de Inicio', desc: 'Hero, productos destacados, testimonios', contenido: 'Sección hero con carrusel 3D, productos destacados del mes, testimonios de clientes y llamada a acción.', editado: '2026-02-25' },
  { key: 'nosotros', nombre: 'Acerca de Nosotros', desc: 'Historia, misión, visión, equipo', contenido: 'Historia de Pier Repostería, misión de endulzar cada momento, visión a futuro y presentación del equipo.', editado: '2026-02-20' },
  { key: 'contacto', nombre: 'Contacto', desc: 'Formulario, mapa, información', contenido: 'Formulario de contacto, mapa de ubicación, información de la sucursal y enlaces a redes sociales.', editado: '2026-02-18' },
  { key: 'faq', nombre: 'Preguntas Frecuentes', desc: 'Dudas sobre pedidos y pagos', contenido: '15 preguntas frecuentes sobre pedidos online, métodos de pago, horarios de recogida y reembolsos.', editado: '2026-02-15' },
  { key: 'legales', nombre: 'Legales', desc: 'Términos, privacidad, cookies', contenido: 'Términos y condiciones de uso, política de privacidad y aviso de cookies.', editado: '2026-01-10' },
];

const guardarConfig = async (clave: string, valor: InfoNegocio | Horario[] | Banner[] | RedSocial[]): Promise<boolean> => {
  try {
    const res = await fetch(`${API_URL}/api/configuracion`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify({ seccion: 'contenido', clave, valor }),
    });
    return res.ok;
  } catch {
    return false;
  }
};

const GestionContenido: React.FC = () => {
  const [seccion, setSeccion] = useState<Seccion>('general');
  const [info, setInfo] = useState<InfoNegocio>(DEFAULTS_INFO);
  const [horarios, setHorarios] = useState<Horario[]>(DEFAULTS_HORARIOS);
  const [banners, setBanners] = useState<Banner[]>(DEFAULTS_BANNERS);
  const [redes, setRedes] = useState<RedSocial[]>(DEFAULTS_REDES);
  const [toast, setToast] = useState<{ mensaje: string; tipo: 'exito' | 'error' } | null>(null);
  const [viendoPagina, setViendoPagina] = useState<typeof paginasData[0] | null>(null);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);

  const mostrarToast = useCallback((m: string, t: 'exito' | 'error') => { setToast({ mensaje: m, tipo: t }); setTimeout(() => setToast(null), 3000); }, []);

  useEffect(() => {
    const cargar = async () => {
      try {
        const res = await fetch(`${API_URL}/api/configuracion/contenido`, { headers: getHeaders() });
        if (res.ok) {
          const data = await res.json();
          if (data.success && data.configuracion) {
            const c = data.configuracion;
            if (c.info) {
              try { setInfo(prev => ({ ...prev, ...(typeof c.info === 'string' ? JSON.parse(c.info) : c.info) })); } catch { /* usar defaults */ }
            }
            if (c.horarios) {
              try { const parsed = typeof c.horarios === 'string' ? JSON.parse(c.horarios) : c.horarios; if (Array.isArray(parsed)) setHorarios(parsed); } catch { /* usar defaults */ }
            }
            if (c.banners) {
              try { const parsed = typeof c.banners === 'string' ? JSON.parse(c.banners) : c.banners; if (Array.isArray(parsed)) setBanners(parsed); } catch { /* usar defaults */ }
            }
            if (c.redes) {
              try { const parsed = typeof c.redes === 'string' ? JSON.parse(c.redes) : c.redes; if (Array.isArray(parsed)) setRedes(parsed); } catch { /* usar defaults */ }
            }
          }
        }
      } catch { /* usar defaults */ }
      finally { setCargando(false); }
    };
    cargar();
  }, []);

  const guardarSeccion = async (clave: string, valor: InfoNegocio | Horario[] | Banner[] | RedSocial[], label: string) => {
    setGuardando(true);
    const ok = await guardarConfig(clave, valor);
    if (ok) mostrarToast(`${label} actualizado`, 'exito');
    else mostrarToast(`Error al guardar ${label.toLowerCase()}`, 'error');
    setGuardando(false);
  };

  if (cargando) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 animate-spin text-[#2d1b4e]" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div><h2 className="text-2xl font-bold text-gray-800">Gestión de Contenido</h2><p className="text-sm text-gray-500 mt-1">Administra la información visible en el sitio</p></div>

      <div className="flex items-center gap-1 bg-white border border-gray-200 rounded-xl p-1 shadow-sm overflow-x-auto">
        {SECCIONES.map(s => { const Icon = s.icon; return (
          <button key={s.key} onClick={() => setSeccion(s.key)} className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all whitespace-nowrap ${seccion === s.key ? 'bg-[#2d1b4e] text-white' : 'text-gray-600 hover:bg-gray-100'}`}><Icon size={16} />{s.label}</button>
        ); })}
      </div>

      {seccion === 'general' && (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm">
          <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
            <h3 className="font-bold text-gray-800 flex items-center gap-2"><Store size={18} className="text-purple-600" /> Información del negocio</h3>
            <button disabled={guardando} onClick={() => guardarSeccion('info', info, 'Información')} className="flex items-center gap-2 px-4 py-2 bg-[#2d1b4e] text-white text-sm font-medium rounded-xl hover:bg-[#3a2260] disabled:opacity-50">
              {guardando ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />} Guardar
            </button>
          </div>
          <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-5">
            {([
              { key: 'nombre' as const, label: 'Nombre del negocio', icon: Store },
              { key: 'slogan' as const, label: 'Slogan', icon: Star },
              { key: 'telefono' as const, label: 'Teléfono', icon: Phone },
              { key: 'email' as const, label: 'Email de contacto', icon: Mail },
              { key: 'whatsapp' as const, label: 'WhatsApp', icon: MessageSquare },
              { key: 'direccion' as const, label: 'Dirección', icon: MapPin },
            ]).map(f => (
              <div key={f.key}>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5 flex items-center gap-1.5"><f.icon size={14} className="text-gray-400" />{f.label}</label>
                <input type="text" value={info[f.key]} onChange={(e) => setInfo(p => ({ ...p, [f.key]: e.target.value }))}
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500" />
              </div>
            ))}
            <div className="md:col-span-2">
              <label className="block text-sm font-semibold text-gray-700 mb-1.5 flex items-center gap-1.5"><Info size={14} className="text-gray-400" />Descripción</label>
              <textarea value={info.descripcion} onChange={(e) => setInfo(p => ({ ...p, descripcion: e.target.value }))} rows={3}
                className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 resize-none" />
              <p className="text-xs text-gray-400 mt-1">{info.descripcion.length}/300</p>
            </div>
          </div>
        </div>
      )}

      {seccion === 'horarios' && (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm">
          <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
            <h3 className="font-bold text-gray-800 flex items-center gap-2"><Clock size={18} className="text-purple-600" /> Horarios de atención</h3>
            <button disabled={guardando} onClick={() => guardarSeccion('horarios', horarios, 'Horarios')} className="flex items-center gap-2 px-4 py-2 bg-[#2d1b4e] text-white text-sm font-medium rounded-xl hover:bg-[#3a2260] disabled:opacity-50">
              {guardando ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />} Guardar
            </button>
          </div>
          <div className="p-6 space-y-3">
            {horarios.map((h, i) => (
              <div key={i} className={`flex items-center gap-4 p-3 rounded-xl border ${h.cerrado ? 'bg-gray-50 border-gray-200' : 'bg-white border-gray-100'}`}>
                <p className="w-24 text-sm font-semibold text-gray-800">{h.dia}</p>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={!h.cerrado} onChange={() => setHorarios(p => p.map((x, j) => j === i ? { ...x, cerrado: !x.cerrado } : x))} className="w-4 h-4 rounded border-gray-300 text-purple-600" />
                  <span className="text-xs text-gray-500">{h.cerrado ? 'Cerrado' : 'Abierto'}</span>
                </label>
                {!h.cerrado && (<>
                  <input type="time" value={h.apertura} onChange={(e) => setHorarios(p => p.map((x, j) => j === i ? { ...x, apertura: e.target.value } : x))} className="px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-purple-500" />
                  <span className="text-gray-400">a</span>
                  <input type="time" value={h.cierre} onChange={(e) => setHorarios(p => p.map((x, j) => j === i ? { ...x, cierre: e.target.value } : x))} className="px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-purple-500" />
                </>)}
              </div>
            ))}
          </div>
        </div>
      )}

      {seccion === 'banners' && (
        <div className="space-y-3">
          {banners.map(b => (
            <div key={b.id} className={`bg-white rounded-xl border shadow-sm p-5 ${b.activo ? 'border-gray-100' : 'border-gray-200 opacity-60'}`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${b.tipo === 'hero' ? 'bg-blue-50 text-blue-700' : b.tipo === 'promocion' ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-600'}`}>{b.tipo}</span>
                  <div><p className="text-sm font-semibold text-gray-800">{b.titulo}</p><p className="text-xs text-gray-400">{b.subtitulo}</p></div>
                </div>
                <button onClick={async () => { const updated = banners.map(x => x.id === b.id ? { ...x, activo: !x.activo } : x); setBanners(updated); await guardarConfig('banners', updated); }}
                  className={`text-xs px-3 py-1.5 rounded-lg font-medium ${b.activo ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-500'}`}>{b.activo ? 'Activo' : 'Inactivo'}</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {seccion === 'paginas' && (
        <div className="space-y-3">
          {paginasData.map(p => (
            <div key={p.key} className="bg-white rounded-xl border border-gray-100 shadow-sm p-5 flex items-center justify-between">
              <div><p className="text-sm font-semibold text-gray-800">{p.nombre}</p><p className="text-xs text-gray-400">{p.desc}</p><p className="text-[10px] text-gray-300 mt-1">Editado: {p.editado}</p></div>
              <button onClick={() => setViendoPagina(p)} className="flex items-center gap-2 text-xs font-medium text-purple-600 hover:bg-purple-50 px-3 py-2 rounded-lg"><Eye size={14} /> Ver</button>
            </div>
          ))}
        </div>
      )}

      {seccion === 'redes' && (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6 space-y-4">
          {redes.map((r, i) => (
            <div key={i} className="flex items-center gap-4">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${r.activa ? 'bg-purple-50' : 'bg-gray-100'}`}>
                {r.icono === 'instagram' ? <Instagram size={18} className={r.activa ? 'text-pink-600' : 'text-gray-400'} /> :
                 r.icono === 'facebook' ? <Facebook size={18} className={r.activa ? 'text-blue-600' : 'text-gray-400'} /> :
                 <Globe size={18} className={r.activa ? 'text-purple-600' : 'text-gray-400'} />}
              </div>
              <div className="flex-1"><p className="text-sm font-semibold text-gray-800">{r.nombre}</p>
                <input type="text" value={r.url} onChange={(e) => setRedes(p => p.map((x, j) => j === i ? { ...x, url: e.target.value } : x))} placeholder={`URL de ${r.nombre}...`}
                  className="w-full mt-1 px-3 py-2 border border-gray-200 rounded-lg text-xs focus:outline-none focus:border-purple-500" /></div>
              <button onClick={() => setRedes(p => p.map((x, j) => j === i ? { ...x, activa: !x.activa } : x))}
                className={`text-xs px-3 py-1.5 rounded-lg font-medium ${r.activa ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-500'}`}>{r.activa ? 'Activa' : 'Inactiva'}</button>
            </div>
          ))}
          <button disabled={guardando} onClick={() => guardarSeccion('redes', redes, 'Redes')} className="flex items-center gap-2 px-4 py-2.5 bg-[#2d1b4e] text-white text-sm font-medium rounded-xl hover:bg-[#3a2260] disabled:opacity-50">
            {guardando ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />} Guardar
          </button>
        </div>
      )}

      {viendoPagina && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setViendoPagina(null)} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-lg p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-gray-800">{viendoPagina.nombre}</h3>
              <button onClick={() => setViendoPagina(null)} className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg"><X size={18} /></button>
            </div>
            <p className="text-xs text-gray-400 mb-3">{viendoPagina.desc}</p>
            <div className="p-4 bg-gray-50 rounded-xl border border-gray-100"><p className="text-sm text-gray-700 leading-relaxed">{viendoPagina.contenido}</p></div>
            <p className="text-[10px] text-gray-400 mt-3">La edición del contenido se realiza directamente en el código fuente del proyecto.</p>
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-6 right-6 z-50">
          <div className={`flex items-center gap-3 px-5 py-3 rounded-xl shadow-lg border ${toast.tipo === 'exito' ? 'bg-green-50 border-green-200 text-green-800' : 'bg-red-50 border-red-200 text-red-800'}`}>
            {toast.tipo === 'exito' ? <Check size={18} className="text-green-600" /> : <AlertTriangle size={18} className="text-red-600" />}<p className="text-sm font-medium">{toast.mensaje}</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default GestionContenido;
