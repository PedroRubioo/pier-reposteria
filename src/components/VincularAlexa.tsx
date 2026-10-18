import { Mic, Copy, Check, AlertCircle } from 'lucide-react';
import { formatoTiempo, useCodigoAlexa } from '../hooks/useCodigoAlexa';

// Sección "Vincular con Alexa" del sitio: genera un código de un solo uso
// (5 min) para decirlo por voz a la skill. La usan el perfil del cliente y
// los inicios de empleado y gerencia; Mi cuenta de dirección usa la misma
// lógica (useCodigoAlexa) con el estilo del panel.
const VincularAlexa = () => {
  const { codigo, segundos, generando, error, copiado, generar, copiar } = useCodigoAlexa();

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
      <div className="flex items-center gap-3 mb-2">
        <div className="w-11 h-11 bg-gradient-to-br from-pier-verde to-pier-verde-oscuro rounded-xl flex items-center justify-center">
          <Mic size={20} className="text-white" />
        </div>
        <div>
          <h3 className="text-lg font-bold text-pier-verde-oscuro">Vincular con Alexa</h3>
          <p className="text-sm text-gray-500">Tu asistente por voz de Pier Repostería</p>
        </div>
      </div>

      <p className="text-sm text-gray-600 mt-3">
        Genera un código de un solo uso (expira en 5 minutos) y dile a tu Alexa:{' '}
        <span className="font-semibold text-pier-verde-oscuro">"Alexa, abre pier asistente"</span> y luego{' '}
        <span className="font-semibold text-pier-verde-oscuro">"vincula mi cuenta con el código..."</span>
      </p>

      {error && (
        <div className="mt-4 flex items-center gap-2 bg-red-50 border border-red-200 text-red-800 px-4 py-2.5 rounded-xl">
          <AlertCircle size={16} /><p className="text-sm">{error}</p>
        </div>
      )}

      {codigo ? (
        <div className="mt-5 bg-pier-arena/40 border-2 border-pier-verde/20 rounded-2xl p-6 flex flex-col items-center">
          <p className="text-xs uppercase tracking-widest text-gray-500 font-semibold">Tu código de vinculación</p>
          <div className="flex items-center gap-3 mt-2">
            <p className="text-5xl font-bold text-pier-verde-oscuro tracking-[0.3em]">{codigo}</p>
            <button onClick={copiar} title="Copiar código"
              className="w-10 h-10 rounded-xl border-2 border-gray-200 flex items-center justify-center text-gray-500 hover:border-pier-verde hover:text-pier-verde transition-colors">
              {copiado ? <Check size={18} className="text-green-600" /> : <Copy size={18} />}
            </button>
          </div>
          <p className="text-sm text-gray-500 mt-3">
            Expira en <span className="font-bold text-pier-verde-oscuro">{formatoTiempo(segundos)}</span> · un solo uso
          </p>
          <p className="text-sm text-gray-600 mt-2 text-center">
            Dile: <span className="italic">"vincula mi cuenta con el código {codigo.split('').join(' ')}"</span>
          </p>
        </div>
      ) : (
        <button onClick={generar} disabled={generando}
          className="mt-5 w-full py-3 bg-gradient-to-r from-pier-verde to-pier-verde-oscuro text-white rounded-xl font-semibold hover:shadow-lg transition-all disabled:opacity-50 flex items-center justify-center gap-2">
          {generando
            ? <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>Generando...</>
            : <><Mic size={18} /> Generar código de vinculación</>}
        </button>
      )}

      <p className="text-xs text-gray-400 mt-4">
        Para desvincular, dile a tu Alexa: "cierra sesión". Tu cuenta se desconecta de ese dispositivo al instante.
      </p>
    </div>
  );
};

export default VincularAlexa;
