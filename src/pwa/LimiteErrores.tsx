import { Component } from 'react';
import type { ErrorInfo, ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { RefreshCw, WifiOff } from 'lucide-react';

// Atrapa los errores de las rutas para que no dejen la app en blanco.
// En una PWA hay dos casos típicos:
//  - Sin conexión se abre una sección cuyo archivo JS todavía no está
//    guardado en el dispositivo (paneles, mapa, galería 3D).
//  - Una pestaña con la versión anterior pide un archivo que ya no existe
//    en el servidor porque se publicó una versión nueva.
// Los avisos de la PWA (conexión y versión nueva) quedan fuera de este
// límite, así que siguen visibles aunque la sección falle.

interface PropsLimite {
  // Ruta actual: al cambiar, se limpia el error y se vuelve a intentar
  ruta: string;
  children: ReactNode;
}

interface Estado {
  hayError: boolean;
}

const CLAVE_RECARGA = 'pier-ultima-recarga-automatica';
const ESPERA_ENTRE_RECARGAS = 30_000;

// Mensajes con los que cada navegador reporta un import() fallido
const esErrorDeCarga = (error: Error) =>
  /dynamically imported module|Importing a module script failed|Unable to preload CSS/i.test(error.message);

// Si hay una versión nueva del service worker en espera, se activa antes
// de recargar para que la página arranque con los archivos actuales
async function recargarConVersionActual() {
  const registro = 'serviceWorker' in navigator ? await navigator.serviceWorker.getRegistration() : undefined;
  if (registro?.waiting) {
    navigator.serviceWorker.addEventListener('controllerchange', () => window.location.reload(), { once: true });
    registro.waiting.postMessage({ type: 'SKIP_WAITING' });
    return;
  }
  window.location.reload();
}

// Solo una recarga automática cada 30 s: si el archivo de verdad no se
// puede cargar, se muestra el mensaje en lugar de recargar sin fin
function puedeRecargarSola() {
  try {
    const ultima = Number(sessionStorage.getItem(CLAVE_RECARGA) ?? 0);
    if (Date.now() - ultima < ESPERA_ENTRE_RECARGAS) return false;
    sessionStorage.setItem(CLAVE_RECARGA, String(Date.now()));
    return true;
  } catch {
    return false;
  }
}

// Los límites de error de React solo existen como componentes de clase
class LimiteDeRuta extends Component<PropsLimite, Estado> {
  state: Estado = { hayError: false };

  static getDerivedStateFromError(): Estado {
    return { hayError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('No se pudo mostrar la sección:', error, info.componentStack);
    // Con conexión, un archivo que falta casi siempre significa que hay
    // una versión nueva publicada: se recarga una vez sin preguntar
    if (navigator.onLine && esErrorDeCarga(error) && puedeRecargarSola()) {
      void recargarConVersionActual();
    }
  }

  componentDidUpdate(anteriores: PropsLimite) {
    if (this.state.hayError && anteriores.ruta !== this.props.ruta) {
      this.setState({ hayError: false });
    }
  }

  render() {
    if (!this.state.hayError) return this.props.children;

    const sinConexion = !navigator.onLine;
    const Icono = sinConexion ? WifiOff : RefreshCw;
    return (
      <main className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
        <div className="max-w-md text-center">
          <Icono className="mx-auto h-12 w-12 text-pier-verde-oscuro" aria-hidden="true" />
          <h1 className="mt-4 text-2xl font-heading font-bold text-gray-800">
            {sinConexion ? 'Esta sección necesita conexión' : 'No se pudo cargar esta sección'}
          </h1>
          <p className="mt-3 text-gray-600">
            {sinConexion
              ? 'Todavía no está guardada en este dispositivo. Conéctate a internet e inténtalo de nuevo.'
              : 'Puede que se haya publicado una versión nueva de Pier. Vuelve a intentarlo para continuar.'}
          </p>
          <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
            <button
              type="button"
              onClick={() => void recargarConVersionActual()}
              className="px-5 py-2.5 rounded-lg bg-pier-verde-oscuro text-white font-medium hover:brightness-90 transition"
            >
              Reintentar
            </button>
            {/* Enlace normal (no de React Router): recarga el documento, que
                el service worker sirve también sin conexión */}
            <a
              href="/"
              className="px-5 py-2.5 rounded-lg border border-gray-300 text-gray-700 font-medium hover:bg-gray-100 transition-colors"
            >
              Ir al inicio
            </a>
          </div>
        </div>
      </main>
    );
  }
}

export default function LimiteErrores({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  return <LimiteDeRuta ruta={pathname}>{children}</LimiteDeRuta>;
}
