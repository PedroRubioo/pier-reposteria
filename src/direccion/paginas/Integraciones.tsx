import React, { useState } from 'react';
import {
  Plug, Check, AlertTriangle, Clock,
  CreditCard, Mail, Shield, Globe, Activity, Zap, Server
} from 'lucide-react';

interface Integracion {
  id: string; nombre: string; descripcion: string; estado: 'activo' | 'error' | 'inactivo';
  icono: typeof CreditCard; ultimaVerif: string; version: string;
  metricas: { llamadas24h: number; errores24h: number; latenciaMs: number };
}

const integracionesMock: Integracion[] = [
  { id: 'stripe', nombre: 'Stripe', descripcion: 'Pasarela de pagos online con tarjeta de crédito/débito', estado: 'activo', icono: CreditCard,
    ultimaVerif: '2026-02-28T17:00:00', version: 'v2024-12-18.acacia', metricas: { llamadas24h: 45, errores24h: 0, latenciaMs: 230 } },
  { id: 'brevo', nombre: 'Brevo (Sendinblue)', descripcion: 'Servicio de correo transaccional y marketing', estado: 'activo', icono: Mail,
    ultimaVerif: '2026-02-28T16:30:00', version: 'API v3', metricas: { llamadas24h: 128, errores24h: 2, latenciaMs: 180 } },
  { id: 'google', nombre: 'Google OAuth', descripcion: 'Autenticación con cuenta de Google (Passport.js)', estado: 'activo', icono: Shield,
    ultimaVerif: '2026-02-28T15:00:00', version: 'OAuth 2.0', metricas: { llamadas24h: 23, errores24h: 0, latenciaMs: 150 } },
  { id: 'vercel', nombre: 'Vercel', descripcion: 'Hosting del frontend React', estado: 'activo', icono: Globe,
    ultimaVerif: '2026-02-28T17:00:00', version: 'Deploy #142', metricas: { llamadas24h: 0, errores24h: 0, latenciaMs: 45 } },
  { id: 'render', nombre: 'Render', descripcion: 'Hosting del backend Node.js + PostgreSQL', estado: 'activo', icono: Server,
    ultimaVerif: '2026-02-28T17:00:00', version: 'Web Service', metricas: { llamadas24h: 890, errores24h: 3, latenciaMs: 120 } },
];

const logsMock = [
  { servicio: 'Stripe', evento: 'Webhook payment_intent.succeeded recibido', status: 'ok', fecha: '2026-02-28T16:45:00' },
  { servicio: 'Brevo', evento: 'Email de confirmación enviado a maria.garcia@gmail.com', status: 'ok', fecha: '2026-02-28T16:32:00' },
  { servicio: 'Brevo', evento: 'Error al enviar email: rate limit exceeded', status: 'error', fecha: '2026-02-28T14:10:00' },
  { servicio: 'Google OAuth', evento: 'Login exitoso - carlos.h@gmail.com', status: 'ok', fecha: '2026-02-28T12:05:00' },
  { servicio: 'Render', evento: 'Deploy automático completado (commit a3f1bb0)', status: 'ok', fecha: '2026-02-28T10:00:00' },
  { servicio: 'Stripe', evento: 'Webhook charge.refunded procesado', status: 'ok', fecha: '2026-02-27T16:20:00' },
  { servicio: 'Brevo', evento: 'Error: template_id 42 no encontrado', status: 'error', fecha: '2026-02-27T11:00:00' },
  { servicio: 'Render', evento: 'Health check fallido (timeout 30s) - reinicio automático', status: 'error', fecha: '2026-02-26T03:15:00' },
];

