import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useLocation } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, Clock, CloudUpload, Info, RefreshCw, Wifi, WifiOff, X } from 'lucide-react';
import {
  cerrarRechazo,
  cerrarVencidos,
  formatearGuardado,
  quitarAvisoDescartados,
  quitarAvisoEnviados,
  reiniciarCopias,
  salirSinEnviar,
  usarEstadoPwa,
} from './estadoPwa';

// Avisa del estado de la conexión y de lo que la PWA hace sin ella
// (Diseno_PWA.md §3.3):
//  - sin conexión: desde cuándo es lo que se ve y qué necesita internet;
//  - con red pero con una copia en pantalla (el servidor no respondió a
//    tiempo) o con una espera de más de 10 s (Render despertando);
//  - la cola de cambios: pendientes, enviados, rechazados, descartados al
//    cerrar sesión y vencidos;
//  - el cierre de sesión que espera a que salgan los pendientes.

const suscribir = (avisar: () => void) => {
  window.addEventListener('online', avisar);
  window.addEventListener('offline', avisar);
  return () => {
    window.removeEventListener('online', avisar);
    window.removeEventListener('offline', avisar);
  };
};

const TIEMPO_AVISO_RESTABLECIDA = 4000;
const TIEMPO_AVISO_ENVIADOS = 4000;
const TIEMPO_AVISO_DESCARTADOS = 6000;
// Si la app abre ya sin conexión, el aviso aparece un momento después:
// una región viva que se crea con el texto ya adentro no se anuncia
const ESPERA_PRIMER_AVISO = 1000;

/** «hoy a las 14:32», «ayer a las 9:05» o «el 22 oct. a las 14:32» */
const fechaDeCopia = (ms: number): string => {
  const texto = formatearGuardado(ms);
  return /^(hoy|ayer) /.test(texto) ? texto : `el ${texto}`;
};

/** Termina en punto aunque el motivo del servidor no lo traiga */
const conPunto = (texto: string): string => (/[.!?…]$/.test(texto.trim()) ? texto.trim() : `${texto.trim()}.`);

const textoPendientesSinRed = (n: number): string =>
  n === 1 ? '1 cambio se enviará al volver la conexión.' : `${n} cambios se enviarán al volver la conexión.`;

const textoPendientesConRed = (n: number): string =>
  n === 1
    ? '1 cambio pendiente se enviará en cuanto el servidor responda.'
    : `${n} cambios pendientes se enviarán en cuanto el servidor responda.`;

const textoSaliendo = (n: number): string =>
  n === 1 ? 'Enviando 1 cambio antes de cerrar sesión…' : `Enviando ${n} cambios antes de cerrar sesión…`;

const textoEnviados = (n: number): string =>
  n === 1 ? 'Se envió 1 cambio pendiente.' : `Se enviaron ${n} cambios pendientes.`;

const textoDescartados = (n: number): string =>
  n === 1 ? 'Se descartó 1 cambio que no se había enviado.' : `Se descartaron ${n} cambios que no se habían enviado.`;

const textoVencidos = (n: number): string =>
  n === 1
    ? 'No se envió 1 cambio porque pasaron más de 3 días sin conexión.'
    : `No se enviaron ${n} cambios porque pasaron más de 3 días sin conexión.`;

const tarjetaClara = 'pointer-events-auto rounded-xl bg-white border border-gray-200 text-gray-800 px-4 py-3 shadow-xl';
const botonCerrar = 'p-1 text-gray-500 rounded-md hover:bg-gray-100 hover:text-gray-800 transition-colors';

