import { useState, useEffect, useCallback } from 'react';
import {
  Save, Plus, Trash2, X, Check, AlertTriangle, Phone, Mail, MapPin,
  Clock, Globe, HelpCircle, FileText, Users, Home, MessageSquare, Edit3, Loader2, Palette,
  ChevronUp, ChevronDown, BarChart3, Calendar, UserCircle
} from 'lucide-react';
import PersonalizacionSitio from './PersonalizacionSitio';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const getToken = () => localStorage.getItem('pierreposteria_token');

const authHeaders = (): Record<string, string> => ({
  'Authorization': `Bearer ${getToken()}`,
  'Content-Type': 'application/json',
});

// â”€â”€ Tipos â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

type TabKey = 'contacto' | 'faq' | 'legales' | 'nosotros' | 'inicio' | 'personalizacion';

interface Direccion {
  calle: string;
  ciudad: string;
}

interface HorarioSucursal {
  sucursal: string;
  horario: string;
  descripcion?: string;
  es_tarjeta?: boolean;
  color?: string;
}

interface RedesSociales {
  facebook: string;
  instagram: string;
}

interface ContactoData {
  telefono: string;
  email: string;
  whatsapp: string;
  direccion: Direccion;
  horarios: HorarioSucursal[];
  redes_sociales: RedesSociales;
}

interface PreguntaFAQ {
  categoria: string;
  pregunta: string;
  respuesta: string;
}

interface FAQData {
  preguntas: PreguntaFAQ[];
}

interface LegalesData {
  privacidad: string;
  terminos: string;
  reembolsos: string;
}

interface Historia {
  titulo: string;
  contenido: string;
  fundacion: string;
}

interface Estadistica {
  numero: string;
  label: string;
}

interface TimelineItem {
  year: string;
  title: string;
  description: string;
}

interface MiembroEquipo {
  name: string;
  role: string;
  description: string;
  emoji: string;
}

interface NosotrosData {
  historia: Historia;
  mision: string;
  valores: string[];
  estadisticas: Estadistica[];
  timeline: TimelineItem[];
  equipo: MiembroEquipo[];
}

interface HeroData {
  titulo: string;
  subtitulo: string;
}

interface TestimoniosConfig {
  cantidad: number;
  min_estrellas: number;
}

interface InicioData {
  hero: HeroData;
  testimonios_config: TestimoniosConfig;
}

interface Toast {
  mensaje: string;
  tipo: 'exito' | 'error';
}

interface TabDef {
  key: TabKey;
  label: string;
  icon: typeof Phone;
}

// â”€â”€ Defaults â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

const DEFAULT_CONTACTO: ContactoData = {
  telefono: '',
  email: '',
  whatsapp: '',
  direccion: { calle: '', ciudad: '' },
  horarios: [{ sucursal: 'Principal', horario: 'Lun-SÃ¡b 9:00-20:00' }],
  redes_sociales: { facebook: '', instagram: '' },
};

const DEFAULT_FAQ: FAQData = {
  preguntas: [],
};

const DEFAULT_LEGALES: LegalesData = {
  privacidad: '',
  terminos: '',
  reembolsos: '',
};

const DEFAULT_NOSOTROS: NosotrosData = {
  historia: { titulo: '', contenido: '', fundacion: '' },
  mision: '',
  valores: [],
  estadisticas: [],
  timeline: [],
  equipo: [],
};

const DEFAULT_INICIO: InicioData = {
  hero: { titulo: '', subtitulo: '' },
  testimonios_config: { cantidad: 6, min_estrellas: 4 },
};

const TABS: TabDef[] = [
  { key: 'contacto', label: 'Contacto', icon: Phone },
  { key: 'faq', label: 'FAQ', icon: HelpCircle },
  { key: 'legales', label: 'Legales', icon: FileText },
  { key: 'nosotros', label: 'Nosotros', icon: Users },
  { key: 'inicio', label: 'Inicio', icon: Home },
  { key: 'personalizacion', label: 'PersonalizaciÃ³n', icon: Palette },
];

// â”€â”€ Helpers â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