const Integraciones: React.FC = () => {
  const [verLogs, setVerLogs] = useState(false);
  const [filtroLog, setFiltroLog] = useState('todos');
  const [probando, setProbando] = useState<string | null>(null);
  const [resultadoPrueba, setResultadoPrueba] = useState<{ id: string; ok: boolean; msg: string } | null>(null);

  const probarConexion = (id: string, nombre: string) => {
    setProbando(id);
    setResultadoPrueba(null);
    setTimeout(() => {
      const exito = Math.random() > 0.15;
      setProbando(null);
      setResultadoPrueba({ id, ok: exito, msg: exito ? `${nombre} respondió correctamente` : `${nombre} no respondió (timeout)` });
      setTimeout(() => setResultadoPrueba(null), 4000);
    }, 1500);
  };

  const estadoColor = (e: string) => e === 'activo' ? 'bg-green-50 text-green-700 border-green-200' : e === 'error' ? 'bg-red-50 text-red-700 border-red-200' : 'bg-gray-100 text-gray-500 border-gray-200';
  const dotColor = (e: string) => e === 'activo' ? 'bg-green-500' : e === 'error' ? 'bg-red-500' : 'bg-gray-400';
  const formatFecha = (f: string) => new Date(f).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });

  const totalActivos = integracionesMock.filter(i => i.estado === 'activo').length;
  const totalErrores = integracionesMock.reduce((s, i) => s + i.metricas.errores24h, 0);
  const latenciaProm = Math.round(integracionesMock.reduce((s, i) => s + i.metricas.latenciaMs, 0) / integracionesMock.length);

  const logsFiltrados = filtroLog === 'todos' ? logsMock : filtroLog === 'errores' ? logsMock.filter(l => l.status === 'error') : logsMock.filter(l => l.servicio.toLowerCase() === filtroLog);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div><h2 className="text-2xl font-bold text-gray-800">Integraciones y APIs</h2><p className="text-sm text-gray-500 mt-1">Estado y monitoreo de servicios externos</p></div>
        <button onClick={() => setVerLogs(!verLogs)}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium border transition-colors ${verLogs ? 'bg-purple-50 border-purple-200 text-purple-700' : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-50'}`}>
          <Activity size={16} /> Logs
        </button>
      </div>

      {/* Resumen */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'Servicios activos', val: `${totalActivos}/${integracionesMock.length}`, color: 'bg-green-50 text-green-700' },
          { label: 'Errores (24h)', val: totalErrores, color: totalErrores > 0 ? 'bg-red-50 text-red-700' : 'bg-green-50 text-green-700' },
          { label: 'Latencia promedio', val: `${latenciaProm}ms`, color: latenciaProm < 300 ? 'bg-green-50 text-green-700' : 'bg-yellow-50 text-yellow-700' },
        ].map((s, i) => (
          <div key={i} className={`p-4 rounded-xl text-center ${s.color}`}><p className="text-2xl font-bold">{s.val}</p><p className="text-[10px] font-medium">{s.label}</p></div>
        ))}
      </div>

      {/* Integraciones */}
      <div className="space-y-3">
        {integracionesMock.map(integ => {
          const Icon = integ.icono;
          return (
            <div key={integ.id} className={`bg-white rounded-xl border shadow-sm p-5 ${integ.estado === 'error' ? 'border-red-200' : 'border-gray-100'}`}>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${integ.estado === 'activo' ? 'bg-purple-50' : 'bg-red-50'}`}>
                    <Icon size={20} className={integ.estado === 'activo' ? 'text-purple-600' : 'text-red-600'} />
                  </div>
                  <div>
                    <p className="font-semibold text-gray-800">{integ.nombre}</p>
                    <p className="text-xs text-gray-400">{integ.descripcion}</p>
                  </div>
                </div>
                <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${estadoColor(integ.estado)}`}>
                  <span className={`w-2 h-2 rounded-full ${dotColor(integ.estado)}`} />{integ.estado}
                </span>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <div className="p-2.5 bg-gray-50 rounded-lg"><p className="text-[10px] text-gray-500">Llamadas (24h)</p><p className="text-sm font-bold text-gray-800">{integ.metricas.llamadas24h}</p></div>
                <div className={`p-2.5 rounded-lg ${integ.metricas.errores24h > 0 ? 'bg-red-50' : 'bg-gray-50'}`}><p className="text-[10px] text-gray-500">Errores (24h)</p><p className={`text-sm font-bold ${integ.metricas.errores24h > 0 ? 'text-red-600' : 'text-gray-800'}`}>{integ.metricas.errores24h}</p></div>
                <div className="p-2.5 bg-gray-50 rounded-lg"><p className="text-[10px] text-gray-500">Latencia</p><p className="text-sm font-bold text-gray-800">{integ.metricas.latenciaMs}ms</p></div>
                <div className="p-2.5 bg-gray-50 rounded-lg"><p className="text-[10px] text-gray-500">Versión</p><p className="text-sm font-bold text-gray-800 truncate">{integ.version}</p></div>
              </div>
              <p className="text-[10px] text-gray-400 mt-2 flex items-center justify-between">
                <span className="flex items-center gap-1"><Clock size={10} /> Última verificación: {formatFecha(integ.ultimaVerif)}</span>
                <button onClick={() => probarConexion(integ.id, integ.nombre)} disabled={probando === integ.id}
                  className={`flex items-center gap-1 text-[10px] font-medium px-2.5 py-1 rounded-lg transition-colors ${probando === integ.id ? 'bg-purple-100 text-purple-400 cursor-wait' : 'text-purple-600 hover:bg-purple-50'}`}>
                  <Zap size={10} />{probando === integ.id ? 'Probando...' : 'Probar conexión'}
                </button>
              </p>
            </div>
          );
        })}
      </div>

      {/* Logs */}
      {verLogs && (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm">
          <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
            <h3 className="font-bold text-gray-800 flex items-center gap-2"><Activity size={16} className="text-purple-600" /> Logs de servicios</h3>
            <select value={filtroLog} onChange={(e) => setFiltroLog(e.target.value)} className="text-xs px-3 py-1.5 border border-gray-200 rounded-lg bg-white">
              <option value="todos">Todos</option><option value="errores">Solo errores</option><option value="stripe">Stripe</option><option value="brevo">Brevo</option><option value="render">Render</option>
            </select>
          </div>
          <div className="divide-y divide-gray-50 max-h-64 overflow-y-auto">
            {logsFiltrados.map((l, i) => (
              <div key={i} className="flex items-start gap-3 px-5 py-3">
                <div className={`w-2 h-2 rounded-full mt-1.5 flex-shrink-0 ${l.status === 'ok' ? 'bg-green-500' : 'bg-red-500'}`} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2"><span className="text-[10px] px-1.5 py-0.5 rounded bg-gray-100 text-gray-600 font-mono">{l.servicio}</span><p className="text-xs text-gray-700 truncate">{l.evento}</p></div>
                  <p className="text-[10px] text-gray-400 flex items-center gap-1"><Clock size={10} />{formatFecha(l.fecha)}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {resultadoPrueba && (
        <div className="fixed bottom-6 right-6 z-50">
          <div className={`flex items-center gap-3 px-5 py-3 rounded-xl shadow-lg border ${resultadoPrueba.ok ? 'bg-green-50 border-green-200 text-green-800' : 'bg-red-50 border-red-200 text-red-800'}`}>
            {resultadoPrueba.ok ? <Check size={18} className="text-green-600" /> : <AlertTriangle size={18} className="text-red-600" />}
            <p className="text-sm font-medium">{resultadoPrueba.msg}</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default Integraciones;