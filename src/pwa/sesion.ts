// =====================================================================
// Sesión y datos privados de la PWA (Diseno_PWA.md §3.1). Lo llama
// AuthContext:
//  - avisarSesion: login, iniciarSesion y arranque con sesión;
//  - precargarDatosDelRol: solo login e iniciarSesion;
//  - limpiarDatosPrivados: cierre de sesión y arranque sin sesión;
//  - enviarPendientesAntesDeSalir: antes del POST /api/auth/logout.
//
// La página borra las cachés privadas (pier-privado-u{id}) con
// window.caches, sin depender del service worker, y además le avisa para
// que limpie la cola y caliente los módulos del rol.
// =====================================================================

import type { UserRole } from '../types/user';
import type { MensajeAlSw } from './protocolo';
import { leerJwt } from './jwt';
import { actualizarInsignia } from './insignia';
import { enviarAlSw, esperarEnvioAntesDeSalir, hayServiceWorker, pedirEstadoSw, pedirReenvioCola } from './estadoPwa';
import { URL_API, leerToken } from '../cliente/api/http';

const PREFIJO_PRIVADO = 'pier-privado-';

/**
 * Datos propios que el login no abre y que más se consultan en la calle
 * (§2.6). Se piden con el token y el service worker los guarda en la caché
 * de la persona.
 */
const DATOS_PROPIOS_DEL_ROL: Partial<Record<UserRole, readonly string[]>> = {
  cliente: ['/api/pedidos/mis-pedidos', '/api/favoritos'],
  repartidor: ['/api/entregas/disponibilidad'],
};

// El último aviso de sesión se vuelve a mandar cada vez que cambia el
// service worker que controla la página: así se entera también el que se
// instala por primera vez o el de una versión nueva.
let ultimoMensajeSesion: MensajeAlSw | null = null;

if (hayServiceWorker()) {
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (ultimoMensajeSesion) void enviarAlSw(ultimoMensajeSesion);
  });
}

const esIdUsuario = (dato: unknown): dato is number => typeof dato === 'number' && Number.isInteger(dato) && dato > 0;

/** Borra las cachés pier-privado-* menos `conservar` (null: todas) */
async function borrarCachesPrivadas(conservar: string | null): Promise<void> {
  if (!('caches' in window)) return;
  try {
    const nombres = await caches.keys();
    await Promise.all(
      nombres
        .filter((nombre) => nombre.startsWith(PREFIJO_PRIVADO) && nombre !== conservar)
        .map((nombre) => caches.delete(nombre)),
    );
  } catch (error) {
    console.error('No se pudieron borrar los datos guardados de la sesión:', error);
  }
}

/**
 * Con la app instalada pide que el navegador no borre lo guardado cuando le
 * falte espacio. Chrome lo decide sin preguntar; en una pestaña no se pide
 * porque Firefox mostraría un diálogo.
 */
function pedirAlmacenamientoPersistente(): void {
  try {
    if (!window.matchMedia('(display-mode: standalone)').matches) return;
    if (!navigator.storage || typeof navigator.storage.persist !== 'function') return;
    navigator.storage.persist().catch(() => undefined);
  } catch {
    // Sin la API: lo guardado sigue funcionando, solo que sin esa garantía
  }
}

/** Login, iniciarSesion y arranque con sesión */
export async function avisarSesion(usuario: { id?: number; rol: UserRole }): Promise<void> {
  const usuarioId = esIdUsuario(usuario.id) ? usuario.id : (leerJwt(leerToken())?.usuarioId ?? null);

  // Lo de cualquier otra persona que usó este dispositivo se borra ya,
  // aunque el service worker todavía no esté activo
  await borrarCachesPrivadas(usuarioId === null ? null : `${PREFIJO_PRIVADO}u${usuarioId}`);

  if (usuarioId !== null) {
    const mensaje: MensajeAlSw = { type: 'PIER_SESION', usuarioId, rol: usuario.rol };
    ultimoMensajeSesion = mensaje;
    await enviarAlSw(mensaje);
  }

  pedirAlmacenamientoPersistente();
}

/** Solo login e iniciarSesion: GET con token de los datos propios del rol (§2.6) */
export async function precargarDatosDelRol(rol: UserRole): Promise<void> {
  const rutas = DATOS_PROPIOS_DEL_ROL[rol];
  if (!rutas || !hayServiceWorker() || !navigator.serviceWorker.controller || !navigator.onLine) return;
  const token = leerToken();
  if (!token) return;
  // Una a la vez y sin reintentos: si falla, la pantalla lo pedirá al abrirse
  for (const ruta of rutas) {
    try {
      const respuesta = await fetch(`${URL_API}${ruta}`, { headers: { Authorization: `Bearer ${token}` } });
      await respuesta.arrayBuffer();
    } catch {
      // Sin red o servidor dormido: no es un error que mostrar
    }
  }
}

/** Logout y arranque sin sesión. Borra pier-privado-*, quita la insignia y manda PIER_SESION_CERRADA */
export async function limpiarDatosPrivados(): Promise<void> {
  await borrarCachesPrivadas(null);
  // La insignia del ícono no debe quedarse con el número de la persona anterior
  actualizarInsignia(0);
  const mensaje: MensajeAlSw = { type: 'PIER_SESION_CERRADA' };
  ultimoMensajeSesion = mensaje;
  await enviarAlSw(mensaje);
}

/**
 * Antes del POST /api/auth/logout (que pone el token en la lista negra): con
 * conexión y cambios pendientes, pide reenviar la cola y espera su resultado,
 * el botón «Salir sin enviarlos» o 60 s. Lo que no salió lo descarta
 * PIER_SESION_CERRADA y el indicador dice cuántos.
 */
export async function enviarPendientesAntesDeSalir(): Promise<void> {
  if (!hayServiceWorker() || !navigator.onLine) return;
  const estado = await pedirEstadoSw();
  if (!estado || estado.cola.pendientes === 0) return;
  // La espera empieza antes del pedido para no perder la respuesta
  const espera = esperarEnvioAntesDeSalir(estado.cola.pendientes);
  pedirReenvioCola();
  await espera;
}
