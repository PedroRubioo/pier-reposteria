// =====================================================================
// Red que no responde (Diseno_PWA.md §2.3 y §3.6, criterio 3).
//
// Con mala señal (barras sin datos, navigator.onLine en true) o con Render
// dormido, las esperas se sumaban: los 4 s de la navegación más los 6 u 8 s
// de cada GET de la API, y otra espera completa por cada petición
// encadenada (p. ej. el carrito y después sus promociones). Así, una
// pantalla con copia tardaba de 12 a 20 s en mostrarla.
//
// En cuanto el SW sabe que la red no responde (la navegación agotó sus 4 s,
// o un GET de la API lleva 4 s sin respuesta), los GET que tienen copia
// esperan a la red solo 2 s antes de usarla. La primera respuesta que llega
// de la red (aunque sea tarde, o un 4xx/5xx) devuelve las esperas normales.
// Lo que edita un panel sigue esperando a la red sin límite y lo que no se
// guarda sigue sin copia: aquí solo cambia cuánto se espera antes de usar
// una copia que ya existe.
// =====================================================================
import type { WorkboxPlugin } from 'workbox-core/types';

/** Lo que espera a la red un GET con copia cuando ya se sabe que no responde */
export const ESPERA_RED_SIN_RESPUESTA_S = 2;
/** Un GET de la API que lleva esto sin respuesta indica que la red no responde (lo mismo que espera la navegación) */
export const UMBRAL_SIN_RESPUESTA_MS = 4000;

let sinRespuesta = false;

/** true si la última señal de la red fue una espera agotada */
export const redSinRespuesta = (): boolean => sinRespuesta;

export function marcarRedSinRespuesta(): void {
  sinRespuesta = true;
}

export function marcarRedRespondio(): void {
  sinRespuesta = false;
}

/** Para toda estrategia que va a la red: cualquier respuesta prueba que la red responde */
export const vigilarRed: WorkboxPlugin = {
  fetchDidSucceed: async ({ response }) => {
    marcarRedRespondio();
    return response;
  },
};
