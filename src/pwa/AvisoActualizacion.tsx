import { useEffect, useRef, useState } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { CheckCircle2, RefreshCw, X } from 'lucide-react';

// Registra el service worker y maneja sus avisos:
//  - "Lista sin conexión": la primera vez que termina de guardar la app.
//  - "Hay una nueva versión": tras un despliegue, la versión nueva queda
//    en espera y solo se activa cuando el usuario pulsa Actualizar. Así no
//    se recarga la página a mitad de un pedido o de un formulario.
//  - "Se actualizó en otra ventana": si otra pestaña activó la versión
//    nueva, esta no se recarga sola; se le avisa y el usuario decide.

// Una PWA instalada puede quedarse abierta días: se revisa cada hora si
// hay una versión nueva publicada
const INTERVALO_REVISION = 60 * 60 * 1000;
const DURACION_AVISO_LISTA = 6000;

const recargar = () => window.location.reload();

export default function AvisoActualizacion() {
  // true solo cuando el usuario pulsó Actualizar en ESTA pestaña
  const actualizacionPedida = useRef(false);
  const [actualizadaEnOtra, setActualizadaEnOtra] = useState(false);

  const {
    needRefresh: [hayVersionNueva, setHayVersionNueva],
    offlineReady: [listaSinConexion, setListaSinConexion],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, registro) {
      if (!registro) return;
      window.setInterval(() => {
        // Sin conexión la revisión falla; se reintenta en el siguiente ciclo
        registro.update().catch(() => undefined);
      }, INTERVALO_REVISION);
    },
    onRegisterError(error) {
      console.error('No se pudo registrar el service worker:', error);
    },
    // La versión nueva ya tomó el control. Sin esta función el plugin
    // recargaría TODAS las pestañas, incluso las que eligieron "Después".
    onNeedReload() {
      if (actualizacionPedida.current) {
        recargar();
      } else {
        setHayVersionNueva(false);
        setActualizadaEnOtra(true);
      }
    },
  });

  const actualizar = () => {
    actualizacionPedida.current = true;
    // Recarga en cuanto la versión nueva toma el control. Hace falta porque
    // el plugin no recarga las pestañas que se abrieron sin service worker
    // (la primera visita o una recarga forzada con Ctrl+Shift+R).
    navigator.serviceWorker?.addEventListener('controllerchange', recargar, { once: true });
    setHayVersionNueva(false);
    void updateServiceWorker(true);
  };

  useEffect(() => {
    if (!listaSinConexion) return;
    const temporizador = window.setTimeout(() => setListaSinConexion(false), DURACION_AVISO_LISTA);
    return () => window.clearTimeout(temporizador);
  }, [listaSinConexion, setListaSinConexion]);

  return (
    <div role="status" aria-live="polite">
      {hayVersionNueva && (
        <div className="pointer-events-auto rounded-xl bg-white border border-gray-200 px-4 py-3 shadow-xl">
          <div className="flex items-start gap-3">
            <RefreshCw className="h-5 w-5 flex-shrink-0 mt-0.5 text-pier-verde-oscuro" aria-hidden="true" />
            <p className="text-sm text-gray-800 leading-snug">
              <span className="font-semibold block">Hay una nueva versión de Pier</span>
              Actualiza para ver los últimos cambios.
            </p>
          </div>
          <div className="flex justify-end gap-2 mt-3">
            <button
              type="button"
              onClick={() => setHayVersionNueva(false)}
              className="px-3 py-1.5 text-sm font-medium text-gray-700 rounded-lg hover:bg-gray-100 transition-colors"
            >
              Después
            </button>
            <button
              type="button"
              onClick={actualizar}
              className="px-4 py-1.5 text-sm font-semibold text-white bg-pier-verde-oscuro rounded-lg hover:brightness-90 transition"
            >
              Actualizar
            </button>
          </div>
        </div>
      )}
      {actualizadaEnOtra && (
        <div className="pointer-events-auto rounded-xl bg-white border border-gray-200 px-4 py-3 shadow-xl">
          <div className="flex items-start gap-3">
            <RefreshCw className="h-5 w-5 flex-shrink-0 mt-0.5 text-pier-verde-oscuro" aria-hidden="true" />
            <p className="text-sm text-gray-800 leading-snug">
              <span className="font-semibold block">Pier se actualizó en otra ventana</span>
              Recarga esta página cuando termines lo que estás haciendo.
            </p>
          </div>
          <div className="flex justify-end mt-3">
            <button
              type="button"
              onClick={recargar}
              className="px-4 py-1.5 text-sm font-semibold text-white bg-pier-verde-oscuro rounded-lg hover:brightness-90 transition"
            >
              Recargar
            </button>
          </div>
        </div>
      )}
      {!hayVersionNueva && !actualizadaEnOtra && listaSinConexion && (
        <div className="pointer-events-auto flex items-center gap-3 rounded-xl bg-white border border-gray-200 px-4 py-3 shadow-xl">
          <CheckCircle2 className="h-5 w-5 flex-shrink-0 text-pier-verde-oscuro" aria-hidden="true" />
          <p className="text-sm text-gray-800 flex-1">Pier ya funciona sin conexión.</p>
          <button
            type="button"
            onClick={() => setListaSinConexion(false)}
            aria-label="Cerrar aviso"
            className="p-1 text-gray-500 rounded-md hover:bg-gray-100 hover:text-gray-800 transition-colors"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
