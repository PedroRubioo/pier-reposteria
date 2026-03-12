import React, { useState, useCallback } from 'react';
import {
  Settings, Save, Check, AlertTriangle, CreditCard, Shield, Mail, Clock,
  Lock, Globe, RefreshCw, DollarSign, RotateCcw, Key, Server
} from 'lucide-react';

type Seccion = 'pagos' | 'reembolsos' | 'seguridad' | 'email' | 'general';

const SECCIONES: { key: Seccion; label: string; icon: typeof Settings }[] = [
  { key: 'pagos', label: 'Pagos (Stripe)', icon: CreditCard },
  { key: 'reembolsos', label: 'Reembolsos', icon: RotateCcw },
  { key: 'seguridad', label: 'Seguridad', icon: Shield },
  { key: 'email', label: 'Email (Brevo)', icon: Mail },
  { key: 'general', label: 'General', icon: Globe },
];

const ConfiguracionSistema: React.FC = () => {
  const [seccion, setSeccion] = useState<Seccion>('pagos');
  const [toast, setToast] = useState<{ msg: string; tipo: 'exito' | 'error' } | null>(null);
  const [confirmarGuardar, setConfirmarGuardar] = useState<{ seccion: string; mensaje: string } | null>(null);
  const mostrarToast = useCallback((m: string, t: 'exito' | 'error') => { setToast({ msg: m, tipo: t }); setTimeout(() => setToast(null), 3000); }, []);

  const [pagos, setPagos] = useState({ moneda: 'MXN', comision: 3.6, comisionFija: 3, modoTest: false, webhookUrl: 'https://api.pier-reposteria.com/webhooks/stripe', skLive: 'sk_live_•••••••••••••••', pkLive: 'pk_live_•••••••••••••••' });
  const [reembolsos, setReembolsos] = useState({ plazoMaxHoras: 24, porcentajeContenido: 50, montoMaximo: 5000, aprobacionAutomatica: false, notificarCliente: true, notificarGerencia: true });
  const [seguridad, setSeguridad] = useState({ jwtExpiracion: 24, maxIntentos: 5, bloqueoMinutos: 30, requiere2FA: false, longitudMinPassword: 8, sesionesSimultaneas: 3 });
  const [email, setEmail] = useState({ remitente: 'no-reply@pier-reposteria.com', nombreRemitente: 'Pier Repostería', apiKey: 'xkeysib-•••••••••••••••', confirmacionPedido: true, notifReembolso: true, marketingEmail: true });
  const [general, setGeneral] = useState({ nombreSitio: 'Pier Repostería', zona: 'America/Mexico_City', idioma: 'es-MX', mantenimiento: false, registroAbierto: true, recogidaMinHoras: 2 });

  const renderInput = (label: string, value: any, onChange: (v: any) => void, type: 'text' | 'number' | 'toggle' | 'password' = 'text', icon?: typeof Settings) => {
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
        <input type={type === 'password' ? 'password' : type === 'number' ? 'number' : 'text'} value={value} onChange={(e) => onChange(type === 'number' ? Number(e.target.value) : e.target.value)}
          className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500" />
      </div>
    );
  };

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
            <button onClick={() => setConfirmarGuardar({ seccion: 'pagos', mensaje: 'Estos cambios afectan directamente los cobros a clientes. ¿Confirmar?' })} className="flex items-center gap-2 px-4 py-2 bg-[#2d1b4e] text-white text-sm font-medium rounded-xl hover:bg-[#3a2260]"><Save size={14} /> Guardar</button>
          </div>
          <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-5">
            {renderInput('Moneda', pagos.moneda, v => setPagos(p => ({ ...p, moneda: v })), 'text', DollarSign)}
            {renderInput('Comisión Stripe (%)', pagos.comision, v => setPagos(p => ({ ...p, comision: v })), 'number', DollarSign)}
            {renderInput('Comisión fija (MXN)', pagos.comisionFija, v => setPagos(p => ({ ...p, comisionFija: v })), 'number', DollarSign)}
            {renderInput('Webhook URL', pagos.webhookUrl, v => setPagos(p => ({ ...p, webhookUrl: v })), 'text', Globe)}
            {renderInput('Secret Key', pagos.skLive, v => setPagos(p => ({ ...p, skLive: v })), 'password', Key)}
            {renderInput('Publishable Key', pagos.pkLive, v => setPagos(p => ({ ...p, pkLive: v })), 'password', Key)}
            <div className="md:col-span-2">
              {renderInput('Modo de pruebas (sandbox)', pagos.modoTest, v => setPagos(p => ({ ...p, modoTest: v })), 'toggle', RefreshCw)}
              {pagos.modoTest && <p className="text-xs text-red-500 mt-2 flex items-center gap-1"><AlertTriangle size={12} /> El modo de pruebas está activo — los pagos reales no se procesarán</p>}
            </div>
          </div>
        </div>
      )}

      {seccion === 'reembolsos' && (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm">
          <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
            <h3 className="font-bold text-gray-800 flex items-center gap-2"><RotateCcw size={18} className="text-purple-600" /> Política de Reembolsos</h3>
            <button onClick={() => mostrarToast('Política de reembolsos guardada', 'exito')} className="flex items-center gap-2 px-4 py-2 bg-[#2d1b4e] text-white text-sm font-medium rounded-xl hover:bg-[#3a2260]"><Save size={14} /> Guardar</button>
          </div>
          <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-5">
            {renderInput('Plazo máximo (horas)', reembolsos.plazoMaxHoras, v => setReembolsos(p => ({ ...p, plazoMaxHoras: v })), 'number', Clock)}
            {renderInput('Contenido mínimo consumido (%)', reembolsos.porcentajeContenido, v => setReembolsos(p => ({ ...p, porcentajeContenido: v })), 'number', DollarSign)}
            {renderInput('Monto máximo reembolsable ($)', reembolsos.montoMaximo, v => setReembolsos(p => ({ ...p, montoMaximo: v })), 'number', DollarSign)}
            <div className="md:col-span-2 space-y-3">
              {renderInput('Aprobación automática', reembolsos.aprobacionAutomatica, v => setReembolsos(p => ({ ...p, aprobacionAutomatica: v })), 'toggle', Check)}
              {renderInput('Notificar al cliente', reembolsos.notificarCliente, v => setReembolsos(p => ({ ...p, notificarCliente: v })), 'toggle', Mail)}
              {renderInput('Notificar a gerencia', reembolsos.notificarGerencia, v => setReembolsos(p => ({ ...p, notificarGerencia: v })), 'toggle', Mail)}
            </div>
          </div>
        </div>
      )}

      {seccion === 'seguridad' && (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm">
          <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
            <h3 className="font-bold text-gray-800 flex items-center gap-2"><Shield size={18} className="text-purple-600" /> Seguridad</h3>
            <button onClick={() => mostrarToast('Configuración de seguridad guardada', 'exito')} className="flex items-center gap-2 px-4 py-2 bg-[#2d1b4e] text-white text-sm font-medium rounded-xl hover:bg-[#3a2260]"><Save size={14} /> Guardar</button>
          </div>
          <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-5">
            {renderInput('Expiración JWT (horas)', seguridad.jwtExpiracion, v => setSeguridad(p => ({ ...p, jwtExpiracion: v })), 'number', Clock)}
            {renderInput('Intentos máximos de login', seguridad.maxIntentos, v => setSeguridad(p => ({ ...p, maxIntentos: v })), 'number', Lock)}
            {renderInput('Bloqueo por intentos (minutos)', seguridad.bloqueoMinutos, v => setSeguridad(p => ({ ...p, bloqueoMinutos: v })), 'number', Clock)}
            {renderInput('Longitud mín. contraseña', seguridad.longitudMinPassword, v => setSeguridad(p => ({ ...p, longitudMinPassword: v })), 'number', Key)}
            {renderInput('Sesiones simultáneas máx.', seguridad.sesionesSimultaneas, v => setSeguridad(p => ({ ...p, sesionesSimultaneas: v })), 'number', Users)}
            <div className="md:col-span-2">{renderInput('Requerir 2FA para roles administrativos', seguridad.requiere2FA, v => setSeguridad(p => ({ ...p, requiere2FA: v })), 'toggle', Shield)}</div>
          </div>
        </div>
      )}

      {seccion === 'email' && (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm">
          <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
            <h3 className="font-bold text-gray-800 flex items-center gap-2"><Mail size={18} className="text-purple-600" /> Configuración de Brevo</h3>
            <button onClick={() => mostrarToast('Configuración de email guardada', 'exito')} className="flex items-center gap-2 px-4 py-2 bg-[#2d1b4e] text-white text-sm font-medium rounded-xl hover:bg-[#3a2260]"><Save size={14} /> Guardar</button>
          </div>
          <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-5">
            {renderInput('Email remitente', email.remitente, v => setEmail(p => ({ ...p, remitente: v })), 'text', Mail)}
            {renderInput('Nombre remitente', email.nombreRemitente, v => setEmail(p => ({ ...p, nombreRemitente: v })), 'text', Mail)}
            {renderInput('API Key de Brevo', email.apiKey, v => setEmail(p => ({ ...p, apiKey: v })), 'password', Key)}
            <div className="md:col-span-2 space-y-3">
              {renderInput('Email de confirmación de pedido', email.confirmacionPedido, v => setEmail(p => ({ ...p, confirmacionPedido: v })), 'toggle', Check)}
              {renderInput('Email de notificación de reembolso', email.notifReembolso, v => setEmail(p => ({ ...p, notifReembolso: v })), 'toggle', Check)}
              {renderInput('Emails de marketing', email.marketingEmail, v => setEmail(p => ({ ...p, marketingEmail: v })), 'toggle', Check)}
            </div>
          </div>
        </div>
      )}

      {seccion === 'general' && (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm">
          <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
            <h3 className="font-bold text-gray-800 flex items-center gap-2"><Globe size={18} className="text-purple-600" /> Parámetros Generales</h3>
            <button onClick={() => setConfirmarGuardar({ seccion: 'general', mensaje: general.mantenimiento ? 'El modo mantenimiento dejará el sitio inaccesible para los clientes. ¿Confirmar?' : 'Se guardarán los parámetros generales. ¿Confirmar?' })} className="flex items-center gap-2 px-4 py-2 bg-[#2d1b4e] text-white text-sm font-medium rounded-xl hover:bg-[#3a2260]"><Save size={14} /> Guardar</button>
          </div>
          <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-5">
            {renderInput('Nombre del sitio', general.nombreSitio, v => setGeneral(p => ({ ...p, nombreSitio: v })), 'text', Globe)}
            {renderInput('Zona horaria', general.zona, v => setGeneral(p => ({ ...p, zona: v })), 'text', Clock)}
            {renderInput('Idioma', general.idioma, v => setGeneral(p => ({ ...p, idioma: v })), 'text', Globe)}
            {renderInput('Tiempo mín. para recogida (horas)', general.recogidaMinHoras, v => setGeneral(p => ({ ...p, recogidaMinHoras: v })), 'number', Clock)}
            <div className="md:col-span-2 space-y-3">
              {renderInput('Modo mantenimiento', general.mantenimiento, v => setGeneral(p => ({ ...p, mantenimiento: v })), 'toggle', Server)}
              {renderInput('Registro de clientes abierto', general.registroAbierto, v => setGeneral(p => ({ ...p, registroAbierto: v })), 'toggle', Users)}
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
              <button onClick={() => { mostrarToast(`Configuración de ${confirmarGuardar.seccion} guardada`, 'exito'); setConfirmarGuardar(null); }}
                className="flex-1 px-4 py-2.5 text-sm font-medium text-white bg-[#2d1b4e] rounded-xl hover:bg-[#3a2260]">Confirmar</button>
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