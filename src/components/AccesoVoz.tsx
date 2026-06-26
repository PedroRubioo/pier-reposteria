import { useState } from 'react';
import { Mic, Hash, KeyRound, ShieldOff, AlertTriangle, Check, X, Loader2, Copy, RefreshCw } from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const getHeaders = () => ({
  Authorization: `Bearer ${localStorage.getItem('pierreposteria_token')}`,
  'Content-Type': 'application/json',
});

interface AccesoVozProps {
  usuarioId: number;
  codigoEmpleado: number | null;
  tienePin: boolean;
  pinActualizadoAt: string | null;
  pinBloqueadoHasta: string | null;
  intentosFallidos: number;
  onActualizado: () => void;
  onToast: (msg: string, tipo: 'exito' | 'error') => void;
}

function generarPinAleatorio(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

function formatearFecha(fecha: string): string {
  return new Date(fecha).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

const AccesoVoz: React.FC<AccesoVozProps> = ({
  usuarioId, codigoEmpleado, tienePin, pinActualizadoAt, pinBloqueadoHasta, intentosFallidos,
  onActualizado, onToast,
}) => {
  const [modo, setModo] = useState<'idle' | 'editarCodigo' | 'rotarPin' | 'configurar'>('idle');
  const [valorCodigo, setValorCodigo] = useState('');
  const [pinGenerado, setPinGenerado] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [confirmandoRevocar, setConfirmandoRevocar] = useState(false);

  const bloqueado = pinBloqueadoHasta && new Date(pinBloqueadoHasta) > new Date();

  const asignarCodigo = async () => {
    const codigo = parseInt(valorCodigo);
    if (!Number.isInteger(codigo) || codigo < 100 || codigo > 999999) {
      onToast('El código debe ser un número entre 100 y 999999', 'error');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/auth/asignar-codigo/${usuarioId}`, {
        method: 'PUT', headers: getHeaders(), body: JSON.stringify({ codigo_empleado: codigo }),
      });
      const data = await res.json();
      if (data.success) {
        onToast('Código asignado correctamente', 'exito');
        setModo('idle');
        setValorCodigo('');
        onActualizado();
      } else {
        onToast(data.message || 'No se pudo asignar el código', 'error');
      }
    } catch {
      onToast('Error de conexión', 'error');
    } finally {
      setLoading(false);
    }
  };

  const rotarPin = async () => {
    const pin = generarPinAleatorio();
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/auth/asignar-pin/${usuarioId}`, {
        method: 'PUT', headers: getHeaders(), body: JSON.stringify({ pin }),
      });
      const data = await res.json();
      if (data.success) {
        setPinGenerado(pin);
        onToast('PIN generado. Cópialo y compártelo de forma segura.', 'exito');
        onActualizado();
      } else {
        onToast(data.message || 'No se pudo generar el PIN', 'error');
      }
    } catch {
      onToast('Error de conexión', 'error');
    } finally {
      setLoading(false);
    }
  };

  const configurarCompleto = async () => {
    const codigo = parseInt(valorCodigo);
    if (!Number.isInteger(codigo) || codigo < 100 || codigo > 999999) {
      onToast('El código debe ser un número entre 100 y 999999', 'error');
      return;
    }
    setLoading(true);
    try {
      const resCodigo = await fetch(`${API_URL}/api/auth/asignar-codigo/${usuarioId}`, {
        method: 'PUT', headers: getHeaders(), body: JSON.stringify({ codigo_empleado: codigo }),
      });
      const dataCodigo = await resCodigo.json();
      if (!dataCodigo.success) {
        onToast(dataCodigo.message || 'No se pudo asignar el código', 'error');
        setLoading(false);
        return;
      }
      const pin = generarPinAleatorio();
      const resPin = await fetch(`${API_URL}/api/auth/asignar-pin/${usuarioId}`, {
        method: 'PUT', headers: getHeaders(), body: JSON.stringify({ pin }),
      });
      const dataPin = await resPin.json();
      if (dataPin.success) {
        setPinGenerado(pin);
        onToast('Acceso por voz configurado. Cópialo y compártelo de forma segura.', 'exito');
        onActualizado();
      } else {
        onToast(dataPin.message || 'No se pudo asignar el PIN', 'error');
      }
    } catch {
      onToast('Error de conexión', 'error');
    } finally {
      setLoading(false);
    }
  };

  const revocar = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/auth/revocar-acceso-voz/${usuarioId}`, {
        method: 'DELETE', headers: getHeaders(),
      });
      const data = await res.json();
      if (data.success) {
        onToast('Acceso por voz revocado', 'exito');
        setConfirmandoRevocar(false);
        setPinGenerado(null);
        onActualizado();
      } else {
        onToast(data.message || 'No se pudo revocar', 'error');
      }
    } catch {
      onToast('Error de conexión', 'error');
    } finally {
      setLoading(false);
    }
  };

  const copiarPin = () => {
    if (pinGenerado) {
      navigator.clipboard.writeText(pinGenerado).catch(() => {});
      onToast('PIN copiado al portapapeles', 'exito');
    }
  };

  return (
    <div className="rounded-xl border border-pier-gold/30 bg-pier-sand/30 p-4 space-y-3">
      <div className="flex items-center gap-2">
        <Mic className="w-4 h-4 text-pier-purple" />
        <h4 className="text-sm font-semibold text-pier-purple">Acceso por voz (Alexa)</h4>
      </div>

      {codigoEmpleado === null && !pinGenerado && (
        modo === 'configurar' ? (
          <div className="space-y-2">
            <label className="block text-xs font-medium text-gray-700">Código de empleado (100-999999)</label>
            <div className="flex gap-2">
              <input
                type="number"
                min={100}
                max={999999}
                value={valorCodigo}
                onChange={e => setValorCodigo(e.target.value)}
                placeholder="Ej. 102"
                className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-pier-verde focus:border-transparent"
                disabled={loading}
                autoFocus
              />
              <button
                onClick={configurarCompleto}
                disabled={loading || !valorCodigo}
                className="px-3 py-2 bg-pier-verde text-white text-sm rounded-lg hover:bg-pier-verde/90 disabled:opacity-50 flex items-center gap-1"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                Asignar
              </button>
              <button
                onClick={() => { setModo('idle'); setValorCodigo(''); }}
                disabled={loading}
                className="px-3 py-2 bg-gray-200 text-gray-700 text-sm rounded-lg hover:bg-gray-300"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-gray-500">Se generará un PIN automáticamente. Anótalo y compártelo con el empleado de forma segura.</p>
          </div>
        ) : (
          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-600">No tiene acceso por voz configurado</span>
            <button
              onClick={() => setModo('configurar')}
              className="px-3 py-1.5 bg-pier-purple text-white text-xs rounded-lg hover:bg-pier-purple/90 flex items-center gap-1"
            >
              <Mic className="w-3 h-3" /> Configurar
            </button>
          </div>
        )
      )}

      {codigoEmpleado !== null && (
        <>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="flex items-center gap-2">
              <Hash className="w-3.5 h-3.5 text-pier-gold" />
              <div>
                <div className="text-gray-500">Código</div>
                <div className="font-mono font-semibold text-pier-purple text-sm">{codigoEmpleado}</div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <KeyRound className="w-3.5 h-3.5 text-pier-gold" />
              <div>
                <div className="text-gray-500">PIN</div>
                <div className="text-gray-700">
                  {tienePin
                    ? (pinActualizadoAt ? `Actualizado ${formatearFecha(pinActualizadoAt)}` : 'Configurado')
                    : <span className="text-amber-600 font-medium">Sin asignar</span>}
                </div>
              </div>
            </div>
          </div>

          {bloqueado && (
            <div className="flex items-center gap-2 bg-red-50 border border-red-200 rounded-lg p-2 text-xs text-red-700">
              <AlertTriangle className="w-4 h-4 flex-shrink-0" />
              <span>Cuenta bloqueada hasta {formatearFecha(pinBloqueadoHasta!)} ({intentosFallidos} intentos fallidos)</span>
            </div>
          )}
          {!bloqueado && intentosFallidos > 0 && (
            <div className="flex items-center gap-2 bg-amber-50 border border-amber-200 rounded-lg p-2 text-xs text-amber-700">
              <AlertTriangle className="w-4 h-4 flex-shrink-0" />
              <span>{intentosFallidos} intento{intentosFallidos > 1 ? 's' : ''} fallido{intentosFallidos > 1 ? 's' : ''} reciente{intentosFallidos > 1 ? 's' : ''}</span>
            </div>
          )}

          {pinGenerado && (
            <div className="bg-pier-verde/10 border-2 border-pier-verde rounded-lg p-3 space-y-2">
              <div className="text-xs font-semibold text-pier-verde">NUEVO PIN — guárdalo, solo se muestra esta vez</div>
              <div className="flex items-center justify-between bg-white border border-pier-verde rounded-lg px-3 py-2">
                <span className="font-mono text-2xl font-bold tracking-widest text-pier-purple">{pinGenerado}</span>
                <button
                  onClick={copiarPin}
                  className="px-2 py-1 bg-pier-verde text-white text-xs rounded hover:bg-pier-verde/90 flex items-center gap-1"
                >
                  <Copy className="w-3 h-3" /> Copiar
                </button>
              </div>
              <button
                onClick={() => setPinGenerado(null)}
                className="text-xs text-gray-500 hover:text-gray-700"
              >
                Listo, ocultar
              </button>
            </div>
          )}

          {!pinGenerado && (
            <>
              {modo === 'editarCodigo' ? (
                <div className="flex gap-2">
                  <input
                    type="number"
                    min={100}
                    max={999999}
                    value={valorCodigo}
                    onChange={e => setValorCodigo(e.target.value)}
                    placeholder={String(codigoEmpleado)}
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-pier-verde"
                    disabled={loading}
                    autoFocus
                  />
                  <button onClick={asignarCodigo} disabled={loading || !valorCodigo} className="px-3 py-2 bg-pier-verde text-white text-sm rounded-lg hover:bg-pier-verde/90 disabled:opacity-50">
                    {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                  </button>
                  <button onClick={() => { setModo('idle'); setValorCodigo(''); }} disabled={loading} className="px-3 py-2 bg-gray-200 text-gray-700 text-sm rounded-lg hover:bg-gray-300">
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => { setModo('editarCodigo'); setValorCodigo(String(codigoEmpleado)); }}
                    disabled={loading}
                    className="px-3 py-1.5 bg-white border border-gray-300 text-gray-700 text-xs rounded-lg hover:bg-gray-50 flex items-center gap-1"
                  >
                    <Hash className="w-3 h-3" /> Cambiar código
                  </button>
                  <button
                    onClick={rotarPin}
                    disabled={loading}
                    className="px-3 py-1.5 bg-pier-purple text-white text-xs rounded-lg hover:bg-pier-purple/90 disabled:opacity-50 flex items-center gap-1"
                  >
                    {loading ? <Loader2 className="w-3 h-3 animate-spin" /> : <RefreshCw className="w-3 h-3" />}
                    {tienePin ? 'Rotar PIN' : 'Generar PIN'}
                  </button>
                  <button
                    onClick={() => setConfirmandoRevocar(true)}
                    disabled={loading}
                    className="px-3 py-1.5 bg-white border border-red-300 text-red-600 text-xs rounded-lg hover:bg-red-50 flex items-center gap-1 ml-auto"
                  >
                    <ShieldOff className="w-3 h-3" /> Revocar
                  </button>
                </div>
              )}
            </>
          )}

          {confirmandoRevocar && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-3 space-y-2">
              <p className="text-xs text-red-800">¿Revocar el acceso por voz? El empleado dejará de poder usar Alexa hasta que se configure de nuevo.</p>
              <div className="flex gap-2 justify-end">
                <button onClick={() => setConfirmandoRevocar(false)} disabled={loading} className="px-3 py-1 bg-white border border-gray-300 text-gray-700 text-xs rounded hover:bg-gray-50">
                  Cancelar
                </button>
                <button onClick={revocar} disabled={loading} className="px-3 py-1 bg-red-600 text-white text-xs rounded hover:bg-red-700 disabled:opacity-50 flex items-center gap-1">
                  {loading ? <Loader2 className="w-3 h-3 animate-spin" /> : null}
                  Sí, revocar
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default AccesoVoz;