const fetchSeccion = async (seccion: string): Promise<Record<string, unknown> | null> => {
  try {
    const res = await fetch(`${API_URL}/api/configuracion/${seccion}`, {
      headers: authHeaders(),
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (data.success && data.config) return data.config as Record<string, unknown>;
    return null;
  } catch {
    return null;
  }
};

const putClave = async (seccion: string, clave: string, valor: unknown): Promise<boolean> => {
  try {
    const res = await fetch(`${API_URL}/api/configuracion/${seccion}/${clave}`, {
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify({ valor }),
    });
    return res.ok;
  } catch {
    return false;
  }
};

// â”€â”€ Componente â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

const GestionContenido = () => {
  const [tab, setTab] = useState<TabKey>('contacto');
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [toast, setToast] = useState<Toast | null>(null);

  // Data states
  const [contacto, setContacto] = useState<ContactoData>(DEFAULT_CONTACTO);
  const [faq, setFaq] = useState<FAQData>(DEFAULT_FAQ);
  const [legales, setLegales] = useState<LegalesData>(DEFAULT_LEGALES);
  const [nosotros, setNosotros] = useState<NosotrosData>(DEFAULT_NOSOTROS);
  const [inicio, setInicio] = useState<InicioData>(DEFAULT_INICIO);

  // FAQ editing
  const [faqEditando, setFaqEditando] = useState<number | null>(null);
  const [faqNueva, setFaqNueva] = useState(false);
  const [faqDraft, setFaqDraft] = useState<PreguntaFAQ>({ categoria: '', pregunta: '', respuesta: '' });
  const [faqNuevaCategoria, setFaqNuevaCategoria] = useState(false);
  const [faqNuevaCatInput, setFaqNuevaCatInput] = useState('');

  // Nosotros - nuevo valor
  const [nuevoValor, setNuevoValor] = useState('');

  // Temporadas
  const [temporadas, setTemporadas] = useState<string[]>([]);
  const [nuevaTemporada, setNuevaTemporada] = useState('');
  const [editandoTempIdx, setEditandoTempIdx] = useState<number | null>(null);
  const [editTempValor, setEditTempValor] = useState('');

  // Loaded tabs cache
  const [loaded, setLoaded] = useState<Set<TabKey>>(new Set());

  const mostrarToast = useCallback((mensaje: string, tipo: 'exito' | 'error') => {
    setToast({ mensaje, tipo });
    setTimeout(() => setToast(null), 3000);
  }, []);

  // â”€â”€ Cargar seccin â”€â”€

  const cargarSeccion = useCallback(async (seccion: TabKey) => {
    if (loaded.has(seccion)) return;
    if (seccion === 'personalizacion') { setLoaded(prev => new Set([...prev, seccion])); return; }
    setCargando(true);
    const config = await fetchSeccion(seccion);

    if (config) {
      switch (seccion) {
        case 'contacto': {
          const c = config;
          setContacto(prev => ({
            telefono: typeof c.telefono === 'string' ? c.telefono : prev.telefono,
            email: typeof c.email === 'string' ? c.email : prev.email,
            whatsapp: typeof c.whatsapp === 'string' ? c.whatsapp : prev.whatsapp,
            direccion: c.direccion && typeof c.direccion === 'object'
              ? { ...prev.direccion, ...(c.direccion as Partial<Direccion>) }
              : prev.direccion,
            horarios: Array.isArray(c.horarios) ? (c.horarios as HorarioSucursal[]) : prev.horarios,
            redes_sociales: c.redes_sociales && typeof c.redes_sociales === 'object'
              ? { ...prev.redes_sociales, ...(c.redes_sociales as Partial<RedesSociales>) }
              : prev.redes_sociales,
          }));
          break;
        }
        case 'faq': {
          if (Array.isArray(config.preguntas)) {
            setFaq({ preguntas: config.preguntas as PreguntaFAQ[] });
          }
          break;
        }
        case 'legales': {
          setLegales(prev => ({
            privacidad: typeof config.privacidad === 'string' ? config.privacidad : prev.privacidad,
            terminos: typeof config.terminos === 'string' ? config.terminos : prev.terminos,
            reembolsos: typeof config.reembolsos === 'string' ? config.reembolsos : prev.reembolsos,
          }));
          break;
        }
        case 'nosotros': {
          setNosotros(prev => ({
            historia: config.historia && typeof config.historia === 'object'
              ? { ...prev.historia, ...(config.historia as Partial<Historia>) }
              : prev.historia,
            mision: typeof config.mision === 'string' ? config.mision : prev.mision,
            valores: Array.isArray(config.valores) ? (config.valores as string[]) : prev.valores,
            estadisticas: Array.isArray(config.estadisticas) ? (config.estadisticas as Estadistica[]) : prev.estadisticas,
            timeline: Array.isArray(config.timeline) ? (config.timeline as TimelineItem[]) : prev.timeline,
            equipo: Array.isArray(config.equipo) ? (config.equipo as MiembroEquipo[]) : prev.equipo,
          }));
          break;
        }
        case 'inicio': {
          setInicio(prev => ({
            hero: config.hero && typeof config.hero === 'object'
              ? { ...prev.hero, ...(config.hero as Partial<HeroData>) }
              : prev.hero,
            testimonios_config: config.testimonios_config && typeof config.testimonios_config === 'object'
              ? { ...prev.testimonios_config, ...(config.testimonios_config as Partial<TestimoniosConfig>) }
              : prev.testimonios_config,
          }));
          // Cargar temporadas desde secciÃ³n 'promociones'
          fetchSeccion('promociones').then(promoConfig => {
            if (promoConfig && Array.isArray(promoConfig.temporadas)) {
              setTemporadas(promoConfig.temporadas as string[]);
            }
          });
          break;
        }
      }
    }

    setLoaded(prev => new Set(prev).add(seccion));
    setCargando(false);
  }, [loaded]);

  useEffect(() => {
    cargarSeccion(tab);
  }, [tab, cargarSeccion]);

  // â”€â”€ Guardar funciones â”€â”€

  const guardarContacto = async () => {
    setGuardando(true);
    const campos: { clave: string; valor: unknown }[] = [
      { clave: 'telefono', valor: contacto.telefono },
      { clave: 'email', valor: contacto.email },
      { clave: 'whatsapp', valor: contacto.whatsapp },
      { clave: 'direccion', valor: contacto.direccion },
      { clave: 'horarios', valor: contacto.horarios },
      { clave: 'redes_sociales', valor: contacto.redes_sociales },
    ];
    let ok = true;
    for (const { clave, valor } of campos) {
      const result = await putClave('contacto', clave, valor);
      if (!result) ok = false;
    }
    mostrarToast(ok ? 'Contacto guardado correctamente' : 'Error al guardar algunos campos', ok ? 'exito' : 'error');
    setGuardando(false);
  };

  const guardarFaq = async () => {
    setGuardando(true);
    const ok = await putClave('faq', 'preguntas', faq.preguntas);
    mostrarToast(ok ? 'Preguntas frecuentes guardadas' : 'Error al guardar FAQ', ok ? 'exito' : 'error');
    setGuardando(false);
  };

  const guardarLegales = async () => {
    setGuardando(true);
    const campos: { clave: string; valor: string }[] = [
      { clave: 'privacidad', valor: legales.privacidad },
      { clave: 'terminos', valor: legales.terminos },
      { clave: 'reembolsos', valor: legales.reembolsos },
    ];
    let ok = true;
    for (const { clave, valor } of campos) {
      const result = await putClave('legales', clave, valor);
      if (!result) ok = false;
    }
    mostrarToast(ok ? 'Documentos legales guardados' : 'Error al guardar legales', ok ? 'exito' : 'error');
    setGuardando(false);
  };

  const guardarNosotros = async () => {
    setGuardando(true);
    const campos: { clave: string; valor: unknown }[] = [
      { clave: 'historia', valor: nosotros.historia },
      { clave: 'mision', valor: nosotros.mision },
      { clave: 'valores', valor: nosotros.valores },
      { clave: 'estadisticas', valor: nosotros.estadisticas },
      { clave: 'timeline', valor: nosotros.timeline },
      { clave: 'equipo', valor: nosotros.equipo },
    ];
    let ok = true;
    for (const { clave, valor } of campos) {
      const result = await putClave('nosotros', clave, valor);
      if (!result) ok = false;
    }
    mostrarToast(ok ? 'SecciÃ³n Nosotros guardada' : 'Error al guardar Nosotros', ok ? 'exito' : 'error');
    setGuardando(false);
  };

  const guardarInicio = async () => {
    setGuardando(true);
    const campos: { clave: string; valor: unknown }[] = [
      { clave: 'hero', valor: inicio.hero },
      { clave: 'testimonios_config', valor: inicio.testimonios_config },
    ];
    // Guardar temporadas en secciÃ³n 'promociones'
    await putClave('promociones', 'temporadas', temporadas);
    let ok = true;
    for (const { clave, valor } of campos) {
      const result = await putClave('inicio', clave, valor);
      if (!result) ok = false;
    }
    mostrarToast(ok ? 'PÃ¡gina de inicio guardada' : 'Error al guardar Inicio', ok ? 'exito' : 'error');
    setGuardando(false);
  };

  const handleGuardar = () => {
    switch (tab) {
      case 'contacto': guardarContacto(); break;
      case 'faq': guardarFaq(); break;
      case 'legales': guardarLegales(); break;
      case 'nosotros': guardarNosotros(); break;
      case 'inicio': guardarInicio(); break;
    }
  };

  // â”€â”€ FAQ helpers â”€â”€

  const agregarPregunta = async () => {
    if (!faqDraft.categoria.trim()) { mostrarToast('Selecciona una categorÃ­a', 'error'); return; }
    if (!faqDraft.pregunta.trim() || !faqDraft.respuesta.trim()) { mostrarToast('Pregunta y respuesta son requeridas', 'error'); return; }
    const nuevasPreguntas = [...faq.preguntas, { ...faqDraft }];
    setFaq({ preguntas: nuevasPreguntas });
    setFaqDraft({ categoria: '', pregunta: '', respuesta: '' });
    setFaqNueva(false);
    // Auto-guardar
    const ok = await putClave('faq', 'preguntas', nuevasPreguntas);
    mostrarToast(ok ? 'Pregunta agregada y guardada' : 'Error al guardar', ok ? 'exito' : 'error');
  };

  const actualizarPregunta = async (idx: number) => {
    const nuevasPreguntas = faq.preguntas.map((p, i) => i === idx ? { ...faqDraft } : p);
    setFaq({ preguntas: nuevasPreguntas });
    setFaqEditando(null);
    setFaqDraft({ categoria: '', pregunta: '', respuesta: '' });
    // Auto-guardar
    const ok = await putClave('faq', 'preguntas', nuevasPreguntas);
    mostrarToast(ok ? 'Pregunta actualizada' : 'Error al guardar', ok ? 'exito' : 'error');
  };

  const eliminarPregunta = async (idx: number) => {
    const nuevasPreguntas = faq.preguntas.filter((_, i) => i !== idx);
    setFaq({ preguntas: nuevasPreguntas });
    const ok = await putClave('faq', 'preguntas', nuevasPreguntas);
    mostrarToast(ok ? 'Pregunta eliminada' : 'Error al guardar', ok ? 'exito' : 'error');
  };

  const categoriasUnicas = [...new Set([...faq.preguntas.map(p => p.categoria || 'General'), ...(faqDraft.categoria ? [faqDraft.categoria] : [])])];

  // â”€â”€ Render â”€â”€

  if (cargando && !loaded.has(tab)) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="flex flex-col items-center gap-3">
          <Loader2 size={36} className="text-[#2d1b4e] animate-spin" />
          <p className="text-sm text-gray-500">Cargando contenido...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-gray-800">GestiÃ³n de Contenido</h2>
        <p className="text-sm text-gray-500 mt-1">Administra el contenido dinÃ¡mico del sitio pÃºblico</p>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 bg-white border border-gray-200 rounded-xl p-1 shadow-sm overflow-x-auto">
        {TABS.map(t => {
          const Icon = t.icon;
          return (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all whitespace-nowrap ${
                tab === t.key ? 'bg-[#2d1b4e] text-white' : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              <Icon size={16} />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* â•â•â•â•â•â•â•â• TAB: CONTACTO â•â•â•â•â•â•â•â• */}
      {tab === 'contacto' && (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm">
          <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
            <h3 className="font-bold text-gray-800 flex items-center gap-2">
              <Phone size={18} className="text-purple-600" /> InformaciÃ³n de Contacto
            </h3>
            <button
              disabled={guardando}
              onClick={handleGuardar}
              className="flex items-center gap-2 px-4 py-2 bg-[#2d1b4e] text-white text-sm font-medium rounded-xl hover:bg-[#3a2260] disabled:opacity-50"
            >
              {guardando ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />} Guardar Cambios
            </button>
          </div>
          <div className="p-6 space-y-6">
            {/* Campos simples */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div>
                <label className="flex items-center gap-1.5 text-sm font-semibold text-gray-700 mb-1.5">
                  <Phone size={14} className="text-gray-400" /> TelÃ©fono
                </label>
                <input
                  type="text"
                  value={contacto.telefono}
                  onChange={e => setContacto(p => ({ ...p, telefono: e.target.value }))}
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500"
                  placeholder="771-775-0043"
                />
              </div>
              <div>
                <label className="flex items-center gap-1.5 text-sm font-semibold text-gray-700 mb-1.5">
                  <Mail size={14} className="text-gray-400" /> Email
                </label>
                <input
                  type="email"
                  value={contacto.email}
                  onChange={e => setContacto(p => ({ ...p, email: e.target.value }))}
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500"
                  placeholder="contacto@pier-reposteria.com"
                />
              </div>
              <div>
                <label className="flex items-center gap-1.5 text-sm font-semibold text-gray-700 mb-1.5">
                  <MessageSquare size={14} className="text-gray-400" /> WhatsApp
                </label>
                <input
                  type="text"
                  value={contacto.whatsapp}
                  onChange={e => setContacto(p => ({ ...p, whatsapp: e.target.value }))}
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500"
                  placeholder="527717750043"
                />
              </div>
            </div>

            {/* DirecciÃ³n */}
            <div>
              <h4 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-1.5">
                <MapPin size={14} className="text-gray-400" /> DirecciÃ³n
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-gray-500 mb-1">Calle</label>
                  <input
                    type="text"
                    value={contacto.direccion.calle}
                    onChange={e => setContacto(p => ({ ...p, direccion: { ...p.direccion, calle: e.target.value } }))}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500"
                    placeholder="Calle Principal #45, Centro"
                  />
                </div>
                <div>
                  <label className="block text-xs text-gray-500 mb-1">Ciudad</label>
                  <input
                    type="text"
                    value={contacto.direccion.ciudad}
                    onChange={e => setContacto(p => ({ ...p, direccion: { ...p.direccion, ciudad: e.target.value } }))}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500"
                    placeholder="Huejutla de Reyes, Hidalgo"
                  />
                </div>
              </div>
            </div>

            {/* Horarios */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-sm font-semibold text-gray-700 flex items-center gap-1.5">
                  <Clock size={14} className="text-gray-400" /> Horarios por Sucursal
                </h4>
                <button
                  onClick={() => setContacto(p => ({ ...p, horarios: [...p.horarios, { sucursal: '', horario: '', descripcion: '', es_tarjeta: false, color: 'arena' }] }))}
                  className="flex items-center gap-1 text-xs font-medium text-purple-600 hover:bg-purple-50 px-3 py-1.5 rounded-lg"
                >
                  <Plus size={14} /> Agregar sucursal al pie de pÃ¡gina
                </button>
              </div>
              <p className="text-[11px] text-gray-400 mb-2">Las primeras 2 se muestran como tarjetas en la pÃ¡gina de Contacto (no se pueden eliminar). Las demÃ¡s solo aparecen en el pie de pÃ¡gina.</p>
              <div className="space-y-3">
                {contacto.horarios.map((h, i) => (
                  <div key={i} className={`p-3 rounded-xl border ${i < 2 ? 'bg-purple-50/50 border-purple-200' : 'bg-gray-50 border-gray-200'}`}>
                    {i < 2 && <p className="text-[10px] font-semibold text-purple-600 mb-2">Tarjeta {i + 1} ({i === 0 ? 'color arena' : 'color verde oliva'}) â€” visible en pÃ¡gina de Contacto</p>}
                    <div className="flex items-center gap-3 mb-2">
                      <input
                        type="text"
                        value={h.sucursal}
                        onChange={e => setContacto(p => ({
                          ...p,
                          horarios: p.horarios.map((x, j) => j === i ? { ...x, sucursal: e.target.value } : x),
                        }))}
                        className="flex-1 px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-purple-500"
                        placeholder="Nombre de sucursal"
                      />
                      <input
                        type="text"
                        value={h.horario}
                        onChange={e => setContacto(p => ({
                          ...p,
                          horarios: p.horarios.map((x, j) => j === i ? { ...x, horario: e.target.value } : x),
                        }))}
                        className="flex-1 px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-purple-500"
                        placeholder="Lun-SÃ¡b 9:00-20:00"
                      />
                      {i >= 2 && (
                        <button
                          onClick={() => setContacto(p => ({ ...p, horarios: p.horarios.filter((_, j) => j !== i) }))}
                          className="p-2 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                    <div className="flex items-center gap-3">
                      {i < 2 && (
                        <input
                          type="text"
                          value={h.descripcion || ''}
                          onChange={e => setContacto(p => ({
                            ...p,
                            horarios: p.horarios.map((x, j) => j === i ? { ...x, descripcion: e.target.value } : x),
                          }))}
                          className="flex-1 px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-purple-500"
                          placeholder="DescripciÃ³n (ej: Especializada en pasteles)"
                        />
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Redes Sociales */}
            <div>
              <h4 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-1.5">
                <Globe size={14} className="text-gray-400" /> Redes Sociales
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-gray-500 mb-1">Facebook</label>
                  <input
                    type="text"
                    value={contacto.redes_sociales.facebook}
                    onChange={e => setContacto(p => ({ ...p, redes_sociales: { ...p.redes_sociales, facebook: e.target.value } }))}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500"
                    placeholder="https://facebook.com/pierreposteria"
                  />
                </div>
                <div>
                  <label className="block text-xs text-gray-500 mb-1">Instagram</label>
                  <input
                    type="text"
                    value={contacto.redes_sociales.instagram}
                    onChange={e => setContacto(p => ({ ...p, redes_sociales: { ...p.redes_sociales, instagram: e.target.value } }))}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500"
                    placeholder="https://instagram.com/pierreposteria"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* â•â•â•â•â•â•â•â• TAB: FAQ â•â•â•â•â•â•â•â• */}
      {tab === 'faq' && (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm">
          <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
            <h3 className="font-bold text-gray-800 flex items-center gap-2">
              <HelpCircle size={18} className="text-purple-600" /> Preguntas Frecuentes
              <span className="text-xs font-normal text-gray-400 ml-2">{faq.preguntas.length} preguntas</span>
            </h3>
            <div className="flex items-center gap-2">
              <button
                onClick={() => { setFaqNueva(true); setFaqEditando(null); setFaqDraft({ categoria: '', pregunta: '', respuesta: '' }); }}
                className="flex items-center gap-1 text-xs font-medium text-purple-600 hover:bg-purple-50 px-3 py-2 rounded-lg"
              >
                <Plus size={14} /> Nueva Pregunta
              </button>
              <button
                disabled={guardando}
                onClick={handleGuardar}
                className="flex items-center gap-2 px-4 py-2 bg-[#2d1b4e] text-white text-sm font-medium rounded-xl hover:bg-[#3a2260] disabled:opacity-50"
              >
                {guardando ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />} Guardar Cambios
              </button>
            </div>
          </div>
          <div className="p-6 space-y-6">
            {/* Form nueva/editar pregunta */}
            {(faqNueva || faqEditando !== null) && (
              <div className="p-4 bg-purple-50 border border-purple-100 rounded-xl space-y-3">
                <h4 className="text-sm font-semibold text-gray-800">
                  {faqNueva ? 'Nueva Pregunta' : 'Editar Pregunta'}
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div>
                    {faqNuevaCategoria ? (
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={faqNuevaCatInput}
                          onChange={e => setFaqNuevaCatInput(e.target.value)}
                          onKeyDown={e => {
                            if (e.key === 'Enter' && faqNuevaCatInput.trim()) {
                              setFaqDraft(p => ({ ...p, categoria: faqNuevaCatInput.trim() }));
                              setFaqNuevaCategoria(false);
                              setFaqNuevaCatInput('');
                            }
                          }}
                          placeholder="Nombre de la categorÃ­a..."
                          autoFocus
                          className="flex-1 px-3 py-2 border border-purple-300 rounded-lg text-sm focus:outline-none focus:border-purple-500"
                        />
                        <button
                          onClick={() => {
                            if (faqNuevaCatInput.trim()) {
                              setFaqDraft(p => ({ ...p, categoria: faqNuevaCatInput.trim() }));
                              setFaqNuevaCategoria(false);
                              setFaqNuevaCatInput('');
                            }
                          }}
                          className="px-3 py-2 bg-purple-600 text-white rounded-lg text-sm hover:bg-purple-700"
                        >
                          <Check size={14} />
                        </button>
                        <button
                          onClick={() => { setFaqNuevaCategoria(false); setFaqNuevaCatInput(''); }}
                          className="px-3 py-2 bg-gray-100 text-gray-600 rounded-lg text-sm hover:bg-gray-200"
                        >
                          <X size={14} />
                        </button>
                      </div>
                    ) : (
                      <div className="flex gap-2">
                        <select
                          value={faqDraft.categoria}
                          onChange={e => setFaqDraft(p => ({ ...p, categoria: e.target.value }))}
                          className="flex-1 px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-purple-500 cursor-pointer"
                        >
                          <option value="">Seleccionar categorÃ­a</option>
                          {categoriasUnicas.map(c => <option key={c} value={c}>{c}</option>)}
                        </select>
                        <button
                          onClick={() => setFaqNuevaCategoria(true)}
                          className="px-3 py-2 text-purple-600 bg-purple-50 border border-purple-200 rounded-lg text-xs font-medium hover:bg-purple-100 whitespace-nowrap"
                        >
                          <Plus size={14} />
                        </button>
                      </div>
                    )}
                  </div>
                  <input
                    type="text"
                    value={faqDraft.pregunta}
                    onChange={e => setFaqDraft(p => ({ ...p, pregunta: e.target.value }))}
                    className="md:col-span-2 px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-purple-500"
                    placeholder="Pregunta"
                  />
                </div>
                <textarea
                  value={faqDraft.respuesta}
                  onChange={e => setFaqDraft(p => ({ ...p, respuesta: e.target.value }))}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-purple-500 resize-none"
                  placeholder="Respuesta"
                />
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => faqNueva ? agregarPregunta() : (faqEditando !== null && actualizarPregunta(faqEditando))}
                    className="flex items-center gap-1 px-4 py-2 bg-[#2d1b4e] text-white text-sm font-medium rounded-lg hover:bg-[#3a2260]"
                  >
                    <Check size={14} /> {faqNueva ? 'Agregar' : 'Actualizar'}
                  </button>
                  <button
                    onClick={() => { setFaqNueva(false); setFaqEditando(null); }}
                    className="flex items-center gap-1 px-4 py-2 text-gray-600 text-sm font-medium rounded-lg hover:bg-gray-100"
                  >
                    <X size={14} /> Cancelar
                  </button>
                </div>
              </div>
            )}

            {/* Lista agrupada por categora */}
            {faq.preguntas.length === 0 ? (
              <div className="text-center py-12 text-gray-400">
                <HelpCircle size={40} className="mx-auto mb-3 opacity-30" />
                <p className="text-sm">No hay preguntas frecuentes registradas</p>
                <p className="text-xs mt-1">Haz clic en "Nueva Pregunta" para comenzar</p>
              </div>
            ) : (
              categoriasUnicas.map(cat => (
                <div key={cat}>
                  <h4 className="text-xs font-bold text-purple-600 uppercase tracking-wide mb-2">{cat}</h4>
                  <div className="space-y-2">
                    {faq.preguntas.map((p, idx) => {
                      if ((p.categoria || 'General') !== cat) return null;
                      return (
                        <div key={idx} className="p-4 bg-gray-50 rounded-xl border border-gray-100">
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-semibold text-gray-800">{p.pregunta}</p>
                              <p className="text-xs text-gray-500 mt-1 line-clamp-2">{p.respuesta}</p>
                            </div>
                            <div className="flex items-center gap-1 flex-shrink-0">
                              <button
                                onClick={() => { setFaqEditando(idx); setFaqNueva(false); setFaqDraft({ ...p }); }}
                                className="p-1.5 text-gray-400 hover:text-purple-600 hover:bg-purple-50 rounded-lg"
                              >
                                <Edit3 size={14} />
                              </button>
                              <button
                                onClick={() => eliminarPregunta(idx)}
                                className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* â•â•â•â•â•â•â•â• TAB: LEGALES â•â•â•â•â•â•â•â• */}
      {tab === 'legales' && (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm">
          <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
            <h3 className="font-bold text-gray-800 flex items-center gap-2">
              <FileText size={18} className="text-purple-600" /> Documentos Legales
            </h3>
            <button
              disabled={guardando}
              onClick={handleGuardar}
              className="flex items-center gap-2 px-4 py-2 bg-[#2d1b4e] text-white text-sm font-medium rounded-xl hover:bg-[#3a2260] disabled:opacity-50"
            >
              {guardando ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />} Guardar Cambios
            </button>
          </div>
          <div className="p-6 space-y-6">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">PolÃ­tica de Privacidad</label>
              <textarea
                value={legales.privacidad}
                onChange={e => setLegales(p => ({ ...p, privacidad: e.target.value }))}
                rows={8}
                className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 resize-none font-mono"
                placeholder="Contenido de la polÃ­tica de privacidad..."
              />
              <p className="text-xs text-gray-400 mt-1">{legales.privacidad.length} caracteres</p>
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">TÃ©rminos y Condiciones</label>
              <textarea
                value={legales.terminos}
                onChange={e => setLegales(p => ({ ...p, terminos: e.target.value }))}
                rows={8}
                className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 resize-none font-mono"
                placeholder="Contenido de tÃ©rminos y condiciones..."
              />
              <p className="text-xs text-gray-400 mt-1">{legales.terminos.length} caracteres</p>
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">PolÃ­tica de Reembolsos</label>
              <textarea
                value={legales.reembolsos}
                onChange={e => setLegales(p => ({ ...p, reembolsos: e.target.value }))}
                rows={8}
                className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 resize-none font-mono"
                placeholder="Contenido de la polÃ­tica de reembolsos..."
              />
              <p className="text-xs text-gray-400 mt-1">{legales.reembolsos.length} caracteres</p>
            </div>
          </div>
        </div>
      )}

      {/* â•â•â•â•â•â•â•â• TAB: NOSOTROS â•â•â•â•â•â•â•â• */}
      {tab === 'nosotros' && (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm">
          <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
            <h3 className="font-bold text-gray-800 flex items-center gap-2">
              <Users size={18} className="text-purple-600" /> Acerca de Nosotros
            </h3>
            <button
              disabled={guardando}
              onClick={handleGuardar}
              className="flex items-center gap-2 px-4 py-2 bg-[#2d1b4e] text-white text-sm font-medium rounded-xl hover:bg-[#3a2260] disabled:opacity-50"
            >
              {guardando ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />} Guardar Cambios
            </button>
          </div>
          <div className="p-6 space-y-6">
            {/* Historia */}
            <div>
              <h4 className="text-sm font-semibold text-gray-700 mb-3">Historia</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-3">
                <div>
                  <label className="block text-xs text-gray-500 mb-1">TÃ­tulo</label>
                  <input
                    type="text"
                    value={nosotros.historia.titulo}
                    onChange={e => setNosotros(p => ({ ...p, historia: { ...p.historia, titulo: e.target.value } }))}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500"
                    placeholder="Nuestra Historia"
                  />
                </div>
                <div>
                  <label className="block text-xs text-gray-500 mb-1">AÃ±o de fundaciÃ³n</label>
                  <input
                    type="text"
                    value={nosotros.historia.fundacion}
                    onChange={e => setNosotros(p => ({ ...p, historia: { ...p.historia, fundacion: e.target.value } }))}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500"
                    placeholder="2020"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">Contenido</label>
                <textarea
                  value={nosotros.historia.contenido}
                  onChange={e => setNosotros(p => ({ ...p, historia: { ...p.historia, contenido: e.target.value } }))}
                  rows={5}
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 resize-none"
                  placeholder="La historia de Pier ReposterÃ­a..."
                />
              </div>
            </div>

            {/* MisiÃ³n */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">MisiÃ³n</label>
              <textarea
                value={nosotros.mision}
                onChange={e => setNosotros(p => ({ ...p, mision: e.target.value }))}
                rows={4}
                className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 resize-none"
                placeholder="Nuestra misiÃ³n es..."
              />
            </div>

            {/* Valores */}
            <div>
              <h4 className="text-sm font-semibold text-gray-700 mb-3">Valores</h4>
              <div className="flex flex-wrap gap-2 mb-3">
                {nosotros.valores.map((v, i) => (
                  <span key={i} className="flex items-center gap-1.5 px-3 py-1.5 bg-purple-50 text-purple-700 text-sm rounded-lg border border-purple-100">
                    {v}
                    <button
                      onClick={() => setNosotros(p => ({ ...p, valores: p.valores.filter((_, j) => j !== i) }))}
                      className="p-0.5 text-purple-400 hover:text-red-500"
                    >
                      <X size={12} />
                    </button>
                  </span>
                ))}
                {nosotros.valores.length === 0 && (
                  <p className="text-xs text-gray-400">No hay valores registrados</p>
                )}
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={nuevoValor}
                  onChange={e => setNuevoValor(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter' && nuevoValor.trim()) {
                      setNosotros(p => ({ ...p, valores: [...p.valores, nuevoValor.trim()] }));
                      setNuevoValor('');
                    }
                  }}
                  className="flex-1 px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-purple-500"
                  placeholder="Nuevo valor (Enter para agregar)"
                />
                <button
                  onClick={() => {
                    if (nuevoValor.trim()) {
                      setNosotros(p => ({ ...p, valores: [...p.valores, nuevoValor.trim()] }));
                      setNuevoValor('');
                    }
                  }}
                  className="flex items-center gap-1 px-3 py-2 text-sm font-medium text-purple-600 hover:bg-purple-50 rounded-lg"
                >
                  <Plus size={14} /> Agregar
                </button>
              </div>
            </div>

            {/* EstadÃ­sticas */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-sm font-semibold text-gray-700 flex items-center gap-1.5">
                  <BarChart3 size={14} className="text-gray-400" /> EstadÃ­sticas
                </h4>
                <button
                  onClick={async () => {
                    const nuevas = [...nosotros.estadisticas, { numero: '', label: '' }];
                    setNosotros(p => ({ ...p, estadisticas: nuevas }));
                    await putClave('nosotros', 'estadisticas', nuevas);
                  }}
                  className="flex items-center gap-1 text-xs font-medium text-purple-600 hover:bg-purple-50 px-3 py-1.5 rounded-lg"
                >
                  <Plus size={14} /> Agregar estadÃ­stica
                </button>
              </div>
              {nosotros.estadisticas.length === 0 && (
                <p className="text-xs text-gray-400 mb-2">No hay estadÃ­sticas. Agrega datos como "15+" / "AÃ±os de Experiencia".</p>
              )}
              <div className="space-y-3">
                {nosotros.estadisticas.map((est, i) => (
                  <div key={i} className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl border border-gray-100">
                    <div className="flex-1 grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs text-gray-500 mb-1">NÃºmero</label>
                        <input
                          type="text"
                          value={est.numero}
                          onChange={e => {
                            const nuevas = nosotros.estadisticas.map((x, j) => j === i ? { ...x, numero: e.target.value } : x);
                            setNosotros(p => ({ ...p, estadisticas: nuevas }));
                          }}
                          onBlur={async () => { await putClave('nosotros', 'estadisticas', nosotros.estadisticas); }}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-purple-500"
                          placeholder="10,000+"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-gray-500 mb-1">Etiqueta</label>
                        <input
                          type="text"
                          value={est.label}
                          onChange={e => {
                            const nuevas = nosotros.estadisticas.map((x, j) => j === i ? { ...x, label: e.target.value } : x);
                            setNosotros(p => ({ ...p, estadisticas: nuevas }));
                          }}
                          onBlur={async () => { await putClave('nosotros', 'estadisticas', nosotros.estadisticas); }}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-purple-500"
                          placeholder="Clientes Satisfechos"
                        />
                      </div>
                    </div>
                    <button
                      onClick={async () => {
                        const nuevas = nosotros.estadisticas.filter((_, j) => j !== i);
                        setNosotros(p => ({ ...p, estadisticas: nuevas }));
                        await putClave('nosotros', 'estadisticas', nuevas);
                      }}
                      className="p-2 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Timeline */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-sm font-semibold text-gray-700 flex items-center gap-1.5">
                  <Calendar size={14} className="text-gray-400" /> LÃ­nea de Tiempo
                </h4>
                <button
                  onClick={async () => {
                    const nuevos = [...nosotros.timeline, { year: '', title: '', description: '' }];
                    setNosotros(p => ({ ...p, timeline: nuevos }));
                    await putClave('nosotros', 'timeline', nuevos);
                  }}
                  className="flex items-center gap-1 text-xs font-medium text-purple-600 hover:bg-purple-50 px-3 py-1.5 rounded-lg"
                >
                  <Plus size={14} /> Agregar evento
                </button>
              </div>
              {nosotros.timeline.length === 0 && (
                <p className="text-xs text-gray-400 mb-2">No hay eventos en la lÃ­nea de tiempo.</p>
              )}
              <div className="space-y-3">
                {nosotros.timeline.map((item, i) => (
                  <div key={i} className="p-4 bg-gray-50 rounded-xl border border-gray-100">
                    <div className="flex items-start gap-3">
                      <div className="flex-1 space-y-3">
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                          <div>
                            <label className="block text-xs text-gray-500 mb-1">AÃ±o</label>
                            <input
                              type="text"
                              value={item.year}
                              onChange={e => {
                                const nuevos = nosotros.timeline.map((x, j) => j === i ? { ...x, year: e.target.value } : x);
                                setNosotros(p => ({ ...p, timeline: nuevos }));
                              }}
                              onBlur={async () => { await putClave('nosotros', 'timeline', nosotros.timeline); }}
                              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-purple-500"
                              placeholder="2020"
                            />
                          </div>
                          <div className="md:col-span-3">
                            <label className="block text-xs text-gray-500 mb-1">TÃ­tulo</label>
                            <input
                              type="text"
                              value={item.title}
                              onChange={e => {
                                const nuevos = nosotros.timeline.map((x, j) => j === i ? { ...x, title: e.target.value } : x);
                                setNosotros(p => ({ ...p, timeline: nuevos }));
                              }}
                              onBlur={async () => { await putClave('nosotros', 'timeline', nosotros.timeline); }}
                              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-purple-500"
                              placeholder="Nuestros Inicios"
                            />
                          </div>
                        </div>
                        <div>
                          <label className="block text-xs text-gray-500 mb-1">DescripciÃ³n</label>
                          <textarea
                            value={item.description}
                            onChange={e => {
                              const nuevos = nosotros.timeline.map((x, j) => j === i ? { ...x, description: e.target.value } : x);
                              setNosotros(p => ({ ...p, timeline: nuevos }));
                            }}
                            onBlur={async () => { await putClave('nosotros', 'timeline', nosotros.timeline); }}
                            rows={2}
                            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-purple-500 resize-none"
                            placeholder="DescripciÃ³n del evento..."
                          />
                        </div>
                      </div>
                      <div className="flex flex-col gap-1">
                        <button
                          disabled={i === 0}
                          onClick={async () => {
                            const nuevos = [...nosotros.timeline];
                            [nuevos[i - 1], nuevos[i]] = [nuevos[i], nuevos[i - 1]];
                            setNosotros(p => ({ ...p, timeline: nuevos }));
                            await putClave('nosotros', 'timeline', nuevos);
                          }}
                          className="p-1.5 text-gray-400 hover:text-purple-600 hover:bg-purple-50 rounded-lg disabled:opacity-30"
                        >
                          <ChevronUp size={14} />
                        </button>
                        <button
                          disabled={i === nosotros.timeline.length - 1}
                          onClick={async () => {
                            const nuevos = [...nosotros.timeline];
                            [nuevos[i], nuevos[i + 1]] = [nuevos[i + 1], nuevos[i]];
                            setNosotros(p => ({ ...p, timeline: nuevos }));
                            await putClave('nosotros', 'timeline', nuevos);
                          }}
                          className="p-1.5 text-gray-400 hover:text-purple-600 hover:bg-purple-50 rounded-lg disabled:opacity-30"
                        >
                          <ChevronDown size={14} />
                        </button>
                        <button
                          onClick={async () => {
                            const nuevos = nosotros.timeline.filter((_, j) => j !== i);
                            setNosotros(p => ({ ...p, timeline: nuevos }));
                            await putClave('nosotros', 'timeline', nuevos);
                          }}
                          className="p-1.5 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Equipo */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-sm font-semibold text-gray-700 flex items-center gap-1.5">
                  <UserCircle size={14} className="text-gray-400" /> Equipo
                </h4>
                <button
                  onClick={async () => {
                    const nuevos = [...nosotros.equipo, { name: '', role: '', description: '', emoji: '' }];
                    setNosotros(p => ({ ...p, equipo: nuevos }));
                    await putClave('nosotros', 'equipo', nuevos);
                  }}
                  className="flex items-center gap-1 text-xs font-medium text-purple-600 hover:bg-purple-50 px-3 py-1.5 rounded-lg"
                >
                  <Plus size={14} /> Agregar miembro
                </button>
              </div>
              {nosotros.equipo.length === 0 && (
                <p className="text-xs text-gray-400 mb-2">No hay miembros del equipo registrados.</p>
              )}
              <div className="space-y-3">
                {nosotros.equipo.map((miembro, i) => (
                  <div key={i} className="p-4 bg-gray-50 rounded-xl border border-gray-100">
                    <div className="flex items-start gap-3">
                      <div className="flex-1 space-y-3">
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                          <div>
                            <label className="block text-xs text-gray-500 mb-1">Emoji</label>
                            <input
                              type="text"
                              value={miembro.emoji}
                              onChange={e => {
                                const nuevos = nosotros.equipo.map((x, j) => j === i ? { ...x, emoji: e.target.value } : x);
                                setNosotros(p => ({ ...p, equipo: nuevos }));
                              }}
                              onBlur={async () => { await putClave('nosotros', 'equipo', nosotros.equipo); }}
                              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-purple-500"
                              placeholder="ðŸ‘©â€ðŸ³"
                            />
                          </div>
                          <div>
                            <label className="block text-xs text-gray-500 mb-1">Nombre</label>
                            <input
                              type="text"
                              value={miembro.name}
                              onChange={e => {
                                const nuevos = nosotros.equipo.map((x, j) => j === i ? { ...x, name: e.target.value } : x);
                                setNosotros(p => ({ ...p, equipo: nuevos }));
                              }}
                              onBlur={async () => { await putClave('nosotros', 'equipo', nosotros.equipo); }}
                              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-purple-500"
                              placeholder="MarÃ­a GonzÃ¡lez"
                            />
                          </div>
                          <div className="md:col-span-2">
                            <label className="block text-xs text-gray-500 mb-1">Rol</label>
                            <input
                              type="text"
                              value={miembro.role}
                              onChange={e => {
                                const nuevos = nosotros.equipo.map((x, j) => j === i ? { ...x, role: e.target.value } : x);
                                setNosotros(p => ({ ...p, equipo: nuevos }));
                              }}
                              onBlur={async () => { await putClave('nosotros', 'equipo', nosotros.equipo); }}
                              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-purple-500"
                              placeholder="Fundadora & Repostera Principal"
                            />
                          </div>
                        </div>
                        <div>
                          <label className="block text-xs text-gray-500 mb-1">DescripciÃ³n</label>
                          <textarea
                            value={miembro.description}
                            onChange={e => {
                              const nuevos = nosotros.equipo.map((x, j) => j === i ? { ...x, description: e.target.value } : x);
                              setNosotros(p => ({ ...p, equipo: nuevos }));
                            }}
                            onBlur={async () => { await putClave('nosotros', 'equipo', nosotros.equipo); }}
                            rows={2}
                            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-purple-500 resize-none"
                            placeholder="DescripciÃ³n del miembro..."
                          />
                        </div>
                      </div>
                      <button
                        onClick={async () => {
                          const nuevos = nosotros.equipo.filter((_, j) => j !== i);
                          setNosotros(p => ({ ...p, equipo: nuevos }));
                          await putClave('nosotros', 'equipo', nuevos);
                        }}
                        className="p-2 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* â•â•â•â•â•â•â•â• TAB: INICIO â•â•â•â•â•â•â•â• */}
      {tab === 'inicio' && (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm">
          <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
            <h3 className="font-bold text-gray-800 flex items-center gap-2">
              <Home size={18} className="text-purple-600" /> PÃ¡gina de Inicio
            </h3>
            <button
              disabled={guardando}
              onClick={handleGuardar}
              className="flex items-center gap-2 px-4 py-2 bg-[#2d1b4e] text-white text-sm font-medium rounded-xl hover:bg-[#3a2260] disabled:opacity-50"
            >
              {guardando ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />} Guardar Cambios
            </button>
          </div>
          <div className="p-6 space-y-6">
            {/* Hero */}
            <div>
              <h4 className="text-sm font-semibold text-gray-700 mb-3">SecciÃ³n Hero</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-gray-500 mb-1">TÃ­tulo principal</label>
                  <input
                    type="text"
                    value={inicio.hero.titulo}
                    onChange={e => setInicio(p => ({ ...p, hero: { ...p.hero, titulo: e.target.value } }))}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500"
                    placeholder="Endulzando momentos"
                  />
                </div>
                <div>
                  <label className="block text-xs text-gray-500 mb-1">SubtÃ­tulo</label>
                  <input
                    type="text"
                    value={inicio.hero.subtitulo}
                    onChange={e => setInicio(p => ({ ...p, hero: { ...p.hero, subtitulo: e.target.value } }))}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500"
                    placeholder="ReposterÃ­a artesanal en Huejutla"
                  />
                </div>
              </div>
            </div>

            {/* Testimonios Config */}
            <div>
              <h4 className="text-sm font-semibold text-gray-700 mb-3">ConfiguraciÃ³n de Testimonios</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-gray-500 mb-1">Cantidad a mostrar</label>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={inicio.testimonios_config.cantidad}
                    onChange={e => setInicio(p => ({
                      ...p,
                      testimonios_config: { ...p.testimonios_config, cantidad: Number(e.target.value) || 1 },
                    }))}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500"
                  />
                </div>
                <div>
                  <label className="block text-xs text-gray-500 mb-1">Estrellas mÃ­nimas</label>
                  <input
                    type="number"
                    min={1}
                    max={5}
                    value={inicio.testimonios_config.min_estrellas}
                    onChange={e => setInicio(p => ({
                      ...p,
                      testimonios_config: { ...p.testimonios_config, min_estrellas: Number(e.target.value) || 1 },
                    }))}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500"
                  />
                  <p className="text-xs text-gray-400 mt-1">Solo se mostrarÃ¡n testimonios con al menos esta calificaciÃ³n</p>
                </div>
              </div>
            </div>

            {/* Temporadas de Promociones */}
            <div>
              <h4 className="text-sm font-semibold text-gray-700 mb-3">Temporadas para Promociones</h4>
              <p className="text-xs text-gray-400 mb-3">Las estacionales (Primavera, Verano, OtoÃ±o, Invierno) agregan el aÃ±o actual automÃ¡ticamente. Las demÃ¡s se muestran tal cual.</p>
              <div className="flex flex-wrap gap-2 mb-3">
                {temporadas.map((t, i) => (
                  <div key={i} className="group flex items-center gap-1 bg-gray-100 px-3 py-1.5 rounded-lg text-sm">
                    {editandoTempIdx === i ? (
                      <>
                        <input type="text" value={editTempValor} onChange={e => setEditTempValor(e.target.value)}
                          onKeyDown={e => { if (e.key === 'Enter') { setTemporadas(p => p.map((v, j) => j === i ? editTempValor.trim() : v)); setEditandoTempIdx(null); } }}
                          className="px-2 py-0.5 border border-purple-300 rounded text-xs w-32 focus:outline-none" autoFocus />
                        <button onClick={() => { setTemporadas(p => p.map((v, j) => j === i ? editTempValor.trim() : v)); setEditandoTempIdx(null); }}
                          className="text-green-500 hover:text-green-700"><Check size={14} /></button>
                        <button onClick={() => setEditandoTempIdx(null)} className="text-gray-400 hover:text-gray-600"><X size={14} /></button>
                      </>
                    ) : (
                      <>
                        <span className="text-gray-700">{t}</span>
                        <button onClick={() => { setEditandoTempIdx(i); setEditTempValor(t); }}
                          className="text-gray-400 hover:text-blue-500 opacity-0 group-hover:opacity-100 transition-opacity"><Edit3 size={12} /></button>
                        <button onClick={() => setTemporadas(p => p.filter((_, j) => j !== i))}
                          className="text-gray-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"><Trash2 size={12} /></button>
                      </>
                    )}
                  </div>
                ))}
              </div>
              <div className="flex gap-2">
                <input type="text" value={nuevaTemporada} onChange={e => setNuevaTemporada(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter' && nuevaTemporada.trim()) { setTemporadas(p => [...p, nuevaTemporada.trim()]); setNuevaTemporada(''); } }}
                  placeholder="Nueva temporada..." className="flex-1 px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-purple-500" />
                <button onClick={() => { if (nuevaTemporada.trim()) { setTemporadas(p => [...p, nuevaTemporada.trim()]); setNuevaTemporada(''); } }}
                  disabled={!nuevaTemporada.trim()}
                  className="px-4 py-2 bg-[#2d1b4e] text-white rounded-xl text-sm font-medium hover:bg-[#3a2260] disabled:opacity-40">
                  <Plus size={16} />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* â•â•â• PERSONALIZACIÃ“N â•â•â• */}
      {tab === 'personalizacion' && (
        <PersonalizacionSitio />
      )}

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 animate-fade-in-up">
          <div className={`flex items-center gap-3 px-5 py-3 rounded-xl shadow-lg border ${
            toast.tipo === 'exito'
              ? 'bg-green-50 border-green-200 text-green-800'
              : 'bg-red-50 border-red-200 text-red-800'
          }`}>
            {toast.tipo === 'exito'
              ? <Check size={18} className="text-green-600" />
              : <AlertTriangle size={18} className="text-red-600" />
            }
            <p className="text-sm font-medium">{toast.mensaje}</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default GestionContenido;
