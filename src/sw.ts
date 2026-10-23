/// <reference lib="webworker" />
// =====================================================================
// SERVICE WORKER - Pier Repostería (Diseno_PWA.md §2)
//
// vite-plugin-pwa compila este archivo (estrategia injectManifest) y en
// self.__WB_MANIFEST inyecta la lista de archivos a precargar, filtrada
// por los globPatterns/globIgnores de vite.config.ts. El build también le
// incrusta las listas de módulos de cada rol (vite/pwaModulos.ts).
//
// Este archivo solo es el punto de entrada: registra, en este orden, las
// rutas de §2.3, el ciclo de vida (§2.9) y los mensajes (§2.8). La lógica
// vive en src/pwa/sw/.
//
// Privacidad: lo público se comparte; lo de cada persona va en
// pier-privado-u{id} (el id sale del JWT de cada petición), que se borra al
// cerrar sesión, al entrar otra persona y a los 7 días, y nunca se sirve con
// un JWT vencido. Autenticación, pagos, subidas y descargas no pasan por el
// SW; las consultas en vivo nunca se guardan.
// =====================================================================
import { clientsClaim } from 'workbox-core';
import { cleanupOutdatedCaches, precacheAndRoute } from 'workbox-precaching';
import { setCatchHandler } from 'workbox-routing';
import { enable as activarPrecargaDeNavegacion } from 'workbox-navigation-preload';
import { manejarFallo, registrarNavegacion } from './pwa/sw/navegacion';
import { registrarApi } from './pwa/sw/api';
import { registrarMutaciones } from './pwa/sw/mutaciones';
import { registrarImagenes } from './pwa/sw/imagenes';
import { VERSION, limpiarModulosViejos, prepararInstalacion, registrarRutaModulos } from './pwa/sw/modulos';
import { limpiarCachesAlActivar } from './pwa/sw/sesion';
import { registrarMensajes } from './pwa/sw/mensajes';

declare const self: ServiceWorkerGlobalScope;

// La lista de la precarga la inyecta el build (debe aparecer una sola vez)
const MANIFIESTO = self.__WB_MANIFEST;

// ---------------------------------------------------------------------
// Rutas, en el orden de §2.3
// ---------------------------------------------------------------------
registrarNavegacion(); // 1 y 2: navegación (antes que la precarga, para que también atienda "/")
precacheAndRoute(MANIFIESTO); // 3: app shell
cleanupOutdatedCaches();
registrarApi(); // 4 a 7b: GET de la API
registrarMutaciones(); // 8 y 9: POST, PUT y DELETE de la API
registrarImagenes(); // 11 a 15: imágenes
registrarRutaModulos(); // 16: código de los roles
setCatchHandler(manejarFallo); // documento → offline.html; imagen → sin-foto.svg

// ---------------------------------------------------------------------
// Ciclo de vida: una sola vez y en el nivel superior (cada una registra su
// propio oyente de activate; dentro de un waitUntil llegaría tarde)
// ---------------------------------------------------------------------
activarPrecargaDeNavegacion();
// Desde la primera instalación el SW controla la página abierta
clientsClaim();

// La versión nueva ya trae los módulos del rol de quien usa el dispositivo
self.addEventListener('install', (evento) => {
  evento.waitUntil(prepararInstalacion());
});

// Solo borra: cachés del SW anterior, privadas ajenas y módulos de otras versiones
self.addEventListener('activate', (evento) => {
  evento.waitUntil(
    (async () => {
      try {
        await limpiarCachesAlActivar();
        await limpiarModulosViejos();
      } catch {
        // una caché que no se pudo borrar se reintenta en la siguiente activación
      }
      console.info(`Pier SW ${VERSION} activo`);
    })()
  );
});

// ---------------------------------------------------------------------
// Mensajes de la app
// ---------------------------------------------------------------------
registrarMensajes();
