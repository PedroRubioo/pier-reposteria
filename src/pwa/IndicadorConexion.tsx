import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Wifi, WifiOff } from 'lucide-react';

// Avisa cuando el dispositivo pierde la conexión. El service worker sigue
// mostrando lo que tiene guardado (catálogo, promociones, páginas
// informativas), pero comprar, iniciar sesión o ver pedidos necesita red:
// el aviso lo deja claro para que el usuario no crea que la app falló.

const suscribir = (avisar: () => void) => {
  window.addEventListener('online', avisar);
  window.addEventListener('offline', avisar);
  return () => {
    window.removeEventListener('online', avisar);
    window.removeEventListener('offline', avisar);
  };
};

const TIEMPO_AVISO_RESTABLECIDA = 4000;
// Si la app abre ya sin conexión, el aviso aparece un momento después:
// una región viva que se crea con el texto ya adentro no se anuncia
const ESPERA_PRIMER_AVISO = 1000;

export default function IndicadorConexion() {
  const enLinea = useSyncExternalStore(suscribir, () => navigator.onLine);
  const [restablecida, setRestablecida] = useState(false);
  const [listo, setListo] = useState(false);
  const estabaSinConexion = useRef(!navigator.onLine);

  useEffect(() => {
    const temporizador = window.setTimeout(() => setListo(true), ESPERA_PRIMER_AVISO);
    return () => window.clearTimeout(temporizador);
  }, []);

  useEffect(() => {
    if (!enLinea) {
      estabaSinConexion.current = true;
      setRestablecida(false);
      return;
    }
    if (!estabaSinConexion.current) return;
    estabaSinConexion.current = false;
    setRestablecida(true);
    const temporizador = window.setTimeout(() => setRestablecida(false), TIEMPO_AVISO_RESTABLECIDA);
    return () => window.clearTimeout(temporizador);
  }, [enLinea]);

  // La región viva existe siempre (aunque esté vacía) para que los
  // lectores de pantalla anuncien el cambio en cuanto aparece el texto
  return (
    <div role="status" aria-live="polite">
      {listo && !enLinea && (
        <div className="pointer-events-auto flex items-start gap-3 rounded-xl bg-gray-900 text-white px-4 py-3 shadow-xl">
          <WifiOff className="h-5 w-5 flex-shrink-0 mt-0.5" aria-hidden="true" />
          <p className="text-sm leading-snug">
            <span className="font-semibold block">Sin conexión a internet</span>
            Estás viendo la información guardada. Para comprar, iniciar sesión o ver tus pedidos necesitas conexión.
          </p>
        </div>
      )}
      {enLinea && restablecida && (
        <div className="pointer-events-auto flex items-center gap-3 rounded-xl bg-pier-verde-oscuro text-white px-4 py-3 shadow-xl">
          <Wifi className="h-5 w-5 flex-shrink-0" aria-hidden="true" />
          <p className="text-sm font-semibold">Conexión restablecida</p>
        </div>
      )}
    </div>
  );
}
