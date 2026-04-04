import React, { useState, useCallback, useEffect } from 'react';
import {
  Settings, Save, Check, AlertTriangle, CreditCard, Shield, Mail, Clock,
  Lock, Globe, RefreshCw, DollarSign, RotateCcw, Key, Server, Users, Loader2
} from 'lucide-react';

type Seccion = 'pagos' | 'reembolsos' | 'seguridad' | 'email' | 'general';

interface PagosConfig {
  moneda: string;
  comision: number;
  comisionFija: number;
  modoTest: boolean;
  webhookUrl: string;
  skLive: string;
  pkLive: string;
}

interface ReembolsosConfig {
  plazoMaxHoras: number;
  porcentajeContenido: number;
  montoMaximo: number;
  aprobacionAutomatica: boolean;
  notificarCliente: boolean;
  notificarGerencia: boolean;
}

interface SeguridadConfig {
  jwtExpiracion: number;
  maxIntentos: number;
  bloqueoMinutos: number;
  requiere2FA: boolean;
  longitudMinPassword: number;
  sesionesSimultaneas: number;
}

interface EmailConfig {
  remitente: string;
  nombreRemitente: string;
  apiKey: string;
  confirmacionPedido: boolean;
  notifReembolso: boolean;
  marketingEmail: boolean;
}

interface GeneralConfig {
  nombreSitio: string;
  zona: string;
  idioma: string;
  mantenimiento: boolean;
  registroAbierto: boolean;
  recogidaMinHoras: number;
}

interface ConfiguracionResponse {
  success: boolean;
  configuracion: {
    pagos: Partial<PagosConfig>;
    reembolsos: Partial<ReembolsosConfig>;
    seguridad: Partial<SeguridadConfig>;
    email: Partial<EmailConfig>;
    general: Partial<GeneralConfig>;
  };
  raw: { seccion: string; clave: string; valor: string }[];
}

const API_URL = import.meta.env.VITE_API_URL ||
  (window.location.hostname === 'localhost'
    ? 'http://localhost:5000/api'
    : 'https://pier-reposteria-backend.onrender.com/api');

const getHeaders = (): Record<string, string> => ({
  'Authorization': `Bearer ${localStorage.getItem('pierreposteria_token')}`,
  'Content-Type': 'application/json',
});

const SECCIONES: { key: Seccion; label: string; icon: typeof Settings }[] = [
  { key: 'pagos', label: 'Pagos (Stripe)', icon: CreditCard },
  { key: 'reembolsos', label: 'Reembolsos', icon: RotateCcw },
  { key: 'seguridad', label: 'Seguridad', icon: Shield },
  { key: 'email', label: 'Email (Brevo)', icon: Mail },
  { key: 'general', label: 'General', icon: Globe },
];

const DEFAULTS_PAGOS: PagosConfig = { moneda: 'MXN', comision: 3.6, comisionFija: 3, modoTest: false, webhookUrl: 'https://api.pier-reposteria.com/webhooks/stripe', skLive: 'sk_live_...', pkLive: 'pk_live_...' };
const DEFAULTS_REEMBOLSOS: ReembolsosConfig = { plazoMaxHoras: 24, porcentajeContenido: 50, montoMaximo: 5000, aprobacionAutomatica: false, notificarCliente: true, notificarGerencia: true };
const DEFAULTS_SEGURIDAD: SeguridadConfig = { jwtExpiracion: 24, maxIntentos: 5, bloqueoMinutos: 30, requiere2FA: false, longitudMinPassword: 8, sesionesSimultaneas: 3 };
const DEFAULTS_EMAIL: EmailConfig = { remitente: 'no-reply@pier-reposteria.com', nombreRemitente: 'Pier Repostería', apiKey: '', confirmacionPedido: true, notifReembolso: true, marketingEmail: true };
const DEFAULTS_GENERAL: GeneralConfig = { nombreSitio: 'Pier Repostería', zona: 'America/Mexico_City', idioma: 'es-MX', mantenimiento: false, registroAbierto: true, recogidaMinHoras: 2 };