export default function IndicadorConexion() {
  const enLinea = useSyncExternalStore(suscribir, () => navigator.onLine);
  const { pathname } = useLocation();
  const { copias, esperas, cola, saliendo } = usarEstadoPwa();
  const [restablecida, setRestablecida] = useState(false);
  const [listo, setListo] = useState(false);
  const estabaSinConexion = useRef(!navigator.onLine);

  // Lo que avisó el service worker es de la pantalla anterior. En la fase
  // de layout, antes de que la página nueva empiece a pedir sus datos
  useLayoutEffect(() => {
    reiniciarCopias();
  }, [pathname]);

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

  useEffect(() => {
    if (cola.enviados.length === 0) return;
    const temporizador = window.setTimeout(quitarAvisoEnviados, TIEMPO_AVISO_ENVIADOS);
    return () => window.clearTimeout(temporizador);
  }, [cola.enviados]);

  useEffect(() => {
    if (cola.descartados === 0) return;
    const temporizador = window.setTimeout(quitarAvisoDescartados, TIEMPO_AVISO_DESCARTADOS);
    return () => window.clearTimeout(temporizador);
  }, [cola.descartados]);

  // La copia más vieja de la pantalla: es la que dice qué tan atrasado está lo que se ve
  let copiaMasVieja: number | null = null;
  for (const guardadoEn of copias.values()) {
    if (guardadoEn !== null && (copiaMasVieja === null || guardadoEn < copiaMasVieja)) copiaMasVieja = guardadoEn;
  }
  const pendientes = cola.pendientes;

  // La región viva existe siempre (aunque esté vacía) para que los
  // lectores de pantalla anuncien el cambio en cuanto aparece el texto
  return (
    <div role="status" aria-live="polite">
      {listo && (
        <div className="flex flex-col gap-2">
          {saliendo && (
            <div className={tarjetaClara}>
              <div className="flex items-start gap-3">
                <CloudUpload className="h-5 w-5 flex-shrink-0 mt-0.5 text-pier-verde-oscuro" aria-hidden="true" />
                <p className="text-sm leading-snug font-semibold">{textoSaliendo(saliendo.pendientes)}</p>
              </div>
              <div className="flex justify-end mt-3">
                <button
                  type="button"
                  onClick={salirSinEnviar}
                  className="px-3 py-1.5 text-sm font-medium text-gray-700 rounded-lg border border-gray-300 hover:bg-gray-100 transition-colors"
                >
                  {saliendo.pendientes === 1 ? 'Salir sin enviarlo' : 'Salir sin enviarlos'}
                </button>
              </div>
            </div>
          )}

          {!enLinea && (
            <div className="pointer-events-auto flex items-start gap-3 rounded-xl bg-gray-900 text-white px-4 py-3 shadow-xl">
              <WifiOff className="h-5 w-5 flex-shrink-0 mt-0.5" aria-hidden="true" />
              <p className="text-sm leading-snug">
                <span className="font-semibold block">Sin conexión</span>
                {copiaMasVieja !== null
                  ? `Ves lo que se guardó ${fechaDeCopia(copiaMasVieja)}.`
                  : 'Puedes seguir viendo lo que ya se guardó en este dispositivo.'}{' '}
                Pagar, hacer pedidos o comandas y otros cambios necesitan internet.
                {pendientes > 0 && <span className="block mt-1 font-semibold">{textoPendientesSinRed(pendientes)}</span>}
              </p>
            </div>
          )}

          {enLinea && copiaMasVieja !== null && (
            <div className={tarjetaClara}>
              <div className="flex items-start gap-3">
                <Clock className="h-5 w-5 flex-shrink-0 mt-0.5 text-amber-600" aria-hidden="true" />
                <p className="text-sm leading-snug">
                  El servidor no respondió a tiempo. Ves lo que se guardó {fechaDeCopia(copiaMasVieja)}. Recarga la página
                  para ver lo más reciente.
                </p>
              </div>
              <div className="flex justify-end mt-3">
                <button
                  type="button"
                  onClick={() => window.location.reload()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-semibold text-white bg-pier-verde-oscuro rounded-lg hover:brightness-90 transition"
                >
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  Recargar
                </button>
              </div>
            </div>
          )}

          {enLinea && copiaMasVieja === null && esperas.size > 0 && (
            <div className={`${tarjetaClara} flex items-start gap-3`}>
              <Clock className="h-5 w-5 flex-shrink-0 mt-0.5 text-amber-600" aria-hidden="true" />
              <p className="text-sm leading-snug">
                La conexión está lenta o el servidor está despertando (puede tardar hasta un minuto). Seguimos intentando…
              </p>
            </div>
          )}

          {enLinea && pendientes > 0 && !saliendo && (
            <div className={`${tarjetaClara} flex items-start gap-3`}>
              <CloudUpload className="h-5 w-5 flex-shrink-0 mt-0.5 text-pier-verde-oscuro" aria-hidden="true" />
              <p className="text-sm leading-snug">{textoPendientesConRed(pendientes)}</p>
            </div>
          )}

          {enLinea && restablecida && (
            <div className="pointer-events-auto flex items-center gap-3 rounded-xl bg-pier-verde-oscuro text-white px-4 py-3 shadow-xl">
              <Wifi className="h-5 w-5 flex-shrink-0" aria-hidden="true" />
              <p className="text-sm font-semibold">Conexión restablecida</p>
            </div>
          )}

          {cola.enviados.length > 0 && (
            <div className={`${tarjetaClara} flex items-center gap-3`}>
              <CheckCircle2 className="h-5 w-5 flex-shrink-0 text-pier-verde-oscuro" aria-hidden="true" />
              <p className="text-sm font-semibold flex-1">{textoEnviados(cola.enviados.length)}</p>
            </div>
          )}

          {cola.rechazados.map((rechazo) => (
            <div key={rechazo.id} className={`${tarjetaClara} flex items-start gap-3`}>
              <AlertTriangle className="h-5 w-5 flex-shrink-0 mt-0.5 text-red-600" aria-hidden="true" />
              <p className="text-sm leading-snug flex-1">
                <span className="font-semibold">No se pudo enviar: {conPunto(rechazo.descripcion)}</span>{' '}
                {conPunto(rechazo.motivo)}
              </p>
              <button type="button" onClick={() => cerrarRechazo(rechazo.id)} aria-label="Cerrar aviso" className={botonCerrar}>
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          ))}

          {cola.descartados > 0 && (
            <div className={`${tarjetaClara} flex items-start gap-3`}>
              <Info className="h-5 w-5 flex-shrink-0 mt-0.5 text-gray-600" aria-hidden="true" />
              <p className="text-sm leading-snug flex-1">{textoDescartados(cola.descartados)}</p>
            </div>
          )}

          {cola.vencidos > 0 && (
            <div className={`${tarjetaClara} flex items-start gap-3`}>
              <AlertTriangle className="h-5 w-5 flex-shrink-0 mt-0.5 text-red-600" aria-hidden="true" />
              <p className="text-sm leading-snug flex-1">{textoVencidos(cola.vencidos)}</p>
              <button type="button" onClick={cerrarVencidos} aria-label="Cerrar aviso" className={botonCerrar}>
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
