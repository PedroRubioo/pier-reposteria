import { useEffect, useRef, useState } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { AlertTriangle, CheckCircle2, Download, RefreshCw, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { usarEstadoPwa } from './estadoPwa';
import { programarPrecargaPublica } from './precargaPublica';

// Registra el service worker y maneja sus avisos (Diseno_PWA.md §2.10 y §3.3):
//  - "Hay una nueva versión": tras un despliegue, la versión nueva queda
//    en espera y solo se activa cuando el usuario pulsa Actualizar. Así no
//    se recarga la página a mitad de un pedido o de un formulario.
//  - Excepción: al ARRANCAR con conexión, si la persona todavía no ha tocado
//    nada, la versión en espera se activa sola (sin conexión, nunca). Si
//    toca algo mientras se activa, no se le recarga la página: se le avisa.
//  - "Se actualizó en otra ventana": si otra pestaña activó la versión
//    nueva, esta no se recarga sola; se le avisa y el usuario decide.
//  - Dentro de un marco (la vista previa del editor del sitio) no hace nada.
//  - "Listo sin conexión": al visitante, cuando el catálogo y las páginas
//    del sitio ya quedaron guardados; con sesión, el avance del guardado de
//    las pantallas de su rol.

// Una PWA instalada puede quedarse abierta días: se revisa cada hora si
// hay una versión nueva publicada
const INTERVALO_REVISION = 60 * 60 * 1000;
const DURACION_AVISO_LISTA = 6000;
// El avance del guardado solo se muestra si tarda: casi siempre es inmediato
const ESPERA_AVISO_PREPARANDO = 2000;
// localStorage: `versión:rol` del último «Listo: tus pantallas funcionan sin conexión»
const CLAVE_LISTO = 'pier-listo-sin-conexion';
// La revisión que hace el navegador al abrir la app encuentra la versión nueva
// en los primeros segundos. Una que aparezca después (la revisión de cada
// hora) ya no es «al arrancar»: se ofrece con el aviso y la persona decide
const VENTANA_ARRANQUE = 60_000;
// register() se resuelve unos 0.1 s después de abrir la app: antes de activar
// sola la versión en espera se deja este margen para que un primer toque o
// una tecla alcancen a contar
const MARGEN_ACTIVACION = 1000;

// La vista previa del editor del sitio carga la app completa en un iframe
// que nadie toca: ahí nunca habría interacción y activaría sola la versión
// en espera. Dentro de un marco no se registra, no se avisa ni se activa
// nada; lo decide la ventana principal
const EN_MARCO = window.self !== window.top;

const recargar = () => window.location.reload();

// La persona ya tocó algo desde que abrió la app. Se marca en la fase de
// captura para enterarse antes que cualquier componente
let huboInteraccion = false;
const marcarInteraccion = () => {
  huboInteraccion = true;
  window.removeEventListener('pointerdown', marcarInteraccion, true);
  window.removeEventListener('keydown', marcarInteraccion, true);
};
window.addEventListener('pointerdown', marcarInteraccion, true);
window.addEventListener('keydown', marcarInteraccion, true);

function focoEnCampo(): boolean {
  const enfocado = document.activeElement;
  return (
    enfocado instanceof HTMLInputElement ||
    enfocado instanceof HTMLTextAreaElement ||
    enfocado instanceof HTMLSelectElement
  );
}

/** Condiciones para activar sola la versión en espera (§2.10, punto 2) */
function puedeActivarseSola(): boolean {
  if (huboInteraccion || !navigator.onLine || document.visibilityState !== 'visible') return false;
  return !focoEnCampo();
}

/** Al tomar el control la versión que se activó sola: recarga solo si la persona sigue sin tocar nada */
const puedeRecargarSola = (): boolean => !huboInteraccion && !focoEnCampo();

/**
 * Activa la versión en espera en cuanto exista y se cumplan las condiciones.
 * Si la versión nueva todavía se está instalando (o el navegador la encuentra
 * en el primer minuto), se vuelve a evaluar cuando llega a `installed`. Solo
 * con una versión activa: la primera instalación se activa sola y no debe
 * recargar la página.
 */
function vigilarActivacionAlArrancar(registro: ServiceWorkerRegistration, activar: (enEspera: ServiceWorker) => void) {
  const registradoEn = Date.now();
  let activada = false;
  const evaluar = () => {
    const enEspera = registro.waiting;
    if (activada || !enEspera || !registro.active || !puedeActivarseSola()) return;
    activada = true;
    activar(enEspera);
  };
  const seguirInstalacion = (trabajador: ServiceWorker | null) => {
    if (!trabajador) return;
    const alCambiar = () => {
      if (trabajador.state === 'installed') evaluar();
      if (trabajador.state !== 'installing') trabajador.removeEventListener('statechange', alCambiar);
    };
    trabajador.addEventListener('statechange', alCambiar);
  };
  evaluar();
  seguirInstalacion(registro.installing);
  registro.addEventListener('updatefound', () => {
    if (Date.now() - registradoEn <= VENTANA_ARRANQUE) seguirInstalacion(registro.installing);
  });
}

function leerMarcaListo(): string | null {
  try {
    return localStorage.getItem(CLAVE_LISTO);
  } catch {
    return null;
  }
}

function guardarMarcaListo(valor: string): void {
  try {
    localStorage.setItem(CLAVE_LISTO, valor);
  } catch {
    // Sin almacenamiento: el aviso podría repetirse, nada más
  }
}

const tarjeta = 'pointer-events-auto rounded-xl bg-white border border-gray-200 px-4 py-3 shadow-xl';
const botonCerrar = 'p-1 text-gray-500 rounded-md hover:bg-gray-100 hover:text-gray-800 transition-colors';

export default function AvisoActualizacion() {
  return EN_MARCO ? null : <AvisosDeVersion />;
}

function AvisosDeVersion() {
  // true solo cuando el usuario pulsó Actualizar en ESTA pestaña
  const actualizacionPedida = useRef(false);
  // true cuando ESTA pestaña activó sola la versión en espera al arrancar
  const activacionSola = useRef(false);
  // La versión nueva ya tomó el control sin recargar esta pestaña: la
  // activó otra ventana, o esta al arrancar mientras la persona ya la usaba
  const [actualizada, setActualizada] = useState<'otra' | 'esta' | null>(null);
  const [activandoSola, setActivandoSola] = useState(false);

  const { isAuthenticated } = useAuth();
  const { modulos, precargaPublicaLista } = usarEstadoPwa();

  const activarAlArrancar = (enEspera: ServiceWorker) => {
    // Mientras se decide no se muestra «Hay una nueva versión» (sin parpadeo)
    setActivandoSola(true);
    window.setTimeout(() => {
      // Un toque o una tecla durante el margen cancelan la activación: queda el aviso
      if (enEspera.state !== 'installed' || !puedeActivarseSola()) {
        setActivandoSola(false);
        return;
      }
      activacionSola.current = true;
      navigator.serviceWorker.addEventListener('controllerchange', alActivarseSola, { once: true });
      enEspera.postMessage({ type: 'SKIP_WAITING' });
    }, MARGEN_ACTIVACION);
  };

  // La versión que se activó sola ya tomó el control. Si mientras tanto la
  // persona empezó a usar la app (p. ej. a escribir), no se le recarga la
  // página: perdería lo que hacía. Se le avisa y ella decide
  const alActivarseSola = () => {
    if (puedeRecargarSola()) {
      recargar();
      return;
    }
    setActivandoSola(false);
    setHayVersionNueva(false);
    setActualizada('esta');
  };

  const {
    needRefresh: [hayVersionNueva, setHayVersionNueva],
    offlineReady: [listaSinConexion, setListaSinConexion],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, registro) {
      // Datos públicos para la primera visita y cada arranque (§2.6)
      programarPrecargaPublica();
      if (!registro) return;
      vigilarActivacionAlArrancar(registro, activarAlArrancar);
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
      } else if (activacionSola.current) {
        alActivarseSola();
      } else {
        setHayVersionNueva(false);
        setActualizada('otra');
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

  // --- Visitante: el catálogo y las páginas ya se guardaron -------------
  // Solo tras la primera instalación (offlineReady) y cuando de verdad se
  // guardaron los datos públicos, no antes
  const avisoVisitante = listaSinConexion && precargaPublicaLista && !isAuthenticated;
  useEffect(() => {
    if (!avisoVisitante) return;
    const temporizador = window.setTimeout(() => setListaSinConexion(false), DURACION_AVISO_LISTA);
    return () => window.clearTimeout(temporizador);
  }, [avisoVisitante, setListaSinConexion]);

  // --- Con sesión: guardado de las pantallas del rol ----------------------
  const calentando = isAuthenticated && modulos !== null && !modulos.terminado;
  const [preparandoVisible, setPreparandoVisible] = useState(false);
  useEffect(() => {
    if (!calentando) {
      setPreparandoVisible(false);
      return;
    }
    const temporizador = window.setTimeout(() => setPreparandoVisible(true), ESPERA_AVISO_PREPARANDO);
    return () => window.clearTimeout(temporizador);
  }, [calentando]);

  const claveListo =
    isAuthenticated && modulos?.terminado && modulos.fallidos === 0 ? `${modulos.version}:${modulos.rol}` : null;
  const [listoVisible, setListoVisible] = useState(false);
  useEffect(() => {
    if (!claveListo || leerMarcaListo() === claveListo) return;
    guardarMarcaListo(claveListo);
    setListoVisible(true);
  }, [claveListo]);
  useEffect(() => {
    if (!listoVisible) return;
    const temporizador = window.setTimeout(() => setListoVisible(false), DURACION_AVISO_LISTA);
    return () => window.clearTimeout(temporizador);
  }, [listoVisible]);

  const claveFallidos =
    isAuthenticated && modulos?.terminado && modulos.fallidos > 0
      ? `${modulos.version}:${modulos.rol}:${modulos.fallidos}`
      : null;
  const [fallidosCerrado, setFallidosCerrado] = useState<string | null>(null);

  const mostrarVersionNueva = hayVersionNueva && !activandoSola;
  const sinAvisoDeVersion = !mostrarVersionNueva && actualizada === null;

  return (
    <div role="status" aria-live="polite">
      {mostrarVersionNueva && (
        <div className={tarjeta}>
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
      {actualizada !== null && (
        <div className={tarjeta}>
          <div className="flex items-start gap-3">
            <RefreshCw className="h-5 w-5 flex-shrink-0 mt-0.5 text-pier-verde-oscuro" aria-hidden="true" />
            <p className="text-sm text-gray-800 leading-snug">
              <span className="font-semibold block">
                {actualizada === 'otra' ? 'Pier se actualizó en otra ventana' : 'Pier se actualizó'}
              </span>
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
      {sinAvisoDeVersion && avisoVisitante && (
        <div className={`${tarjeta} flex items-center gap-3`}>
          <CheckCircle2 className="h-5 w-5 flex-shrink-0 text-pier-verde-oscuro" aria-hidden="true" />
          <p className="text-sm text-gray-800 flex-1">
            Pier ya funciona sin conexión: el catálogo y las páginas del sitio se ven aunque no tengas internet.
          </p>
          <button type="button" onClick={() => setListaSinConexion(false)} aria-label="Cerrar aviso" className={botonCerrar}>
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}
      {sinAvisoDeVersion && calentando && preparandoVisible && modulos && (
        <div className={`${tarjeta} flex items-center gap-3`}>
          <Download className="h-5 w-5 flex-shrink-0 text-pier-verde-oscuro" aria-hidden="true" />
          <p className="text-sm text-gray-800">
            Preparando Pier para usarse sin conexión ({modulos.listos} de {modulos.total})…
          </p>
        </div>
      )}
      {sinAvisoDeVersion && listoVisible && (
        <div className={`${tarjeta} flex items-center gap-3`}>
          <CheckCircle2 className="h-5 w-5 flex-shrink-0 text-pier-verde-oscuro" aria-hidden="true" />
          <p className="text-sm text-gray-800 flex-1">Listo: tus pantallas funcionan sin conexión.</p>
          <button type="button" onClick={() => setListoVisible(false)} aria-label="Cerrar aviso" className={botonCerrar}>
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}
      {sinAvisoDeVersion && claveFallidos !== null && claveFallidos !== fallidosCerrado && modulos && (
        <div className={`${tarjeta} flex items-start gap-3`}>
          <AlertTriangle className="h-5 w-5 flex-shrink-0 mt-0.5 text-amber-600" aria-hidden="true" />
          <p className="text-sm text-gray-800 flex-1">
            {modulos.fallidos === 1
              ? 'No se pudo guardar 1 archivo; se reintentará cuando haya conexión.'
              : `No se pudieron guardar ${modulos.fallidos} archivos; se reintentará cuando haya conexión.`}
          </p>
          <button type="button" onClick={() => setFallidosCerrado(claveFallidos)} aria-label="Cerrar aviso" className={botonCerrar}>
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
