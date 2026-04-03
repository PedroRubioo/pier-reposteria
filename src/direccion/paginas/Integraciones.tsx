import React, { useState } from 'react';
import {
  Plug, Check, AlertTriangle,
  CreditCard, Mail, Shield, Globe, Server,
  Image, Database, Loader2, Zap
} from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL ||
  (window.location.hostname === 'localhost'
    ? 'http://localhost:5000/api'
    : 'https://pier-reposteria-backend.onrender.com/api');

const getHeaders = () => ({
  'Authorization': `Bearer ${localStorage.getItem('pierreposteria_token')}`,
  'Content-Type': 'application/json',
});

interface Integracion {
  id: string;
  nombre: string;
  descripcion: string;
  icono: typeof CreditCard;
  version: string;
}

interface ToastState {
  ok: boolean;
  msg: string;
}

const integraciones: Integracion[] = [
  { id: 'stripe', nombre: 'Stripe', descripcion: 'Pasarela de pagos online con tarjeta de crédito/débito', icono: CreditCard, version: 'v2024-12-18.acacia' },
  { id: 'brevo', nombre: 'Brevo (Sendinblue)', descripcion: 'Email transaccional y marketing', icono: Mail, version: 'API v3' },
  { id: 'google', nombre: 'Google OAuth', descripcion: 'Autenticación con cuenta de Google (Passport.js)', icono: Shield, version: 'OAuth 2.0' },
  { id: 'vercel', nombre: 'Vercel', descripcion: 'Hosting del frontend React', icono: Globe, version: 'Producción' },
  { id: 'render', nombre: 'Render', descripcion: 'Hosting del backend Node.js', icono: Server, version: 'Web Service' },
  { id: 'cloudinary', nombre: 'Cloudinary', descripcion: 'Almacenamiento y transformación de imágenes', icono: Image, version: 'SDK v2' },
  { id: 'neon', nombre: 'Neon', descripcion: 'Base de datos PostgreSQL serverless', icono: Database, version: 'PostgreSQL 16' },
];

const Integraciones: React.FC = () => {
  const [probando, setProbando] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);

  const probarConexion = async () => {
    setProbando(true);
    setToast(null);
    try {
      const res = await fetch(`${API_URL}/health`, { headers: getHeaders() });
      if (res.ok) {
        const data: Record<string, string> = await res.json();
        const dbStatus = data.database === 'connected' ? ' · BD conectada' : '';
        setToast({ ok: true, msg: `Backend respondió correctamente (${data.status || 'ok'})${dbStatus}` });
      } else {
        setToast({ ok: false, msg: `Backend respondió con error: HTTP ${res.status}` });
      }
    } catch {
      setToast({ ok: false, msg: 'No se pudo conectar al backend (sin respuesta)' });
    } finally {
      setProbando(false);
      setTimeout(() => setToast(null), 5000);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <Plug size={24} className="text-[#2D1B4E]" /> Integraciones
          </h2>
          <p className="text-sm text-gray-500 mt-1">Servicios externos configurados en el sistema</p>
        </div>
        <button
          onClick={probarConexion}
          disabled={probando}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium border transition-colors bg-[#2D1B4E] text-white hover:bg-[#3d2568] disabled:opacity-60 disabled:cursor-wait"
        >
          {probando ? <Loader2 size={16} className="animate-spin" /> : <Zap size={16} />}
          {probando ? 'Probando...' : 'Probar conexión al backend'}
        </button>
      </div>

      {/* Resumen */}
      <div className="bg-[#2D1B4E] rounded-xl p-5 text-white">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-white/10 rounded-xl flex items-center justify-center">
            <Check size={24} />
          </div>
          <div>
            <p className="text-2xl font-bold">{integraciones.length} servicios configurados</p>
            <p className="text-sm text-white/70">Todas las integraciones están activas y configuradas en el entorno</p>
          </div>
        </div>
      </div>

      {/* Lista de integraciones */}
      <div className="space-y-3">
        {integraciones.map((integ) => {
          const Icon = integ.icono;
          return (
            <div
              key={integ.id}
              className="bg-white rounded-xl border border-gray-100 shadow-sm p-5 hover:border-[#2D1B4E]/20 transition-colors"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#2D1B4E]/5 flex items-center justify-center">
                    <Icon size={20} className="text-[#2D1B4E]" />
                  </div>
                  <div>
                    <p className="font-semibold text-gray-800">{integ.nombre}</p>
                    <p className="text-xs text-gray-400">{integ.descripcion}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-gray-400 hidden sm:block">{integ.version}</span>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border bg-green-50 text-green-700 border-green-200">
                    <span className="w-2 h-2 rounded-full bg-green-500" />
                    Configurado
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 animate-in fade-in slide-in-from-bottom-4">
          <div className={`flex items-center gap-3 px-5 py-3 rounded-xl shadow-lg border ${toast.ok ? 'bg-green-50 border-green-200 text-green-800' : 'bg-red-50 border-red-200 text-red-800'}`}>
            {toast.ok ? <Check size={18} className="text-green-600" /> : <AlertTriangle size={18} className="text-red-600" />}
            <p className="text-sm font-medium">{toast.msg}</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default Integraciones;