const ConfiguracionSistema: React.FC = () => {
  const [seccion, setSeccion] = useState<Seccion>('pagos');
  const [toast, setToast] = useState<{ msg: string; tipo: 'exito' | 'error' } | null>(null);
  const [confirmarGuardar, setConfirmarGuardar] = useState<{ seccion: string; mensaje: string } | null>(null);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const mostrarToast = useCallback((m: string, t: 'exito' | 'error') => { setToast({ msg: m, tipo: t }); setTimeout(() => setToast(null), 3000); }, []);

  const [pagos, setPagos] = useState<PagosConfig>(DEFAULTS_PAGOS);
  const [reembolsos, setReembolsos] = useState<ReembolsosConfig>(DEFAULTS_REEMBOLSOS);
  const [seguridad, setSeguridad] = useState<SeguridadConfig>(DEFAULTS_SEGURIDAD);
  const [email, setEmail] = useState<EmailConfig>(DEFAULTS_EMAIL);
  const [general, setGeneral] = useState<GeneralConfig>(DEFAULTS_GENERAL);

  useEffect(() => {
    const cargarConfiguracion = async () => {
      try {
        setCargando(true);
        const res = await fetch(`${API_URL}/configuracion`, { headers: getHeaders() });
        if (!res.ok) throw new Error('Error al cargar configuración');
        const data: ConfiguracionResponse = await res.json();
        if (data.success && data.configuracion) {
          const c = data.configuracion;
          setPagos(prev => ({ ...prev, ...c.pagos }));
          setReembolsos(prev => ({ ...prev, ...c.reembolsos }));
          setSeguridad(prev => ({ ...prev, ...c.seguridad }));
          setEmail(prev => ({ ...prev, ...c.email }));
          setGeneral(prev => ({ ...prev, ...c.general }));
        }
      } catch {
        mostrarToast('Error al cargar la configuración del servidor', 'error');
      } finally {
        setCargando(false);
      }
    };
    cargarConfiguracion();
  }, [mostrarToast]);

  const guardarSeccion = useCallback(async (seccionNombre: string, datos: Record<string, string | number | boolean>) => {
    setGuardando(true);
    try {
      const entries = Object.entries(datos);
      for (const [clave, valor] of entries) {
        const res = await fetch(`${API_URL}/configuracion`, {
          method: 'PUT',
          headers: getHeaders(),
          body: JSON.stringify({ seccion: seccionNombre, clave, valor }),
        });
        if (!res.ok) {
          const errorData = await res.json().catch(() => null);
          throw new Error(errorData?.message || `Error al guardar ${clave}`);
        }
      }
      mostrarToast(`Configuración de ${seccionNombre} guardada`, 'exito');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Error desconocido al guardar';
      mostrarToast(message, 'error');
    } finally {
      setGuardando(false);
    }
  }, [mostrarToast]);

  const handleGuardar = useCallback((seccionNombre: string) => {
    switch (seccionNombre) {
      case 'pagos': guardarSeccion('pagos', pagos); break;
      case 'reembolsos': guardarSeccion('reembolsos', reembolsos); break;
      case 'seguridad': guardarSeccion('seguridad', seguridad); break;
      case 'email': guardarSeccion('email', email); break;
      case 'general': guardarSeccion('general', general); break;
    }
  }, [pagos, reembolsos, seguridad, email, general, guardarSeccion]);

  const renderInput = (label: string, value: string | number | boolean, onChange: (v: string | number | boolean) => void, type: 'text' | 'number' | 'toggle' | 'password' = 'text', icon?: typeof Settings) => {
    const Icon = icon;
    if (type === 'toggle') return (
      <div className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
        <div className="flex items-center gap-2">{Icon && <Icon size={14} className="text-gray-400" />}<span className="text-sm text-gray-700">{label}</span></div>
        <button onClick={() => onChange(!value)} className={`relative w-11 h-6 rounded-full transition-colors ${value ? 'bg-purple-500' : 'bg-gray-300'}`}>
          <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${value ? 'left-5.5 translate-x-0' : 'left-0.5'}`} style={{ left: value ? '22px' : '2px' }} />
        </button>
      </div>
    );
    return (
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-1.5 flex items-center gap-1.5">{Icon && <Icon size={14} className="text-gray-400" />}{label}</label>
        <input type={type === 'password' ? 'password' : type === 'number' ? 'number' : 'text'} value={String(value)} onChange={(e) => onChange(type === 'number' ? Number(e.target.value) : e.target.value)}
          className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500" />
      </div>
    );
  };

  const renderGuardarBtn = (seccionKey: string, requiereConfirm: boolean, mensajeConfirm?: string) => (
    <button
      disabled={guardando}
      onClick={() => {
        if (requiereConfirm && mensajeConfirm) {
          setConfirmarGuardar({ seccion: seccionKey, mensaje: mensajeConfirm });
        } else {
          handleGuardar(seccionKey);
        }
      }}
      className="flex items-center gap-2 px-4 py-2 bg-[#2d1b4e] text-white text-sm font-medium rounded-xl hover:bg-[#3a2260] disabled:opacity-50 disabled:cursor-not-allowed"
    >
      {guardando ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />} Guardar
    </button>
  );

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
      <div><h2 className="text-2xl font-bold text-gray-800">Configuración del Sistema</h2><p className="text-sm text-gray-500 mt-1">Ajustes globales que afectan a toda la plataforma</p></div>

      <div className="flex items-center gap-1 bg-white border border-gray-200 rounded-xl p-1 shadow-sm overflow-x-auto">
        {SECCIONES.map(s => { const Icon = s.icon; return (
          <button key={s.key} onClick={() => setSeccion(s.key)} className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all whitespace-nowrap ${seccion === s.key ? 'bg-[#2d1b4e] text-white' : 'text-gray-600 hover:bg-gray-100'}`}><Icon size={16} />{s.label}</button>
        ); })}
      </div>

      {seccion === 'pagos' && (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm">
          <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
            <h3 className="font-bold text-gray-800 flex items-center gap-2"><CreditCard size={18} className="text-purple-600" /> Configuración de Stripe</h3>
            {renderGuardarBtn('pagos', true, 'Estos cambios afectan directamente los cobros a clientes. ¿Confirmar?')}
          </div>
          <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-5">
            {renderInput('Moneda', pagos.moneda, v => setPagos(p => ({ ...p, moneda: String(v) })), 'text', DollarSign)}
            {renderInput('Comisión Stripe (%)', pagos.comision, v => setPagos(p => ({ ...p, comision: Number(v) })), 'number', DollarSign)}
            {renderInput('Comisión fija (MXN)', pagos.comisionFija, v => setPagos(p => ({ ...p, comisionFija: Number(v) })), 'number', DollarSign)}
            {renderInput('Webhook URL', pagos.webhookUrl, v => setPagos(p => ({ ...p, webhookUrl: String(v) })), 'text', Globe)}
            {renderInput('Secret Key', pagos.skLive, v => setPagos(p => ({ ...p, skLive: String(v) })), 'password', Key)}
            {renderInput('Publishable Key', pagos.pkLive, v => setPagos(p => ({ ...p, pkLive: String(v) })), 'password', Key)}
            <div className="md:col-span-2">
              {renderInput('Modo de pruebas (sandbox)', pagos.modoTest, v => setPagos(p => ({ ...p, modoTest: Boolean(v) })), 'toggle', RefreshCw)}
              {pagos.modoTest && <p className="text-xs text-red-500 mt-2 flex items-center gap-1"><AlertTriangle size={12} /> El modo de pruebas está activo — los pagos reales no se procesarán</p>}
            </div>
          </div>
        </div>
      )}

      {seccion === 'reembolsos' && (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm">
          <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
            <h3 className="font-bold text-gray-800 flex items-center gap-2"><RotateCcw size={18} className="text-purple-600" /> Política de Reembolsos</h3>
            {renderGuardarBtn('reembolsos', false)}
          </div>
          <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-5">
            {renderInput('Plazo máximo (horas)', reembolsos.plazoMaxHoras, v => setReembolsos(p => ({ ...p, plazoMaxHoras: Number(v) })), 'number', Clock)}
            {renderInput('Contenido mínimo consumido (%)', reembolsos.porcentajeContenido, v => setReembolsos(p => ({ ...p, porcentajeContenido: Number(v) })), 'number', DollarSign)}
            {renderInput('Monto máximo reembolsable ($)', reembolsos.montoMaximo, v => setReembolsos(p => ({ ...p, montoMaximo: Number(v) })), 'number', DollarSign)}
            <div className="md:col-span-2 space-y-3">
              {renderInput('Aprobación automática', reembolsos.aprobacionAutomatica, v => setReembolsos(p => ({ ...p, aprobacionAutomatica: Boolean(v) })), 'toggle', Check)}
              {renderInput('Notificar al cliente', reembolsos.notificarCliente, v => setReembolsos(p => ({ ...p, notificarCliente: Boolean(v) })), 'toggle', Mail)}
              {renderInput('Notificar a gerencia', reembolsos.notificarGerencia, v => setReembolsos(p => ({ ...p, notificarGerencia: Boolean(v) })), 'toggle', Mail)}
            </div>
          </div>
        </div>
      )}

      {seccion === 'seguridad' && (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm">
          <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
            <h3 className="font-bold text-gray-800 flex items-center gap-2"><Shield size={18} className="text-purple-600" /> Seguridad</h3>
            {renderGuardarBtn('seguridad', false)}
          </div>
          <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-5">
            {renderInput('Expiración JWT (horas)', seguridad.jwtExpiracion, v => setSeguridad(p => ({ ...p, jwtExpiracion: Number(v) })), 'number', Clock)}
            {renderInput('Intentos máximos de login', seguridad.maxIntentos, v => setSeguridad(p => ({ ...p, maxIntentos: Number(v) })), 'number', Lock)}
            {renderInput('Bloqueo por intentos (minutos)', seguridad.bloqueoMinutos, v => setSeguridad(p => ({ ...p, bloqueoMinutos: Number(v) })), 'number', Clock)}
            {renderInput('Longitud mín. contraseña', seguridad.longitudMinPassword, v => setSeguridad(p => ({ ...p, longitudMinPassword: Number(v) })), 'number', Key)}
            {renderInput('Sesiones simultáneas máx.', seguridad.sesionesSimultaneas, v => setSeguridad(p => ({ ...p, sesionesSimultaneas: Number(v) })), 'number', Users)}
            <div className="md:col-span-2">{renderInput('Requerir 2FA para roles administrativos', seguridad.requiere2FA, v => setSeguridad(p => ({ ...p, requiere2FA: Boolean(v) })), 'toggle', Shield)}</div>
          </div>
        </div>
      )}

      {seccion === 'email' && (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm">
          <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
            <h3 className="font-bold text-gray-800 flex items-center gap-2"><Mail size={18} className="text-purple-600" /> Configuración de Brevo</h3>
            {renderGuardarBtn('email', false)}
          </div>
          <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-5">
            {renderInput('Email remitente', email.remitente, v => setEmail(p => ({ ...p, remitente: String(v) })), 'text', Mail)}
            {renderInput('Nombre remitente', email.nombreRemitente, v => setEmail(p => ({ ...p, nombreRemitente: String(v) })), 'text', Mail)}
            {renderInput('API Key de Brevo', email.apiKey, v => setEmail(p => ({ ...p, apiKey: String(v) })), 'password', Key)}
            <div className="md:col-span-2 space-y-3">
              {renderInput('Email de confirmación de pedido', email.confirmacionPedido, v => setEmail(p => ({ ...p, confirmacionPedido: Boolean(v) })), 'toggle', Check)}
              {renderInput('Email de notificación de reembolso', email.notifReembolso, v => setEmail(p => ({ ...p, notifReembolso: Boolean(v) })), 'toggle', Check)}
              {renderInput('Emails de marketing', email.marketingEmail, v => setEmail(p => ({ ...p, marketingEmail: Boolean(v) })), 'toggle', Check)}
            </div>
          </div>
        </div>
      )}

      {seccion === 'general' && (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm">
          <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
            <h3 className="font-bold text-gray-800 flex items-center gap-2"><Globe size={18} className="text-purple-600" /> Parámetros Generales</h3>
            {renderGuardarBtn('general', true, general.mantenimiento ? 'El modo mantenimiento dejará el sitio inaccesible para los clientes. ¿Confirmar?' : 'Se guardarán los parámetros generales. ¿Confirmar?')}
          </div>
          <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-5">
            {renderInput('Nombre del sitio', general.nombreSitio, v => setGeneral(p => ({ ...p, nombreSitio: String(v) })), 'text', Globe)}
            {renderInput('Zona horaria', general.zona, v => setGeneral(p => ({ ...p, zona: String(v) })), 'text', Clock)}
            {renderInput('Idioma', general.idioma, v => setGeneral(p => ({ ...p, idioma: String(v) })), 'text', Globe)}
            {renderInput('Tiempo mín. para recogida (horas)', general.recogidaMinHoras, v => setGeneral(p => ({ ...p, recogidaMinHoras: Number(v) })), 'number', Clock)}
            <div className="md:col-span-2 space-y-3">
              {renderInput('Modo mantenimiento', general.mantenimiento, v => setGeneral(p => ({ ...p, mantenimiento: Boolean(v) })), 'toggle', Server)}
              {renderInput('Registro de clientes abierto', general.registroAbierto, v => setGeneral(p => ({ ...p, registroAbierto: Boolean(v) })), 'toggle', Users)}
            </div>
          </div>
        </div>
      )}

      {/* Modal confirmación cambios sensibles */}
      {confirmarGuardar && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setConfirmarGuardar(null)} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 text-center">
            <div className="w-12 h-12 mx-auto bg-yellow-50 rounded-xl flex items-center justify-center mb-4">
              <AlertTriangle size={24} className="text-yellow-600" />
            </div>
            <h3 className="text-lg font-bold text-gray-800 mb-2">Confirmar cambios</h3>
            <p className="text-sm text-gray-500 mb-6">{confirmarGuardar.mensaje}</p>
            <div className="flex gap-3">
              <button onClick={() => setConfirmarGuardar(null)} className="flex-1 px-4 py-2.5 text-sm font-medium text-gray-700 bg-gray-100 rounded-xl hover:bg-gray-200">Cancelar</button>
              <button
                disabled={guardando}
                onClick={() => { handleGuardar(confirmarGuardar.seccion); setConfirmarGuardar(null); }}
                className="flex-1 px-4 py-2.5 text-sm font-medium text-white bg-[#2d1b4e] rounded-xl hover:bg-[#3a2260] disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {guardando ? <Loader2 size={14} className="animate-spin mx-auto" /> : 'Confirmar'}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-6 right-6 z-50">
          <div className={`flex items-center gap-3 px-5 py-3 rounded-xl shadow-lg border ${toast.tipo === 'exito' ? 'bg-green-50 border-green-200 text-green-800' : 'bg-red-50 border-red-200 text-red-800'}`}>
            {toast.tipo === 'exito' ? <Check size={18} className="text-green-600" /> : <AlertTriangle size={18} className="text-red-600" />}<p className="text-sm font-medium">{toast.msg}</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default ConfiguracionSistema;
