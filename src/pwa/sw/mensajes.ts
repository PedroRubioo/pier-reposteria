// =====================================================================
// Mensajes de la app al service worker (Diseno_PWA.md §2.8). El SW ignora
// todo mensaje con forma desconocida (esMensajeAlSw).
//
//  - SKIP_WAITING: el aviso «Hay una nueva versión» y LimiteErrores.
//  - PIER_SESION: limpia con la sesión guardada ANTES de reemplazarla
//    (cachés y cola de otras personas), la guarda y calienta los módulos.
//  - PIER_SESION_CERRADA: borra las cachés privadas; si había sesión
//    guardada, corta el reenvío en curso de quien sale, descarta lo de
//    personas con sesión y borra la sesión y el último resumen. Lo de
//    visitantes nunca se descarta. Responde PIER_COLA.
//  - PIER_COLA_REENVIAR: reenvía la cola (dentro del candado).
//  - PIER_ESTADO: responde por el puerto del MessageChannel.
// Los dos mensajes de sesión se anotan en memoria en cuanto llegan
// (anotarSesion): desde ese momento una respuesta tardía de la sesión
// anterior ya no se guarda.
// =====================================================================
import type { UserRole } from '../../types/user';
import { esMensajeAlSw, type MensajeDelSw } from '../protocolo';
import { VERSION, calentarModulos, estadoDeModulos } from './modulos';
import { contarPendientes, cortarReenvioPorSesion, descartarEntradas, reenviar } from './cola';
import {
  anotarSesion,
  borrarCachesPrivadas,
  borrarSesionGuardada,
  borrarUltimoEnvio,
  guardarSesion,
  leerSesionGuardada,
  leerUltimoEnvio,
} from './sesion';
import { difundir } from './respuestas';

declare const self: ServiceWorkerGlobalScope;

async function alIniciarSesion(usuarioId: number, rol: UserRole): Promise<void> {
  const anterior = await leerSesionGuardada();
  await borrarCachesPrivadas(usuarioId);
  // Solo con una sesión guardada: lo de un visitante (usuarioId null) se queda
  if (anterior) await descartarEntradas((id) => id !== null && id !== usuarioId);
  await guardarSesion({ usuarioId, rol });
  await calentarModulos(rol);
}

async function alCerrarSesion(): Promise<void> {
  const anterior = await leerSesionGuardada();
  if (anterior) {
    // Quien eligió «Salir sin enviarlos» no debe ver llegar después el
    // cambio que se estaba reenviando cuando el servidor despierte
    cortarReenvioPorSesion();
    await borrarSesionGuardada();
  }
  try {
    await borrarCachesPrivadas(null);
  } catch {
    // La página ya las borró con window.caches; el descarte de la cola sigue de todos modos
  }
  let descartados = 0;
  if (anterior) {
    // Las de quien sale y las de cualquier persona anterior: guardan su Authorization
    descartados = await descartarEntradas((id) => id !== null);
    await borrarUltimoEnvio();
  }
  await difundir({ type: 'PIER_COLA', pendientes: await contarPendientes(), enviados: [], rechazados: [], descartados, vencidos: 0 });
}

async function estadoActual(): Promise<MensajeDelSw> {
  const sesion = await leerSesionGuardada();
  const ultimoEnvio = await leerUltimoEnvio();
  // El resumen guardado con la app cerrada se avisa una sola vez
  if (ultimoEnvio) await borrarUltimoEnvio();
  return {
    type: 'PIER_ESTADO_RESPUESTA',
    version: VERSION,
    sesion,
    modulos: sesion ? await estadoDeModulos(sesion.rol) : null,
    cola: { pendientes: await contarPendientes() },
    ultimoEnvio,
  };
}

async function responderEstado(evento: ExtendableMessageEvent): Promise<void> {
  const respuesta = await estadoActual();
  const puerto = evento.ports[0];
  if (puerto) puerto.postMessage(respuesta);
  else if (evento.source instanceof Client) evento.source.postMessage(respuesta);
}

const sinFallar = (trabajo: Promise<unknown>): Promise<void> =>
  trabajo.then(
    () => undefined,
    () => undefined
  );

export function registrarMensajes(): void {
  self.addEventListener('message', (evento) => {
    // Solo ventanas del mismo origen pueden escribirle al SW; se revisa por si acaso
    if (evento.origin && evento.origin !== self.location.origin) return;
    const dato: unknown = evento.data;
    if (!esMensajeAlSw(dato)) return;
    switch (dato.type) {
      case 'SKIP_WAITING':
        // La versión nueva espera hasta que la persona acepte el aviso (AvisoActualizacion.tsx)
        void self.skipWaiting();
        return;
      case 'PIER_SESION':
        anotarSesion(dato.usuarioId);
        evento.waitUntil(sinFallar(alIniciarSesion(dato.usuarioId, dato.rol)));
        return;
      case 'PIER_SESION_CERRADA':
        anotarSesion(null);
        evento.waitUntil(sinFallar(alCerrarSesion()));
        return;
      case 'PIER_COLA_REENVIAR':
        evento.waitUntil(reenviar('app'));
        return;
      case 'PIER_ESTADO':
        evento.waitUntil(sinFallar(responderEstado(evento)));
        return;
    }
  });
}
